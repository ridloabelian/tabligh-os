# Panduan Setup Token API, Webhook & Chrome CDP (`tabligh-os`)

Runbook operasional tanpa rahasia (*zero-secret*) untuk mengisi `.env` di mesin operator (`saif-group` / MacBook) berdasarkan perilaku aktual kode di [`src/transports/official-api.ts`](../src/transports/official-api.ts), [`src/transports/cdp-draft.ts`](../src/transports/cdp-draft.ts), [`src/notifications/notifier.ts`](../src/notifications/notifier.ts), [`src/server/access.ts`](../src/server/access.ts), dan [`src/core/doctor.ts`](../src/core/doctor.ts).

> **Aturan Keras Zero-Secret:** Jangan pernah menempelkan token, cookie, atau isi `.env` ke prompt atau chat AI. Seluruh pengisian `.env` dilakukan langsung oleh operator di shell lokal dengan permission `0600`.

---

## 0. Persiapan File `.env` (Oleh Operator di `saif-group`)

Jalankan di `/home/ridlo/github/tabligh-os`:

```bash
umask 077 && ([ -f .env ] || cp .env.example .env) && chmod 600 .env
```

Template acuan tersedia di [`.env.example`](../.env.example). Setelah mengedit `.env`, selalu verifikasi kesiapan tanpa mencetak nilai rahasia lewat:

```bash
npm run tabligh -- doctor
```

---

## Tier 1 — Kanal & Notifikasi yang Langsung Jalan End-to-End via `tabligh run`

Kanal di bawah ini sudah kompatibel langsung dengan implementasi HTTP adapter saat ini di [`src/transports/official-api.ts`](../src/transports/official-api.ts) dan [`src/notifications/notifier.ts`](../src/notifications/notifier.ts):

### 1. X / Twitter (`X_BEARER_TOKEN`)
- **Kode terkait:** `src/transports/official-api.ts` (`POST https://api.x.com/2/tweets`, thread berantai via `reply.in_reply_to_tweet_id`).
- **Kredensial yang wajib dipakai:** **OAuth 2.0 User Context Access Token** dengan scope `tweet.read`, `tweet.write`, `users.read` (plus `offline.access` bila ingin refresh berkala).
- **Jebakan umum:** Jangan gunakan *App-Only Bearer Token* dari X Developer Portal — endpoint `POST /2/tweets` menolaknya dengan `HTTP 403`. Perhatikan juga masa kedaluwarsa token OAuth 2.0 X (umumnya ~2 jam jika tanpa refresh flow).

### 2. LinkedIn (`LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_AUTHOR_URN`)
- **Kode terkait:** `src/transports/official-api.ts` (`POST https://api.linkedin.com/rest/posts`, header `Linkedin-Version: 202502` dan `X-Restli-Protocol-Version: 2.0.0`).
- **Scope OAuth 2.0:** `w_member_social`, `openid`, `profile`.
- **Wajib isi `LINKEDIN_AUTHOR_URN`:** Ambil nilai `sub` dari `GET https://api.linkedin.com/v2/userinfo` lalu isi ke `.env` sebagai:
  ```dotenv
  LINKEDIN_AUTHOR_URN=urn:li:person:<sub_id>
  ```
  *(Jangan biarkan kosong — fallback `urn:li:person:me` di kode ditolak oleh endpoint `/rest/posts`.)*

### 3. Facebook Page Text Post (`META_GRAPH_TOKEN`, `FACEBOOK_PAGE_ID`)
- **Kode terkait:** `src/transports/official-api.ts` (`POST https://graph.facebook.com/v22.0/${pageId}/feed`).
- **Kredensial:** Page Access Token berizin `pages_manage_posts` dan `pages_read_engagement` (atau System User Token Business Manager dengan akses ke Page) serta ID numerik Page di `FACEBOOK_PAGE_ID`.
- **Catatan format:** Format `facebook:post` (`body` + `ctaUrl`) berjalan langsung via `/{pageId}/feed`. Untuk `facebook:reels`, lihat catatan upload biner di Tier 2.

### 4. WhatsApp Channel (`WAFLARE_CHANNEL_WEBHOOK_URL`, `WAFLARE_AUTH_TOKEN`)
- **Kode terkait:** `src/transports/official-api.ts` (`POST` ke `WAFLARE_CHANNEL_WEBHOOK_URL` atau fallback `WAFLARE_WEBHOOK_URL` dengan payload `{ event: "tabligh.whatsapp_channel_broadcast", episodeId, text, ctaUrl, scheduledAt }`).
- **Kredensial:** URL endpoint webhook `waflare` tujuan broadcast channel dan bearer token opsional di `WAFLARE_AUTH_TOKEN`.

