#!/usr/bin/env node
/**
 * Deterministic LinkedIn Cover Banner renderer (1584x396 PNG).
 *
 * Uses locally installed Playwright Core / Chromium Headless Shell and system fonts
 * (zero external network fetches) while enforcing LinkedIn Desktop + Mobile
 * bottom-left avatar safe zones.
 */

import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const DEFAULT_OUT_PATH = path.join(
  REPO_ROOT,
  "channels",
  "linkedin",
  "assets",
  "linkedin-banner-1584x396.png",
);

const BANNER_WIDTH = 1584;
const BANNER_HEIGHT = 396;

async function loadPlaywright() {
  const explicitEntry = process.env.PLAYWRIGHT_ENTRY?.trim();
  if (explicitEntry) {
    const target = explicitEntry.startsWith("file://")
      ? explicitEntry
      : path.isAbsolute(explicitEntry) || explicitEntry.includes(path.sep)
        ? pathToFileURL(path.resolve(explicitEntry)).href
        : explicitEntry;
    return import(target);
  }

  for (const pkg of ["playwright", "playwright-core"]) {
    try {
      const resolved = require.resolve(pkg);
      return await import(pathToFileURL(resolved).href);
    } catch {
      // Try next resolution strategy
    }
  }

  const linksDir = path.join(os.homedir(), ".cache", "ms-playwright", ".links");
  if (fs.existsSync(linksDir)) {
    const linkFiles = fs.readdirSync(linksDir).sort();
    for (const file of linkFiles) {
      const linkedPkgDir = fs.readFileSync(path.join(linksDir, file), "utf8").trim();
      for (const entryName of ["index.mjs", "index.js"]) {
        const candidate = path.join(linkedPkgDir, entryName);
        if (fs.existsSync(candidate)) {
          return import(pathToFileURL(candidate).href);
        }
      }
    }
  }

  throw new Error(
    "Playwright module not found. Set PLAYWRIGHT_ENTRY=/path/to/playwright-core/index.mjs or install playwright.",
  );
}

function resolveChromiumExecutable(chromium) {
  const explicitBin = process.env.CHROMIUM_EXECUTABLE_PATH?.trim();
  if (explicitBin) {
    return explicitBin;
  }

  try {
    const defaultPath = chromium.executablePath();
    if (defaultPath && fs.existsSync(defaultPath)) {
      return defaultPath;
    }
  } catch {
    // Fallback to browser cache discovery below
  }

  const cacheRoot =
    process.env.PLAYWRIGHT_BROWSERS_PATH?.trim() ||
    path.join(os.homedir(), ".cache", "ms-playwright");
  if (fs.existsSync(cacheRoot)) {
    const entries = fs
      .readdirSync(cacheRoot, { withFileTypes: true })
      .sort((a, b) => b.name.localeCompare(a.name));
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (entry.name.startsWith("chromium_headless_shell-")) {
        for (const sub of [
          "chrome-headless-shell-linux64/chrome-headless-shell",
          "chrome-headless-shell-mac-arm64/chrome-headless-shell",
          "chrome-headless-shell-mac-x64/chrome-headless-shell",
        ]) {
          const candidate = path.join(cacheRoot, entry.name, sub);
          if (fs.existsSync(candidate)) return candidate;
        }
      }
      if (entry.name.startsWith("chromium-")) {
        for (const sub of ["chrome-linux/chrome", "chrome-linux64/chrome"]) {
          const candidate = path.join(cacheRoot, entry.name, sub);
          if (fs.existsSync(candidate)) return candidate;
        }
      }
    }
  }

  return undefined;
}

function parseArgs(argv) {
  let outPath = DEFAULT_OUT_PATH;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--out" && argv[i + 1]) {
      outPath = path.resolve(argv[i + 1]);
      i += 1;
    }
  }
  return { outPath };
}

