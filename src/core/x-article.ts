import fs from "node:fs";
import path from "node:path";
import { parseMarkdownFrontmatter } from "./ingest.js";
import { injectEdgeFunnelParams } from "./utm.js";
import { connectCdpTarget } from "../transports/cdp-client.js";

export type XArticleBlockType = "h1" | "h2" | "h3" | "paragraph" | "blockquote" | "ul" | "ol";

export interface XArticleTextExpectation {
  text: string;
  blockType: XArticleBlockType;
}

export type XArticleSegment =
  | {
      type: "html";
      html: string;
      plainPreview: string;
      expectedTexts: XArticleTextExpectation[];
    }
  | {
      type: "image" | "video";
      ref: string;
      resolvedPath: string | null;
    };

export interface ParsedXArticle {
  title: string;
  coverRef: string | null;
  coverPath: string | null;
  segments: XArticleSegment[];
  warnings: string[];
  plainTextLength: number;
}

export interface PrepareXArticleDraftInput {
  markdownPath: string;
  vaultDir?: string;
  episodeId?: string;
  stagingDir?: string;
  useCdp?: boolean;
  dryRun?: boolean;
  composerWaitMs?: number;
  env?: NodeJS.ProcessEnv;
  fetchFn?: typeof fetch;
  connectCdp?: typeof connectCdpTarget;
}

export interface PrepareXArticleDraftResult {
  outcome: "PENDING_HUMAN_CLICK";
  article: ParsedXArticle;
  draftPath: string;
  injectorPath: string;
  cdpConnected: boolean;
  cdpFilled: boolean;
  matchedBlocks: number;
  missingBlocks: string[];
  message: string;
}

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif)$/i;
const VIDEO_EXT_RE = /\.(mp4|mov|webm|m4v)$/i;
const SKIP_VAULT_DIRS = new Set([".obsidian", ".git", ".trash", "node_modules", ".claude"]);
const MEDIA_MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeHtmlAttr(text: string): string {
  return escapeHtml(text);
}

function unescapeHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function stripTrailingUrlPunctuation(url: string): { cleanUrl: string; suffix: string } {
  const match = url.match(/^(.*?)([.,;:!?)]+)?$/);
  if (!match) {
    return { cleanUrl: url, suffix: "" };
  }
  const cleanUrl = match[1] ?? url;
  const suffix = match[2] ?? "";
  return { cleanUrl, suffix };
}

function rewriteOutboundUrl(url: string, episodeId?: string): string {
  return episodeId ? injectEdgeFunnelParams(url, "x", episodeId) : url;
}