### 5. Notifikasi Status Rilis (`WAFLARE_WEBHOOK_URL` / `TELEGRAM_BOT_TOKEN`)
- **Kode terkait:** `src/notifications/notifier.ts` (`sendReleaseNotifications`).
- **WhatsApp (`waflare`):** Isi `WAFLARE_WEBHOOK_URL`, opsional `WAFLARE_AUTH_TOKEN`, dan `WAFLARE_TARGET_JID` untuk menerima kartu ringkas status rilis (`event: "tabligh.release_status"`).
- **Telegram Bot API:** Isi `TELEGRAM_BOT_TOKEN` (dari `@BotFather`) dan `TELEGRAM_CHAT_ID` untuk mengirim ringkasan HTML + tombol menuju `TABLIGH_DASHBOARD_URL` (`http://localhost:8791`).

### 6. EmDash CMS (`EMDASH_URL`, `EMDASH_TOKEN`)
- **Kode terkait:** `src/transports/official-api.ts` (`POST ${baseUrl}/api/emdash/v1/collections/${collection}/entries`).
- **Status untuk Episode 1 (`ep-20261204-quran-uno-v120`):** Opsional untuk CLI karena entri `posts/quran-uno-v120-tahfizh-suite-dual-runtime-zero-dependency` sudah `PUBLISHED` live di `ridlo.id` dan sudah berstatus `PUBLISHED` di `./data/tabligh.db`.

---

## Tier 2 — Batasan Adapter `official-api.ts` Saat Ini (Wajib Diketahui Sebelum Mengisi Token)

Tiga kanal di bawah ini memiliki parameter `.env` yang terbaca oleh `tabligh doctor`, tetapi adapter di [`src/transports/official-api.ts`](../src/transports/official-api.ts) saat ini masih memakai JSON stub single-call yang belum menangani protokol upload/publish multi-langkah resmi:

1. **Threads (`META_GRAPH_TOKEN`, `THREADS_USER_ID`)**
   - **Kondisi kode (`src/transports/official-api.ts`):** Mengirim 1x `POST https://graph.threads.net/v1.0/${accountId}/threads_publish` memakai `META_GRAPH_TOKEN` dan hanya mengirim `target.body` (mengabaikan `target.threadItems`).
   - **Realita API Threads:** Memakai OAuth token Threads khusus (`threads_basic`, `threads_content_publish`) serta alur 2-langkah (`POST /{userId}/threads` untuk membuat container → `POST /{userId}/threads_publish` untuk terbit, diulang dengan `reply_to_id` untuk format `thread`).
   - **Rekomendasi operator:** Untuk rilis sekarang, copy-paste 3 item dari [`ep-20261204-quran-uno-v120-launch-kit.md`](../data/bundles/ep-20261204-quran-uno-v120-launch-kit.md) lalu jalankan `npm run tabligh -- mark ep-20261204-quran-uno-v120 threads PUBLISHED --url "<url>"` — atau upgrade adapter Threads 2-step di PR terpisah.

2. **Instagram Carousel (`META_GRAPH_TOKEN`, `INSTAGRAM_IG_USER_ID`)**
   - **Kondisi kode (`src/transports/official-api.ts`):** Mengirim 1x `POST https://graph.facebook.com/v22.0/${accountId}/media_publish` dengan array `media` path lokal (`assets/.../slide-1..5.png`).
   - **Realita Instagram Graph API:** Membutuhkan URL gambar publik (HTTPS) untuk membuat item container per slide (`POST /{igUserId}/media`), lalu membuat carousel container (`media_type=CAROUSEL`), lalu `POST /{igUserId}/media_publish`.
   - **Rekomendasi operator:** Upload manual `slide-1.png`..`slide-5.png` + caption dari launch kit (atau ubah ke `transport: "cdp_draft"` bila memakai trending audio), lalu `npm run tabligh -- mark ep-20261204-quran-uno-v120 instagram PUBLISHED --url "<url>"`.

3. **YouTube Long Video (`YOUTUBE_ACCESS_TOKEN`)**
   - **Kondisi kode (`src/transports/official-api.ts`):** Mengirim `POST https://www.googleapis.com/youtube/v3/videos?part=snippet,status` hanya berisi JSON metadata `snippet` + `status` tanpa upload biner MP4.
   - **Realita YouTube Data API v3:** Membutuhkan upload biner multipart/resumable ke `https://upload.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status`.
   - **Rekomendasi operator:** Upload `data/bundles/assets/ep-20261204-quran-uno-v120/landscape-16x9.mp4` + judul, deskripsi timestamp, dan tag secara manual di YouTube Studio, lalu jalankan `npm run tabligh -- mark ep-20261204-quran-uno-v120 youtube PUBLISHED --url "<url>"` — atau tambahkan resumable uploader di PR terpisah.

---

## Tier 3 — Chrome CDP (`CHROME_CDP_URL`) untuk TikTok & X Long Article

`tabligh-os` menerapkan **Physical Approval Gate** ([`src/transports/cdp-draft.ts`](../src/transports/cdp-draft.ts)): platform `tiktok` (dan `instagram` bila `useTrendingAudio: true`) **tidak pernah klik Publish otomatis** dan wajib berhenti di `PENDING_HUMAN_CLICK`.

