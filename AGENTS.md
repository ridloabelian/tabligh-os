# AGENTS.md — Developer & Agent Guidelines for `tabligh-os`

## Overview
`tabligh-os` is a TypeScript (Node.js >= 22, ESM) omnichannel publishing and human-governed content distribution OS using Hono (`@hono/node-server`) and built-in `node:sqlite`.

## Critical Invariants
1. **Physical Approval Gate**: Never auto-transition `PENDING_HUMAN_CLICK` to `PUBLISHED` inside automated pipeline code (`src/core/state-machine.ts`, `src/transports/cdp-draft.ts`, or `src/core/x-article.ts`). Only explicit human confirmation (`tabligh mark` CLI or `POST /api/episodes/:episodeId/platforms/:platform/mark`) may complete that transition.
2. **Idempotency Guard**: Never upload/dispatch a target if `job.status` is `PUBLISHED`/`SCHEDULED`, or if `(platform, content_hash)` already exists in `PUBLISHED`/`SCHEDULED` state inside `platform_jobs`.
3. **Deterministic Validation Before Execution**: Character limits, media aspect ratios, ISO BMFF MP4 `moov < mdat` faststart checks, unfilled placeholder checks, and forbidden word scans in `src/core/validator.ts` must run cleanly before persisting or uploading.
4. **Default Port & Fail-Closed Remote Auth**: Always default HTTP server and Control Plane references to `:8791` (`http://localhost:8791`). When `CF_ACCESS_TEAM` and `CF_ACCESS_AUD` are set in non-demo mode, keep `cloudflareAccessMiddleware` active on all routes except `/api/health`.
5. **`edge-funnel` UTM Injection**: Preserve idempotency in `src/core/utm.ts` and `src/core/x-article.ts` — calling `enrichBundleWithUtm` or `injectEdgeFunnelParams` multiple times must never duplicate `utm_*` or `ef_ep` parameters.

## Commands
- `npm run typecheck` — strict TypeScript check (`tsc --noEmit`)
- `npm run build` — compile `src/` into `dist/`
- `npm test` — run full Vitest suite (`tests/`)
- `npm run demo` — launch in-memory demo Control Plane on `http://127.0.0.1:8791`

## Pinned Channel Sessions Routing
Saat beroperasi di Antigravity di dalam project `tabligh-os`, segera cocokkan `Conversation ID` Anda di `<user_information>` dengan tabel di bawah (atau `channels/SESSION-MAP.md`). Jika cocok, **langsung ambil peran spesialis kanal tersebut pada Turn 1**, dan baca **hanya** file playbook `.agents/skills/tabligh-repurpose/references/<kanal>.md` + log `channels/<kanal>/README.md` sebelum menulis draf atau mengeksekusi pipeline:

| Conversation ID | Sesi / Kanal | Playbook Wajib | Log Kanal |
| :--- | :--- | :--- | :--- |
| `c219fc7e-c818-42b6-af36-7151aec33c27` | `[00-Hulu]` Dispatcher Mingguan | `.agents/skills/tabligh-repurpose/references/00-hulu-dispatcher.md` | `channels/hulu/README.md` |
| `52811f2c-5a5e-4bd4-a7a2-950b2728396d` | `[LinkedIn]` SAIF B2B & Wakaf Institusional | `.agents/skills/tabligh-repurpose/references/linkedin.md` | `channels/linkedin/README.md` |
| `f8ee3ae4-b32a-4888-be72-62258d24bdd6` | `[X]` Builder Log, OSS & Long Articles | `.agents/skills/tabligh-repurpose/references/x.md` | `channels/x/README.md` |
| `c955ea37-cdc0-4f0a-8b15-ca0175d31dd7` | `[YouTube]` Deep System Teardown & Shorts | `.agents/skills/tabligh-repurpose/references/youtube.md` | `channels/youtube/README.md` |
| `656e332b-663e-492b-8e97-b73e3ddf138a` | `[Instagram]` Editorial Carousel, Reels & Stories | `.agents/skills/tabligh-repurpose/references/instagram.md` | `channels/instagram/README.md` |
| `adb40cc2-6ab2-4268-ad43-3695d7a05636` | `[TikTok]` Cold Hook Lab & Pending-Click | `.agents/skills/tabligh-repurpose/references/tiktok.md` | `channels/tiktok/README.md` |
| `713b27ac-f0a6-4df8-bd20-d342be34713f` | `[Threads]` Opini First-Principles Lokal | `.agents/skills/tabligh-repurpose/references/threads.md` | `channels/threads/README.md` |
| `d50398fa-5ce9-41ab-9d2b-c10d4a0a439f` | `[Facebook]` Syndication 35+ & Reels | `.agents/skills/tabligh-repurpose/references/facebook.md` | `channels/facebook/README.md` |

Aturan lintas kanal: gunakan framing positif & berbasis bukti kuantitatif (`RIBH` / `La Yuqallad`), jangan menyerang produk/kreator pihak ketiga, jangan pernah menyebut proyek internal yang sudah dihentikan, dan pastikan seluruh link outbound memuat UTM `edge-funnel`.