function formatInlineMarkdownToHtml(src: string, episodeId?: string): string {
  const codeSpans: string[] = [];
  const linkTokens: string[] = [];

  // 1. Protect inline code spans first
  let text = src.replace(/`([^`]+)`/g, (_m, code: string) => {
    codeSpans.push(code);
    return `\u0000C${codeSpans.length - 1}\u0000`;
  });

  // 2. Extract Markdown links & bare URLs BEFORE HTML escaping or underscore italic regexes
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_m, label: string, url: string) => {
    const rewritten = rewriteOutboundUrl(url, episodeId);
    const rendered = `<a href="${escapeHtmlAttr(rewritten)}">${escapeHtml(label)}</a>`;
    linkTokens.push(rendered);
    return `\u0000L${linkTokens.length - 1}\u0000`;
  });

  text = text.replace(/(^|[^\w"'>=])(https?:\/\/[^\s<]+)/g, (_m, prefix: string, rawUrl: string) => {
    const { cleanUrl, suffix } = stripTrailingUrlPunctuation(rawUrl);
    const rewritten = rewriteOutboundUrl(cleanUrl, episodeId);
    const rendered = `<a href="${escapeHtmlAttr(rewritten)}">${escapeHtml(rewritten)}</a>`;
    linkTokens.push(rendered);
    return `${prefix}\u0000L${linkTokens.length - 1}\u0000${suffix}`;
  });

  // 3. Escape remaining text safely
  text = escapeHtml(text);

  // 4. Obsidian wikilinks: [[Target#Heading|Alias]] -> Alias or Target basename
  text = text.replace(
    /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g,
    (_m, target: string, alias?: string) => (alias ? alias.trim() : target.split("/").pop()?.trim() || target),
  );

  text = text.replace(/\*\*(.+?)\*\*|__(.+?)__/g, (_m, a?: string, b?: string) => `<strong>${a || b || ""}</strong>`);
  text = text.replace(/==(.+?)==/g, "<strong>$1</strong>");
  text = text.replace(/~~(.+?)~~/g, "<s>$1</s>");
  text = text.replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\w)/g, "$1<em>$2</em>");
  text = text.replace(/(^|[^_\w])_(?!\s)([^_]+?)_(?!\w)/g, "$1<em>$2</em>");

  // 5. Restore protected link & code tokens
  text = text.replace(/\u0000L(\d+)\u0000/g, (_m, idx: string) => linkTokens[Number(idx)] ?? "");
  text = text.replace(/\u0000C(\d+)\u0000/g, (_m, idx: string) => escapeHtml(codeSpans[Number(idx)] ?? ""));
  return text;
}

function parseStandaloneEmbed(line: string): string | null {
  const trimmed = line.trim();
  const wiki = trimmed.match(/^!\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]$/);
  if (wiki?.[1]) {
    return wiki[1].trim();
  }
  const mdImg = trimmed.match(/^!\[[^\]]*\]\(<?([^)>]+?)>?(?:\s+"[^"]*")?\)$/);
  if (mdImg?.[1]) {
    try {
      return decodeURI(mdImg[1].trim());
    } catch {
      return mdImg[1].trim();
    }
  }
  return null;
}

function buildVaultAssetIndex(rootDir: string): Map<string, string> {
  const index = new Map<string, string>();
  if (!fs.existsSync(rootDir)) {
    return index;
  }

  function walk(dir: string): void {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!SKIP_VAULT_DIRS.has(entry.name) && !entry.name.startsWith(".")) {
          walk(path.join(dir, entry.name));
        }
        continue;
      }
      const fullPath = path.join(dir, entry.name);
      const lowerName = entry.name.toLowerCase();
      if (!index.has(lowerName)) {
        index.set(lowerName, fullPath);
      }
      const relLower = path.relative(rootDir, fullPath).replace(/\\/g, "/").toLowerCase();
      if (!index.has(relLower)) {
        index.set(relLower, fullPath);
      }
    }
  }

  walk(rootDir);
  return index;
}

function resolveVaultAsset(
  ref: string | null,
  baseDir: string | undefined,
  vaultIndex: Map<string, string>,
): string | null {
  if (!ref) {
    return null;
  }
  if (/^https?:\/\//i.test(ref)) {
    return null;
  }
  const cleanRef = ref.replace(/\\/g, "/").trim();
  if (baseDir && !path.isAbsolute(cleanRef)) {
    const resolvedBase = path.resolve(baseDir);
    const direct = path.resolve(resolvedBase, cleanRef);
    const rel = path.relative(resolvedBase, direct);
    const staysInsideBase = rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
    if (staysInsideBase && fs.existsSync(direct) && fs.statSync(direct).isFile()) {
      return direct;
    }
  }
  const byRel = vaultIndex.get(cleanRef.toLowerCase());
  if (byRel) {
    return byRel;
  }
  const baseName = path.basename(cleanRef).toLowerCase();
  return vaultIndex.get(baseName) ?? null;
}

function getAttrString(
  attributes: Record<string, string | string[]>,
  key: string,
): string | undefined {
  const val = attributes[key];
  if (typeof val === "string") {
    return val.trim();
  }
  if (Array.isArray(val) && val[0]) {
    return val[0].trim();
  }
  return undefined;
}

/**
 * Converts Obsidian-flavored Markdown (frontmatter, wikilinks `[[...]]`,
 * `![[image]]` embeds, callouts/quotes, lists, headings) into ordered HTML
 * and media segments ready for X Long Article Draft.js injection.
 */
export function parseObsidianMarkdownToXArticle(
  markdown: string,
  options: { vaultDir?: string; sourcePath?: string; episodeId?: string } = {},
): ParsedXArticle {
  const warnings: string[] = [];
  const { attributes, body } = parseMarkdownFrontmatter(markdown);

  const episodeId =
    options.episodeId ||
    getAttrString(attributes, "episode_id") ||
    getAttrString(attributes, "slug") ||
    undefined;
  const lines = body.replace(/\r\n/g, "\n").split("\n");

  let title = getAttrString(attributes, "title") ?? "";
  let coverRef: string | null =
    getAttrString(attributes, "cover") || getAttrString(attributes, "image") || null;

  const baseDir = options.sourcePath ? path.dirname(path.resolve(options.sourcePath)) : options.vaultDir;
  const searchRoot = options.vaultDir ? path.resolve(options.vaultDir) : baseDir;
  const vaultIndex = searchRoot ? buildVaultAssetIndex(searchRoot) : new Map<string, string>();

  const segments: XArticleSegment[] = [];
  let htmlParts: string[] = [];
  let expectedTexts: XArticleTextExpectation[] = [];
  let seenProse = false;
  let listMode: "ul" | "ol" | null = null;
  let inCodeFence = false;
  let codeLines: string[] = [];

  const closeList = (): void => {
    if (listMode) {
      htmlParts.push(`</${listMode}>`);
      listMode = null;
    }
  };

  const flushHtml = (): void => {
    closeList();
    if (htmlParts.length === 0) {
      return;
    }
    const html = htmlParts.join("");
    const plainPreview = expectedTexts.map((t) => t.text).join("\n");
    segments.push({
      type: "html",
      html,
      plainPreview,
      expectedTexts,
    });
    htmlParts = [];
    expectedTexts = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith("```")) {
      closeList();
      if (!inCodeFence) {
        inCodeFence = true;
        codeLines = [];
      } else {
        inCodeFence = false;
        const codeText = codeLines.join("\n").trim();
        if (codeText) {
          seenProse = true;
          htmlParts.push(`<pre><code>${escapeHtml(codeText)}</code></pre>`);
          for (const cl of codeText.split("\n")) {
            if (cl.trim()) {
              expectedTexts.push({ text: cl.trim(), blockType: "paragraph" });
            }
          }
        }
        codeLines = [];
      }
      continue;
    }

    if (inCodeFence) {
      codeLines.push(rawLine);
      continue;
    }

    if (!trimmed) {
      closeList();
      continue;
    }

    // Horizontal rules do not emit Draft.js blocks cleanly
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      closeList();
      continue;
    }

    // Standalone image/video embeds split HTML runs cleanly
    const embedRef = parseStandaloneEmbed(trimmed);
    if (embedRef) {
      const isVideo = VIDEO_EXT_RE.test(embedRef);
      const isImage = IMAGE_EXT_RE.test(embedRef) || !isVideo;

      if (!coverRef && !seenProse && isImage) {
        coverRef = embedRef;
        continue;
      }

      flushHtml();
      const resolvedPath = resolveVaultAsset(embedRef, baseDir, vaultIndex);
      if (!resolvedPath && !/^https?:\/\//i.test(embedRef)) {
        warnings.push(`Embedded media not resolved on disk: ${embedRef}`);
      }
      segments.push({
        type: isVideo ? "video" : "image",
        ref: embedRef,
        resolvedPath,
      });
      seenProse = true;
      continue;
    }

    // First H1 becomes article title if frontmatter title is unset
    const h1Match = trimmed.match(/^#\s+(.+)$/);
    if (h1Match?.[1] && !title && !seenProse) {
      title = h1Match[1].trim();
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch?.[1] && headingMatch[2]) {
      closeList();
      seenProse = true;
      const level = headingMatch[1].length;
      const tag: "h2" | "h3" = level <= 2 ? "h2" : "h3";
      const innerHtml = formatInlineMarkdownToHtml(headingMatch[2].trim(), episodeId);
      htmlParts.push(`<${tag}>${innerHtml}</${tag}>`);
      expectedTexts.push({ text: unescapeHtml(innerHtml), blockType: tag });
      continue;
    }

    const quoteMatch = trimmed.match(/^>\s?(.*)$/);
    if (quoteMatch) {
      closeList();
      const quoteBody = quoteMatch[1]?.trim() ?? "";
      if (!quoteBody) {
        continue;
      }
      // Strip Obsidian callout header tag like [!NOTE]
      const normalizedQuote = quoteBody.replace(/^\[![\w-]+\]\s*/, "");
      if (!normalizedQuote) {
        continue;
      }
      seenProse = true;
      const innerHtml = formatInlineMarkdownToHtml(normalizedQuote, episodeId);
      htmlParts.push(`<blockquote>${innerHtml}</blockquote>`);
      expectedTexts.push({ text: unescapeHtml(innerHtml), blockType: "blockquote" });
      continue;
    }

    const ulMatch = trimmed.match(/^[-*+]\s+(.+)$/);
    if (ulMatch?.[1]) {
      if (listMode !== "ul") {
        closeList();
        listMode = "ul";
        htmlParts.push("<ul>");
      }
      seenProse = true;
      const innerHtml = formatInlineMarkdownToHtml(ulMatch[1].trim(), episodeId);
      htmlParts.push(`<li>${innerHtml}</li>`);
      expectedTexts.push({ text: unescapeHtml(innerHtml), blockType: "ul" });
      continue;
    }

    const olMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (olMatch?.[1]) {
      if (listMode !== "ol") {
        closeList();
        listMode = "ol";
        htmlParts.push("<ol>");
      }
      seenProse = true;
      const innerHtml = formatInlineMarkdownToHtml(olMatch[1].trim(), episodeId);
      htmlParts.push(`<li>${innerHtml}</li>`);
      expectedTexts.push({ text: unescapeHtml(innerHtml), blockType: "ol" });
      continue;
    }

    closeList();
    seenProse = true;
    const innerHtml = formatInlineMarkdownToHtml(trimmed, episodeId);
    htmlParts.push(`<p>${innerHtml}</p>`);
    expectedTexts.push({ text: unescapeHtml(innerHtml), blockType: "paragraph" });
  }

  flushHtml();

  if (!title) {
    title = options.sourcePath
      ? path.basename(options.sourcePath, path.extname(options.sourcePath))
      : "Untitled X Article";
    warnings.push("No frontmatter title or H1 found; fell back to filename/default title.");
  }

  const coverPath = resolveVaultAsset(coverRef, baseDir, vaultIndex);
  if (coverRef && !coverPath && !/^https?:\/\//i.test(coverRef)) {
    warnings.push(`Cover asset not resolved on disk: ${coverRef}`);
  }

  const plainTextLength = segments.reduce(
    (sum, seg) => (seg.type === "html" ? sum + seg.plainPreview.length : sum),
    0,
  );

  return {
    title,
    coverRef,
    coverPath,
    segments,
    warnings,
    plainTextLength,
  };
}

