# Launch Kit: `ep-20261204-quran-uno-v120` (`quran.uno v1.2.0`)

- **Episode ID**: `ep-20261204-quran-uno-v120`
- **Judul Rilis**: `quran.uno v1.2.0: Tahfizh Suite 3 Gelombang, 0-Dependency Dual-Runtime & Edge Hardening`
- **Canonical URL**: `https://quran.uno`
- **Bundle Validated**: `data/bundles/ep-20261204-quran-uno-v120.json` — lulus penuh `npm run tabligh -- validate data/bundles/ep-20261204-quran-uno-v120.json` (**9/9 targets valid, 0 errors, 0 warnings** tanpa `--no-file-check`)
- **Regenerasi Aset Media (Deterministic, `< 60s`)**:
  ```bash
  # jika playwright ada di node_modules / NODE_PATH:
  node scripts/render-ep-20261204-media.mjs
  # atau arahkan via env jika memakai instalasi playwright eksternal:
  PLAYWRIGHT_ENTRY=/path/to/node_modules/playwright/index.mjs node scripts/render-ep-20261204-media.mjs
  ```

---

## Ringkasan Status Seluruh 9 Kanal

> **Catatan**: `emdash` (`ridlo.id`) sudah live sejak `2026-12-05T15:23:02.708Z` (HTTP 200) dan sudah berstatus `PUBLISHED` di `./data/tabligh.db`. Belum ada dari 8 kanal sosial/broadcast lain yang ditandai `PUBLISHED` tanpa API/konfirmasi URL live.

| # | Platform | Format | Transport | Status Validasi & Kesiapan Dispatch | Penyebab Blokir Otomatis (`tabligh doctor`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `emdash` | `posts` | `official_api` | **`PUBLISHED`** — live di `https://ridlo.id/posts/quran-uno-v120-tahfizh-suite-dual-runtime-zero-dependency` (`2026-12-05`, HTTP 200) & sudah ditandai di `./data/tabligh.db` | Tidak diblokir (sudah terbit via alur `ridlo.id`; `EMDASH_URL`/`EMDASH_TOKEN` di `.env` opsional untuk CLI) |
| 2 | `x` | `thread` (5 tweet) | `official_api` | `VALIDATED` — teks siap copy-paste | Missing `X_BEARER_TOKEN` |
| 3 | `linkedin` | `post` | `official_api` | `VALIDATED` — teks siap copy-paste | Missing `LINKEDIN_ACCESS_TOKEN` |
| 4 | `threads` | `thread` (3 post) | `official_api` | `VALIDATED` — teks siap copy-paste | Missing `META_GRAPH_TOKEN`, `THREADS_USER_ID` |
| 5 | `facebook` | `post` | `official_api` | `VALIDATED` — teks siap copy-paste | Missing `META_GRAPH_TOKEN`, `FACEBOOK_PAGE_ID` |
| 6 | `whatsapp_channel` | `broadcast` | `official_api` | `VALIDATED` — teks siap copy-paste | Missing `WAFLARE_CHANNEL_WEBHOOK_URL` |
| 7 | `youtube` | `long` (`1920x1080`, `495s`, 7 chapter) | `official_api` | `VALIDATED` — `landscape-16x9.mp4` faststart (`moov` byte `32` < `mdat` byte `292760`) | Missing `YOUTUBE_ACCESS_TOKEN` |
| 8 | `instagram` | `carousel` (5x `1080x1350`, `4:5`) | `official_api` | `VALIDATED` — `slide-1.png`..`slide-5.png` terverifikasi visual | Missing `META_GRAPH_TOKEN`, `INSTAGRAM_IG_USER_ID` |
| 9 | `tiktok` | `video` (`1080x1920`, `55s`, trending audio) | `cdp_draft` | `VALIDATED` — `vertical-9x16.mp4` faststart (`moov` byte `32` < `mdat` byte `48370`) | `CHROME_CDP_URL` (`http://127.0.0.1:9222`) unreachable; tetap wajib Physical Approval Gate (`PENDING_HUMAN_CLICK`) |

---