> **Fakta host:** VPS `saif-group` berjalan headless tanpa binary `google-chrome` / `chromium` lokal (`which google-chrome chromium chromium-browser` kosong). Chrome dijalankan di **MacBook operator** lalu diteruskan ke loopback VPS, atau operator menjalankan command `tabligh` CDP langsung di MacBook.

### Opsi A (Paling Bersih untuk Upload File Lokal via `DOM.setFileInputFiles`): Jalankan Chrome + `tabligh` di MacBook
`DOM.setFileInputFiles` membaca path file lokal pada mesin tempat Chrome berjalan. Jika `vertical-9x16.mp4` ada di MacBook (mis. clone `tabligh-os` + aset hasil `node scripts/render-ep-20261204-media.mjs`):

1. Buka Chrome profil khusus `tabligh` di MacBook dan **login manual sekali** ke TikTok Studio (`https://www.tiktok.com/tiktokstudio/upload`), Instagram, dan X:
   ```bash
   /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
     --remote-debugging-address=127.0.0.1 \
     --remote-debugging-port=9222 \
     --user-data-dir="$HOME/.chrome-tabligh-profile"
   ```
2. Verifikasi endpoint CDP loopback merespons:
   ```bash
   curl -sS http://127.0.0.1:9222/json/version
   ```
3. Jalankan di MacBook (dengan `CHROME_CDP_URL=http://127.0.0.1:9222` di `.env` lokal):
   ```bash
   npm run tabligh -- doctor
   npm run tabligh -- run data/bundles/ep-20261204-quran-uno-v120.json --only tiktok
   ```
   `tabligh-os` akan membuka tab studio, mengunggah `vertical-9x16.mp4`, mengisi caption, memverifikasi *read-back*, dan **berhenti di `PENDING_HUMAN_CLICK`**.
4. Cek draft di browser, pilih audio / cover bila perlu, klik **Publish** secara manual, lalu catat URL live-nya:
   ```bash
   npm run tabligh -- mark ep-20261204-quran-uno-v120 tiktok PUBLISHED --url "https://www.tiktok.com/@<handle>/video/<id>"
   ```

### Opsi B (Chrome di MacBook + `tabligh-os` Tetap di VPS `saif-group`)
1. Jalankan Chrome di MacBook hanya terikat ke `127.0.0.1:9222` (jangan pernah `--remote-debugging-address=0.0.0.0`).
2. Buat SSH reverse tunnel dari MacBook ke VPS:
   ```bash
   ssh -N -R 127.0.0.1:9222:127.0.0.1:9222 ridlo@<host-vps>
   ```
3. Cek dari VPS `saif-group`:
   ```bash
   curl -sS http://127.0.0.1:9222/json/version
   npm run tabligh -- doctor
   ```
   **Catatan penting:** Pada Opsi B, `tabligh` di VPS tetap membuka tab studio dan mengisi caption, namun bila path `vertical-9x16.mp4` di MacBook tidak identik dengan path di VPS, unggah MP4 secara manual di tab browser tersebut (atau gunakan fallback **Human Approval Queue** di Control Plane `:8791`).

---

## Tier 4 — Keamanan Control Plane `:8791` (`CF_ACCESS_*`)

Sebelum mengekspos Control Plane (`npm start` di `127.0.0.1:8791`) melalui Cloudflare Tunnel, wajib isi di `.env`:

```dotenv
CF_ACCESS_TEAM=<team-name>.cloudflareaccess.com
CF_ACCESS_AUD=<application-audience-tag>
CF_ACCESS_ALLOWED_EMAILS=ridlofalaky@gmail.com
```

Saat `CF_ACCESS_TEAM` dan `CF_ACCESS_AUD` terisi pada mode non-demo, `cloudflareAccessMiddleware` ([`src/server/access.ts`](../src/server/access.ts)) otomatis menolak seluruh route web & API (kecuali `/api/health`) tanpa JWT `RS256` terverifikasi.

---

## Checklist Verifikasi Operator Setelah Mengisi `.env`

```bash
# 1. Cek readiness seluruh token, webhook, CDP, dan Cloudflare Access
npm run tabligh -- doctor

# 2. Pastikan validasi penuh (termasuk dimensi gambar & MP4 faststart) tetap valid
npm run tabligh -- validate data/bundles/ep-20261204-quran-uno-v120.json

# 3. Eksekusi hanya kanal Tier 1 yang sudah berstatus [OK]
npm run tabligh -- run --only x,linkedin,facebook,whatsapp_channel

# 4. Kanal manual / CDP ditandai PUBLISHED setelah URL live terkonfirmasi
npm run tabligh -- mark ep-20261204-quran-uno-v120 <platform> PUBLISHED --url "<url-live>"
```