/**
 * Generates a self-contained browser JS function (`window.__tablighXArticleEngine(cmd, arg)`)
 * implementing the React Fiber Draft.js bridge + zero-width `\u200B` anti-Markdown-import
 * paste guard and symmetric CharacterList cleanup. Contains ZERO Publish/Submit click.
 */
export function buildXArticleInjectorScript(): string {
  return `window.__tablighXArticleEngine = function tablighXArticleEngine(cmd, arg) {
  const ZW = "\\u200B";
  const composer = () => document.querySelector('[data-testid="composer"]');
  const titleBox = () => [...document.querySelectorAll("textarea")].find((t) => t.placeholder === "Add a title");
  const coverInput = () => document.querySelector('input[data-testid="fileInput"]');
  const findButton = (label, root = document) =>
    [...root.querySelectorAll("[role=button],button")].find(
      (b) => (b.getAttribute("aria-label") || b.innerText || "").trim() === label,
    );

  const draftProps = () => {
    const ed = composer();
    if (!ed) return null;
    const key = Object.keys(ed).find((k) => k.startsWith("__reactFiber"));
    if (!key) return null;
    for (let fiber = ed[key]; fiber; fiber = fiber.return) {
      const props = fiber.memoizedProps;
      if (props && props.editorState && typeof props.onChange === "function") {
        return props;
      }
    }
    return null;
  };

  const pushBlockMap = (transform, changeType = "insert-fragment") => {
    const props = draftProps();
    if (!props) return false;
    const es = props.editorState;
    const content = es.getCurrentContent();
    props.onChange(
      es.constructor.push(es, content.set("blockMap", transform(content.getBlockMap(), content)), changeType),
    );
    return true;
  };

  const newBlockKey = () => Math.random().toString(36).slice(2, 7);

  const plainChars = (blockMap, len) => {
    const src = blockMap.find((b) => b.getLength() > 0);
    if (!src) return null;
    const firstMeta = src.getCharacterList().first();
    const cleanMeta = firstMeta.set("style", firstMeta.getStyle().clear()).set("entity", null);
    let cl = src.getCharacterList().clear();
    for (let i = 0; i < len; i++) cl = cl.push(cleanMeta);
    return cl;
  };

  const selectEnd = () => {
    const props = draftProps();
    if (!props) return;
    const es = props.editorState;
    const last = es.getCurrentContent().getLastBlock();
    const sel = es.getSelection().merge({
      anchorKey: last.getKey(),
      focusKey: last.getKey(),
      anchorOffset: last.getLength(),
      focusOffset: last.getLength(),
      isBackward: false,
      hasFocus: true,
    });
    props.onChange(es.constructor.forceSelection(es, sel));
  };

  const appendEmptyBlock = () => {
    const props = draftProps();
    if (!props) return;
    const es = props.editorState;
    const content = es.getCurrentContent();
    const last = content.getLastBlock();
    if (last.getType() === "unstyled" && last.getText() === "") return;
    const key = newBlockKey();
    const emptyBlock = last.merge({
      key,
      type: "unstyled",
      text: "",
      depth: 0,
      characterList: last.getCharacterList().clear(),
      data: last.getData().clear(),
    });
    const sel = es.getSelection().merge({
      anchorKey: key,
      focusKey: key,
      anchorOffset: 0,
      focusOffset: 0,
      isBackward: false,
      hasFocus: true,
    });
    const next = es.constructor.push(es, content.set("blockMap", content.getBlockMap().set(key, emptyBlock)), "split-block");
    props.onChange(es.constructor.forceSelection(next, sel));
  };

  const dispatchPaste = (dt, delayMs = 150) =>
    new Promise((resolve) => {
      setTimeout(() => {
        const ed = composer();
        if (!ed) {
          resolve({ ok: false, error: "Composer not found during paste" });
          return;
        }
        ed.focus();
        selectEnd();
        ed.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
        resolve({ ok: true });
      }, delayMs);
    });

  const fileFromBase64 = ({ b64, name, mime }) => {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new File([bytes], name, { type: mime });
  };

  switch (cmd) {
    case "state": {
      const ed = composer();
      if (!ed) return { composer: false };
      const blocks = [...ed.querySelectorAll('[data-block="true"]')];
      return {
        composer: true,
        draftOk: !!draftProps(),
        blocks: blocks.length,
        imgs: ed.querySelectorAll("img").length,
        busy: !!document.querySelector("[role=progressbar]"),
        hasCover: !!findButton("Remove photo"),
        title: (titleBox() || {}).value || "",
        url: location.href,
      };
    }

    case "setTitle": {
      const ta = titleBox();
      if (!ta) return { ok: false, error: "X Article title textarea not found" };
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
      setter.call(ta, arg);
      ta.dispatchEvent(new Event("input", { bubbles: true }));
      return { ok: true };
    }

    case "setCover": {
      const rm = findButton("Remove photo");
      if (rm) rm.click();
      const inp = coverInput();
      if (!inp) return { ok: false, error: "Cover upload input not found" };
      const dt = new DataTransfer();
      dt.items.add(fileFromBase64(arg));
      return new Promise((resolve) => {
        setTimeout(() => {
          inp.files = dt.files;
          inp.dispatchEvent(new Event("change", { bubbles: true }));
          resolve({ ok: true });
        }, rm ? 600 : 0);
      });
    }

    case "pasteHTML": {
      const html = "<p>" + ZW + "</p>" + arg;
      const dt = new DataTransfer();
      dt.setData("text/html", html);
      const plain = html
        .replace(/<br\\s*\\/?>/g, "\\n")
        .replace(/<[^>]+>/g, "\\n")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&")
        .split("\\n")
        .filter((l) => l.trim())
        .map((l) => ZW + l)
        .join("\\n");
      dt.setData("text/plain", plain);
      return dispatchPaste(dt, 150);
    }

    case "pasteImage": {
      appendEmptyBlock();
      const dt = new DataTransfer();
      dt.items.add(fileFromBase64(arg));
      return dispatchPaste(dt, 250);
    }

    case "cleanup": {
      let stripped = 0;
      let removed = 0;
      const ok = pushBlockMap((bm) => {
        bm = bm.map((b) => {
          const text = b.getText();
          if (!text.includes(ZW)) return b;
          let cl = b.getCharacterList();
          for (let i = text.length - 1; i >= 0; i--) {
            if (text[i] === ZW) {
              cl = cl.delete(i);
              stripped++;
            }
          }
          return b.set("text", text.split(ZW).join("")).set("characterList", cl);
        });
        const lastKey = bm.last().getKey();
        return bm.filter((b, k) => {
          const drop = k !== lastKey && b.getType() === "unstyled" && b.getText().trim() === "";
          if (drop) removed++;
          return !drop;
        });
      }, "remove-range");
      return { ok, stripped, removed };
    }

    case "texts": {
      const props = draftProps();
      if (!props) return [];
      return props.editorState
        .getCurrentContent()
        .getBlocksAsArray()
        .map((b) => ({ key: b.getKey(), type: b.getType(), text: b.getText() }));
    }

    case "insertBefore": {
      const { anchorKey, text, type } = arg;
      let done = false;
      pushBlockMap((bm) => {
        const anchor = bm.get(anchorKey);
        const cl = plainChars(bm, text.length);
        if (!anchor || !cl) return bm;
        const nb = anchor.merge({
          key: newBlockKey(),
          type: type || "unstyled",
          text,
          characterList: cl,
          data: anchor.getData().clear(),
          depth: 0,
        });
        let out = bm.clear();
        bm.forEach((b, k) => {
          if (k === anchorKey) out = out.set(nb.getKey(), nb);
          out = out.set(k, b);
        });
        done = true;
        return out;
      });
      return { ok: done };
    }

    case "appendText": {
      const { text, type } = arg;
      const ok = pushBlockMap((bm) => {
        const last = bm.last();
        const cl = plainChars(bm, text.length);
        if (!cl) return bm;
        const nb = last.merge({
          key: newBlockKey(),
          type: type || "unstyled",
          text,
          characterList: cl,
          data: last.getData().clear(),
          depth: 0,
        });
        return bm.set(nb.getKey(), nb);
      });
      return { ok };
    }

    default:
      return { ok: false, error: "Unknown command: " + cmd };
  }
};`;
}

