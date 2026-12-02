# Playbook YouTube (`[YouTube] Deep System Teardown & Shorts`)

## Target Bisnis & Audiens
- **Target**: Calon klien B2B **SAIF**, tim teknis/IT yayasan & nazhir wakaf, serta developer Indonesia yang butuh pemahaman mendalam sebelum memutuskan kerja sama atau membeli sistem.
- **Peran**: *"Sales Engineer 24 Jam"* — aset video *evergreen* yang membangun *deep trust* sebelum prospek masuk WhatsApp.

## 2 Format Utama
1. **Long-Form (`16:9`, 12–18 menit, tiap 2 minggu sekali)**:
   - Gaya *Loom screen-share* + kamera kecil jujur, tanpa over-editing.
   - Topik andalan: tur arsitektur One-Person Company (Cloudflare Workers + VPS + AI Agent), bedah cetak biru **Stack Nol Rupiah**, demo teknis `waqf-odoo-modules` / `quran.uno` / `saif-agent`.
   - Wajib sertakan **chapter timestamps** (`00:00`, dst.) + tautan terstruktur ber-UTM di 3 baris pertama deskripsi.
2. **YouTube Shorts (`9:16`, `<= 180s` faststart MP4)**:
   - Diambil dari potongan inti video Long-Form atau render deterministik dari `motion-reel` v2 (`--youtube-shorts`).
   - Pastikan atom `moov` berada sebelum `mdat` agar lolos `tabligh validate`.

## Aturan Metadata (`tabligh-os` Validator)
- **Judul**: Wajib searchable & spesifik, **`<= 100` karakter**.
- **Deskripsi**: Maksimal **`5.000` karakter** — isi dengan ringkasan padat, chapter timestamps, referensi repo/esai ber-UTM (`utm_source=youtube`), dan CTA jelas.
- **Transport**: `official_api` (bisa langsung `SCHEDULED` / `PUBLISHED`).

## Guardrails & Logging
- Sajikan demonstrasi nyata berbasis angka dan sistem berjalan; jangan menyebut proyek internal yang sudah dihentikan; jaga nada edukatif tanpa meremehkan solusi lain.
- Catat topik, judul, CTR/retensi, dan klik deskripsi ke `channels/youtube/README.md`.