## 1. `emdash` (`ridlo.id`)
- **Status**: **`PUBLISHED`** (live `2026-12-05T15:23:02.708Z`, HTTP 200, ID `01M93CSRHR73F6QE20XNN866BM`, tersinkron di `seed.json` & `./data/tabligh.db`).
- **Live URL**: `https://ridlo.id/posts/quran-uno-v120-tahfizh-suite-dual-runtime-zero-dependency`
- **UTM URL**: `https://quran.uno/?utm_source=emdash&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120`
- **Judul**: `quran.uno v1.2.0: Tahfizh Suite 3 Gelombang, 0-Dependency Dual-Runtime & Edge Hardening`
- **Tag**: `quran-uno`, `tahfizh`, `fsrs`, `cloudflare-workers`, `wakaf`, `amal-produktif`
- **Catatan**: Tidak perlu dijalankan ulang (`runPipeline` akan melewati secara idempoten karena sudah `PUBLISHED`).

---

## 2. `x` (Thread 5 Tweet)
- **Blokir Otomatis**: Missing `X_BEARER_TOKEN`
- **UTM URL**: `https://quran.uno/?utm_source=x&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120`
- **Aset**: Teks thread murni (tanpa file media)

### Copy-Paste Thread
**Tweet 1/5:**
```text
Shipped quran.uno v1.2.0 (2–3 Des): seluruh 114 surah, 6.236 ayat, FSRS tahfizh, dan ruang Tasmi' real-time berjalan dengan "dependencies": {} — nol library eksternal, siap di Cloudflare Workers ($0–$5/bln) maupun VPS Node 22.
```

**Tweet 2/5:**
```text
Mutasyabihat di quran.uno v1.2.0 dibangun deterministik 0-LLM: 3.391 ayat & 10.660 tautan kemiripan + DP LCS word diff di /qul/mutashabihat/{1..114}.json, plus 126 soal drill (45 trap, 36 awal halaman, 45 fawasil) berpotongan audio milidetik.
```

**Tweet 3/5:**
```text
Privat sejak desain (UU PDP): cek suara MediaRecorder murni di RAM — 0 byte diunggah ke server. Sinkronisasi FSRS D1 (maks 65.536 byte) hanya aktif jika consentMutabaah === 1, dan DOM reader bebas innerHTML.
```

**Tweet 4/5:**
```text
Edge hardening (6abdaf2): MajelisRoomDO hot-restart v2 (/__internal/restart) anti-stale DO, hook rate-limit 429 (Retry-After: 60), /llms.txt zero-secret mode 0600, perbaikan word_order waqaf split, dan 38/38 tes lulus.
```

**Tweet 5/5:**
```text
Coba Mushaf 604 halaman (100% bebas donasi di permukaan baca), Peer Tasmi' 4-digit & simulator MHQ 50/30/20 di:

https://quran.uno/?utm_source=x&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120
```

- **Mark command sesudah publish**:
  ```bash
  npm run tabligh -- mark ep-20261204-quran-uno-v120 x PUBLISHED --url "<url>"
  ```

---

## 3. `linkedin` (Single Post)
- **Blokir Otomatis**: Missing `LINKEDIN_ACCESS_TOKEN`
- **UTM URL**: `https://quran.uno/?utm_source=linkedin&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120`
- **Aset**: Teks post murni (tanpa file media)

