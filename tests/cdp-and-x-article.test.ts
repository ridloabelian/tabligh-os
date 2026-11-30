import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildXArticleInjectorScript,
  parseObsidianMarkdownToXArticle,
  prepareXArticleDraft,
} from "../src/core/x-article.js";
import { TablighDatabase } from "../src/db/database.js";
import { createApp } from "../src/server/app.js";
import { CdpClient, connectCdpTarget, type CdpSocketLike } from "../src/transports/cdp-client.js";
import { stageCdpDraft } from "../src/transports/cdp-draft.js";

function createMockCdpSocket(
  handler: (method: string, params: Record<string, unknown>) => unknown,
): { socket: CdpSocketLike; calls: Array<{ method: string; params: Record<string, unknown> }>; closed: () => boolean } {
  const listeners = new Map<string, Array<(ev: unknown) => void>>();
  const calls: Array<{ method: string; params: Record<string, unknown> }> = [];
  let isClosed = false;

  const socket: CdpSocketLike = {
    readyState: 1,
    addEventListener(type, listener) {
      const list = listeners.get(type) ?? [];
      list.push(listener);
      listeners.set(type, list);
    },
    send(raw) {
      const req = JSON.parse(raw) as { id: number; method: string; params?: Record<string, unknown> };
      const params = req.params ?? {};
      calls.push({ method: req.method, params });
      try {
        const result = handler(req.method, params);
        queueMicrotask(() => {
          for (const fn of listeners.get("message") ?? []) {
            fn({ data: JSON.stringify({ id: req.id, result }) });
          }
        });
      } catch (err) {
        queueMicrotask(() => {
          for (const fn of listeners.get("message") ?? []) {
            fn({
              data: JSON.stringify({
                id: req.id,
                error: { message: err instanceof Error ? err.message : String(err) },
              }),
            });
          }
        });
      }
    },
    close() {
      isClosed = true;
    },
  };

  return { socket, calls, closed: () => isClosed };
}

