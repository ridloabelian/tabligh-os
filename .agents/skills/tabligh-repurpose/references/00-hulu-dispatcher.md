# Playbook Hulu Dispatcher (`[00-Hulu] Dispatcher Mingguan`)

## Misi & Prinsip
Satu kerjaan nyata di hulu (*Build & Ship in Public*) -> 9 pipa distribusi hilir tanpa *Focus Tax* atau deviasi dari `DEC-20261124-01` (Portfolio Freeze: fokus SAIF B2B, SAIF Agency OS, dan Amal Produktif) & `DEC-20261124-02` (Single-Fire Surge).

## Sumber Bahan Baku Hulu
1. **Obsidian Second Brain (`~/github/obsidian`)**: Catatan `ZK-NNN`, ADR keputusan operasi, SOP, dan *deep teardown*.
2. **Esai Kanonik (`~/github/ridlo.id`)**: 14+ esai produksi & 68+ catatan `ZK` di EmDash CMS (`posts` / `notes`).
3. **Ship Logs Repo Aktif**: Rilis/upgrade di `saif-agent`, `waflare`, `edge-anything`, `agent-spend-kit`, `agent-undo`, `quran.uno`, `edge-pulse`, `mcp-ssh-server`, `waqf-odoo-modules`.
4. **Aset Visual (`motion-reel` v2)**: Render video `9:16` / `16:9` dengan `qa_timeline.mjs`, lalu pastikan faststart MP4 (`moov` sebelum `mdat`).

## Alur Kerja Mingguan (3 Langkah)
1. **Ingest & Episode Blueprint**:
   - Ambil 1 sumber utama minggu ini -> jalankan `npx tabligh ingest <sumber.md|folder> --out data/bundles/<episodeId>.json`.
   - Pecah sudut pandang unik per kanal (bukan copy-paste) dan pastikan seluruh URL outbound memakai parameter `edge-funnel` (`utm_source`, `utm_medium=social`, `utm_campaign`, `ef_ep`).
2. **Handoff ke 7 Sesi Kanal**:
   - Kirimkan `episodeId`, tesis inti, fakta kuantitatif terverifikasi, dan link sumber kanonik ke tiap sesi spesialis (`LinkedIn`, `X`, `YouTube`, `Instagram`, `TikTok`, `Threads`, `Facebook`).
   - Pastikan validasi deterministik lolos (`npx tabligh validate data/bundles/<episodeId>.json`) sebelum `plan` dan `run`.
   - Hormati `PENDING_HUMAN_CLICK` pada TikTok dan Instagram trending audio (`cdp_draft`).
3. **Evaluasi Kohort `D+1 / D+3 / D+7` (`edge-funnel`)**:
   - Ukur *revenue & leads*, bukan *vanity views*: klik ke `saif.co.id`, transaksi **Prodig.id**, atau pendaftaran `quran.uno` / wakif **Amal Produktif**.
   - Catat hasil ringkas ke `channels/hulu/README.md` dan instruksikan penyesuaian hook ke sesi kanal terkait.

## Aturan Keras
- Gaya bahasa lugas (*gue/lu* internal, Indonesia profesional sesuai audiens saat terbit), bukti angka nyata, nol klaim hiperbolis (`RIBH` & `La Yuqallad`), jangan menyerang produk/kreator pihak ketiga, dan dilarang keras menyebut proyek internal yang sudah dihentikan.
