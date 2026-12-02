# Playbook Facebook (`[Facebook] Syndication 35+ & Reels`)

## Target Bisnis & Audiens
- **Target**: Pemilik bisnis sektor riil di daerah usia 35–55+ tahun (klinik, pabrik, travel umrah, kuliner), pengurus yayasan/pesantren/masjid, komunitas sysadmin/Odoo lokal, dan wakif senior yang berdaya beli tinggi.
- **Aturan Emas (`0%` Beban Produksi Baru)**: Jangan membuat konten dari nol khusus Facebook. Gunakan sesi ini untuk **mengadaptasi tulisan LinkedIn / esai `ridlo.id`** menjadi narasi yang lebih membumi & hangat + mengelola *crosspost* Reels dari Instagram.

## 2 Format Utama (`tabligh-os` v0.3.0)
1. **Facebook Page Post (`format: "post"`, `<= 63.206` karakter)**:
   - Ambil inti tulisan LinkedIn atau `ridlo.id`, ubah pembuka jargon teknis menjadi cerita situasi kerja nyata di perusahaan, yayasan, atau masjid.
   - Tutup dengan ajakan diskusi yang sopan dan tautan langsung ber-UTM (`utm_source=facebook&utm_medium=social&utm_campaign=<ep>&ef_ep=<ep>`).
   - Bisa dikirim otomatis ke `/{pageId}/feed` via Meta Graph API (`META_GRAPH_TOKEN` + `FACEBOOK_PAGE_ID`).
2. **Facebook Reels (`format: "reels"`, `9:16` faststart MP4)**:
   - Gunakan aset video `9:16` yang sama dengan IG Reels (atau crosspost native via Meta Accounts Center) terutama untuk topik `quran.uno`, studi kasus air bersih wakaf `1:4,11`, dan efisiensi operasional usaha.

## Guardrails & Logging
- Bahasa Indonesia yang rapi, hangat, mudah dipahami pembaca senior non-teknis, bebas klaim hiperbolis, tidak menyerang kompetitor/pihak lain, dan tidak menyebut proyek internal yang sudah dihentikan.
- Catat post/Reels yang terbit dan klik WhatsApp / landing page dari `utm_source=facebook` ke `channels/facebook/README.md`.