describe("WebSocket CDP Draft-Filler & Obsidian-to-X-Article Bridge", () => {
  it("executes CdpClient RPCs, DOM.setFileInputFiles, and typeLines over CdpSocketLike", async () => {
    const { socket, calls, closed } = createMockCdpSocket((method, params) => {
      if (method === "Runtime.evaluate") {
        const expr = String(params.expression ?? "");
        if (params.returnByValue === false) {
          return { result: { objectId: "obj-file-1" } };
        }
        if (expr.includes("innerText")) {
          return { result: { value: "Line one\nLine two" } };
        }
        return { result: { value: true } };
      }
      return {};
    });

    const client = new CdpClient(socket);
    await client.setFileInputFiles("document.querySelector('input[type=file]')", ["/tmp/video.mp4"]);
    await client.typeLines("Line one\nLine two");
    const readBack = await client.readBackText("document.querySelector('[contenteditable]')");
    client.close();

    expect(closed()).toBe(true);
    expect(readBack).toBe("Line one\nLine two");
    expect(calls.some((c) => c.method === "DOM.setFileInputFiles" && (c.params.files as string[])[0] === "/tmp/video.mp4")).toBe(true);
    expect(calls.filter((c) => c.method === "Input.insertText").map((c) => c.params.text)).toEqual([
      "Line one",
      "Line two",
    ]);
    const enterKeyCall = calls.find((c) => c.method === "Input.dispatchKeyEvent" && c.params.key === "Enter");
    expect(enterKeyCall).toBeDefined();
    expect(enterKeyCall?.params.code).toBe("Enter");
    expect(enterKeyCall?.params.windowsVirtualKeyCode).toBe(13);

    // Handshake with socket using on* properties (no addEventListener) preserves CdpClient onerror/onclose
    const propSocket: CdpSocketLike = {
      readyState: 0,
      send: () => undefined,
      close: () => undefined,
    };
    const handshakeClientPromise = connectCdpTarget("ws://127.0.0.1:9222/mock", {
      createSocket: () => {
        queueMicrotask(() => {
          propSocket.readyState = 1;
          propSocket.onopen?.({});
        });
        return propSocket;
      },
    });
    const handshakeClient = await handshakeClientPromise;
    expect(typeof propSocket.onerror).toBe("function");
    expect(typeof propSocket.onclose).toBe("function");
    handshakeClient.close();
  });

  it("uploads local media + fills caption + verifies read-back via CDP while halting at PENDING_HUMAN_CLICK", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "tabligh-cdp-ws-"));
    const fakeVideo = path.join(tmpDir, "clip.mp4");
    fs.writeFileSync(fakeVideo, Buffer.from("00000014667479706d703432", "hex"));

    const { socket, calls, closed } = createMockCdpSocket((method, params) => {
      if (method === "Runtime.evaluate") {
        const expr = String(params.expression ?? "");
        if (params.returnByValue === false) {
          return { result: { objectId: "obj-tiktok-file" } };
        }
        if (expr.includes("innerText")) {
          return { result: { value: "Native TikTok hook line\nSecond line" } };
        }
        return { result: { value: true } };
      }
      return {};
    });

    const mockFetch: typeof fetch = async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/json/version")) {
        return new Response(JSON.stringify({ Browser: "Chrome/134.0" }), { status: 200 });
      }
      if (url.includes("/json/new?")) {
        return new Response(
          JSON.stringify({ id: "tab-1", webSocketDebuggerUrl: "ws://127.0.0.1:9222/devtools/page/tab-1" }),
          { status: 200 },
        );
      }
      return new Response("Not found", { status: 404 });
    };

    try {
      const res = await stageCdpDraft({
        episodeId: "ep-tiktok-ws",
        target: {
          platform: "tiktok",
          format: "video",
          body: "Native TikTok hook line\nSecond line",
          tags: ["tablighos"],
          media: [{ path: fakeVideo, type: "video" }],
        },
        stagingDir: tmpDir,
        env: { CHROME_CDP_URL: "http://127.0.0.1:9222" },
        fetchFn: mockFetch,
        connectCdp: async () => new CdpClient(socket),
      });

      expect(res.outcome).toBe("PENDING_HUMAN_CLICK");
      expect(res.cdpConnected).toBe(true);
      expect(res.cdpFilled).toBe(true);
      expect(res.cdpVerified).toBe(true);
      expect(closed()).toBe(true);
      expect(calls.some((c) => c.method === "DOM.setFileInputFiles")).toBe(true);
      expect(calls.some((c) => c.method === "Input.insertText")).toBe(true);

      // Invariant: no publish button click was ever dispatched via Runtime.evaluate
      const evalScripts = calls
        .filter((c) => c.method === "Runtime.evaluate")
        .map((c) => String(c.params.expression ?? ""));
      expect(evalScripts.some((s) => /publish|submit/i.test(s))).toBe(false);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("parses Obsidian Markdown (wikilinks, image embeds, UTMs) and builds safe Draft.js injector", () => {
    const tmpVault = fs.mkdtempSync(path.join(os.tmpdir(), "tabligh-vault-"));
    const assetsDir = path.join(tmpVault, "assets");
    fs.mkdirSync(assetsDir, { recursive: true });
    const coverImg = path.join(assetsDir, "cover-hero.png");
    const diagramImg = path.join(assetsDir, "arch-diagram.png");
    fs.writeFileSync(coverImg, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    fs.writeFileSync(diagramImg, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

    const md = `---
title: Arsitektur Distribusi Hibrida
cover: cover-hero.png
---

## 1. Mengapa Distribusi Kalah Pentingnya Tanpa Atribusi

Baca juga [[concepts/edge-funnel|Edge Funnel]] di [ridlo.id](https://ridlo.id/posts/uji).

![[arch-diagram.png]]

> [!NOTE] Prinsip Inti: Human Approval Gate wajib aktif.

- Item satu dengan **bold** dan ==highlight==
- Kunjungi https://saif.co.id.
- Idempoten https://ridlo.id/posts/uji?utm_source=x&utm_medium=social&utm_campaign=ep-obs-x&ef_ep=ep-obs-x serta [uji](https://ridlo.id/posts/uji?a=1&b=2) dan https://example.com/_foo_/.

![[/etc/passwd]]

![[../../outside-secret.png]]
`;

    try {
      const parsed = parseObsidianMarkdownToXArticle(md, {
        vaultDir: tmpVault,
        episodeId: "ep-obs-x",
      });

      expect(parsed.title).toBe("Arsitektur Distribusi Hibrida");
      expect(parsed.coverPath).toBe(coverImg);
      expect(parsed.warnings.some((w) => w.includes("/etc/passwd"))).toBe(true);
      expect(parsed.segments).toHaveLength(5);

      const seg0 = parsed.segments[0]!;
      expect(seg0.type).toBe("html");
      if (seg0.type === "html") {
        expect(seg0.html).toContain("<h2>1. Mengapa Distribusi Kalah Pentingnya Tanpa Atribusi</h2>");
        expect(seg0.html).toContain("Edge Funnel");
        expect(seg0.html).not.toContain("[[");
        expect(seg0.html).toContain("utm_source=x");
        expect(seg0.html).toContain("ef_ep=ep-obs-x");
      }

      const seg1 = parsed.segments[1]!;
      expect(seg1.type).toBe("image");
      if (seg1.type === "image") {
        expect(seg1.resolvedPath).toBe(diagramImg);
      }

      const seg2 = parsed.segments[2]!;
      expect(seg2.type).toBe("html");
      if (seg2.type === "html") {
        expect(seg2.html).toContain("<blockquote>Prinsip Inti: Human Approval Gate wajib aktif.</blockquote>");
        expect(seg2.html).toContain("<strong>highlight</strong>");
        expect(seg2.html).toContain("https://saif.co.id/?utm_source=x");
        expect(seg2.html).not.toContain("&amp%3B");
        expect(seg2.html).toContain("a=1&amp;b=2&amp;utm_source=x");
        expect(seg2.html).toContain("https://example.com/_foo_/");
        expect(seg2.html).not.toContain("<em>foo</em>");
        const idempHrefMatch = seg2.html.match(/href="([^"]+ef_ep=ep-obs-x[^"]*)"/);
        expect(idempHrefMatch?.[1]?.match(/ef_ep=/g)).toHaveLength(1);
      }

      // Path traversal & absolute path embeds must not resolve
      const seg3 = parsed.segments[3]!;
      const seg4 = parsed.segments[4]!;
      if (seg3.type === "image") expect(seg3.resolvedPath).toBeNull();
      if (seg4.type === "image") expect(seg4.resolvedPath).toBeNull();

      const injector = buildXArticleInjectorScript();
      expect(injector).toContain("__reactFiber");
      expect(injector).toContain("\\u200B");
      expect(injector).toContain("ClipboardEvent");
      expect(injector).not.toMatch(/clickPublish|publishArticle/i);
    } finally {
      fs.rmSync(tmpVault, { recursive: true, force: true });
    }
  });

  it("stages and CDP-fills X Long Article draft and exposes /api/x-article/parse", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "tabligh-xart-"));
    const mdPath = path.join(tmpDir, "essay.md");
    fs.writeFileSync(
      mdPath,
      "# Judul X Article\n\nParagraf pembuka dengan https://ridlo.id.\n\n- Poin pertama\n",
      "utf8",
    );

    const dryRes = await prepareXArticleDraft({
      markdownPath: mdPath,
      episodeId: "ep-xart-dry",
      stagingDir: tmpDir,
      useCdp: true,
      dryRun: true,
    });
    expect(dryRes.outcome).toBe("PENDING_HUMAN_CLICK");
    expect(fs.existsSync(dryRes.draftPath)).toBe(true);
    expect(fs.existsSync(dryRes.injectorPath)).toBe(true);
    expect(dryRes.cdpConnected).toBe(false);

    const engineCommands: string[] = [];
    const { socket } = createMockCdpSocket((method, params) => {
      if (method === "Runtime.evaluate") {
        const expr = String(params.expression ?? "");
        const match = expr.match(/__tablighXArticleEngine\("([^"]+)"/);
        if (match?.[1]) {
          engineCommands.push(match[1]);
        }
        if (expr.includes('"texts"')) {
          return {
            result: {
              value: [
                { key: "b1", type: "unstyled", text: "Paragraf pembuka dengan https://ridlo.id/?utm_source=x&utm_medium=social&utm_campaign=ep-xart-cdp&ef_ep=ep-xart-cdp." },
                { key: "b2", type: "unordered-list-item", text: "Poin pertama" },
              ],
            },
          };
        }
        return { result: { value: true } };
      }
      return {};
    });

    const mockFetch: typeof fetch = async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/json/version")) {
        return new Response(JSON.stringify({ Browser: "Chrome/134.0" }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ webSocketDebuggerUrl: "ws://127.0.0.1:9222/devtools/page/x1" }),
        { status: 200 },
      );
    };

    const liveRes = await prepareXArticleDraft({
      markdownPath: mdPath,
      episodeId: "ep-xart-cdp",
      stagingDir: tmpDir,
      useCdp: true,
      dryRun: false,
      env: { CHROME_CDP_URL: "http://127.0.0.1:9222" },
      fetchFn: mockFetch,
      connectCdp: async () => new CdpClient(socket),
    });

    expect(liveRes.outcome).toBe("PENDING_HUMAN_CLICK");
    expect(liveRes.cdpConnected).toBe(true);
    expect(liveRes.cdpFilled).toBe(true);
    expect(liveRes.matchedBlocks).toBe(2);
    expect(liveRes.missingBlocks).toHaveLength(0);
    expect(engineCommands).toEqual(["setTitle", "pasteHTML", "cleanup", "texts"]);

    // Missing composer (waitFor returns false) must fail safely with cdpFilled: false
    const { socket: loggedOutSocket } = createMockCdpSocket(() => ({ result: { value: false } }));
    const failedComposerRes = await prepareXArticleDraft({
      markdownPath: mdPath,
      episodeId: "ep-xart-fail",
      stagingDir: tmpDir,
      useCdp: true,
      dryRun: false,
      composerWaitMs: 60,
      env: { CHROME_CDP_URL: "http://127.0.0.1:9222" },
      fetchFn: mockFetch,
      connectCdp: async () => new CdpClient(loggedOutSocket),
    });
    expect(failedComposerRes.outcome).toBe("PENDING_HUMAN_CLICK");
    expect(failedComposerRes.cdpFilled).toBe(false);

    const db = new TablighDatabase(":memory:");
    const app = createApp({ db, demoMode: true, port: 8791 });
    try {
      const nullRes = await app.request("/api/x-article/parse", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "null",
      });
      expect(nullRes.status).toBe(400);

      const vaultForbiddenRes = await app.request("/api/x-article/parse", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ markdown: "# Test\n\nBody", vaultDir: "/" }),
      });
      expect(vaultForbiddenRes.status).toBe(403);

      const res = await app.request("/api/x-article/parse", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          markdown: "# API Parse Test\n\nBody link https://ridlo.id",
          episodeId: "ep-api-x",
        }),
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as { article: { title: string; segments: Array<{ html?: string }> } };
      expect(data.article.title).toBe("API Parse Test");
      expect(data.article.segments[0]?.html).toContain("ef_ep=ep-api-x");
    } finally {
      db.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
