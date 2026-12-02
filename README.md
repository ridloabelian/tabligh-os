# tabligh-os

**Agentic Omnichannel Content Distribution, Repurposing & Human-Governed Publishing OS**  
Operasionalisasi **Pilar 4 *Tabligh — Bi qadri 'uqulihim***: menyampaikan satu tesis inti dengan adaptasi native sesuai karakteristik audiens tiap kanal di ekosistem Indonesia & Global.

[![CI](https://github.com/ridloabelian/tabligh-os/actions/workflows/ci.yml/badge.svg)](https://github.com/ridloabelian/tabligh-os/actions/workflows/ci.yml)
![Node >= 22](https://img.shields.io/badge/node-%3E%3D22.5-298D6B)
![License MIT](https://img.shields.io/badge/license-MIT-C19F65)

---

## Mengapa `tabligh-os`?

Terinspirasi dari pola terbaik `CzzzzzzJ/mdldm-maitian` dan dirancang ulang dari *First Principles*:

1. **Lintas OS (Linux `systemd` & macOS `launchd`)** — berjalan di Node.js >= 22 + TypeScript + Hono + `node:sqlite`, tanpa ketergantungan macOS.
2. **9 Kanal Global & Indonesia-First** — YouTube (`long` & `shorts`), Instagram (`reels` & `carousel`), TikTok (`video` & `photo_carousel`), X (`tweet`, `thread`, `article`), LinkedIn, Threads, Facebook (`post` & `reels`), WhatsApp Channel, serta CMS EmDash (`ridlo.id`).
3. **Hybrid Dual-Transport + Physical Approval Gate** — API resmi dijadwalkan/dipublikasikan otomatis setelah lulus validator deterministik, sementara platform anti-bot ketat (TikTok Web & IG Trending Audio) wajib berhenti di **`PENDING_HUMAN_CLICK`** dengan staging paket + CDP Draft-Filler (tanpa pernah menyimpan password).
4. **Atribusi `edge-funnel` Otomatis** — setiap URL keluar pada `publish.json` disuntik parameter `?utm_source=<platform>&utm_medium=social&utm_campaign=<episode_id>&ef_ep=<episode_id>`.
5. **Notifikasi Interaktif Indonesia-First** — status kartu rilis terkirim ke **WhatsApp (`waflare` webhook)** & **Telegram Bot API**.
6. **1 Project × 8 Pinned Antigravity Sessions** — 1 ruang kerja `tabligh-os` melayani 1 sesi `[00-Hulu]` + 7 sesi spesialis kanal sosial media dengan *progressive disclosure* lewat `.agents/skills/tabligh-repurpose/`.

---

## Arsitektur Sistem

```mermaid
flowchart LR
  SRC["Source Content (.md / 9:16 Video Manifest)"] --> INGEST["tabligh ingest + UTM edge-funnel"]
  INGEST --> PJ["publish.json (9 Native Targets)"]
  PJ --> VAL["Deterministic Validator (Limits, Aspect, MP4 moov faststart, SHA-256)"]
  VAL --> DB[("SQLite State Machine (data/tabligh.db)")]
  DB -->|"Official API Channels"| API["Official API Transport (YT, X, LinkedIn, Meta IG/Threads/FB, EmDash, WA)"]
  DB -->|"High-Risk Anti-Bot"| CDP["CDP Draft-Filler + Human Approval Queue"]
  API --> PUB["SCHEDULED / PUBLISHED"]
  CDP --> GATE["PENDING_HUMAN_CLICK (Physical Approval Gate)"]
  GATE -->|"Human Click + tabligh mark"| PUB
  PUB --> NOTIFY["waflare WhatsApp Webhook & Telegram Bot"]
  DB <--> UI["Editorial Dark Control Plane (:8791)"]
```

---

## Quickstart 5 Detik (`npm run demo`)

Lihat seluruh Control Plane, Human Approval Queue ("Siap Klik Publish"), Matriks 9 Kanal, dan Healthcheck **tanpa kredensial API apa pun**:

```bash
git clone https://github.com/ridloabelian/tabligh-os.git
cd tabligh-os
npm install
npm run demo
```

Buka browser ke **[http://localhost:8791](http://localhost:8791)**.

---

## Alur CLI Lengkap (`tabligh`)

```bash
# 1. Ingest esai Markdown (ridlo.id frontmatter) atau manifest video 9:16
npm run tabligh -- ingest examples/wakaf-produktif.md --out publish.json

# 2. Validasi deterministik (batas karakter, aspect ratio, MP4 moov faststart, anti-dobel SHA-256)
npm run tabligh -- validate publish.json

# 3. Simpan paket tervalidasi ke SQLite state store
npm run tabligh -- plan publish.json

# 4. Jalankan state machine (simulasi --dry-run atau live, filter --only x,linkedin)
#    Untuk kanal CDP (TikTok / IG trending audio), otomatis upload media + isi caption + verifikasi read-back via WebSocket CDP lalu berhenti di PENDING_HUMAN_CLICK
npm run tabligh -- run publish.json --dry-run
npm run tabligh -- run publish.json --only x,linkedin,emdash

# 5. Bridge Obsidian Markdown -> Draft X Long Article (Draft.js React Fiber + guard zero-width \u200B)
npm run tabligh -- x-article examples/wakaf-produktif.md --episode-id ep-wakaf-produktif --dry-run
# atau langsung isi tab x.com/compose/articles lewat Chrome CDP lokal (tanpa klik Publish):
npm run tabligh -- x-article /path/to/note.md --vault ~/github/obsidian --cdp

# 6. Konfirmasi manual setelah operator klik Publish di TikTok / IG Trending Audio
npm run tabligh -- mark ep-wakaf-produktif-cashflow-riil tiktok PUBLISHED --url "https://www.tiktok.com/@ridloabelian/video/123"

# 7. Periksa kesiapan token API, waflare/Telegram webhook, Chrome CDP, dan Cloudflare Access JWT
npm run tabligh -- doctor

# 8. Jalankan server Control Plane di port default :8791
npm run tabligh -- serve --port 8791
```

---

## Fitur `v0.2.0` – `v0.3.0`

1. **Facebook Page & Reels Adapter (`v0.3.0`)**: Dukungan penuh kanal `facebook` (`post` <= `63.206` char dan `reels` `9:16` faststart MP4) via Meta Graph API (`/{pageId}/feed` & `/{pageId}/video_reels` memakai `META_GRAPH_TOKEN` + `FACEBOOK_PAGE_ID`).
2. **Omnichannel Antigravity Workspace (`v0.3.0`)**: Auto-discovery `.agents/skills/tabligh-repurpose/` dengan 8 playbook spesialis kanal (*progressive disclosure*), peta sesi `channels/SESSION-MAP.md` (`1 Hulu + 7 Hilir`), dan log evaluasi hook di `channels/<kanal>/README.md`.
3. **Zero-Dependency Cloudflare Access JWT Auth (`src/server/access.ts`)**: Saat `CF_ACCESS_TEAM` dan `CF_ACCESS_AUD` diisi (mode non-demo), semua endpoint web & REST API selain `/api/health` wajib membawa JWT `RS256` terverifikasi terhadap JWKS `/cdn-cgi/access/certs` (mendukung header `cf-access-jwt-assertion`, cookie `CF_Authorization`, dan opsional `CF_ACCESS_ALLOWED_EMAILS`).
4. **Real WebSocket CDP Draft-Filler (`src/transports/cdp-client.ts` & `src/transports/cdp-draft.ts`)**: Terhubung ke Chrome CDP target `webSocketDebuggerUrl` memakai WebSocket bawaan Node >= 22 (`DOM.setFileInputFiles`, `Input.insertText` + `Enter`, dan verifikasi *read-back* sebelum berhenti wajib di `PENDING_HUMAN_CLICK`).
5. **Obsidian → X Long Article Bridge (`src/core/x-article.ts` + `POST /api/x-article/parse`)**: Mengubah catatan Obsidian (frontmatter, `[[wikilink|Alias]]`, embed `![[gambar]]`, quote, list) dengan injeksi UTM `edge-funnel` ke HTML berurutan + injector Draft.js berbasis React Fiber (`__reactFiber*`) dengan guard `\u200B` anti-konflik Markdown X.
6. **Agent-First Onboarding ([`agent-install.md`](agent-install.md))**: Instruksi terstruktur untuk coding agent (`Claude Code`, `Antigravity`, `OpenCode`, `Codex`) dengan batas serah-terima manusia yang eksplisit.

```text
Prompt untuk Agent:
Baca https://raw.githubusercontent.com/ridloabelian/tabligh-os/main/agent-install.md lalu jalankan instalasi sesuai panduan tersebut dan laporkan langkah serah-terima manusia.
```

---

## Matriks Transport: Official API vs Physical Approval Gate

| Kanal | Subformat | Batas Utama | Transport Default | Status Terminal Runner |
| :--- | :--- | :--- | :--- | :--- |
| **YouTube** | `long`, `shorts` | Judul `<= 100`, Desk `<= 5000`, `shorts` `9:16 <= 180s` | `official_api` | `SCHEDULED` / `PUBLISHED` |
| **X** | `tweet`, `thread`, `article` | Tweet/Item `<= 280`, Article `<= 25000` | `official_api` | `PUBLISHED` |
| **LinkedIn** | `post`, `article` | Body `<= 3000` | `official_api` | `SCHEDULED` / `PUBLISHED` |
| **Instagram** | `reels`, `carousel` | Caption `<= 2200`, Hashtag `<= 30` | `official_api` (`cdp_draft` jika `useTrendingAudio`) | `PUBLISHED` / `PENDING_HUMAN_CLICK` |
| **TikTok** | `video`, `photo_carousel` | Caption `<= 2200`, Media `9:16` faststart | **`cdp_draft`** | **`PENDING_HUMAN_CLICK`** |
| **Threads** | `post`, `thread` | Post/Item `<= 500` | `official_api` | `PUBLISHED` |
| **Facebook** | `post`, `reels` | Body `<= 63206`, `reels` `9:16` faststart | `official_api` | `SCHEDULED` / `PUBLISHED` |
| **WhatsApp Channel** | `broadcast` | Body `<= 4096` | `official_api` (`waflare`) | `PUBLISHED` |
| **EmDash CMS** | `posts`, `notes` | Title `<= 160`, `slug` kebab-case, Body `>= 50` | `official_api` | `PUBLISHED` |

---

## Integrasi `edge-funnel`, `waflare` & Telegram

### Atribusi `edge-funnel`
Semua URL di `ctaUrl`, `body`, dan `threadItems` otomatis disuntik query parameter standar oleh [`src/core/utm.ts`](src/core/utm.ts) secara idempoten (aman dipanggil berulang tanpa duplikasi key):

```text
https://ridlo.id/posts/wakaf-produktif?utm_source=x&utm_medium=social&utm_campaign=ep-2026-wakaf-produktif&ef_ep=ep-2026-wakaf-produktif
```

### Webhook WhatsApp (`waflare`) & Telegram
Setiap siklus `run` mengirim kartu status ke:
- **`WAFLARE_WEBHOOK_URL`**: Payload JSON `{ event: "tabligh.release_status", episodeId, to, text, approvalQueueCount, dashboardUrl, jobs }`
- **Telegram Bot API**: `POST https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/sendMessage` dengan format HTML ringkas + tombol inline ke Control Plane `http://localhost:8791`.

---

## Deployment Lintas OS (`systemd` & `launchd`)

- **Linux (`systemd --user`)**: Template tersedia di [`deploy/systemd/tabligh-os.service`](deploy/systemd/tabligh-os.service), [`deploy/systemd/tabligh-os-runner.service`](deploy/systemd/tabligh-os-runner.service), dan [`deploy/systemd/tabligh-os-runner.timer`](deploy/systemd/tabligh-os-runner.timer).
- **macOS (`launchd`)**: Template tersedia di [`deploy/launchd/id.ridlo.tabligh-os.plist`](deploy/launchd/id.ridlo.tabligh-os.plist).

---

## Agent Skill & 8 Sesi Pinned Antigravity

Agent coding (`Claude Code`, `saif-agent`, `OpenCode`, `Antigravity`) secara otomatis menemukan skill utama di [`.agents/skills/tabligh-repurpose/SKILL.md`](.agents/skills/tabligh-repurpose/SKILL.md) (beserta mirror [`skills/tabligh-repurpose/SKILL.md`](skills/tabligh-repurpose/SKILL.md)), playbook spesialis per kanal di `.agents/skills/tabligh-repurpose/references/`, peta sesi [`channels/SESSION-MAP.md`](channels/SESSION-MAP.md), dan log evaluasi di `channels/<kanal>/README.md`.

---

## Pengujian & Verifikasi

```bash
npm run typecheck
npm run build
npm test
```

## Lisensi

[MIT](LICENSE) — Copyright (c) 2026 Ridlo Abelian.
