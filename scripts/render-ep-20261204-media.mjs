#!/usr/bin/env node
/**
 * Deterministic media asset renderer for ep-20261204-quran-uno-v120.
 *
 * Generates:
 *   1. Instagram Carousel (5x 1080x1350 4:5 PNG): slide-1.png .. slide-5.png
 *   2. TikTok Vertical Reel (1080x1920 9:16 55s faststart MP4): vertical-9x16.mp4
 *   3. YouTube Architecture Teardown (1920x1080 16:9 495s faststart MP4 w/ 7 chapters): landscape-16x9.mp4
 *
 * Uses local Playwright + Chromium Headless Shell and FFmpeg (zero external network fetches).
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const DEFAULT_OUT_DIR = path.join(
  REPO_ROOT,
  "data",
  "bundles",
  "assets",
  "ep-20261204-quran-uno-v120",
);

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

  try {
    const resolved = require.resolve("playwright");
    return import(pathToFileURL(resolved).href);
  } catch {
    try {
      return await import("playwright");
    } catch {
      throw new Error(
        "Playwright module not found. Install 'playwright' or set PLAYWRIGHT_ENTRY=/path/to/node_modules/playwright/index.mjs.",
      );
    }
  }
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
    const entries = fs.readdirSync(cacheRoot, { withFileTypes: true }).sort((a, b) => b.name.localeCompare(a.name));
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (entry.name.startsWith("chromium_headless_shell-")) {
        for (const sub of ["chrome-headless-shell-linux64/chrome-headless-shell", "chrome-headless-shell-mac-arm64/chrome-headless-shell", "chrome-headless-shell-mac-x64/chrome-headless-shell"]) {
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
  const opts = {
    outDir: DEFAULT_OUT_DIR,
    framesDir: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--out-dir" && argv[i + 1]) {
      opts.outDir = path.resolve(argv[++i]);
    } else if (arg === "--frames-dir" && argv[i + 1]) {
      opts.framesDir = path.resolve(argv[++i]);
    }
  }
  return opts;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const ISLAMIC_GEO_PATTERN_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120" fill="none">
  <g stroke="currentColor" stroke-width="1">
    <polygon points="60,8 75,45 112,60 75,75 60,112 45,75 8,60 45,45" />
    <rect x="24" y="24" width="72" height="72" transform="rotate(45 60 60)" />
    <circle cx="60" cy="60" r="18" />
  </g>
</svg>`;

const GEO_DATA_URI_DARK = `data:image/svg+xml;utf8,${encodeURIComponent(
  ISLAMIC_GEO_PATTERN_SVG.replace('stroke="currentColor"', 'stroke="rgba(193,159,101,0.065)"'),
)}`;
const GEO_DATA_URI_LIGHT = `data:image/svg+xml;utf8,${encodeURIComponent(
  ISLAMIC_GEO_PATTERN_SVG.replace('stroke="currentColor"', 'stroke="rgba(15,118,110,0.065)"'),
)}`;

function baseDocumentHtml({ width, height, bodyHtml, extraCss = "" }) {
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<style>
  *, *::before, *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
  html, body {
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    font-family: "Plus Jakarta Sans", "IBM Plex Sans", sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }
  .mono {
    font-family: "JetBrains Mono", monospace;
  }
  .arabic {
    font-family: "Amiri", "IBM Plex Sans Arabic", serif;
    direction: rtl;
    unicode-bidi: isolate;
  }
  .body-font {
    font-family: "IBM Plex Sans", "Plus Jakarta Sans", sans-serif;
  }
  ${extraCss}
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

// ============================================================================
// 1. INSTAGRAM CAROUSEL SLIDES (1080x1350, 4:5)
// ============================================================================
function buildInstagramSlides() {
  const sharedCss = `
    .canvas {
      position: relative;
      width: 1080px;
      height: 1350px;
      padding: 64px 68px 56px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }
    .canvas.parchment {
      background: radial-gradient(circle at 88% 12%, rgba(15,118,110,0.10), transparent 48%),
                  radial-gradient(circle at 12% 88%, rgba(193,159,101,0.16), transparent 50%),
                  #FAF6EC;
      color: #0D221D;
    }
    .canvas.oled {
      background: radial-gradient(circle at 86% 12%, rgba(16,185,129,0.16), transparent 46%),
                  radial-gradient(circle at 14% 88%, rgba(193,159,101,0.12), transparent 48%),
                  #08101F;
      color: #F4EFE3;
    }
    .canvas.emerald-deep {
      background: radial-gradient(circle at 84% 16%, rgba(193,159,101,0.16), transparent 48%),
                  radial-gradient(circle at 18% 82%, rgba(16,185,129,0.20), transparent 52%),
                  linear-gradient(155deg, #062520 0%, #08101F 68%);
      color: #F5F1E6;
    }
    .geo-overlay {
      position: absolute;
      inset: 0;
      background-repeat: repeat;
      background-size: 140px 140px;
      pointer-events: none;
    }
    .topbar {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 10px 20px;
      border-radius: 999px;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .parchment .brand-pill {
      background: rgba(15, 118, 110, 0.11);
      border: 1.5px solid rgba(15, 118, 110, 0.30);
      color: #0B4F47;
    }
    .oled .brand-pill, .emerald-deep .brand-pill {
      background: rgba(16, 185, 129, 0.14);
      border: 1.5px solid rgba(16, 185, 129, 0.36);
      color: #6EE7B7;
    }
    .slide-num {
      font-size: 21px;
      font-weight: 700;
      letter-spacing: 0.08em;
      padding: 9px 18px;
      border-radius: 999px;
    }
    .parchment .slide-num {
      background: #EFE7D4;
      color: #5C4B37;
      border: 1px solid rgba(92,75,55,0.22);
    }
    .oled .slide-num, .emerald-deep .slide-num {
      background: rgba(255,255,255,0.06);
      color: #D9C39A;
      border: 1px solid rgba(193,159,101,0.30);
    }
    .main {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      gap: 28px;
      flex: 1;
      justify-content: center;
      padding: 20px 0;
    }
    .kicker {
      font-size: 21px;
      font-weight: 700;
      letter-spacing: 0.10em;
      text-transform: uppercase;
    }
    .parchment .kicker { color: #0F766E; }
    .oled .kicker, .emerald-deep .kicker { color: #C19F65; }
    h1.hero {
      font-size: 56px;
      line-height: 1.16;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .subtitle {
      font-size: 27px;
      line-height: 1.44;
      font-weight: 500;
    }
    .parchment .subtitle { color: #364B45; }
    .oled .subtitle, .emerald-deep .subtitle { color: #CBD5E1; }
    .footer {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 22px;
      border-top: 1.5px solid;
      font-size: 21px;
      font-weight: 600;
    }
    .parchment .footer { border-color: rgba(13,34,29,0.14); color: #3E534C; }
    .oled .footer, .emerald-deep .footer { border-color: rgba(255,255,255,0.12); color: #94A3B8; }
    .swipe-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 22px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 20px;
    }
    .parchment .swipe-pill { background: #0B4F47; color: #FAF6EC; }
    .oled .swipe-pill { background: #C19F65; color: #08101F; }
    .emerald-deep .swipe-pill { background: #10B981; color: #05201A; }
  `;

  // Slide 1: Mushaf Sanctuary 604 Halaman
  const slide1 = baseDocumentHtml({
    width: 1080,
    height: 1350,
    extraCss:
      sharedCss +
      `
      .stat-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 16px;
      }
      .stat-box {
        background: #FFFFFF;
        border: 1.5px solid rgba(15,118,110,0.22);
        border-radius: 22px;
        padding: 22px 20px;
        box-shadow: 0 10px 26px rgba(13,34,29,0.06);
      }
      .stat-val { font-size: 42px; font-weight: 800; color: #0B4F47; line-height: 1.1; }
      .stat-lbl { font-size: 20px; color: #4A6059; font-weight: 600; margin-top: 6px; }
      .themes-row {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 16px;
      }
      .theme-card {
        border-radius: 22px;
        padding: 22px 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .theme-parchment { background: #FAF6EC; border: 2px solid #C19F65; color: #1B2D28; }
      .theme-sepia { background: #EFE3CA; border: 2px solid #9F7F4D; color: #3D2E1E; }
      .theme-oled { background: #08101F; border: 2px solid #10B981; color: #ECFDF5; }
      .theme-name { font-size: 20px; font-weight: 800; }
      .theme-ar { font-size: 24px; line-height: 1.65; text-align: right; }
      .banner-clean {
        background: linear-gradient(135deg, #0B4F47, #0F766E);
        color: #FAF6EC;
        border-radius: 22px;
        padding: 24px 28px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
      }
      .banner-clean strong { font-size: 26px; display: block; margin-bottom: 6px; }
      .banner-clean span { font-size: 20px; color: #D1FAE5; line-height: 1.4; display: block; }
      .badge-zero {
        background: #FAF6EC;
        color: #0B4F47;
        border-radius: 16px;
        padding: 14px 18px;
        text-align: center;
        flex-shrink: 0;
      }
      .badge-zero .big { font-size: 34px; font-weight: 800; line-height: 1; }
      .badge-zero .sm { font-size: 16px; font-weight: 700; margin-top: 4px; }
    `,
    bodyHtml: `
      <div class="canvas parchment">
        <div class="geo-overlay" style="background-image:url('${GEO_DATA_URI_LIGHT}')"></div>
        <div class="topbar">
          <div class="brand-pill">QURAN.UNO · V1.2.0</div>
          <div class="slide-num mono">01 / 05</div>
        </div>
        <div class="main">
          <div class="kicker">Gelombang Rilis · Mushaf Sanctuary</div>
          <h1 class="hero">Mushaf 604 Halaman yang Tenang &amp; Bebas Distraksi Donasi</h1>
          <p class="subtitle body-font">Dirancang agar tilawah dan murojaah tetap khusyuk — 100% tanpa iklan, tanpa pop-up donasi di ruang baca, dan berjalan langsung di browser.</p>
          <div class="stat-grid">
            <div class="stat-box">
              <div class="stat-val">114</div>
              <div class="stat-lbl">Surah Lengkap</div>
            </div>
            <div class="stat-box">
              <div class="stat-val">6.236</div>
              <div class="stat-lbl">Ayat SHA-256</div>
            </div>
            <div class="stat-box">
              <div class="stat-val">604</div>
              <div class="stat-lbl">Hal · 15 Sajdah</div>
            </div>
          </div>
          <div class="themes-row">
            <div class="theme-card theme-parchment">
              <div class="theme-name">Parchment</div>
              <div class="arabic theme-ar" lang="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>
              <div class="mono" style="font-size:15px;opacity:.75;">Per Ayat · Siang</div>
            </div>
            <div class="theme-card theme-sepia">
              <div class="theme-name">Sepia</div>
              <div class="arabic theme-ar" lang="ar" dir="rtl">ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ</div>
              <div class="mono" style="font-size:15px;opacity:.75;">Mushaf 604 Hal</div>
            </div>
            <div class="theme-card theme-oled">
              <div class="theme-name">Tahajjud OLED</div>
              <div class="arabic theme-ar" lang="ar" dir="rtl">مَـٰلِكِ يَوْمِ ٱلدِّينِ</div>
              <div class="mono" style="font-size:15px;color:#6EE7B7;">Per Kata / WBW</div>
            </div>
          </div>
          <div class="banner-clean">
            <div>
              <strong>Font Self-Hosted UthmanicHafs1Ver18.woff2</strong>
              <span>3 Qari (Sudais #3, AbdulBaset, Husary) · Tafsir Trilingual · 0 innerHTML</span>
            </div>
            <div class="badge-zero">
              <div class="big">100%</div>
              <div class="sm">BEBAS POP-UP</div>
            </div>
          </div>
        </div>
        <div class="footer">
          <span class="mono">quran.uno · "dependencies": {}</span>
          <span class="swipe-pill">GESER →</span>
        </div>
      </div>
    `,
  });

  // Slide 2: FSRS Sabaq-Sabqi-Manzil
  const slide2 = baseDocumentHtml({
    width: 1080,
    height: 1350,
    extraCss:
      sharedCss +
      `
      .retention-card {
        background: linear-gradient(135deg, rgba(16,185,129,0.16), rgba(15,118,110,0.08));
        border: 1.5px solid rgba(16,185,129,0.40);
        border-radius: 26px;
        padding: 28px 32px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 24px;
      }
      .ret-num { font-size: 64px; font-weight: 800; color: #6EE7B7; line-height: 1; }
      .ret-sub { font-size: 20px; color: #A7F3D0; margin-top: 6px; font-weight: 600; }
      .stream-row {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 16px;
      }
      .stream-card {
        background: #0F1A2E;
        border: 1.5px solid rgba(255,255,255,0.12);
        border-radius: 22px;
        padding: 24px 20px;
      }
      .stream-tag {
        display: inline-block;
        padding: 5px 12px;
        border-radius: 999px;
        font-size: 16px;
        font-weight: 700;
        margin-bottom: 12px;
      }
      .stream-title { font-size: 28px; font-weight: 800; color: #FAF6EC; margin-bottom: 8px; }
      .stream-desc { font-size: 20px; color: #B6C3D5; line-height: 1.4; }
      .rules-list {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
      }
      .rule-item {
        background: rgba(255,255,255,0.04);
        border: 1.5px solid rgba(193,159,101,0.32);
        border-radius: 20px;
        padding: 20px 22px;
      }
      .rule-item strong { display: block; font-size: 22px; color: #F5E1B8; margin-bottom: 6px; }
      .rule-item span { font-size: 19px; color: #CBD5E1; line-height: 1.4; display: block; }
    `,
    bodyHtml: `
      <div class="canvas oled">
        <div class="geo-overlay" style="background-image:url('${GEO_DATA_URI_DARK}')"></div>
        <div class="topbar">
          <div class="brand-pill">GELOMBANG 1 · RETENSI HAFALAN</div>
          <div class="slide-num mono">02 / 05</div>
        </div>
        <div class="main">
          <div class="kicker">Pure-TS Scheduler · src/hifz/fsrs.ts</div>
          <h1 class="hero">FSRS Sabaq–Sabqi–Manzil Tanpa Tebak Jadwal</h1>
          <p class="subtitle body-font">Antrean murojaah harian disusun deterministik di perangkat dengan target retensi terkalibrasi dan alarm backlog otomatis.</p>
          <div class="retention-card">
            <div>
              <div class="mono" style="font-size:20px;color:#C19F65;font-weight:700;">TARGET RETENSI HAFALAN</div>
              <div style="font-size:28px;font-weight:700;color:#FAF6EC;margin-top:6px;">desiredRetention = 0.92</div>
              <div style="font-size:20px;color:#CBD5E1;margin-top:6px;">Peta penguasaan lengkap 604 halaman / 30 Juz</div>
            </div>
            <div style="text-align:right;">
              <div class="ret-num mono">0.92</div>
              <div class="ret-sub">92% TARGET INGAT</div>
            </div>
          </div>
          <div class="stream-row">
            <div class="stream-card">
              <span class="stream-tag" style="background:rgba(16,185,129,0.18);color:#6EE7B7;">BARU</span>
              <div class="stream-title">Sabaq</div>
              <div class="stream-desc">Setoran halaman baru terhubung ke peta 604 halaman.</div>
            </div>
            <div class="stream-card">
              <span class="stream-tag" style="background:rgba(193,159,101,0.22);color:#F3D9A4;">DEKAT</span>
              <div class="stream-title">Sabqi</div>
              <div class="stream-desc">Hafalan baru dijaga ketat sebelum berpindah ke memori panjang.</div>
            </div>
            <div class="stream-card">
              <span class="stream-tag" style="background:rgba(56,189,248,0.18);color:#7DD3FC;">LAMA</span>
              <div class="stream-title">Manzil</div>
              <div class="stream-desc">Alarm aktif otomatis jika antrean Manzil + Sabqi &gt; 5 halaman.</div>
            </div>
          </div>
          <div class="rules-list">
            <div class="rule-item">
              <strong>Anti-Ease Hell + 3× Good</strong>
              <span>Bounded lapse stability menjaga jadwal tetap realistis &amp; auto-promosi ke Easy setelah 3× Good.</span>
            </div>
            <div class="rule-item">
              <strong>Opt-In UU PDP (65.536 B)</strong>
              <span>Sinkronisasi D1 hanya menulis ke server jika consentMutabaah === 1.</span>
            </div>
          </div>
        </div>
        <div class="footer">
          <span class="mono">Peta 30 Juz · Alarm Backlog &gt; 5 Halaman</span>
          <span class="swipe-pill">GESER →</span>
        </div>
      </div>
    `,
  });

  // Slide 3: Tikrar 40x, Mode Hafalan 5 Level & Tardeed
  const slide3 = baseDocumentHtml({
    width: 1080,
    height: 1350,
    extraCss:
      sharedCss +
      `
      .levels-box {
        background: #FFFFFF;
        border: 1.5px solid rgba(15,118,110,0.24);
        border-radius: 24px;
        padding: 24px 26px;
        box-shadow: 0 10px 26px rgba(13,34,29,0.05);
      }
      .box-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 18px;
      }
      .box-head h2 { font-size: 25px; font-weight: 800; color: #0B4F47; }
      .box-head span { font-size: 18px; font-weight: 700; color: #5C4B37; background: #EFE7D4; padding: 6px 14px; border-radius: 999px; }
      .level-steps {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 10px;
      }
      .lvl {
        border-radius: 16px;
        padding: 16px 12px;
        text-align: center;
        border: 1.5px solid rgba(15,118,110,0.22);
        background: #F6FBF9;
      }
      .lvl.active {
        background: #0B4F47;
        color: #FAF6EC;
        border-color: #0B4F47;
      }
      .lvl .code { font-size: 22px; font-weight: 800; }
      .lvl .name { font-size: 15px; font-weight: 600; margin-top: 6px; line-height: 1.3; opacity: .9; }
      .two-col {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 18px;
      }
      .feature-panel {
        background: #FFFFFF;
        border: 1.5px solid rgba(193,159,101,0.45);
        border-radius: 24px;
        padding: 24px;
      }
      .feature-panel h3 { font-size: 25px; font-weight: 800; color: #0D221D; margin-bottom: 10px; }
      .feature-panel p { font-size: 19px; color: #435751; line-height: 1.42; margin-bottom: 16px; }
      .chip-row { display: flex; flex-wrap: wrap; gap: 10px; }
      .chip {
        padding: 9px 16px;
        border-radius: 12px;
        font-size: 19px;
        font-weight: 700;
        background: #0F766E;
        color: #FAF6EC;
      }
      .chip.gold { background: #EFE3CA; color: #4A3820; border: 1.5px solid #C19F65; }
      .heatmap-bar {
        background: #08101F;
        color: #FAF6EC;
        border-radius: 22px;
        padding: 22px 26px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
      }
      .heatmap-bar strong { font-size: 24px; display: block; color: #F5E1B8; margin-bottom: 4px; }
      .heatmap-bar span { font-size: 19px; color: #CBD5E1; display: block; }
    `,
    bodyHtml: `
      <div class="canvas parchment">
        <div class="geo-overlay" style="background-image:url('${GEO_DATA_URI_LIGHT}')"></div>
        <div class="topbar">
          <div class="brand-pill">GELOMBANG 1 &amp; 2 · LATIHAN PRESISI</div>
          <div class="slide-num mono">03 / 05</div>
        </div>
        <div class="main">
          <div class="kicker">Mode Hafalan · Tikrar · Tardeed</div>
          <h1 class="hero">Ulang Bertahap hingga Mutqin di Luar Kepala</h1>
          <p class="subtitle body-font">Dari baca penuh sampai uji huruf awal tanpa melihat teks, dilengkapi loop audio A–B dan jeda menirukan qari.</p>
          <div class="levels-box">
            <div class="box-head">
              <h2>5-State Mode Hafalan</h2>
              <span class="mono">Intip Cepat 2 Detik</span>
            </div>
            <div class="level-steps">
              <div class="lvl"><div class="code mono">Off</div><div class="name">Teks Penuh</div></div>
              <div class="lvl"><div class="code mono">L1</div><div class="name">Samar Ringan</div></div>
              <div class="lvl"><div class="code mono">L2</div><div class="name">Kata Kunci</div></div>
              <div class="lvl"><div class="code mono">L3</div><div class="name">Ujung Ayat</div></div>
              <div class="lvl active"><div class="code mono">L4</div><div class="name">Huruf Awal / Kosong</div></div>
            </div>
          </div>
          <div class="two-col">
            <div class="feature-panel">
              <h3>Tikrar Pengulangan</h3>
              <p>Kunci pengulangan otomatis per ayat atau rentang A–B untuk memantapkan memori otot lisan.</p>
              <div class="chip-row mono">
                <span class="chip">3x</span>
                <span class="chip">5x</span>
                <span class="chip">10x</span>
                <span class="chip">40x</span>
              </div>
            </div>
            <div class="feature-panel">
              <h3>A–B Loop Tardeed</h3>
              <p>Jeda shadowing proporsional setelah suara qari agar Anda sempat melafalkan ulang dengan tenang.</p>
              <div class="chip-row mono">
                <span class="chip gold">0x</span>
                <span class="chip gold">0.5x</span>
                <span class="chip gold">1.0x</span>
                <span class="chip gold">1.5x</span>
              </div>
            </div>
          </div>
          <div class="heatmap-bar">
            <div>
              <strong>Heatmap Kata Rawan Lupa</strong>
              <span>Menyorot titik kata yang paling sering meleset saat latihan mandiri &amp; Tasmi'.</span>
            </div>
            <div class="mono" style="font-size:20px;font-weight:700;color:#6EE7B7;flex-shrink:0;">L0 → L4</div>
          </div>
        </div>
        <div class="footer">
          <span class="mono">Tikrar 40x · Tardeed 0x–1.5x</span>
          <span class="swipe-pill">GESER →</span>
        </div>
      </div>
    `,
  });

  // Slide 4: Voice Check RAM-Only & 3.391 Ayat Mutasyabihat
  const slide4 = baseDocumentHtml({
    width: 1080,
    height: 1350,
    extraCss:
      sharedCss +
      `
      .ram-card {
        background: linear-gradient(135deg, rgba(16,185,129,0.16), rgba(8,16,31,0.90));
        border: 1.5px solid rgba(16,185,129,0.45);
        border-radius: 26px;
        padding: 26px 28px;
      }
      .ram-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 14px;
      }
      .ram-head h2 { font-size: 28px; font-weight: 800; color: #6EE7B7; }
      .zero-pill {
        background: #10B981;
        color: #05201A;
        font-weight: 800;
        font-size: 19px;
        padding: 8px 16px;
        border-radius: 999px;
      }
      .pipeline-flow {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
        margin-top: 14px;
      }
      .pipe-step {
        background: rgba(255,255,255,0.06);
        border: 1px solid rgba(255,255,255,0.14);
        border-radius: 16px;
        padding: 14px 16px;
      }
      .pipe-step strong { display: block; font-size: 18px; color: #FAF6EC; margin-bottom: 4px; }
      .pipe-step span { font-size: 15px; color: #CBD5E1; line-height: 1.35; display: block; }
      .mut-card {
        background: #0F1B30;
        border: 1.5px solid rgba(193,159,101,0.42);
        border-radius: 26px;
        padding: 26px 28px;
      }
      .mut-metrics {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 14px;
        margin-top: 16px;
      }
      .mut-box {
        background: rgba(193,159,101,0.10);
        border: 1px solid rgba(193,159,101,0.32);
        border-radius: 18px;
        padding: 16px;
      }
      .mut-box .val { font-size: 38px; font-weight: 800; color: #F5E1B8; line-height: 1.1; }
      .mut-box .lbl { font-size: 17px; color: #E2E8F0; margin-top: 6px; font-weight: 600; }
      .drill-strip {
        margin-top: 16px;
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      .drill-tag {
        background: rgba(255,255,255,0.07);
        border: 1px solid rgba(255,255,255,0.14);
        border-radius: 12px;
        padding: 8px 14px;
        font-size: 17px;
        color: #E2E8F0;
      }
    `,
    bodyHtml: `
      <div class="canvas oled">
        <div class="geo-overlay" style="background-image:url('${GEO_DATA_URI_DARK}')"></div>
        <div class="topbar">
          <div class="brand-pill">GELOMBANG 2 · PRIVASI &amp; 0-LLM</div>
          <div class="slide-num mono">04 / 05</div>
        </div>
        <div class="main">
          <div class="kicker">UU PDP Privacy-by-Design · Mutasyabihat</div>
          <h1 class="hero">Cek Suara RAM-Only &amp; 3.391 Ayat Mutasyabihat</h1>
          <div class="ram-card">
            <div class="ram-head">
              <h2>Voice Check Lokal via MediaRecorder</h2>
              <span class="zero-pill mono">0 BYTE UPLOAD</span>
            </div>
            <p style="font-size:20px;color:#E2E8F0;line-height:1.45;">Rekam evaluasi mandiri (Opus / iOS MP4, maks 1 ayat) diputar langsung di memori perangkat tanpa pernah dikirim ke server.</p>
            <div class="pipeline-flow">
              <div class="pipe-step"><strong>1. Rekam RAM</strong><span>Maks 1 ayat di browser</span></div>
              <div class="pipe-step"><strong>2. Putar Ulang</strong><span>Evaluasi makhraj &amp; lancar</span></div>
              <div class="pipe-step"><strong>3. Bersihkan</strong><span class="mono">URL.revokeObjectURL</span></div>
            </div>
          </div>
          <div class="mut-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
              <strong style="font-size:26px;color:#F5E1B8;">Indeks Mutasyabihat Deterministik 0-LLM</strong>
              <span class="mono" style="font-size:16px;color:#6EE7B7;">DP LCS Word Diff</span>
            </div>
            <div class="mut-metrics">
              <div class="mut-box">
                <div class="val">3.391</div>
                <div class="lbl">Ayat Terpetakan</div>
              </div>
              <div class="mut-box">
                <div class="val">10.660</div>
                <div class="lbl">Tautan Kemiripan</div>
              </div>
              <div class="mut-box">
                <div class="val">126</div>
                <div class="lbl">Soal Drill Presisi</div>
              </div>
            </div>
            <div class="drill-strip mono">
              <span class="drill-tag">45 mutashabihat_trap</span>
              <span class="drill-tag">36 page_corner_next</span>
              <span class="drill-tag">45 fawasil_end</span>
              <span class="drill-tag">promptAudioEndMs</span>
            </div>
          </div>
        </div>
        <div class="footer">
          <span class="mono">/qul/mutashabihat/{1..114}.json</span>
          <span class="swipe-pill">GESER →</span>
        </div>
      </div>
    `,
  });

  // Slide 5: Peer Tasmi' 4-Digit & Simulator MHQ 30 Juz
  const slide5 = baseDocumentHtml({
    width: 1080,
    height: 1350,
    extraCss:
      sharedCss +
      `
      .tasmi-card {
        background: rgba(255,255,255,0.06);
        border: 1.5px solid rgba(16,185,129,0.42);
        border-radius: 26px;
        padding: 26px 28px;
      }
      .room-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .room-code {
        background: #10B981;
        color: #05201A;
        padding: 8px 18px;
        border-radius: 14px;
        font-size: 22px;
        font-weight: 800;
        letter-spacing: 0.14em;
      }
      .roles-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
        margin-bottom: 16px;
      }
      .role-box {
        background: rgba(8,16,31,0.72);
        border: 1px solid rgba(255,255,255,0.14);
        border-radius: 18px;
        padding: 16px 18px;
      }
      .role-box strong { font-size: 21px; color: #FAF6EC; display: block; margin-bottom: 6px; }
      .role-box span { font-size: 18px; color: #CBD5E1; line-height: 1.4; display: block; }
      .formula-pill {
        background: rgba(193,159,101,0.14);
        border: 1px solid rgba(193,159,101,0.40);
        border-radius: 14px;
        padding: 12px 18px;
        font-size: 18px;
        color: #F5E1B8;
        text-align: center;
      }
      .mhq-card {
        background: #0F1A2E;
        border: 1.5px solid rgba(193,159,101,0.42);
        border-radius: 26px;
        padding: 26px 28px;
      }
      .rubric-bar {
        display: grid;
        grid-template-columns: 50fr 30fr 20fr;
        gap: 8px;
        margin: 16px 0;
      }
      .r-seg {
        border-radius: 14px;
        padding: 14px 12px;
        text-align: center;
        font-weight: 800;
      }
      .r-seg .pct { font-size: 30px; line-height: 1; }
      .r-seg .nm { font-size: 15px; margin-top: 4px; }
      .cta-box {
        background: linear-gradient(135deg, #10B981, #0F766E);
        color: #FAF6EC;
        border-radius: 22px;
        padding: 22px 28px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }
      .cta-box strong { font-size: 28px; display: block; }
      .cta-box span { font-size: 19px; color: #D1FAE5; display: block; margin-top: 4px; }
      .cta-url {
        background: #FAF6EC;
        color: #062520;
        padding: 14px 24px;
        border-radius: 16px;
        font-size: 24px;
        font-weight: 800;
        flex-shrink: 0;
      }
    `,
    bodyHtml: `
      <div class="canvas emerald-deep">
        <div class="geo-overlay" style="background-image:url('${GEO_DATA_URI_DARK}')"></div>
        <div class="topbar">
          <div class="brand-pill">GELOMBANG 3 · UJI LIVE &amp; MHQ</div>
          <div class="slide-num mono">05 / 05</div>
        </div>
        <div class="main">
          <div class="kicker">MajelisRoomDO WebSocket · LPTQ 30 Juz</div>
          <h1 class="hero">Peer Tasmi' 4-Digit &amp; Simulator Dewan Hakim MHQ</h1>
          <div class="tasmi-card">
            <div class="room-header">
              <strong style="font-size:25px;color:#6EE7B7;">Ruang Peer Tasmi' Real-Time</strong>
              <span class="room-code mono">PIN 4-DIGIT</span>
            </div>
            <div class="roles-grid">
              <div class="role-box">
                <strong>Penyetor</strong>
                <span>Mushaf tertutup penuh; menyetorkan hafalan langsung.</span>
              </div>
              <div class="role-box">
                <strong>Penyimak</strong>
                <span>Mushaf terbuka dengan tombol flag <span class="mono">lupa · salah · tajwid</span></span>
              </div>
            </div>
            <div class="formula-pill mono">Skor = max(0, 100 - lupa*3 - salah*2 - tajwid*1)</div>
          </div>
          <div class="mhq-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:25px;color:#F5E1B8;">Simulator Dewan Hakim MHQ 30 Juz</strong>
              <span class="mono" style="font-size:16px;color:#CBD5E1;">4 Bel LPTQ · /mhq-key 403</span>
            </div>
            <div class="rubric-bar">
              <div class="r-seg" style="background:#10B981;color:#05201A;"><div class="pct">50</div><div class="nm">Tahfidz</div></div>
              <div class="r-seg" style="background:#C19F65;color:#08101F;"><div class="pct">30</div><div class="nm">Tajwid</div></div>
              <div class="r-seg" style="background:#38BDF8;color:#08101F;"><div class="pct">20</div><div class="nm">Fashahah</div></div>
            </div>
            <div style="font-size:18px;color:#CBD5E1;">Termasuk ruang Halaqah Khataman 30 Juz · 38/38 automated proof tests lulus.</div>
          </div>
          <div class="cta-box">
            <div>
              <strong>Mulai Baca &amp; Uji Hafalan Sekarang</strong>
              <span>Tanpa install · 0 runtime dependency · Bebas donasi di ruang baca</span>
            </div>
            <div class="cta-url mono">quran.uno</div>
          </div>
        </div>
        <div class="footer">
          <span class="mono">Amal Produktif · PSAK 109 / 412 · WAQF DAO Base L2</span>
          <span class="swipe-pill">SIMPAN POST INI</span>
        </div>
      </div>
    `,
  });

  return [slide1, slide2, slide3, slide4, slide5];
}

// ============================================================================
// 2. TIKTOK VERTICAL SCENES (1080x1920, 9:16, 6 scenes)
// ============================================================================
function buildTikTokScenes() {
  const sharedCss = `
    .reel {
      position: relative;
      width: 1080px;
      height: 1920px;
      /* TikTok HUD Safe Zone: clear top tabs (170px), right icons (140px), bottom caption (340px) */
      padding: 170px 140px 330px 64px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      background: radial-gradient(circle at 80% 15%, rgba(16,185,129,0.22), transparent 45%),
                  radial-gradient(circle at 15% 82%, rgba(193,159,101,0.16), transparent 48%),
                  #08101F;
      color: #F6F2E7;
    }
    .reel.light-accent {
      background: radial-gradient(circle at 82% 18%, rgba(15,118,110,0.14), transparent 46%),
                  radial-gradient(circle at 12% 85%, rgba(193,159,101,0.18), transparent 46%),
                  #FAF6EC;
      color: #0D221D;
    }
    .geo-overlay {
      position: absolute;
      inset: 0;
      background-repeat: repeat;
      background-size: 160px 160px;
      pointer-events: none;
    }
    .hud-top {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .seg-bar {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 10px;
    }
    .seg { height: 8px; border-radius: 999px; background: rgba(255,255,255,0.16); }
    .light-accent .seg { background: rgba(13,34,29,0.16); }
    .seg.done { background: #10B981; }
    .seg.now { background: #C19F65; }
    .hud-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 24px;
      font-weight: 700;
    }
    .pill {
      padding: 10px 20px;
      border-radius: 999px;
      background: rgba(16,185,129,0.18);
      border: 1.5px solid rgba(16,185,129,0.45);
      color: #6EE7B7;
    }
    .light-accent .pill {
      background: #0B4F47;
      border-color: #0B4F47;
      color: #FAF6EC;
    }
    .center-stage {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      gap: 32px;
      margin: auto 0;
    }
    .hook-title {
      font-size: 72px;
      line-height: 1.14;
      font-weight: 800;
      letter-spacing: -0.025em;
    }
    .scene-title {
      font-size: 62px;
      line-height: 1.15;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .scene-lead {
      font-size: 33px;
      line-height: 1.4;
      font-weight: 500;
      color: #CBD5E1;
    }
    .light-accent .scene-lead { color: #364B45; }
    .card {
      background: rgba(15, 26, 46, 0.92);
      border: 2px solid rgba(255,255,255,0.14);
      border-radius: 28px;
      padding: 32px;
    }
    .card.emerald {
      border-color: rgba(16,185,129,0.55);
      background: linear-gradient(145deg, rgba(16,185,129,0.20), rgba(15,26,46,0.95));
    }
    .card.gold {
      border-color: rgba(193,159,101,0.55);
      background: linear-gradient(145deg, rgba(193,159,101,0.16), rgba(15,26,46,0.95));
    }
    .light-accent .card {
      background: #FFFFFF;
      border: 2px solid rgba(15,118,110,0.28);
      color: #0D221D;
    }
    .big-num { font-size: 86px; font-weight: 800; line-height: 1; color: #6EE7B7; }
    .gold-num { font-size: 76px; font-weight: 800; line-height: 1; color: #F5E1B8; }
    .hud-bottom {
      position: relative;
      z-index: 2;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 22px;
      border-top: 2px solid rgba(255,255,255,0.14);
      font-size: 25px;
      font-weight: 700;
    }
    .light-accent .hud-bottom { border-color: rgba(13,34,29,0.16); color: #0B4F47; }
  `;

  function segHtml(activeIdx) {
    return Array.from({ length: 6 }, (_, i) => {
      const cls = i < activeIdx ? "seg done" : i === activeIdx ? "seg now" : "seg";
      return `<div class="${cls}"></div>`;
    }).join("");
  }

  // Scene 1: Hook
  const s1 = baseDocumentHtml({
    width: 1080,
    height: 1920,
    extraCss: sharedCss,
    bodyHtml: `
      <div class="reel">
        <div class="geo-overlay" style="background-image:url('${GEO_DATA_URI_DARK}')"></div>
        <div class="hud-top">
          <div class="seg-bar">${segHtml(0)}</div>
          <div class="hud-meta"><span class="pill">QURAN.UNO V1.2.0</span><span class="mono" style="color:#C19F65;">01 / 06</span></div>
        </div>
        <div class="center-stage">
          <div class="mono" style="font-size:28px;color:#C19F65;font-weight:700;">COLD HOOK · PRIVASI TAHFIZH</div>
          <h1 class="hook-title">Rekam setoran hafalan tapi <span style="color:#6EE7B7;">0 BYTE</span> audio dikirim ke server?</h1>
          <div class="card emerald">
            <div class="big-num mono">0 BYTE</div>
            <div style="font-size:34px;font-weight:700;margin-top:14px;">Audio diunggah ke server</div>
            <p style="font-size:27px;color:#D1FAE5;margin-top:10px;line-height:1.4;">Ini cara kerja quran.uno v1.2.0 — Mushaf 604 halaman &amp; Tahfizh Suite 3 gelombang di browser.</p>
          </div>
        </div>
        <div class="hud-bottom">
          <span class="mono">Patuh UU PDP · Tanpa Install</span>
          <span style="color:#6EE7B7;">quran.uno →</span>
        </div>
      </div>
    `,
  });

  // Scene 2: RAM-only Voice Check (UU PDP)
  const s2 = baseDocumentHtml({
    width: 1080,
    height: 1920,
    extraCss: sharedCss,
    bodyHtml: `
      <div class="reel">
        <div class="geo-overlay" style="background-image:url('${GEO_DATA_URI_DARK}')"></div>
        <div class="hud-top">
          <div class="seg-bar">${segHtml(1)}</div>
          <div class="hud-meta"><span class="pill">VOICE CHECK RAM-ONLY</span><span class="mono" style="color:#C19F65;">02 / 06</span></div>
        </div>
        <div class="center-stage">
          <h1 class="scene-title">Cek Suara Murni di RAM HP (UU PDP)</h1>
          <p class="scene-lead body-font">MediaRecorder merekam maksimal 1 ayat dalam format Opus / iOS MP4 hanya di memori perangkat Anda.</p>
          <div class="card emerald" style="display:flex;flex-direction:column;gap:22px;">
            <div style="font-size:30px;font-weight:800;color:#6EE7B7;">1. Rekam Maks 1 Ayat di Browser</div>
            <div style="font-size:28px;color:#E2E8F0;">Opus / MP4 iOS langsung di RAM lokal</div>
            <div style="height:2px;background:rgba(255,255,255,0.14);"></div>
            <div style="font-size:30px;font-weight:800;color:#F5E1B8;">2. Selesai → Langsung Dihapus</div>
            <div class="mono" style="font-size:26px;color:#CBD5E1;">URL.revokeObjectURL(blobUrl)</div>
          </div>
          <div class="card gold">
            <div style="font-size:30px;font-weight:800;color:#F5E1B8;">Sinkronisasi FSRS Juga Opt-In</div>
            <div class="mono" style="font-size:25px;color:#E2E8F0;margin-top:10px;">consentMutabaah === 1 · maks 65.536 B</div>
          </div>
        </div>
        <div class="hud-bottom">
          <span class="mono">0 Byte Audio Keluar Perangkat</span>
          <span style="color:#6EE7B7;">quran.uno</span>
        </div>
      </div>
    `,
  });

  // Scene 3: Mutasyabihat 0-LLM & 126 Drill
  const s3 = baseDocumentHtml({
    width: 1080,
    height: 1920,
    extraCss: sharedCss,
    bodyHtml: `
      <div class="reel">
        <div class="geo-overlay" style="background-image:url('${GEO_DATA_URI_DARK}')"></div>
        <div class="hud-top">
          <div class="seg-bar">${segHtml(2)}</div>
          <div class="hud-meta"><span class="pill">MUTASYABIHAT 0-LLM</span><span class="mono" style="color:#C19F65;">03 / 06</span></div>
        </div>
        <div class="center-stage">
          <h1 class="scene-title">Peta Ayat Mirip Tanpa AI Halusinasi</h1>
          <p class="scene-lead body-font">Dibangun deterministik 0-LLM dengan word-level DP LCS diff &amp; pemotongan audio presisi milidetik.</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">
            <div class="card gold">
              <div class="gold-num">3.391</div>
              <div style="font-size:28px;font-weight:700;margin-top:10px;">Ayat Terindeks</div>
            </div>
            <div class="card emerald">
              <div class="big-num" style="font-size:76px;">10.660</div>
              <div style="font-size:28px;font-weight:700;margin-top:10px;">Tautan Kemiripan</div>
            </div>
          </div>
          <div class="card">
            <div style="font-size:34px;font-weight:800;color:#6EE7B7;margin-bottom:16px;">126 Soal Drill + Tikrar 40x</div>
            <div class="mono" style="font-size:26px;color:#E2E8F0;line-height:1.6;">
              • 45 mutashabihat_trap<br/>
              • 36 page_corner_next<br/>
              • 45 fawasil_end (promptAudioEndMs)
            </div>
          </div>
        </div>
        <div class="hud-bottom">
          <span class="mono">FSRS 0.92 · Tardeed 0x–1.5x</span>
          <span style="color:#6EE7B7;">quran.uno</span>
        </div>
      </div>
    `,
  });

  // Scene 4: MHQ 30 Juz & Peer Tasmi' 4-Digit
  const s4 = baseDocumentHtml({
    width: 1080,
    height: 1920,
    extraCss: sharedCss,
    bodyHtml: `
      <div class="reel">
        <div class="geo-overlay" style="background-image:url('${GEO_DATA_URI_DARK}')"></div>
        <div class="hud-top">
          <div class="seg-bar">${segHtml(3)}</div>
          <div class="hud-meta"><span class="pill">PEER TASMI' &amp; MHQ</span><span class="mono" style="color:#C19F65;">04 / 06</span></div>
        </div>
        <div class="center-stage">
          <h1 class="scene-title">Simulasi Dewan Hakim MHQ 30 Juz &amp; 4 Bel LPTQ</h1>
          <div class="card gold">
            <div style="font-size:26px;font-weight:700;color:#F5E1B8;margin-bottom:18px;">RUBRIK PENILAIAN MHQ RESMI</div>
            <div style="display:grid;grid-template-columns:50fr 30fr 20fr;gap:12px;">
              <div style="background:#10B981;color:#05201A;border-radius:18px;padding:24px 12px;text-align:center;">
                <div style="font-size:52px;font-weight:800;">50</div>
                <div style="font-size:22px;font-weight:700;">Tahfidz</div>
              </div>
              <div style="background:#C19F65;color:#08101F;border-radius:18px;padding:24px 12px;text-align:center;">
                <div style="font-size:52px;font-weight:800;">30</div>
                <div style="font-size:22px;font-weight:700;">Tajwid</div>
              </div>
              <div style="background:#38BDF8;color:#08101F;border-radius:18px;padding:24px 12px;text-align:center;">
                <div style="font-size:52px;font-weight:800;">20</div>
                <div style="font-size:22px;font-weight:700;">Fashahah</div>
              </div>
            </div>
          </div>
          <div class="card emerald">
            <div style="font-size:32px;font-weight:800;color:#FAF6EC;">Peer Tasmi' 4-Digit Real-Time</div>
            <p style="font-size:27px;color:#D1FAE5;margin-top:12px;line-height:1.45;">Penyetor tutup mushaf, Penyimak tandai lupa/salah/tajwid. Endpoint /mhq-key kunci 403 non-host.</p>
          </div>
        </div>
        <div class="hud-bottom">
          <span class="mono">4 Bel LPTQ · Halaqah 30 Juz</span>
          <span style="color:#6EE7B7;">quran.uno</span>
        </div>
      </div>
    `,
  });

  // Scene 5: Mushaf 604 Halaman Bebas Donasi
  const s5 = baseDocumentHtml({
    width: 1080,
    height: 1920,
    extraCss: sharedCss,
    bodyHtml: `
      <div class="reel light-accent">
        <div class="geo-overlay" style="background-image:url('${GEO_DATA_URI_LIGHT}')"></div>
        <div class="hud-top">
          <div class="seg-bar">${segHtml(4)}</div>
          <div class="hud-meta"><span class="pill">MUSHAF 604 HALAMAN</span><span class="mono" style="color:#5C4B37;">05 / 06</span></div>
        </div>
        <div class="center-stage">
          <h1 class="scene-title">Ruang Baca 100% Bersih Tanpa Iklan &amp; Tombol Donasi</h1>
          <div class="card" style="text-align:right;padding:36px;">
            <div class="arabic" lang="ar" dir="rtl" style="font-size:56px;color:#0B4F47;line-height:1.7;">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>
            <div style="text-align:left;font-size:26px;color:#435751;margin-top:14px;">114 Surah · 6.236 Ayat · 15 Ayat Sajdah · Font UthmanicHafs1Ver18</div>
          </div>
          <div class="card" style="background:#0B4F47;color:#FAF6EC;border-color:#0B4F47;">
            <div style="font-size:32px;font-weight:800;">3 Tema Nyaman Mata + Wakaf Terpisah</div>
            <p style="font-size:27px;color:#D1FAE5;margin-top:12px;line-height:1.45;">Parchment, Sepia, Tahajjud Dark OLED. Infak (PSAK 109) &amp; Wakaf (PSAK 412) terpisah di /admin + Merkle WAQF DAO Base L2.</p>
          </div>
        </div>
        <div class="hud-bottom">
          <span class="mono">0 innerHTML · SHA-256 Ayat</span>
          <span>quran.uno</span>
        </div>
      </div>
    `,
  });

  // Scene 6: CTA
  const s6 = baseDocumentHtml({
    width: 1080,
    height: 1920,
    extraCss: sharedCss,
    bodyHtml: `
      <div class="reel">
        <div class="geo-overlay" style="background-image:url('${GEO_DATA_URI_DARK}')"></div>
        <div class="hud-top">
          <div class="seg-bar">${segHtml(5)}</div>
          <div class="hud-meta"><span class="pill">COBA LANGSUNG</span><span class="mono" style="color:#C19F65;">06 / 06</span></div>
        </div>
        <div class="center-stage">
          <div class="mono" style="font-size:28px;color:#6EE7B7;font-weight:700;">BUKA DI BROWSER · TANPA INSTALL</div>
          <h1 class="hook-title">Baca Mushaf &amp; Uji Setoran Hafalan Hari Ini</h1>
          <div style="background:linear-gradient(135deg,#10B981,#0F766E);border-radius:30px;padding:42px 36px;text-align:center;">
            <div class="mono" style="font-size:66px;font-weight:800;color:#FAF6EC;letter-spacing:-0.01em;">quran.uno</div>
            <div style="font-size:28px;color:#D1FAE5;margin-top:14px;font-weight:600;">Tersedia di link bio &amp; deskripsi</div>
          </div>
          <div class="card" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
            <div>
              <div class="mono" style="font-size:34px;font-weight:800;color:#F5E1B8;">0 deps</div>
              <div style="font-size:22px;color:#CBD5E1;margin-top:6px;">"dependencies": {}</div>
            </div>
            <div>
              <div class="mono" style="font-size:34px;font-weight:800;color:#6EE7B7;">38/38</div>
              <div style="font-size:22px;color:#CBD5E1;margin-top:6px;">Automated Proof Tests</div>
            </div>
          </div>
        </div>
        <div class="hud-bottom">
          <span class="mono">Cloudflare Edge &lt;25 ms · VPS Node 22+</span>
          <span style="color:#6EE7B7;">v1.2.0</span>
        </div>
      </div>
    `,
  });

  return [s1, s2, s3, s4, s5, s6];
}

// ============================================================================
// 3. YOUTUBE 16:9 CHAPTER SLIDES (1920x1080, 7 exact chapters)
// ============================================================================
function buildYouTubeChapters() {
  const sharedCss = `
    .deck {
      position: relative;
      width: 1920px;
      height: 1080px;
      padding: 52px 76px 46px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      background: radial-gradient(circle at 86% 14%, rgba(16,185,129,0.16), transparent 44%),
                  radial-gradient(circle at 12% 86%, rgba(193,159,101,0.14), transparent 44%),
                  #08101F;
      color: #F4EFE3;
    }
    .geo-overlay {
      position: absolute;
      inset: 0;
      background-repeat: repeat;
      background-size: 160px 160px;
      pointer-events: none;
    }
    .header {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 18px;
      border-bottom: 1.5px solid rgba(255,255,255,0.12);
    }
    .hdr-left { display: flex; align-items: center; gap: 16px; }
    .tag-emerald {
      padding: 8px 18px;
      border-radius: 999px;
      background: rgba(16,185,129,0.16);
      border: 1.5px solid rgba(16,185,129,0.42);
      color: #6EE7B7;
      font-size: 20px;
      font-weight: 700;
    }
    .tag-gold {
      padding: 8px 18px;
      border-radius: 999px;
      background: rgba(193,159,101,0.16);
      border: 1.5px solid rgba(193,159,101,0.42);
      color: #F5E1B8;
      font-size: 20px;
      font-weight: 700;
    }
    .content {
      position: relative;
      z-index: 2;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 28px;
      padding: 18px 0;
    }
    .ch-title {
      font-size: 54px;
      line-height: 1.15;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .ch-sub {
      font-size: 26px;
      line-height: 1.4;
      color: #CBD5E1;
    }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; }
    .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; }
    .panel {
      background: #0E1A2F;
      border: 1.5px solid rgba(255,255,255,0.14);
      border-radius: 24px;
      padding: 28px 30px;
    }
    .panel.emerald { border-color: rgba(16,185,129,0.46); background: linear-gradient(155deg, rgba(16,185,129,0.13), #0E1A2F 65%); }
    .panel.gold { border-color: rgba(193,159,101,0.46); background: linear-gradient(155deg, rgba(193,159,101,0.12), #0E1A2F 65%); }
    .panel h3 { font-size: 27px; font-weight: 800; margin-bottom: 12px; color: #FAF6EC; }
    .panel p, .panel li { font-size: 21px; line-height: 1.48; color: #CBD5E1; }
    .panel ul { list-style: none; display: flex; flex-direction: column; gap: 10px; }
    .code-chip {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 8px;
      background: rgba(255,255,255,0.08);
      color: #6EE7B7;
      font-family: "JetBrains Mono", monospace;
      font-size: 19px;
    }
    .timeline {
      position: relative;
      z-index: 2;
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 10px;
      padding-top: 16px;
      border-top: 1.5px solid rgba(255,255,255,0.12);
    }
    .tl-item {
      border-radius: 12px;
      padding: 10px 12px;
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.10);
      font-size: 15px;
      color: #94A3B8;
    }
    .tl-item.active {
      background: rgba(16,185,129,0.18);
      border-color: #10B981;
      color: #ECFDF5;
      font-weight: 700;
    }
    .tl-time { font-family: "JetBrains Mono", monospace; font-size: 14px; color: #C19F65; display: block; margin-bottom: 2px; }
    .tl-item.active .tl-time { color: #6EE7B7; }
  `;

  const chapterMeta = [
    { ts: "00:00", short: "0-Dep Dual-Runtime", durationSec: 75, holdSec: 74.5 },
    { ts: "01:15", short: "Mushaf Sanctuary", durationSec: 75, holdSec: 74.5 },
    { ts: "02:30", short: "Gel. 1: FSRS 0.92", durationSec: 90, holdSec: 89.5 },
    { ts: "04:00", short: "Gel. 2: Mutasyabihat", durationSec: 105, holdSec: 104.5 },
    { ts: "05:45", short: "Gel. 3: Tasmi' & MHQ", durationSec: 75, holdSec: 74.5 },
    { ts: "07:00", short: "Edge Hardening v2", durationSec: 60, holdSec: 59.5 },
    { ts: "08:00", short: "PSAK & WAQF DAO", durationSec: 15, holdSec: 15.0 },
  ];

  function timelineHtml(activeIdx) {
    return chapterMeta
      .map(
        (c, i) =>
          `<div class="tl-item ${i === activeIdx ? "active" : ""}"><span class="tl-time">${c.ts}</span>${escapeHtml(c.short)}</div>`,
      )
      .join("");
  }

  function wrapChapter(idx, title, subtitle, innerHtml) {
    const meta = chapterMeta[idx];
    return baseDocumentHtml({
      width: 1920,
      height: 1080,
      extraCss: sharedCss,
      bodyHtml: `
        <div class="deck">
          <div class="geo-overlay" style="background-image:url('${GEO_DATA_URI_DARK}')"></div>
          <div class="header">
            <div class="hdr-left">
              <span class="tag-emerald mono">QURAN.UNO V1.2.0 · TEARDOWN ARSITEKTUR</span>
              <span class="tag-gold mono">CHAPTER ${idx + 1} / 7</span>
            </div>
            <div class="mono" style="font-size:24px;font-weight:700;color:#C19F65;">${meta.ts} · quran.uno</div>
          </div>
          <div class="content">
            <div>
              <h1 class="ch-title">${title}</h1>
              <p class="ch-sub body-font" style="margin-top:10px;">${subtitle}</p>
            </div>
            ${innerHtml}
          </div>
          <div class="timeline">${timelineHtml(idx)}</div>
        </div>
      `,
    });
  }

  const ch1 = wrapChapter(
    0,
    `0 Runtime Dependency &amp; Dual-Runtime Architecture`,
    `Satu codebase Web Standard (<span class="code-chip">"dependencies": {}</span>, hanya <span class="code-chip">typescript</span> dev-only) berjalan identik di Edge &amp; VPS tanpa ubah logika domain atau SQL.`,
    `
      <div class="grid-3">
        <div class="panel gold">
          <h3>Shared Core Domain</h3>
          <ul>
            <li>• Web Standard <span class="code-chip">Request</span> / <span class="code-chip">Response</span></li>
            <li>• Zero vendor SDK di <span class="code-chip">package.json</span></li>
            <li>• Skema SQL migrasi identik 100%</li>
            <li>• Lulus <span class="code-chip">tsc --noEmit</span> &amp; <span class="code-chip">38/38</span> proof tests</li>
          </ul>
        </div>
        <div class="panel emerald">
          <h3>Runtime A: Cloudflare Edge</h3>
          <ul>
            <li>• Workers + Static Assets + D1</li>
            <li>• Durable Objects (<span class="code-chip">MajelisRoomDO</span> WS)</li>
            <li>• Biaya <strong style="color:#6EE7B7;">$0–$5/bln</strong> (0 → 200K MAU)</li>
            <li>• Latensi global <strong style="color:#6EE7B7;">&lt;25 ms</strong></li>
          </ul>
        </div>
        <div class="panel">
          <h3>Runtime B: VPS Node.js 22+</h3>
          <ul>
            <li>• Built-in <span class="code-chip">node:sqlite</span></li>
            <li>• Native RFC 6455 WebSocket server</li>
            <li>• Biaya <strong style="color:#F5E1B8;">$5–$24/bln</strong> untuk trafik tinggi</li>
            <li>• Porting cepat tanpa vendor lock-in</li>
          </ul>
        </div>
      </div>
    `,
  );

  const ch2 = wrapChapter(
    1,
    `Mushaf Sanctuary: Integrity, Rendering &amp; Bebas Distraksi`,
    `Permukaan baca 604 halaman dengan font self-hosted, verifikasi kriptografi per ayat, DOM bebas injeksi, dan nol pop-up donasi.`,
    `
      <div class="grid-4">
        <div class="panel emerald">
          <div class="mono" style="font-size:48px;font-weight:800;color:#6EE7B7;">114 / 6.236</div>
          <div style="font-size:21px;margin-top:8px;color:#E2E8F0;">Surah &amp; Ayat · 604 Halaman · 15 Sajdah</div>
        </div>
        <div class="panel">
          <div class="mono" style="font-size:36px;font-weight:800;color:#F5E1B8;">UthmanicHafs1</div>
          <div style="font-size:21px;margin-top:8px;color:#E2E8F0;">Self-hosted <span class="code-chip">.woff2</span> (Ver 18)</div>
        </div>
        <div class="panel">
          <div class="mono" style="font-size:36px;font-weight:800;color:#7DD3FC;">SHA-256</div>
          <div style="font-size:20px;margin-top:8px;color:#E2E8F0;"><span class="code-chip">verseKey + "|" + textUthmani</span></div>
        </div>
        <div class="panel gold">
          <div class="mono" style="font-size:44px;font-weight:800;color:#F5E1B8;">0 innerHTML</div>
          <div style="font-size:21px;margin-top:8px;color:#E2E8F0;">100% <span class="code-chip">createElement</span> + bebas donasi</div>
        </div>
      </div>
      <div class="panel" style="display:flex;align-items:center;justify-content:space-between;gap:28px;">
        <div style="font-size:22px;color:#CBD5E1;line-height:1.5;">
          <strong style="color:#FAF6EC;">3 Mode Baca:</strong> Per Ayat · Mushaf 604 Hal · Per Kata (WBW) &nbsp;|&nbsp;
          <strong style="color:#FAF6EC;">3 Tema:</strong> Parchment · Sepia · Tahajjud Dark OLED &nbsp;|&nbsp;
          <strong style="color:#FAF6EC;">3 Qari:</strong> Sudais #3, AbdulBaset, Husary &nbsp;|&nbsp;
          <strong style="color:#FAF6EC;">Tafsir:</strong> Kemenag RI · Ibn Kathir · Al-Muyassar
        </div>
        <div class="arabic" lang="ar" dir="rtl" style="font-size:44px;color:#6EE7B7;flex-shrink:0;">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>
      </div>
    `,
  );

  const ch3 = wrapChapter(
    2,
    `Gelombang 1: Pure-TS FSRS Sabaq–Sabqi–Manzil &amp; Peta 604 Hal`,
    `Algoritma retensi memori di <span class="code-chip">src/hifz/fsrs.ts</span> dipadukan dengan peta penguasaan 30 Juz dan sinkronisasi D1 patuh UU PDP.`,
    `
      <div class="grid-2">
        <div class="panel emerald">
          <h3>Engine FSRS (src/hifz/fsrs.ts)</h3>
          <ul>
            <li>• <span class="code-chip">desiredRetention = 0.92</span> terkalibrasi</li>
            <li>• Bounded lapse stability mencegah jebakan <em>Ease Hell</em></li>
            <li>• Auto-promosi ke <span class="code-chip">Easy</span> setelah <span class="code-chip">3× Good</span></li>
            <li>• Alarm backlog aktif saat <span class="code-chip">Manzil + Sabqi &gt; 5</span> halaman</li>
          </ul>
        </div>
        <div class="panel gold">
          <h3>Latihan &amp; Tata Kelola Data UU PDP</h3>
          <ul>
            <li>• Peta penguasaan 604 halaman / 30 Juz + heatmap <span class="code-chip">Kata Rawan Lupa</span></li>
            <li>• 5-state <em>Mode Hafalan</em> (<span class="code-chip">Off → L4 Huruf Awal/Kosong</span>, intip 2s)</li>
            <li>• <em>Tikrar</em> <span class="code-chip">3x / 5x / 10x / 40x</span></li>
            <li>• D1 sync opt-in: hanya menulis jika <span class="code-chip">consentMutabaah === 1</span> <span style="white-space:nowrap;">(maks <span class="code-chip">65.536 B</span>)</span></li>
          </ul>
        </div>
      </div>
    `,
  );

  const ch4 = wrapChapter(
    3,
    `Gelombang 2: Mutasyabihat 0-LLM, 126 Drill &amp; Voice Check <span style="white-space:nowrap;">RAM-Only</span>`,
    `Pemetaan kemiripan ayat deterministik lintas 114 surah di <span class="code-chip">/qul/mutashabihat/{1..114}.json</span> plus evaluasi suara lokal tanpa server upload.`,
    `
      <div class="grid-2">
        <div class="panel gold">
          <h3>Indeks Mutasyabihat 0-LLM &amp; 126 Drill</h3>
          <ul>
            <li>• <strong style="color:#F5E1B8;">3.391 ayat</strong> &amp; <strong style="color:#F5E1B8;">10.660 tautan kemiripan</strong></li>
            <li>• Word-level DP LCS diff untuk sorot kata pembeda</li>
            <li>• <strong style="color:#6EE7B7;">126 soal drill</strong>: 45 <span class="code-chip">mutashabihat_trap</span> + 36 <span class="code-chip">page_corner_next</span> + 45 <span class="code-chip">fawasil_end</span></li>
            <li>• Audio <span class="code-chip">promptAudioEndMs</span> &amp; A–B <em>Tardeed</em> (<span class="code-chip">0x–1.5x</span>)</li>
          </ul>
        </div>
        <div class="panel emerald">
          <h3>Voice Check RAM-Only (0 Byte Upload)</h3>
          <ul>
            <li>• Memakai browser <span class="code-chip">MediaRecorder</span> (Opus / fallback MP4 iOS)</li>
            <li>• Durasi dibatasi maksimal 1 ayat di memori lokal</li>
            <li>• Pembersihan eksplisit lewat <span class="code-chip">URL.revokeObjectURL</span></li>
            <li>• <strong style="color:#6EE7B7;">0 byte audio diunggah ke server</strong> — patuh UU PDP</li>
          </ul>
        </div>
      </div>
    `,
  );

  const ch5 = wrapChapter(
    4,
    `Gelombang 3: Peer Tasmi' 4-Digit &amp; Simulator Dewan Hakim MHQ 30 Juz`,
    `Sesi setoran real-time via <span class="code-chip">MajelisRoomDO</span> dan simulasi musabaqah berstandar rubrik LPTQ.`,
    `
      <div class="grid-2">
        <div class="panel emerald">
          <h3>Live 4-Digit Peer Tasmi' &amp; Khataman</h3>
          <ul>
            <li>• Pairing WebSocket 4-digit antara <strong>Penyetor</strong> (Mushaf tertutup) &amp; <strong>Penyimak</strong></li>
            <li>• Penyimak menandai flag <span class="code-chip">lupa</span> / <span class="code-chip">salah</span> / <span class="code-chip">tajwid</span></li>
            <li>• Skor deterministik: <span class="code-chip">max(0, 100 - lupa*3 - salah*2 - tajwid*1)</span></li>
            <li>• Tersedia pula ruang <span style="color:#FAF6EC;font-weight:700;">Halaqah Khataman 30 Juz</span> bersama jemaah</li>
          </ul>
        </div>
        <div class="panel gold">
          <h3>Simulator MHQ 30 Juz (Rubrik LPTQ)</h3>
          <ul>
            <li>• Pembobotan resmi: <strong style="color:#6EE7B7;">50 Tahfidz</strong> / <strong style="color:#F5E1B8;">30 Tajwid</strong> / <strong style="color:#7DD3FC;">20 Fashahah</strong></li>
            <li>• Lengkap dengan <strong style="color:#F5E1B8;">4 nada bel LPTQ</strong> otentik</li>
            <li>• Anti-cheat: endpoint kunci jawaban <span class="code-chip">/mhq-key</span> return <span class="code-chip">403</span> untuk non-host</li>
          </ul>
        </div>
      </div>
    `,
  );

  const ch6 = wrapChapter(
    5,
    `Edge Hardening (Commit 6abdaf2, 3 Des 2026) &amp; 38/38 Proof Tests`,
    `Penguatan keandalan Durable Objects, proteksi rate-limit native, dokumentasi agen zero-secret, dan akurasi segmentasi waqaf.`,
    `
      <div class="grid-3">
        <div class="panel emerald">
          <h3>MajelisRoomDO Hot-Restart v2</h3>
          <ul>
            <li>• <span class="code-chip">/__internal/restart</span></li>
            <li>• <span class="code-chip">fetchMajelisDoWithCodeUpdateRetry</span></li>
            <li>• <span class="code-chip">MAJELIS_DO_CODE_VERSION = "2"</span></li>
            <li>• Mencegah state DO usang pasca deploy</li>
          </ul>
        </div>
        <div class="panel">
          <h3>Security &amp; Reader Fix</h3>
          <ul>
            <li>• Native rate-limit <span class="code-chip">429</span> + <span class="code-chip">Retry-After: 60</span></li>
            <li>• Runbook agen <span class="code-chip">/llms.txt</span> zero-secret <span style="white-space:nowrap;">mode <span class="code-chip">0600</span></span></li>
            <li>• Fix waqaf split <span class="code-chip">word_order</span> berbasis <span class="code-chip">ayah.words</span></li>
          </ul>
        </div>
        <div class="panel gold">
          <h3>Verifikasi Otomatis</h3>
          <div class="mono" style="font-size:64px;font-weight:800;color:#6EE7B7;margin:10px 0;">38/38</div>
          <p><span class="code-chip">npm run proof</span> seluruh tes lulus + <span class="code-chip">tsc --noEmit</span> bersih.</p>
        </div>
      </div>
    `,
  );

  const ch7 = wrapChapter(
    6,
    `Segregasi PSAK 109/412 &amp; WAQF DAO Base L2 Merkle Root`,
    `Akuntabilitas pengelolaan dana komunitas terpisah di <span class="code-chip">/admin</span> dengan bukti kriptografi tanpa token spekulatif.`,
    `
      <div class="grid-2">
        <div class="panel gold">
          <h3>Pemisahan Pembukuan (/admin)</h3>
          <ul>
            <li>• <strong style="color:#F5E1B8;">PSAK 109</strong> khusus pencatatan dana <strong>Infak / Sedekah</strong></li>
            <li>• <strong style="color:#6EE7B7;">PSAK 412</strong> khusus pencatatan aset &amp; komitmen <strong>Wakaf</strong></li>
            <li>• Permukaan baca Mushaf 604 hal dijaga tetap 100% bebas tombol donasi</li>
          </ul>
        </div>
        <div class="panel emerald">
          <h3>WAQF DAO Base L2 (Chain ID 8453)</h3>
          <ul>
            <li>• PII wakif dienkripsi <span class="code-chip">AES-256-GCM</span></li>
            <li>• Domain-separated <span class="code-chip">SHA-256</span> Merkle tree (<span class="code-chip">0x00</span> leaf / <span class="code-chip">0x01</span> internal)</li>
            <li>• Tanpa token spekulatif — coba langsung di <strong style="color:#6EE7B7;">https://quran.uno</strong></li>
          </ul>
        </div>
      </div>
    `,
  );

  return [
    { ...chapterMeta[0], html: ch1 },
    { ...chapterMeta[1], html: ch2 },
    { ...chapterMeta[2], html: ch3 },
    { ...chapterMeta[3], html: ch4 },
    { ...chapterMeta[4], html: ch5 },
    { ...chapterMeta[5], html: ch6 },
    { ...chapterMeta[6], html: ch7 },
  ];
}

// ============================================================================
// 4. PLAYWRIGHT RENDER + DOM OVERFLOW ASSERTION
// ============================================================================
async function renderHtmlToPng(page, html, outPath, expectedWidth, expectedHeight) {
  await page.setViewportSize({ width: expectedWidth, height: expectedHeight });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);

  const layoutCheck = await page.evaluate(
    ({ w, h }) => {
      const root = document.body.firstElementChild;
      const rootRect = root ? root.getBoundingClientRect() : null;
      const overflowing = [];
      for (const el of document.querySelectorAll("div, h1, h2, h3, p, span, li")) {
        const cs = getComputedStyle(el);
        if (cs.overflow === "hidden" || cs.overflowY === "hidden") {
          if (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) {
            overflowing.push({
              tag: el.tagName,
              cls: el.className,
              sw: el.scrollWidth,
              cw: el.clientWidth,
              sh: el.scrollHeight,
              ch: el.clientHeight,
            });
          }
        }
      }
      return {
        docOverflowW: document.documentElement.scrollWidth > w,
        docOverflowH: document.documentElement.scrollHeight > h,
        rootW: rootRect?.width ?? 0,
        rootH: rootRect?.height ?? 0,
        overflowing,
      };
    },
    { w: expectedWidth, h: expectedHeight },
  );

  if (layoutCheck.docOverflowW || layoutCheck.docOverflowH || layoutCheck.overflowing.length > 0) {
    throw new Error(
      `Layout overflow detected for ${path.basename(outPath)}: ${JSON.stringify(layoutCheck)}`,
    );
  }

  await page.screenshot({ path: outPath, type: "png" });
}

// ============================================================================
// 5. DETERMINISTIC AUDIO SYNTHESIS (16-bit PCM WAV)
// ============================================================================
function writeSynthWav(outPath, { durationSec, cueTimesSec, baseFreqHz = 146.83, ambientAmp = 0.045, chimeAmp = 0.16 }) {
  const sampleRate = 44100;
  const numChannels = 2;
  const totalSamples = Math.round(durationSec * sampleRate);
  const dataBytes = totalSamples * numChannels * 2;
  const buffer = Buffer.allocUnsafe(44 + dataBytes);

  // RIFF/WAVE Header
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * 2, 28);
  buffer.writeUInt16LE(numChannels * 2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataBytes, 40);

  // Pre-compute cue sample positions
  const cueSamples = cueTimesSec.map((sec) => Math.round(sec * sampleRate));
  const chimeMaxSamples = Math.round(2.4 * sampleRate);
  const fadeSamples = Math.round(1.2 * sampleRate);

  const twoPi = 2 * Math.PI;
  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sampleRate;

    // Smooth global fade-in & fade-out envelope to avoid clicks
    let globalEnv = 1.0;
    if (i < fadeSamples) {
      globalEnv = i / fadeSamples;
    } else if (i > totalSamples - fadeSamples) {
      globalEnv = Math.max(0, (totalSamples - i) / fadeSamples);
    }

    // Warm harmonic pad (root + fifth + octave, soft LFO breathing)
    const lfo = 0.85 + 0.15 * Math.sin(twoPi * 0.18 * t);
    const padL =
      ambientAmp *
      lfo *
      (0.60 * Math.sin(twoPi * baseFreqHz * t) +
        0.28 * Math.sin(twoPi * (baseFreqHz * 1.5) * t + 0.3) +
        0.12 * Math.sin(twoPi * (baseFreqHz * 2.0) * t + 0.8));
    const padR =
      ambientAmp *
      lfo *
      (0.60 * Math.sin(twoPi * baseFreqHz * t + 0.15) +
        0.28 * Math.sin(twoPi * (baseFreqHz * 1.5) * t + 0.6) +
        0.12 * Math.sin(twoPi * (baseFreqHz * 2.0) * t + 1.1));

    // Gentle crystal chime at chapter / scene onsets
    let chime = 0;
    for (let c = 0; c < cueSamples.length; c += 1) {
      const dtSamples = i - cueSamples[c];
      if (dtSamples >= 0 && dtSamples < chimeMaxSamples) {
        const dt = dtSamples / sampleRate;
        const attack = Math.min(1, dt / 0.015);
        const decay = Math.exp(-dt * 2.8);
        const f1 = baseFreqHz * 4; // ~587 Hz (D5)
        const f2 = baseFreqHz * 6; // ~880 Hz (A5)
        chime +=
          chimeAmp *
          attack *
          decay *
          (0.68 * Math.sin(twoPi * f1 * dt) + 0.32 * Math.sin(twoPi * f2 * dt));
      }
    }

    const left = Math.max(-0.88, Math.min(0.88, (padL + chime) * globalEnv));
    const right = Math.max(-0.88, Math.min(0.88, (padR + chime) * globalEnv));

    const offset = 44 + i * 4;
    buffer.writeInt16LE(Math.round(left * 32767), offset);
    buffer.writeInt16LE(Math.round(right * 32767), offset + 2);
  }

  fs.writeFileSync(outPath, buffer);
}

// ============================================================================
// 6. FAST SEGMENTED FFMPEG VIDEO ASSEMBLY (HOLD + 0.5s XFADE -> CONCAT + FASTSTART)
// ============================================================================
function runFfmpeg(args) {
  execFileSync("ffmpeg", args, { stdio: "pipe" });
}

function encodeSegmentedSlideVideo({
  segments,
  fps,
  crf,
  tune,
  audioWavPath,
  metadataPath,
  outMp4Path,
  tmpDir,
}) {
  const gop = fps;
  const concatLines = [];

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const hasNext = i < segments.length - 1;
    const holdDur = hasNext ? seg.durationSec - 0.5 : seg.durationSec;

    // Encode a single 0.5s MPEG-TS static unit and repeat cleanly via concat demuxer
    const numUnits = Math.round(holdDur / 0.5);
    if (Math.abs(numUnits * 0.5 - holdDur) > 1e-6) {
      throw new Error(`Segment ${i} hold duration ${holdDur}s must be a multiple of 0.5s`);
    }

    const holdUnitPath = path.join(tmpDir, `seg-${i}-hold.ts`);
    const vArgs = [
      "-y",
      "-loop",
      "1",
      "-framerate",
      String(fps),
      "-t",
      "0.5",
      "-i",
      seg.pngPath,
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      ...(tune ? ["-tune", tune] : []),
      "-crf",
      String(crf),
      "-pix_fmt",
      "yuv420p",
      "-bf",
      "0",
      "-g",
      String(gop),
      "-r",
      String(fps),
      "-f",
      "mpegts",
      holdUnitPath,
    ];
    runFfmpeg(vArgs);

    if (numUnits >= 10) {
      const unit5sPath = path.join(tmpDir, `seg-${i}-hold5s.ts`);
      const list5sPath = path.join(tmpDir, `seg-${i}-list5s.txt`);
      fs.writeFileSync(
        list5sPath,
        Array(10).fill(`file '${holdUnitPath.replaceAll("'", "'\\''")}'`).join("\n") + "\n",
        "utf8",
      );
      runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", list5sPath, "-c", "copy", unit5sPath]);
      const count5s = Math.floor(numUnits / 10);
      const rem05s = numUnits % 10;
      for (let k = 0; k < count5s; k += 1) {
        concatLines.push(`file '${unit5sPath.replaceAll("'", "'\\''")}'`);
      }
      for (let k = 0; k < rem05s; k += 1) {
        concatLines.push(`file '${holdUnitPath.replaceAll("'", "'\\''")}'`);
      }
    } else {
      for (let k = 0; k < numUnits; k += 1) {
        concatLines.push(`file '${holdUnitPath.replaceAll("'", "'\\''")}'`);
      }
    }

    if (hasNext) {
      const nextSeg = segments[i + 1];
      const fadePath = path.join(tmpDir, `seg-${i}-fade.ts`);
      runFfmpeg([
        "-y",
        "-loop",
        "1",
        "-framerate",
        String(fps),
        "-t",
        "1.0",
        "-i",
        seg.pngPath,
        "-loop",
        "1",
        "-framerate",
        String(fps),
        "-t",
        "1.0",
        "-i",
        nextSeg.pngPath,
        "-filter_complex",
        "[0:v][1:v]xfade=transition=fade:duration=0.5:offset=0.0,trim=duration=0.5[v]",
        "-map",
        "[v]",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        ...(tune ? ["-tune", tune] : []),
        "-crf",
        String(crf),
        "-pix_fmt",
        "yuv420p",
        "-bf",
        "0",
        "-g",
        String(gop),
        "-r",
        String(fps),
        "-f",
        "mpegts",
        fadePath,
      ]);
      concatLines.push(`file '${fadePath.replaceAll("'", "'\\''")}'`);
    }
  }

  const audioM4aPath = path.join(tmpDir, "audio.m4a");
  runFfmpeg([
    "-y",
    "-i",
    audioWavPath,
    "-c:a",
    "aac",
    "-ar",
    "44100",
    "-b:a",
    "128k",
    audioM4aPath,
  ]);

  const concatListPath = path.join(tmpDir, "concat.txt");
  fs.writeFileSync(concatListPath, concatLines.join("\n") + "\n", "utf8");

  const finalArgs = [
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatListPath,
    "-i",
    audioM4aPath,
    ...(metadataPath ? ["-i", metadataPath, "-map_metadata", "2"] : []),
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c",
    "copy",
    "-shortest",
    "-movflags",
    "+faststart",
    outMp4Path,
  ];
  runFfmpeg(finalArgs);
}

function writeYoutubeChapterMetadata(chapters, outMetaPath) {
  let offsetMs = 0;
  const lines = [";FFMETADATA1", "title=Bedah Arsitektur quran.uno v1.2.0"];
  for (const ch of chapters) {
    const startMs = offsetMs;
    const endMs = offsetMs + Math.round(ch.durationSec * 1000);
    lines.push("[CHAPTER]", "TIMEBASE=1/1000", `START=${startMs}`, `END=${endMs}`, `title=${ch.ts} - ${ch.short}`);
    offsetMs = endMs;
  }
  fs.writeFileSync(outMetaPath, lines.join("\n") + "\n", "utf8");
}

// ============================================================================
// MAIN
// ============================================================================
async function main() {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(opts.outDir, { recursive: true });
  if (opts.framesDir) {
    fs.mkdirSync(opts.framesDir, { recursive: true });
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "tabligh-ep20261204-"));
  const ttDir = path.join(tmpRoot, "tiktok");
  const ytDir = path.join(tmpRoot, "youtube");
  fs.mkdirSync(ttDir, { recursive: true });
  fs.mkdirSync(ytDir, { recursive: true });

  const tStart = Date.now();
  const { chromium } = await loadPlaywright();
  const executablePath = resolveChromiumExecutable(chromium);
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });

  try {
    const page = await browser.newPage();

    // 1. Instagram Carousel (1080x1350, 5 slides)
    const igSlides = buildInstagramSlides();
    for (let i = 0; i < igSlides.length; i += 1) {
      const slidePath = path.join(opts.outDir, `slide-${i + 1}.png`);
      await renderHtmlToPng(page, igSlides[i], slidePath, 1080, 1350);
      console.log(`[IG] Rendered ${slidePath}`);
    }

    // 2. TikTok Vertical Frames (1080x1920, 6 scenes)
    const ttHtmls = buildTikTokScenes();
    // Exact scene lengths totaling 55.0s (since crossfades are embedded within each 0.5s slot):
    // 9.0 + 9.0 + 9.5 + 9.5 + 9.0 + 9.0 = 55.0s
    const ttDurations = [9.0, 9.0, 9.5, 9.5, 9.0, 9.0];
    const ttSegments = [];
    for (let i = 0; i < ttHtmls.length; i += 1) {
      const pngPath = path.join(ttDir, `scene-${i + 1}.png`);
      await renderHtmlToPng(page, ttHtmls[i], pngPath, 1080, 1920);
      if (opts.framesDir) {
        fs.copyFileSync(pngPath, path.join(opts.framesDir, `tiktok-scene-${i + 1}.png`));
      }
      ttSegments.push({ pngPath, durationSec: ttDurations[i] });
    }

    // 3. YouTube 16:9 Chapter Frames (1920x1080, 7 chapters)
    const ytChapters = buildYouTubeChapters();
    const ytSegments = [];
    for (let i = 0; i < ytChapters.length; i += 1) {
      const pngPath = path.join(ytDir, `chapter-${i + 1}.png`);
      await renderHtmlToPng(page, ytChapters[i].html, pngPath, 1920, 1080);
      if (opts.framesDir) {
        fs.copyFileSync(pngPath, path.join(opts.framesDir, `youtube-chapter-${i + 1}.png`));
      }
      ytSegments.push({ ...ytChapters[i], pngPath });
    }

    await browser.close();

    // 4. Synthesize Audio & Assemble TikTok MP4 (55.0s, 30fps, faststart)
    const ttCueTimes = [0, 9.0, 18.0, 27.5, 37.0, 46.0];
    const ttAudioPath = path.join(ttDir, "audio.wav");
    writeSynthWav(ttAudioPath, {
      durationSec: 55.0,
      cueTimesSec: ttCueTimes,
      baseFreqHz: 146.83,
      ambientAmp: 0.04,
      chimeAmp: 0.14,
    });
    const ttOutPath = path.join(opts.outDir, "vertical-9x16.mp4");
    encodeSegmentedSlideVideo({
      segments: ttSegments,
      fps: 30,
      crf: 22,
      tune: "stillimage",
      audioWavPath: ttAudioPath,
      metadataPath: null,
      outMp4Path: ttOutPath,
      tmpDir: ttDir,
    });
    console.log(`[TT] Rendered ${ttOutPath}`);

    // 5. Synthesize Audio & Assemble YouTube MP4 (495.0s / 08:15, 24fps, faststart, 7 chapters)
    const ytTotalSec = ytSegments.reduce((acc, s) => acc + s.durationSec, 0);
    const ytCueTimes = [0, 75, 150, 240, 345, 420, 480];
    const ytAudioPath = path.join(ytDir, "audio.wav");
    writeSynthWav(ytAudioPath, {
      durationSec: ytTotalSec,
      cueTimesSec: ytCueTimes,
      baseFreqHz: 130.81,
      ambientAmp: 0.032,
      chimeAmp: 0.12,
    });
    const ytMetaPath = path.join(ytDir, "chapters.txt");
    writeYoutubeChapterMetadata(ytSegments, ytMetaPath);
    const ytOutPath = path.join(opts.outDir, "landscape-16x9.mp4");
    encodeSegmentedSlideVideo({
      segments: ytSegments,
      fps: 24,
      crf: 26,
      tune: "stillimage",
      audioWavPath: ytAudioPath,
      metadataPath: ytMetaPath,
      outMp4Path: ytOutPath,
      tmpDir: ytDir,
    });
    console.log(`[YT] Rendered ${ytOutPath} (${ytTotalSec}s, ${ytSegments.length} chapters)`);

    const elapsedSec = ((Date.now() - tStart) / 1000).toFixed(2);
    console.log(`Completed all 3 asset sets in ${elapsedSec}s`);
  } finally {
    await browser.close().catch(() => {});
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
