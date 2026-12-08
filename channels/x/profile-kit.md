# Kit Perapihan Profil X — `@ridloabelian`

> **Status Eksekusi:** **Browser-Only (`PENDING_HUMAN_CLICK`)**.  
> `tabligh doctor` mengonfirmasi `X_BEARER_TOKEN` belum terkonfigurasi dan Chrome CDP (`127.0.0.1:9222`) tidak terjangkau. Selain itu, X API v2 tidak menyediakan endpoint edit profil (bio/banner/avatar/pinned), dan Physical Approval Gate menjaga aksi publikasi final tetap berada di klik manusia di `https://x.com/settings/profile`.

---

## 1. Audit Forensik Live `@ridloabelian` (2026-12-08)

Data live diambil dari `https://api.fxtwitter.com/ridloabelian` (`HTTP 200`, User ID `1231132073362153472`, bergabung `Sat Feb 22 08:22:29 +0000 2020`), disilangkan dengan API GitHub (`@ridloabelian`) dan Hugging Face (`@ridloabelian`).

| Elemen | Kondisi Live Saat Ini (Before) | Target Standar Baru (After) | Keterangan / Bukti |
| :--- | :--- | :--- | :--- |
| **Handle & Name** | `@ridloabelian` · `Ridlo Abelian` | `@ridloabelian` · `Ridlo Abelian` | Sudah konsisten di X, GitHub, dan HF. |
| **Bio (`<= 160` kar.)** | `"pembelajar"` (`10/160` karakter) | Bio teknikal terukur (`132–155/160` karakter) | Tidak memberi sinyal otoritas, stack, maupun institusi saat ini. |
| **Location** | Kosong (`""`) | `Bandung, Indonesia` | Sinkron dengan GitHub (`location: "Bandung, Indonesia"`). |
| **Website** | Kosong (`null`) | `https://ridlo.id` | Menyatukan corong Second Brain (`/llms.txt`, `/lab`, esai & notes). |
| **Header Banner** | Foto stok koin emas Ethereum & Bitcoin (`1708952912`, Feb 2024) | [x-banner-1500x500.png](./assets/x-banner-1500x500.png) (`1500×500` PNG) | Selaras desain dark obsidian + emerald + gold `ridlo.id/public/og-image.png`, aman dari overlap avatar kiri-bawah (`x: 0..340px`). |
| **Avatar** | Monogram `R` emas berkubah di atas navy (`400×400`) | [avatar-sync-460x460.jpg](./assets/avatar-sync-460x460.jpg) (`460×460` JPEG) | Sinkron dengan portrait GitHub & HF (opsional: tetap pakai monogram jika memilih gaya logo-only). |
| **Rasio Following** | `115` followers / `690` following (`0.17x`) | Rapikan bertahap ke `150–250` akun inti | Pindahkan feed topik ke **X Lists** agar timeline bersih dan rasio profil sehat. |
| **Media Tab** | `8` media dari `2,671` tweets (`0.3%`) | Tambah `3–5` klip terminal & demo WASM | Buktikan sistem berjalan nyata (`saif-agent`, `tamengnusa`, `mcp-ssh-server`). |
| **Tier & Long Articles** | `verified: false` (non-Premium) | Thread ketat `<= 280` kar. & klip `<= 30s` | `tabligh x-article` (Long Articles `<= 25.000` kar.) butuh X Premium. |
| **Timeline / Pinned Tweet** | **`not verified`** | Pinned Intro Thread 4 item tervalidasi | `syndication.twitter.com` kena rate limit & `xcancel.com` suspended saat audit; cek & rapikan langsung di browser. |

**Angka Terverifikasi Lintas Platform (2026-12-08):**
- **GitHub (`@ridloabelian`):** `77` public repositories, `16` curated Star Lists (`1,440★`), `location: "Bandung, Indonesia"`, `twitter_username: "ridloabelian"`, `blog: "huggingface.co/ridloabelian"`.
- **Hugging Face (`@ridloabelian`):** `16` models, `14` datasets, `12` Spaces (`42` public repos total) + `6` public Storage Buckets.

---

## 2. Copy-Paste Setup (`https://x.com/settings/profile`)

### Name
```text
Ridlo Abelian
```

### Bio (`<= 160` karakter — pilih salah satu)

- **Opsi A — Global Tech & AI Builder (Recommended, EN · `155/160` karakter):**
```text
Building Waqf × Sovereign AI. Rust/Go agents, on-device ONNX & Sharia ERP. CEO Amal Produktif · Founder SAIF · Head of Innovation ANI. 77 GH · 42 HF repos.
```

- **Opsi B — Bilingual EN/ID (Institutional + OSS · `152/160` karakter):**
```text
CEO Amal Produktif · Founder SAIF · Innovation @ ANI. Merakit sistem AI Agent (Rust/Go), ONNX lokal & Wakaf Produktif. 77 repo GitHub · 42 HF · Bandung.
```

- **Opsi C — Minimalist OSS Builder (EN · `132/160` karakter):**
```text
Waqf × Sovereign AI builder. Shipping pure-Rust agents, Go MCP firewalls & $0 WebGPU ONNX models. Founder SAIF · CEO Amal Produktif.
```

### Location
```text
Bandung, Indonesia
```

### Website
```text
https://ridlo.id
```
> **Catatan UTM:** Di field **Website** profil, pakai URL bersih `https://ridlo.id` agar tampilan header profil tetap ringkas dan terpercaya. Gunakan link berparameter `edge-funnel` UTM hanya di **Pinned Thread** dan setiap tweet/artikel outbound.

