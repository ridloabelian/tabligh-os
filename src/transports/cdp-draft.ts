import fs from "node:fs";
import path from "node:path";
import { PLATFORM_STUDIO_URLS, type PlatformId, type PlatformTarget } from "../types.js";
import { connectCdpTarget } from "./cdp-client.js";

export interface CdpDraftInput {
  episodeId: string;
  target: PlatformTarget;
  stagingDir?: string;
  dryRun?: boolean;
  env?: NodeJS.ProcessEnv;
  fetchFn?: typeof fetch;
  connectCdp?: typeof connectCdpTarget;
}

export interface CdpDraftResult {
  outcome: "PENDING_HUMAN_CLICK";
  stagingPath: string;
  studioUrl: string;
  cdpConnected: boolean;
  cdpFilled: boolean;
  cdpVerified: boolean;
  cdpSteps: string[];
  cdpMessage: string;
  message: string;
}

interface CdpPlatformSelectorSpec {
  fileInputExpr: string;
  captionExpr: string;
}

const CDP_SELECTOR_SPECS: Partial<Record<PlatformId, CdpPlatformSelectorSpec>> = {
  tiktok: {
    fileInputExpr: `document.querySelector('input[type="file"]')`,
    captionExpr: `document.querySelector('[contenteditable="true"]')`,
  },
  instagram: {
    fileInputExpr: `document.querySelector('input[type="file"]')`,
    captionExpr: `document.querySelector('textarea[aria-label], div[role="textbox"][contenteditable="true"]')`,
  },
  x: {
    fileInputExpr: `document.querySelector('input[data-testid="fileInput"]')`,
    captionExpr: `document.querySelector('[data-testid="tweetTextarea_0"]')`,
  },
  facebook: {
    fileInputExpr: `document.querySelector('input[type="file"]')`,
    captionExpr: `document.querySelector('[role="textbox"][contenteditable="true"], textarea')`,
  },
};

const DEFAULT_SELECTOR_SPEC: CdpPlatformSelectorSpec = {
  fileInputExpr: `document.querySelector('input[type="file"]')`,
  captionExpr: `document.querySelector('[contenteditable="true"], textarea')`,
};

function buildCopyableCaption(target: PlatformTarget): string {
  const tagsLine =
    target.tags && target.tags.length > 0
      ? `\n\n${target.tags.map((t) => (t.startsWith("#") ? t : `#${t}`)).join(" ")}`
      : "";
  const ctaLine =
    target.ctaUrl && !target.body.includes(target.ctaUrl)
      ? `\n\n${target.ctaUrl}`
      : "";
  return `${target.body.trim()}${ctaLine}${tagsLine}\n`;
}

function firstVerificationNeedle(caption: string): string {
  const firstLine = caption
    .split("\n")
    .map((l) => l.trim())
    .find(Boolean);
  return firstLine ? firstLine.slice(0, 32) : "";
}

/**
 * Stages a human-ready asset + caption packet for high-risk anti-bot platforms
 * (TikTok Web / Instagram w/ trending audio), optionally connects to an already-logged-in
 * Chrome CDP endpoint (`CHROME_CDP_URL`) to upload media + type caption + verify read-back
 * without ever storing credentials, and ALWAYS halts at `PENDING_HUMAN_CLICK`
 * (Physical Approval Gate — never clicks Publish/Post/Submit).
 */