function buildBannerHtml() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
  html, body {
    width: ${BANNER_WIDTH}px;
    height: ${BANNER_HEIGHT}px;
    overflow: hidden;
    background: #070B12;
    color: #F8FAFC;
    font-family: "IBM Plex Sans", "Plus Jakarta Sans", "DejaVu Sans", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .canvas {
    position: relative;
    width: ${BANNER_WIDTH}px;
    height: ${BANNER_HEIGHT}px;
    background:
      radial-gradient(640px 360px at 88% 12%, rgba(16, 185, 129, 0.16), transparent 65%),
      radial-gradient(560px 340px at 66% 96%, rgba(245, 158, 11, 0.13), transparent 65%),
      radial-gradient(480px 320px at 14% 72%, rgba(16, 185, 129, 0.08), transparent 70%),
      linear-gradient(125deg, #070B12 0%, #0D1524 52%, #0B131E 100%);
    overflow: hidden;
  }
  .grid-overlay {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(148, 163, 184, 0.055) 1px, transparent 1px),
      linear-gradient(90deg, rgba(148, 163, 184, 0.055) 1px, transparent 1px);
    background-size: 36px 36px;
    mask-image: linear-gradient(90deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.85) 35%, rgba(0,0,0,0.95) 100%);
  }
  .top-rule {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, rgba(16, 185, 129, 0.25) 0%, #10B981 36%, #F59E0B 78%, rgba(245, 158, 11, 0.25) 100%);
  }
  /* Decorative geometric rings exclusively in left avatar safe zone */
  .safe-zone-rings {
    position: absolute;
    left: -40px;
    bottom: -70px;
    width: 440px;
    height: 360px;
    pointer-events: none;
    opacity: 0.42;
  }
  .top-left-badge {
    position: absolute;
    left: 44px;
    top: 34px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 7px 13px;
    border-radius: 6px;
    background: rgba(15, 23, 42, 0.72);
    border: 1px solid rgba(148, 163, 184, 0.22);
    font-family: "JetBrains Mono", "DejaVu Sans Mono", monospace;
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.08em;
    color: #CBD5E1;
    white-space: nowrap;
  }
  .top-left-dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: #10B981;
    box-shadow: 0 0 8px rgba(16, 185, 129, 0.85);
    flex-shrink: 0;
  }
  .main-panel {
    position: absolute;
    left: 454px;
    top: 36px;
    right: 48px;
    bottom: 28px;
    display: flex;
    flex-direction: column;
  }
  .philosophy-strip {
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: "JetBrains Mono", "DejaVu Sans Mono", monospace;
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #34D399;
    margin-bottom: 10px;
  }
  .philosophy-line {
    width: 26px;
    height: 2px;
    background: #10B981;
    border-radius: 2px;
  }
  .headline {
    font-family: "Plus Jakarta Sans", "IBM Plex Sans", sans-serif;
    font-size: 35px;
    font-weight: 800;
    line-height: 1.16;
    letter-spacing: -0.02em;
    color: #F8FAFC;
    white-space: nowrap;
  }
  .headline .accent-x {
    color: #F59E0B;
    padding: 0 4px;
  }
  .pillars-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    margin-top: 24px;
  }
  .card {
    position: relative;
    border-radius: 12px;
    padding: 18px 22px;
    background: rgba(15, 23, 42, 0.74);
    backdrop-filter: blur(8px);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .card-emerald {
    border: 1px solid rgba(16, 185, 129, 0.42);
    box-shadow: inset 0 1px 0 rgba(52, 211, 153, 0.16), 0 12px 28px rgba(2, 6, 23, 0.35);
  }
  .card-gold {
    border: 1px solid rgba(245, 158, 11, 0.42);
    box-shadow: inset 0 1px 0 rgba(251, 191, 36, 0.16), 0 12px 28px rgba(2, 6, 23, 0.35);
  }
  .card-eyebrow {
    font-family: "JetBrains Mono", "DejaVu Sans Mono", monospace;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .card-emerald .card-eyebrow {
    color: #34D399;
  }
  .card-gold .card-eyebrow {
    color: #FBBF24;
  }
  .card-title {
    font-family: "Plus Jakarta Sans", "IBM Plex Sans", sans-serif;
    font-size: 20px;
    font-weight: 700;
    line-height: 1.2;
    color: #F8FAFC;
    letter-spacing: -0.01em;
  }
  .card-desc {
    font-family: "IBM Plex Sans", sans-serif;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.45;
    color: #CBD5E1;
  }
  .card-desc strong {
    color: #F8FAFC;
    font-weight: 600;
  }
  .domain-bar {
    margin-top: auto;
    padding-top: 12px;
    border-top: 1px solid rgba(148, 163, 184, 0.16);
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: "JetBrains Mono", "DejaVu Sans Mono", monospace;
    font-size: 12px;
    color: #94A3B8;
  }
  .domain-list {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .domain-item {
    color: #E2E8F0;
    font-weight: 600;
  }
  .sep-emerald {
    color: #10B981;
  }
  .sep-gold {
    color: #F59E0B;
  }
  .meta-right {
    display: flex;
    align-items: center;
    gap: 10px;
    color: #94A3B8;
    font-size: 11.5px;
  }
  .meta-right strong {
    color: #CBD5E1;
    font-weight: 600;
  }
</style>
</head>
<body>
  <div class="canvas" id="banner-canvas">
    <div class="grid-overlay"></div>
    <div class="top-rule"></div>

    <svg class="safe-zone-rings" viewBox="0 0 440 360" fill="none" aria-hidden="true">
      <circle cx="195" cy="240" r="105" stroke="rgba(16,185,129,0.28)" stroke-width="1.2" stroke-dasharray="4 6" />
      <circle cx="195" cy="240" r="158" stroke="rgba(148,163,184,0.18)" stroke-width="1" />
      <circle cx="195" cy="240" r="210" stroke="rgba(245,158,11,0.16)" stroke-width="1" stroke-dasharray="6 8" />
    </svg>

    <div class="top-left-badge" data-safe-check="top-left">
      <span class="top-left-dot"></span>
      <span>BANDUNG, ID · S.T. · M.Si. · CWC · CTA</span>
    </div>

    <main class="main-panel" data-safe-check="main">
      <div class="philosophy-strip" data-safe-check="main">
        <span class="philosophy-line"></span>
        <span>Good Intentions Require Scalable, Audited Systems</span>
      </div>

      <h1 class="headline" data-safe-check="main">
        AI-Native B2B Systems <span class="accent-x">×</span> Productive Waqf Governance
      </h1>

      <section class="pillars-grid" aria-label="Operating Pillars">
        <article class="card card-emerald" data-safe-check="main">
          <div class="card-eyebrow">Commercial B2B · PT SAIF Digital Teknologi</div>
          <div class="card-title">SAIF Agency OS × Waflare</div>
          <p class="card-desc">
            Branded AI Assistants · <strong>28-Tool WhatsApp OS</strong><br />
            Rust Fleet Control · 2s Snapshot &amp; Auto-Rollback
          </p>
        </article>

        <article class="card card-gold" data-safe-check="main">
          <div class="card-eyebrow">Institutional Waqf · Amal Produktif × ANI</div>
          <div class="card-title">Nazhir BWI 3.3.00386 · Innovation ANI</div>
          <p class="card-desc">
            <strong>Audited SROI 1:4,11</strong> · KAP WTP 2022–2025<br />
            Odoo PSAK 412/112 · 10 LSP BWI Schemes
          </p>
        </article>
      </section>

      <footer class="domain-bar" data-safe-check="main">
        <div class="domain-list">
          <span class="domain-item">saif.co.id</span>
          <span class="sep-emerald">•</span>
          <span class="domain-item">ridlo.id</span>
          <span class="sep-gold">•</span>
          <span class="domain-item">amalproduktif.or.id</span>
          <span class="sep-emerald">•</span>
          <span class="domain-item">quran.uno</span>
        </div>
        <div class="meta-right">
          <span>HF: <strong>@ridloabelian</strong> (28 artifacts)</span>
          <span class="sep-gold">·</span>
          <span>ORCID: <strong>0009-0004-6302-5608</strong></span>
        </div>
      </footer>
    </main>
  </div>
</body>
</html>`;
}

async function main() {
  const { outPath } = parseArgs(process.argv.slice(2));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const { chromium } = await loadPlaywright();
  const executablePath = resolveChromiumExecutable(chromium);
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });

  try {
    const page = await browser.newPage({
      viewport: { width: BANNER_WIDTH, height: BANNER_HEIGHT },
      deviceScaleFactor: 1,
    });
    await page.setContent(buildBannerHtml(), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);

    const layoutAudit = await page.evaluate(({ w, h }) => {
      const root = document.getElementById("banner-canvas");
      const docOverflowW = document.documentElement.scrollWidth > w;
      const docOverflowH = document.documentElement.scrollHeight > h;
      const violations = [];

      const safeEls = document.querySelectorAll("[data-safe-check]");
      for (const el of safeEls) {
        const rect = el.getBoundingClientRect();
        const role = el.getAttribute("data-safe-check");
        if (rect.right > w - 16 || rect.bottom > h - 12 || rect.left < 0 || rect.top < 0) {
          violations.push({ role, tag: el.tagName, reason: "out_of_bounds", rect: rect.toJSON() });
        }
        // Bottom-left LinkedIn Desktop + Mobile avatar safe zone: x < 445, y >= 145
        if (role === "main" && rect.left < 445) {
          violations.push({ role, tag: el.tagName, reason: "avatar_zone_left", rect: rect.toJSON() });
        }
        if (role === "top-left" && rect.bottom >= 140) {
          violations.push({ role, tag: el.tagName, reason: "top_left_too_low", rect: rect.toJSON() });
        }
      }

      const headline = document.querySelector(".headline");
      const headlineClipped = headline ? headline.scrollWidth > headline.clientWidth + 1 : false;

      return {
        canvasWidth: root?.clientWidth ?? 0,
        canvasHeight: root?.clientHeight ?? 0,
        docOverflowW,
        docOverflowH,
        headlineClipped,
        violations,
      };
    }, { w: BANNER_WIDTH, h: BANNER_HEIGHT });

    if (
      layoutAudit.docOverflowW ||
      layoutAudit.docOverflowH ||
      layoutAudit.headlineClipped ||
      layoutAudit.violations.length > 0
    ) {
      throw new Error(`Banner layout audit failed: ${JSON.stringify(layoutAudit, null, 2)}`);
    }

    await page.screenshot({ path: outPath, type: "png" });
    console.log(JSON.stringify({ ok: true, outPath, width: BANNER_WIDTH, height: BANNER_HEIGHT, layoutAudit }));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