function readImagePayload(filePath: string): { b64: string; name: string; mime: string } | null {
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const ext = path.extname(filePath).toLowerCase();
  const mime = MEDIA_MIME_BY_EXT[ext] ?? "image/png";
  const buf = fs.readFileSync(filePath);
  return {
    b64: buf.toString("base64"),
    name: path.basename(filePath),
    mime,
  };
}

async function runXEngineCommand(
  client: Awaited<ReturnType<typeof connectCdpTarget>>,
  cmd: string,
  arg?: unknown,
): Promise<void> {
  const expr =
    arg === undefined
      ? `window.__tablighXArticleEngine(${JSON.stringify(cmd)})`
      : `window.__tablighXArticleEngine(${JSON.stringify(cmd)}, ${JSON.stringify(arg)})`;
  const result = await client.evaluate<{ ok?: boolean; error?: string } | null>(expr);
  if (result && typeof result === "object" && result.ok === false) {
    throw new Error(result.error || `X Article engine command '${cmd}' failed.`);
  }
}

/**
 * Stages an Obsidian Markdown note as an X Long Article draft packet + Draft.js
 * injector script, and optionally pushes the draft into `x.com/compose/articles`
 * via local Chrome CDP — ALWAYS halting at `PENDING_HUMAN_CLICK`.
 */