### Header Banner & Avatar
1. **Header Banner:** Upload [channels/x/assets/x-banner-1500x500.png](./assets/x-banner-1500x500.png) (`1500×500`, PNG `306.4 KB`, zona aman avatar `x: 0..340px` dan margin mobile `35px` atas/bawah sudah diverifikasi visual).
2. **Avatar:** Upload [channels/x/assets/avatar-sync-460x460.jpg](./assets/avatar-sync-460x460.jpg) (`460×460`, JPEG) untuk menyamakan foto portrait dengan GitHub & Hugging Face (atau pertahankan monogram `R` emas jika sengaja membedakan akun logo).

---

## 3. Pinned Intro Thread (4 Tweets · CLI-Validated)

Bundel sumber tersimpan di [pinned-thread.json](./pinned-thread.json) dan lulus `tabligh validate` (`0` errors, `0` warnings). Copy-paste berurutan sebagai thread, publish, lalu **Pin to your profile**.

### Tweet 1/4 (`265/280` kar.)
```text
I build open-source AI agents, on-device ONNX models, and Sharia financial infrastructure out of Bandung—running lean on Rust, Go, and Cloudflare Edge.

77 public GitHub repos. 42 Hugging Face models, datasets & $0 WASM Spaces.

Here is the live map of what I ship:
```

### Tweet 2/4 (`268/280` kar.)
```text
Agentic & Edge Stack:
- saif-agent & saif-bot: pure-Rust autonomous agent & fleet mesh
- mcp-ssh-server: Go SSH/SFTP MCP with bash AST policy firewall
- agent-spend-kit & agent-undo: budget envelopes + MCP undo guard
- edge-anything & edge-pulse: zero-cost CF Edge ops
```

### Tweet 3/4 (`271/280` kar.)
```text
Waqf × Sharia AI:
- dalil-guard & shamela-engine: deterministic Islamic citation firewall
- tamengnusa & ghadhul-bashar: 100% on-device WebGPU/WASM ONNX guards
- quran.uno: offline-first Mushaf & Tahfizh suite
- CEO Amal Produktif (BWI 3.3.00386) · Head of Innovation ANI
```

### Tweet 4/4 (URL lengkap dengan `edge-funnel` UTM · `270/280` kar. setelah ekspansi UTM)
```text
All essays, Zettelkasten notes, live WASM demos, and curated 1,440★ GitHub Star Lists live in my dual-interface Second Brain (built for humans & /llms.txt for agents):

https://ridlo.id/?utm_source=x&utm_medium=social&utm_campaign=ep-x-profile-pin&ef_ep=ep-x-profile-pin
```

| Item | Panjang Raw | Panjang Setelah `enrichBundleWithUtm` | Batas X / `tabligh` | Status |
| :--- | :--- | :--- | :--- | :--- |
| Tweet #1 | `265` kar. | `265` kar. | `<= 280` | `PASS` |
| Tweet #2 | `268` kar. | `268` kar. | `<= 280` | `PASS` |
| Tweet #3 | `271` kar. | `271` kar. | `<= 280` | `PASS` |
| Tweet #4 | `185` kar. | `270` kar. | `<= 280` | `PASS` |

---

## 4. Kebersihan Akun & Checklist Eksekusi 7 Hari

- [ ] **Hari 1 — Terapkan Setup Profil (`x.com/settings/profile`):** Ganti Bio, Location, Website, Banner `x-banner-1500x500.png`, dan (opsional) Avatar `avatar-sync-460x460.jpg`.
- [ ] **Hari 1 — Publish & Pin Intro Thread:** Kirim 4 tweet di atas, pin Tweet #1, lalu catat URL tweet final dengan `tabligh mark ep-x-profile-pin x PUBLISHED --url "<tweet_url>"`.
- [ ] **Hari 1–2 — Audit Timeline & Following (`not verified`):** Tinjau 20–30 tweet/RT terbaru langsung di browser; unretweet konten lama yang off-brand (mis. hype kripto spekulatif atau thread tidak relevan) agar halaman pertama profil langsung mencerminkan builder AI & Wakaf.
- [ ] **Hari 2–4 — Pangkas Rasio Following (`690` → `150–250`):** Unfollow akun pasif/bising dan pindahkan akun topik spesifik ke private **X Lists** (`AI Agents & MCP`, `Rust & Edge`, `Sharia Finance & Waqf`).
- [ ] **Hari 3–7 — Isi Tab Media (`8` → `12+` aset visual):** Unggah 3–5 bukti eksekusi nyata: screenshot `tamengnusa-playground` / `sharia-turath-onnx-playground` (in-browser WASM ONNX) dan klip terminal `<= 30s` untuk `saif-agent` atau `mcp-ssh-server`.
- [ ] **Catatan `verified: false`:** Sebelum mengaktifkan X Premium, gunakan format `thread` (`<= 280` kar./item) dan `tweet` bervideo `<= 30s`; fitur X Long Articles (`tabligh x-article`) baru aktif setelah akun berstatus Premium.

### Follow-Up Sinkronisasi Lintas Platform (Opsional, di Luar `tabligh-os`)
1. **`ridlo.id` (`src/layouts/Base.astro`):** Saat ini sudah memasang `<link rel="me" href="https://huggingface.co/ridloabelian" />` dan link footer HF, namun belum mencantumkan `https://x.com/ridloabelian`. Tambahkan `<link rel="me" href="https://x.com/ridloabelian" />` serta link X di footer agar verifikasi identitas dua arah aktif.
2. **GitHub (`@ridloabelian`):** Field `twitter_username` sudah `ridloabelian` ✅. Jika ingin corong seragam ke hub utama, pertimbangkan mengarahkan field `blog` GitHub dari `huggingface.co/ridloabelian` ke `https://ridlo.id`.