### Copy-Paste Post
```text
Bagaimana mengelola aplikasi keagamaan real-time untuk ratusan ribu pengguna tanpa vendor lock-in dan tanpa kebocoran data pribadi?

Di rilis quran.uno v1.2.0 (2–3 Desember 2026), kami mempublikasikan arsitektur Dual-Runtime dengan "dependencies": {} — 0 runtime npm dependency — yang berjalan identik di dua tumpukan infrastruktur:

1. Cloudflare Edge ($0–$5/bulan untuk 0–200K MAU, latensi global <25 ms): Workers + Static Assets + D1 + Durable Objects WebSocket Hibernation (MajelisRoomDO v2 dengan code-update hot-restart /__internal/restart dan native rate-limit 429).
2. VPS Node.js 22+ ($5–$24/bulan): node:sqlite + Native RFC 6455 WebSocket tanpa ubah 1 baris kode domain atau skema SQL.

Empat prinsip tata kelola yang kami kunci di dalam kode:
- Kepatuhan UU PDP sejak arsitektur: uji hafalan suara MediaRecorder diproses murni di RAM lokal (0 byte audio diunggah ke server), sementara sinkronisasi FSRS Sabaq-Sabqi-Manzil ke D1 (maks 65.536 byte) hanya berjalan bila consentMutabaah === 1.
- Integritas & keamanan reader: 114 surah / 6.236 ayat diverifikasi SHA-256, indeks Mutasyabihat 3.391 ayat (10.660 tautan kemiripan) dibangun deterministik 0-LLM, dan seluruh UI dirakit tanpa innerHTML (lulus 38/38 automated proof tests).
- Ruang baca bebas distraksi donasi: permukaan Mushaf 604 halaman bersih 100% dari pop-up donasi, sementara penggalangan dana terpisah di /admin dengan pemisahan PSAK 109 (Infak) vs PSAK 412 (Wakaf).
- Auditabilitas WAQF DAO Base L2 (Chain ID 8453): komitmen wakaf terenkripsi AES-256-GCM dikompilasi menjadi domain-separated SHA-256 Merkle root (0x00 leaf / 0x01 internal node) tanpa token spekulatif.

Bagi pengambil keputusan di lembaga wakaf, yayasan pendidikan, maupun tim engineering B2B: apakah aplikasi layanan publik Anda hari ini sudah bisa berpindah dari Edge ke VPS dalam hitungan menit tanpa menulis ulang database dan backend?

Eksplorasi rilisnya di https://quran.uno/?utm_source=linkedin&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120
```

- **Mark command sesudah publish**:
  ```bash
  npm run tabligh -- mark ep-20261204-quran-uno-v120 linkedin PUBLISHED --url "<url>"
  ```

---

## 4. `threads` (Thread 3 Post)
- **Blokir Otomatis**: Missing `META_GRAPH_TOKEN`, `THREADS_USER_ID`
- **UTM URL**: `https://quran.uno/?utm_source=threads&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120`
- **Aset**: Teks thread murni (tanpa file media)

### Copy-Paste Thread
**Post 1/3:**
```text
Banyak proyek Muslim tech cepat bengkak biaya servernya karena mengikat bisnis logika ke satu vendor & library berat. Di quran.uno v1.2.0 kami memilih jalan sebaliknya: 0 runtime npm dependency, 114 surah siap di Edge (<25 ms) maupun VPS Node 22+.
```

**Post 2/3:**
```text
Tiga gelombang Tahfizh Suite langsung jalan di atasnya: pure-TS FSRS Sabaq-Sabqi-Manzil (desiredRetention 0.92), indeks Mutasyabihat 0-LLM untuk 3.391 ayat (10.660 tautan + 126 drill), cek suara RAM-only (0 byte upload), plus Peer Tasmi' & MHQ 50/30/20.
```

**Post 3/3:**
```text
Ditambah edge hardening (MajelisRoomDO hot-restart v2, rate-limit 429, /llms.txt zero-secret) & 38/38 tes hijau.

Coba Mushaf bebas distraksi donasinya langsung di:
https://quran.uno/?utm_source=threads&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120
```

- **Mark command sesudah publish**:
  ```bash
  npm run tabligh -- mark ep-20261204-quran-uno-v120 threads PUBLISHED --url "<url>"
  ```

---

## 5. `facebook` (Page Post)
- **Blokir Otomatis**: Missing `META_GRAPH_TOKEN`, `FACEBOOK_PAGE_ID`
- **UTM URL**: `https://quran.uno/?utm_source=facebook&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120`
- **Aset**: Teks post murni (tanpa file media)

