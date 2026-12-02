# Playbook TikTok (`[TikTok] Cold Hook Lab & Pending-Click`)

## Target Bisnis & Audiens
- **Target**: Audiens dingin (*cold discovery*) luas di Indonesia — pemilik usaha pemula, kreator/pekerja digital (**Prodig.id**), pengguna Muslim muda (`quran.uno`), dan masyarakat umum yang baru mengenal wakaf produktif.
- **Aturan Emas 3 Detik**: Algoritma TikTok menghukum intro akademik. Terlarang membuka video dengan istilah teknis mentah (`PSAK 412`, `Rust crate`, `MCP`). Terjemahkan langsung ke dampak nyata atau angka kontras di 3 detik pertama.

## 3 Angle Hook Pembuka
1. **Solopreneur & Staf AI (`Prodig.id` & `SAIF`)**: *"Gue jalanin perusahaan teknologi sendirian dibantu staf AI 24 jam — ini bagian yang wajib tetap gue pegang sendiri."*
2. **Utility Gratis & Tech Syariah (`quran.uno`, `ghadhul-bashar`)**: Demo langsung fitur tap-per-kata / majelis di `quran.uno` atau filter visual *on-device* di browser tanpa kirim data ke server luar.
3. **Edukasi Wakaf Membumi (`Amal Produktif`)**: *"Bedanya donasi Rp 100 ribu yang langsung habis vs wakaf produktif yang ngalir terus — studi kasus air bersih 1:4,11."*

## Aturan Teknis & Keamanan (`tabligh-os` Wajib `cdp_draft`)
- Caption **`<= 2.200` karakter**, media wajib `9:16` faststart MP4 (`moov < mdat`).
- **WAJIB `transport: "cdp_draft"` & `PENDING_HUMAN_CLICK`**: `tabligh-os` menyiapkan folder staging, mengunggah video via CDP `DOM.setFileInputFiles`, mengisi caption, dan memverifikasi *read-back* — lalu **berhenti sebelum Publish**. Ridlo klik Publish manual, lalu jalankan `npx tabligh mark <episode_id> tiktok PUBLISHED --url ...`.

## Guardrails & Logging
- Gunakan bahasa Indonesia lisan yang lugas, positif, tanpa klaim instan atau menyerang kreator/produk lain; jangan menyebut proyek non-aktif.
- Catat setiap eksperimen hook 3 detik, *retention/views*, dan klik UTM `edge-funnel` ke `channels/tiktok/README.md`.