export async function stageCdpDraft(input: CdpDraftInput): Promise<CdpDraftResult> {
  const { episodeId, target } = input;
  const env = input.env ?? process.env;
  const fetchFn = input.fetchFn ?? fetch;
  const connectCdp = input.connectCdp ?? connectCdpTarget;
  const baseStaging = input.stagingDir ?? env.TABLIGH_STAGING_DIR ?? "./data/staging";
  const episodeStagingDir = path.resolve(baseStaging, episodeId, `${target.platform}-${target.format}`);

  fs.mkdirSync(episodeStagingDir, { recursive: true });

  const captionPath = path.join(episodeStagingDir, "caption.txt");
  const packetPath = path.join(episodeStagingDir, "draft-packet.json");
  const studioUrl = PLATFORM_STUDIO_URLS[target.platform];
  const caption = buildCopyableCaption(target);

  fs.writeFileSync(captionPath, caption, "utf8");
  fs.writeFileSync(
    packetPath,
    JSON.stringify(
      {
        episodeId,
        platform: target.platform,
        format: target.format,
        studioUrl,
        useTrendingAudio: Boolean(target.useTrendingAudio),
        scheduledAt: target.scheduledAt ?? null,
        ctaUrl: target.ctaUrl ?? null,
        tags: target.tags ?? [],
        media: target.media ?? [],
        humanApprovalGate: true,
        stagedAt: new Date().toISOString(),
      },
      null,
      2,
    ),
    "utf8",
  );

  let cdpConnected = false;
  let cdpFilled = false;
  let cdpVerified = false;
  const cdpSteps: string[] = ["staged_local_packet"];
  let cdpMessage = "CDP endpoint not configured; staged in Human Approval Queue.";

  const cdpBase = env.CHROME_CDP_URL?.trim().replace(/\/+$/, "");
  if (cdpBase && !input.dryRun) {
    try {
      const versionResp = await fetchFn(`${cdpBase}/json/version`, {
        signal: AbortSignal.timeout(1500),
      });
      if (versionResp.ok) {
        cdpConnected = true;
        cdpSteps.push("cdp_version_ok");
        const tabResp = await fetchFn(`${cdpBase}/json/new?${encodeURIComponent(studioUrl)}`, {
          method: "PUT",
          signal: AbortSignal.timeout(2000),
        }).catch(() => undefined);
        if (tabResp?.ok) {
          cdpSteps.push("opened_studio_tab");
        }

        const tabMeta = tabResp && tabResp.ok
          ? ((await tabResp.json().catch(() => ({}))) as { webSocketDebuggerUrl?: string })
          : {};

        const wsUrl = tabMeta.webSocketDebuggerUrl;
        if (typeof wsUrl === "string" && /^wss?:\/\//i.test(wsUrl)) {
          const spec = CDP_SELECTOR_SPECS[target.platform] ?? DEFAULT_SELECTOR_SPEC;
          const client = await connectCdp(wsUrl);
          try {
            cdpSteps.push("cdp_ws_connected");
            await client.waitFor(`!!(${spec.captionExpr}) || !!(${spec.fileInputExpr})`, 8000, 250);

            const localMediaFiles = (target.media ?? [])
              .map((m) => path.resolve(m.path))
              .filter((p) => fs.existsSync(p));
            if (localMediaFiles.length > 0) {
              const hasFileInput = await client.evaluate<boolean>(`!!(${spec.fileInputExpr})`);
              if (hasFileInput) {
                await client.setFileInputFiles(spec.fileInputExpr, localMediaFiles);
                cdpSteps.push(`uploaded_${localMediaFiles.length}_media_files`);
                await client.waitFor(`!!(${spec.captionExpr})`, 5000, 250);
              }
            }

            const focused = await client.evaluate<boolean>(
              `(() => {
                const el = ${spec.captionExpr};
                if (!el) return false;
                el.focus();
                return true;
              })()`,
            );
            if (focused) {
              await client.typeLines(caption.trim());
              cdpFilled = true;
              cdpSteps.push("filled_caption");

              const needle = firstVerificationNeedle(caption);
              const readBack = await client.readBackText(spec.captionExpr);
              if (!needle || readBack.includes(needle)) {
                cdpVerified = true;
                cdpSteps.push("verified_readback");
              }
            }

            // Physical Approval Gate invariant: NEVER click Publish/Post/Submit here.
            cdpMessage = cdpFilled
              ? `Connected to Chrome CDP (${cdpBase}), filled draft${cdpVerified ? " (read-back verified)" : ""}, halted before Publish.`
              : `Connected to Chrome CDP (${cdpBase}) and opened studio upload tab.`;
          } catch (wsErr) {
            cdpSteps.push("cdp_ws_fallback");
            cdpMessage = `Connected to Chrome CDP (${cdpBase}) and opened studio tab; draft autofill fell back to manual copy (${wsErr instanceof Error ? wsErr.message : String(wsErr)}).`;
          } finally {
            client.close();
          }
        } else {
          cdpMessage = `Connected to local Chrome CDP (${cdpBase}) and opened studio upload tab.`;
        }
      } else {
        cdpMessage = `Chrome CDP probe returned HTTP ${versionResp.status}; staged locally for manual click.`;
      }
    } catch {
      cdpMessage = `Chrome CDP (${cdpBase}) unreachable; staged locally in Human Approval Queue.`;
    }
  } else if (cdpBase && input.dryRun) {
    cdpMessage = `[dry-run] Skipped live CDP probe (${cdpBase}); staged packet for Human Approval Queue.`;
  }

  return {
    outcome: "PENDING_HUMAN_CLICK",
    stagingPath: packetPath,
    studioUrl,
    cdpConnected,
    cdpFilled,
    cdpVerified,
    cdpSteps,
    cdpMessage,
    message: `Staged draft packet at ${packetPath}. ${cdpMessage} Waiting for human Publish click.`,
  };
}