### Copy-Paste Post
```text
Membaca Mushaf dan mendampingi setoran hafalan keluarga kini bisa dilakukan dari satu tempat yang tenang, tanpa iklan dan tanpa pop-up donasi di halaman baca.

Alhamdulillah, pembaruan quran.uno v1.2.0 resmi hadir membawa pembaruan menyeluruh untuk pembaca Al-Qur'an, orang tua, guru tahfizh, hingga pengurus majelis masjid dan pesantren:

1. Mushaf Uthmanic Hafs 604 Halaman yang Nyaman
Tersedia 114 surah (6.236 ayat) dengan font resmi Kompleks Raja Fahd, 15 penanda ayat Sajdah, 3 pilihan tampilan (Per Ayat, Mushaf 604 Halaman, Per Kata), 3 tema ramah mata (Parchment, Sepia, dan Tahajjud Dark OLED), serta 3 pilihan qari (Syekh Sudais, Syekh AbdulBaset, dan Syekh Husary) lengkap dengan tafsir Kemenag RI, Ibn Kathir, dan Al-Muyassar.

2. Setoran Hafalan Jarak Jauh (Peer Tasmi' & Simulasi MHQ 30 Juz)
Dengan kode ruangan 4 digit, santri atau anggota keluarga (Penyetor) bisa menyetorkan hafalan dari Mushaf tertutup sementara ustadz atau orang tua (Penyimak) menandai kata yang lupa, salah, atau kurang tepat tajwidnya secara langsung.
Untuk persiapan musabaqah, tersedia pula Simulator Dewan Hakim MHQ 30 Juz memakai rubrik resmi 50 Tahfidz / 30 Tajwid / 20 Fashahah lengkap dengan 4 nada bel LPTQ, serta ruang Halaqah Khataman 30 Juz bersama jemaah.

3. Menjaga Hafalan Lama & Ayat Serupa (Mutasyabihat)
Penghafal sering tertukar pada ayat-ayat yang bunyinya mirip. quran.uno v1.2.0 memetakan 3.391 ayat dan 10.660 kemiripan ayat (Mutasyabihat) lengkap dengan penjadwalan murojaah FSRS (Sabaq-Sabqi-Manzil), Tikrar hingga 40x, serta rekam suara mandiri yang 100% tersimpan sementara di memori perangkat tanpa pernah diunggah ke server.

4. Amanah Wakaf Terukur via Amal Produktif
Permukaan baca Mushaf dijaga tetap 100% bersih tanpa permintaan donasi. Bagi jamaah atau wakif yang ingin ikut memperluas manfaat dakwah digital, pengelolaan infak (PSAK 109) dan wakaf produktif (PSAK 412) dipisahkan secara transparan dan dapat diaudit lewat bukti Merkle WAQF DAO Base L2.

Silakan coba dan bagikan kepada keluarga atau majelis taklim terdekat di:
https://quran.uno/?utm_source=facebook&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120
```

- **Mark command sesudah publish**:
  ```bash
  npm run tabligh -- mark ep-20261204-quran-uno-v120 facebook PUBLISHED --url "<url>"
  ```

---

## 6. `whatsapp_channel` (Broadcast)
- **Blokir Otomatis**: Missing `WAFLARE_CHANNEL_WEBHOOK_URL`
- **UTM URL**: `https://quran.uno/?utm_source=whatsapp_channel&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120`
- **Aset**: Teks broadcast murni (tanpa file media)

### Copy-Paste Broadcast
```text
*Update Rilis quran.uno v1.2.0 — Tahfizh Suite 3 Gelombang Resmi Mengudara*

Mushaf 604 halaman bebas iklan/donasi kini lengkap dengan sistem penjagaan hafalan dan uji setoran real-time di atas arsitektur dual-runtime 0 runtime dependency:

• *Gelombang 1 (Retensi)*: Scheduler FSRS Sabaq-Sabqi-Manzil (`desiredRetention 0.92`), peta 604 halaman / 30 Juz, Mode Hafalan 5 level, Tikrar 40x & heatmap Kata Rawan Lupa (opt-in UU PDP).
• *Gelombang 2 (Audio & Mutasyabihat)*: A–B loop Tardeed (`0x–1.5x`), rekam suara RAM-only (0 byte diunggah), indeks Mutasyabihat 0-LLM (3.391 ayat / 10.660 tautan) & 126 soal drill presisi milidetik.
• *Gelombang 3 (Uji Live)*: Peer Tasmi' 4-digit real-time + Simulator Dewan Hakim MHQ 30 Juz rubrik LPTQ 50/30/20 & 4 bel resmi.
• *Edge Hardening & Wakaf*: MajelisRoomDO hot-restart v2, rate-limit 429, /llms.txt zero-secret, 38/38 tes lulus, serta pemisahan PSAK 109/412 + Merkle WAQF DAO Base L2.

Langsung buka Mushaf & uji fitur hafalannya di:
https://quran.uno/?utm_source=whatsapp_channel&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120
```

