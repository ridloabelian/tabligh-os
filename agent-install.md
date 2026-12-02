# Agent-First Installation & Onboarding (`tabligh-os`)

Panduan ini dirancang untuk dibaca langsung oleh coding agent (`Claude Code`, `Antigravity`, `OpenCode`, `Codex`, atau `saif-agent`) agar instalasi berjalan deterministik tanpa menebak langkah.

## 1. Langkah Otomatis (Dapat Dijalankan Agent)

Jalankan secara berurutan di mesin Linux (`systemd --user`) atau macOS (`launchd`):

1. **Verifikasi prasyarat runtime (`Node.js >= 22.5` + `node:sqlite`)**:
   ```bash
   node -v
   node -e "import('node:sqlite').then(() => console.log('node:sqlite OK'))"
   ```
   *(Jika Node < 22.5, hentikan proses dan minta pengguna memperbarui Node terlebih dahulu.)*

2. **Clone & instal dependensi (`~/github/tabligh-os` atau direktori pilihan user)**:
   ```bash
   git clone https://github.com/ridloabelian/tabligh-os.git
   cd tabligh-os
   npm ci
   ```

3. **Verifikasi build & seluruh test suite**:
   ```bash
   npm run typecheck && npm run build && npm test
   ```

4. **Siapkan `.env` tanpa menimpa file yang sudah ada**:
   ```bash
   [ -f .env ] || cp .env.example .env
   ```

5. **Gunakan Agent Skill bawaan (`.agents/skills/tabligh-repurpose/`)**:
   Antigravity otomatis mendeteksi [`.agents/skills/tabligh-repurpose/SKILL.md`](.agents/skills/tabligh-repurpose/SKILL.md) beserta playbook spesialis per kanal (`references/*.md`) dan peta sesi [`channels/SESSION-MAP.md`](channels/SESSION-MAP.md). Untuk agen lain, salin folder skill dari `.agents/skills/tabligh-repurpose/` atau [`skills/tabligh-repurpose/SKILL.md`](skills/tabligh-repurpose/SKILL.md) ke folder skill milik agen target (mis. `~/.claude/skills/tabligh-repurpose/`). Jangan asumsikan satu path untuk semua agen.

6. **Uji smoke Control Plane lokal (mode demo in-memory di `:8791`)**:
   ```bash
   npm run demo
   ```
   Lalu matikan proses demo sebelum menyerahkan konfigurasi live ke manusia.

---

## 2. Batas Wajib Serah-Terima ke Manusia (NEVER Claim Complete!)

Langkah berikut melibatkan kredensial privat, sesi login browser lokal, atau keamanan akses jarak jauh. **Agent DILARANG keras mengisi rahasia palsu, menyimpan password platform, atau mengklaim langkah ini selesai**:

1. **Isi token API & webhook notifikasi di `.env`**:
   - Official API: `YOUTUBE_ACCESS_TOKEN`, `X_BEARER_TOKEN`, `LINKEDIN_ACCESS_TOKEN`, `META_GRAPH_TOKEN` (+ `INSTAGRAM_IG_USER_ID`, `THREADS_USER_ID`, `FACEBOOK_PAGE_ID`), `EMDASH_TOKEN`, `WAFLARE_CHANNEL_WEBHOOK_URL`.
   - Notifikasi: `WAFLARE_WEBHOOK_URL` + `WAFLARE_TARGET_JID` dan/atau `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`.
2. **Aktifkan Cloudflare Access sebelum ekspos `:8791` via Tunnel**:
   - Isi `CF_ACCESS_TEAM` (`<team>.cloudflareaccess.com`), `CF_ACCESS_AUD`, dan `CF_ACCESS_ALLOWED_EMAILS` di `.env` agar mode non-demo memblokir akses tanpa JWT `RS256` yang terverifikasi.
3. **Jalankan Chrome dengan CDP & login manual ke platform berisiko anti-bot**:
   - Buka Chrome profil harian Anda dengan flag `--remote-debugging-port=9222` (`CHROME_CDP_URL=http://127.0.0.1:9222`).
   - Login manual ke TikTok Studio, Instagram, dan X di browser tersebut (`tabligh-os` **tidak pernah menyimpan password** dan **tidak pernah menekan tombol Publish** pada platform `cdp_draft`).
4. **Opsional — pasang daemon OS**:
   - Linux: pasang unit dari `deploy/systemd/` via `systemctl --user`.
   - macOS: pasang plist dari `deploy/launchd/` via `launchctl`.

---

## 3. Verifikasi Akhir Setelah Manusia Selesai Login

Setelah user mengonfirmasi `.env` dan login Chrome selesai, jalankan:

```bash
npm run tabligh -- doctor
```

Pastikan `Node.js Runtime`, `SQLite State Store`, kanal API yang dipakai, webhook notifikasi, `Chrome CDP Draft-Filler` (jika dipakai), dan `Cloudflare Access JWT Auth` (jika diekspos lewat Tunnel) berstatus siap (`[OK]`).