export async function prepareXArticleDraft(
  input: PrepareXArticleDraftInput,
): Promise<PrepareXArticleDraftResult> {
  const env = input.env ?? process.env;
  const fetchFn = input.fetchFn ?? fetch;
  const connectCdp = input.connectCdp ?? connectCdpTarget;
  const resolvedMdPath = path.resolve(input.markdownPath);

  if (!fs.existsSync(resolvedMdPath)) {
    throw new Error(`Markdown file not found: ${input.markdownPath}`);
  }

  const rawMarkdown = fs.readFileSync(resolvedMdPath, "utf8");
  const article = parseObsidianMarkdownToXArticle(rawMarkdown, {
    vaultDir: input.vaultDir,
    sourcePath: resolvedMdPath,
    episodeId: input.episodeId,
  });

  const slug = path
    .basename(resolvedMdPath, path.extname(resolvedMdPath))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "x-article";
  const baseStaging = input.stagingDir ?? env.TABLIGH_STAGING_DIR ?? "./data/staging";
  const targetDir = path.resolve(baseStaging, input.episodeId || slug, "x-article");
  fs.mkdirSync(targetDir, { recursive: true });

  const draftPath = path.join(targetDir, "x-article-draft.json");
  const injectorPath = path.join(targetDir, "x-article-injector.js");
  const injectorScript = buildXArticleInjectorScript();

  fs.writeFileSync(
    draftPath,
    JSON.stringify(
      {
        sourcePath: resolvedMdPath,
        episodeId: input.episodeId ?? null,
        humanApprovalGate: true,
        preparedAt: new Date().toISOString(),
        article,
      },
      null,
      2,
    ),
    "utf8",
  );
  fs.writeFileSync(injectorPath, injectorScript, "utf8");

  const expectedAll = article.segments.flatMap((s) => (s.type === "html" ? s.expectedTexts : []));
  let cdpConnected = false;
  let cdpFilled = false;
  let matchedBlocks = 0;
  let missingBlocks: string[] = expectedAll.map((e) => e.text);
  let detailMsg = `Staged X Long Article draft at ${draftPath}.`;

  const cdpBase = env.CHROME_CDP_URL?.trim().replace(/\/+$/, "");
  if (input.useCdp && !input.dryRun && cdpBase) {
    try {
      const versionResp = await fetchFn(`${cdpBase}/json/version`, {
        signal: AbortSignal.timeout(1500),
      });
      if (versionResp.ok) {
        cdpConnected = true;
        const tabResp = await fetchFn(
          `${cdpBase}/json/new?${encodeURIComponent("https://x.com/compose/articles")}`,
          { method: "PUT", signal: AbortSignal.timeout(2500) },
        );
        if (!tabResp.ok) {
          throw new Error(`CDP /json/new returned HTTP ${tabResp.status}`);
        }
        const tabMeta = (await tabResp.json().catch(() => ({}))) as { webSocketDebuggerUrl?: string };
        const wsUrl = tabMeta.webSocketDebuggerUrl;
        if (typeof wsUrl !== "string" || !/^wss?:\/\//i.test(wsUrl)) {
          throw new Error("CDP target did not return a valid webSocketDebuggerUrl.");
        }

        const client = await connectCdp(wsUrl);
        try {
          const composerReady = await client.waitFor(
            `!!document.querySelector('[data-testid="composer"]')`,
            input.composerWaitMs ?? 10_000,
            Math.min(250, input.composerWaitMs ?? 250),
          );
          if (!composerReady) {
            throw new Error("X Article composer did not become ready (verify X login state).");
          }

          await client.evaluate(injectorScript);
          await runXEngineCommand(client, "setTitle", article.title);

          if (article.coverPath) {
            const coverPayload = readImagePayload(article.coverPath);
            if (coverPayload) {
              await runXEngineCommand(client, "setCover", coverPayload);
            }
          }

          for (const segment of article.segments) {
            if (segment.type === "html") {
              await runXEngineCommand(client, "pasteHTML", segment.html);
            } else if (segment.type === "image" && segment.resolvedPath) {
              const payload = readImagePayload(segment.resolvedPath);
              if (payload) {
                await runXEngineCommand(client, "pasteImage", payload);
                await client.waitFor(
                  `!(window.__tablighXArticleEngine("state") || {}).busy`,
                  15_000,
                  300,
                );
              }
            }
          }

          await runXEngineCommand(client, "cleanup");
          const actualBlocks = await client.evaluate<Array<{ text?: string }>>(
            `window.__tablighXArticleEngine("texts")`,
          );

          const actualTexts = new Set(
            (Array.isArray(actualBlocks) ? actualBlocks : [])
              .map((b) => (b.text || "").trim())
              .filter(Boolean),
          );

          missingBlocks = [];
          matchedBlocks = 0;
          for (const exp of expectedAll) {
            const norm = exp.text.trim();
            if (!norm) continue;
            if (actualTexts.has(norm) || [...actualTexts].some((a) => a.includes(norm.slice(0, 28)))) {
              matchedBlocks += 1;
            } else {
              missingBlocks.push(norm);
            }
          }

          cdpFilled = expectedAll.length === 0 || matchedBlocks > 0;
          detailMsg = cdpFilled
            ? `Filled X Long Article draft via CDP (${matchedBlocks}/${expectedAll.length} blocks verified). Waiting for human Publish click.`
            : `CDP draft fill completed with 0/${expectedAll.length} verified blocks; review staged draft manually.`;
        } finally {
          client.close();
        }
      }
    } catch (err) {
      detailMsg = `Staged X Long Article draft locally; CDP draft fill skipped (${err instanceof Error ? err.message : String(err)}).`;
    }
  } else if (input.useCdp && input.dryRun) {
    detailMsg = `[dry-run] Staged X Long Article draft (${article.segments.length} segments) and Draft.js injector without opening Chrome CDP.`;
  }

  return {
    outcome: "PENDING_HUMAN_CLICK",
    article,
    draftPath,
    injectorPath,
    cdpConnected,
    cdpFilled,
    matchedBlocks,
    missingBlocks,
    message: detailMsg,
  };
}