- **Mark command sesudah publish**:
  ```bash
  npm run tabligh -- mark ep-20261204-quran-uno-v120 whatsapp_channel PUBLISHED --url "<url>"
  ```

---

## 7. `youtube` (Long-Form 16:9 Architecture Teardown)
- **Blokir Otomatis**: Missing `YOUTUBE_ACCESS_TOKEN`
- **UTM URL**: `https://quran.uno/?utm_source=youtube&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120`
- **File Video**: `data/bundles/assets/ep-20261204-quran-uno-v120/landscape-16x9.mp4` (`1920x1080`, `h264`, `yuv420p`, `24fps`, `aac 44100 Hz`, `495.0s` / 7 chapters, faststart `moov < mdat`)

### Metadata Upload
- **Title**: `Bedah Arsitektur quran.uno v1.2.0: 0 Dependency, FSRS Tahfizh & MHQ 30 Juz di Edge`
- **Tags**: `quran-uno, tahfizh, fsrs, cloudflare-workers, durable-objects, wakaf`
- **Description**:
```text
Di video teardown kali ini kita membedah bagaimana quran.uno v1.2.0 menjalankan Mushaf 114 surah / 6.236 ayat dan Tahfizh Suite 3 Gelombang dengan "dependencies": {} (0 runtime npm dependency) di Cloudflare Workers + Durable Objects + D1 maupun Node.js 22+ VPS.

Timestamp Pembahasan:
00:00 — Mengapa 0 Runtime Dependency & Dual-Runtime ($0–$5/bln Edge vs $5–$24/bln VPS)
01:15 — Mushaf Sanctuary: UthmanicHafs1Ver18.woff2, SHA-256 per ayat, 0 innerHTML & bebas tombol donasi
02:30 — Gelombang 1: Pure-TS FSRS Sabaq-Sabqi-Manzil (desiredRetention 0.92) & peta 604 halaman
04:00 — Gelombang 2: Indeks Mutasyabihat 0-LLM (3.391 ayat, 10.660 tautan), 126 drill & voice check RAM-only (0 byte upload)
05:45 — Gelombang 3: Peer Tasmi' 4-digit & Simulator Dewan Hakim MHQ 30 Juz (rubrik 50/30/20 + 4 bel LPTQ + /mhq-key 403)
07:00 — Edge Hardening (6abdaf2): MajelisRoomDO hot-restart v2, rate-limit 429, /llms.txt zero-secret & 38/38 tests
08:00 — PSAK 109 vs PSAK 412 + WAQF DAO Base L2 Merkle Root (0x00/0x01)

Coba langsung quran.uno v1.2.0: https://quran.uno/?utm_source=youtube&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120
```

- **Mark command sesudah publish**:
  ```bash
  npm run tabligh -- mark ep-20261204-quran-uno-v120 youtube PUBLISHED --url "<url>"
  ```

---

## 8. `instagram` (5-Slide 4:5 Carousel)
- **Blokir Otomatis**: Missing `META_GRAPH_TOKEN`, `INSTAGRAM_IG_USER_ID`
- **UTM URL**: `https://quran.uno/?utm_source=instagram&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120`
- **File Gambar Carousel (`1080x1350`, `4:5`)**:
  1. `data/bundles/assets/ep-20261204-quran-uno-v120/slide-1.png`
  2. `data/bundles/assets/ep-20261204-quran-uno-v120/slide-2.png`
  3. `data/bundles/assets/ep-20261204-quran-uno-v120/slide-3.png`
  4. `data/bundles/assets/ep-20261204-quran-uno-v120/slide-4.png`
  5. `data/bundles/assets/ep-20261204-quran-uno-v120/slide-5.png`

### Copy-Paste Caption
```text
Hafalan sering terasa lancar di pagi hari, tapi tertukar saat ketemu ayat serupa di halaman berikutnya?

Geser 5 slide ini untuk melihat bagaimana quran.uno v1.2.0 merapikan sistem murojaah dari baca sampai setoran:

Slide 1 — Mushaf Sanctuary 604 Halaman: 114 surah / 6.236 ayat dengan font Uthmanic Hafs, 3 tema (Parchment, Sepia, Tahajjud Dark OLED), dan 100% bebas pop-up donasi di ruang baca.
Slide 2 — Penjadwal FSRS Sabaq–Sabqi–Manzil: algoritma retensi 0.92 yang menyusun antrean murojaah harian dan memberi alarm saat backlog > 5 halaman.
Slide 3 — Tikrar 40x + Mode Hafalan 5 Level + Tardeed: latih pengulangan hingga 40x dan jeda shadowing proporsional (0x–1.5x).
Slide 4 — Voice Check RAM-Only & 3.391 Ayat Mutasyabihat: rekam suara mandiri 0 byte diunggah ke server (patuh UU PDP), lengkap dengan 10.660 tautan kemiripan ayat + 126 soal drill.
Slide 5 — Peer Tasmi' 4-Digit & Simulasi MHQ 30 Juz: setor hafalan jarak jauh dengan skor real-time atau latihan pakai rubrik Dewan Hakim LPTQ 50/30/20.

Mulai baca & uji hafalan di https://quran.uno/?utm_source=instagram&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120

#quranuno #tahfizh #murojaah #mutasyabihat #hafalanquran #amalproduktif
```

- **Mark command sesudah publish**:
  ```bash
  npm run tabligh -- mark ep-20261204-quran-uno-v120 instagram PUBLISHED --url "<url>"
  ```

---

## 9. `tiktok` (Vertical 9:16 Video · Physical Approval Gate `cdp_draft`)
- **Blokir Otomatis**: `CHROME_CDP_URL` (`http://127.0.0.1:9222`) unreachable (serta wajib berhenti di `PENDING_HUMAN_CLICK` sebelum tombol Publish diklik manusia di TikTok Studio)
- **UTM URL**: `https://quran.uno/?utm_source=tiktok&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120`
- **File Video**: `data/bundles/assets/ep-20261204-quran-uno-v120/vertical-9x16.mp4` (`1080x1920`, `h264`, `yuv420p`, `30fps`, `aac 44100 Hz`, `55.0s`, faststart `moov < mdat`)
- **TikTok Studio URL**: `https://www.tiktok.com/tiktokstudio/upload` (pilih trending audio jika diinginkan karena `useTrendingAudio: true`)

### Copy-Paste Caption
```text
Rekam setoran hafalan tapi 0 byte audio dikirim ke server? Ini cara kerja quran.uno v1.2.0!

- Cek suara langsung di RAM HP (patuh UU PDP, beres langsung dihapus dari memori)
- Peta Mutasyabihat 3.391 ayat & 10.660 ayat mirip tanpa AI halusinasi (0-LLM) + 126 soal drill
- Simulator Dewan Hakim MHQ 30 Juz lengkap dengan 4 nada bel LPTQ & rubrik 50/30/20
- Mushaf 604 halaman 100% bersih tanpa iklan atau tombol donasi di layar baca

Cobain sendiri langsung di browser tanpa install:
https://quran.uno/?utm_source=tiktok&utm_medium=social&utm_campaign=ep-20261204-quran-uno-v120&ef_ep=ep-20261204-quran-uno-v120

#quranuno #tahfizh #murojaah #mhq #mutasyabihat #hafizquran
```

- **Mark command sesudah klik Publish manual di TikTok Studio**:
  ```bash
  npm run tabligh -- mark ep-20261204-quran-uno-v120 tiktok PUBLISHED --url "<url>"
  ```
