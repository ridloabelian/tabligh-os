# Blueprint Perapihan Profil LinkedIn — Ridlo Abelian

**Kanal:** `[LinkedIn] SAIF B2B & Wakaf Institusional`  
**Playbook Induk:** [linkedin.md](../../.agents/skills/tabligh-repurpose/references/linkedin.md)  
**Asset Banner (`1584 × 396 px`):** [linkedin-banner-1584x396.png](./assets/linkedin-banner-1584x396.png)  
**Target URL:** `https://www.linkedin.com/in/ridloabelian`  
**Prinsip Tata Kelola (`ENTITY-02`):** Pemisahan tegas antara entitas komersial B2B **PT SAIF Digital Teknologi (`saif.co.id`)** dan Nazhir Wakaf terdaftar **Yayasan Amal Produktif Indonesia (`BWI STBPN 3.3.00386`)**.

---

## 0. Audit Diagnostik & Higienitas Teknis (Wajib Cek Pertama)

Hasil audit indeks publik per **8 Desember 2026** menunjukkan URL `linkedin.com/in/ridloabelian` belum muncul di indeks pencarian publik (`0` halaman terindeks). Sebelum mengganti teks profil, bereskan pengaturan visibilitas berikut di LinkedIn:

1. **Public Profile Visibility = ON & Klaim Custom URL:**
   - Buka **Me → Settings & Privacy → Visibility → Edit your public profile** (atau langsung edit *Public profile & URL* di kanan atas halaman profil).
   - Pastikan **Your profile's public visibility** aktif (`ON`) dengan **Headline**, **About**, **Experience**, **Featured**, **Education**, dan **Publications** dicentang tampil ke publik.
   - Kunci Custom URL persis menjadi `ridloabelian` (`www.linkedin.com/in/ridloabelian`).
2. **Kolom Name & Pronouns:**
   - **First Name:** `Ridlo` · **Last Name:** `Abelian` *(jangan menaruh gelar `S.T., M.Si., CWC, CTA` di kolom Name agar pencarian rekruter/B2B bersih dan patuh kebijakan penamaan LinkedIn; gelar ditaruh di Headline, About, Education, dan Licenses).*
   - **Location:** `Bandung, West Java, Indonesia`
3. **Creator CTA & Custom Profile Website Button (`<= 30` karakter):**
   - Aktifkan tombol primer **Follow** (*Settings & Privacy → Visibility → Followers → Make follow primary*) agar tombol di atas lipatan mendorong *inbound audience* + link demo.
   - Pasang **Custom Button / Link** di header profil:
     - **Label (`21` karakter, batas `30`):**
```text
Demo SAIF Agency OS →
```
     - **URL:**
```text
https://saif.co.id/bisnis?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026
```
4. **Contact Info (Websites & Email Terpisah `ENTITY-02`):**
   - **Website 1 (`Company`):** `https://saif.co.id?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026`
   - **Website 2 (`Personal / Second Brain`):** `https://ridlo.id?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026`
   - **Website 3 (`Portfolio / Institution`):** `https://amalproduktif.or.id?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026`
   - **Email Kontak Institusional:** `ceo@amalproduktif.or.id` *(kontak komersial `billing@saif.co.id` & WhatsApp `+62 811-9000-7412` dicantumkan terpisah di deskripsi SAIF).*
5. **Sinkronisasi Lintas-Platform:**
   - Setelah `linkedin.com/in/ridloabelian` aktif publik, isi field **LinkedIn** dengan `ridloabelian` di `https://huggingface.co/settings/profile` untuk menutup item profil yang belum terisi di Hugging Face.

---

## 1. Identitas Visual (Banner & Foto Profil)

- **Cover Banner (`1584 × 396 px`):** Unggah langsung file [linkedin-banner-1584x396.png](./assets/linkedin-banner-1584x396.png) (dirender deterministik lewat `scripts/render-linkedin-banner.mjs`).
  - *Safe Zone Check:* Area kiri bawah (`0..445 × 145..396 px`) sengaja dikosongkan dari teks maupun kartu agar lingkaran foto profil pada tampilan Desktop maupun Mobile tidak pernah menutup satu huruf pun.
  - Dua kartu pilar kanan memisahkan **Commercial B2B (`PT SAIF Digital Teknologi`)** dan **Institutional Waqf (`Amal Produktif × ANI`)** secara visual.
- **Foto Profil (`400 × 400 px` atau `800 × 800 px`):**
  - Gunakan *headshot* terbaru beresolusi tinggi dengan wajah mengisi ~60% bingkai, ekspresi tenang dan tegas, pakaian rapi (*dark smart-casual* / kemeja gelap polos), latar belakang netral bersih agar kontras dengan bingkai banner obsidian. Hindari teks, stiker, atau bingkai tambahan (*Open To Work* hijau).

---

## 2. Headline (`<= 220` Karakter — Siap Copy-Paste)

Pilih salah satu dari 3 opsi berikut sesuai fokus kampanye kuartal berjalan:

### Opsi A — Rekomendasi Utama: Dual Authority (`SAIF B2B` × `Wakaf Institusional`) (`208` karakter)
```text
Founder @ SAIF (saif.co.id) · CEO @ Amal Produktif (BWI 3.3.00386) · Head of Innovation @ ANI | AI-Native B2B Systems (SAIF Agency OS × Waflare) & Audited Productive Waqf (SROI 1:4,11) | S.T., M.Si., CWC, CTA
```

### Opsi B — Fokus Komersial B2B (`SAIF Agency OS × Waflare`) (`212` karakter)
```text
Founder @ PT SAIF Digital Teknologi | Branded AI Assistants & WhatsApp OS for Agencies (SAIF Agency OS × Waflare) · Rust Fleet Control & Snapshot Rollback | CEO @ Amal Produktif (BWI 3.3.00386) · Innovation @ ANI
```

### Opsi C — Bahasa Indonesia Eksekutif & Lembaga Wakaf/Korporasi (`220` karakter)
```text
Founder SAIF (saif.co.id) · CEO Amal Produktif (Nazhir BWI 3.3.00386) · Kepala Inovasi Asosiasi Nazhir Indonesia | Arsitek Sistem AI B2B & Tata Kelola Wakaf Produktif (SROI 1:4,11 · Odoo PSAK 412) | S.T., M.Si., CWC, CTA
```

---

## 3. About Section (`<= 2,600` Karakter — Siap Copy-Paste)

Tiga baris pertama (`<= 265` karakter) dirancang tampil utuh sebelum lipatan *"...see more"*.

### Versi 1 — Utama (Bahasa Indonesia Eksekutif) (`2,547` karakter)
```text
Niat baik perlu ditopang sistem yang terukur dan teraudit. Di persimpangan teknik sistem, keuangan syariah, dan agen AI, saya membangun dua pilar independen: infrastruktur AI B2B untuk agensi (SAIF) dan tata kelola wakaf produktif teraudit (Amal Produktif × ANI).

1. INFRASTRUKTUR AI B2B — PT SAIF Digital Teknologi (SAIF)
Saya mendirikan SAIF (One-Person Company berbasis agen AI) untuk membantu digital agency, konsultan, dan UMKM mapan mengoperasikan asisten AI bermerk (WhatsApp/Telegram/Web) yang hanya menjawab dari SOP, katalog, dan dokumen resmi klien.
• SAIF Agency OS × Waflare (paket Growth Rp 3,5–5 jt/bln untuk 3 workspace klien terisolasi): dilengkapi 28-tool Dual-Mode MCP Server, laporan mingguan otomatis, Pre-Action Snapshot 2 detik, dan 15-Second Watchdog Auto-Rollback.
• Stack produksi terbuka: waflare (Cloudflare Workers WhatsApp OS), saif-bot (Pure-Rust Tailscale fleet control plane), agent-spend-kit, agent-undo, dan edge-pulse.
• Komitmen operasional: tagihan Rupiah resmi PT (QRIS/VA), Garansi 7 Hari (SLA-03), dan Zero Lock-In ekspor penuh data Rp 0 egress (SLA-04).

2. WAKAF PRODUKTIF & STANDAR NAZHIR — Yayasan Amal Produktif Indonesia × ANI
Sebagai CEO Yayasan Amal Produktif Indonesia (Nazhir Wakaf terdaftar BWI STBPN 3.3.00386, opini WTP KAP 2022–2025, 242+ program, 250.000+ penerima manfaat) dan Kepala Inovasi & Digitalisasi Asosiasi Nazhir Indonesia (ANI 2025–2030):
• Audit Forensik At-Tahqiq (cut-off 4 Nov 2026): memangkas 32,7% klaim mentah menjadi 26.357 jiwa unik (41 klaster komunitas) dengan keterlacakan kas 80,9% ke Buku Besar WTP dan segregasi ketat 3 akad (PSAK 412 & ISAK 335).
• Valuasi SROI terdiskonto 5 tahun: rasio 1 : 4,11 (hingga 5,77x pada pipanisasi gravitasi dengan OPEX listrik Rp 0/bulan).
• Kontribusi terbuka: waqf-odoo-modules (Odoo 18–20 PSAK 412/112 & 109), waqf-agentic-workflow (10 skema LSP BWI SS.001–SS.010), dan quran.uno v1.2.0 (Mushaf 604 halaman & Tahfizh Suite).

Tata Kelola (ENTITY-02): PT SAIF Digital Teknologi terpisah penuh secara hukum, rekening, pajak, dan pembukuan dari Yayasan Amal Produktif Indonesia.

Fondasi: S.T. Teknik Elektro ITB (ARC ITB), M.Si. Keuangan Syariah, CWC, CTA · ORCID 0009-0004-6302-5608 · Hugging Face @ridloabelian (28 artefak terbuka).

Demo SAIF B2B: https://saif.co.id/bisnis?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026
Audit SROI Wakaf: https://ridlo.id/posts/audit-forensik-at-tahqiq-sroi-air-bersih-wakaf?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026
```

### Versi 2 — Alternatif (English Executive) (`2,525` karakter)
```text
Good intentions require scalable, audited systems. Working across systems engineering, Islamic finance, and autonomous AI, I lead two independent pillars: B2B AI infrastructure for agencies (SAIF) and audited productive waqf governance (Amal Produktif × ANI).

1. B2B AI INFRASTRUCTURE — PT SAIF Digital Teknologi (SAIF)
I founded SAIF—an AI-native One-Person Company—to equip digital agencies, consultancies, and SMEs with branded AI assistants (WhatsApp/Telegram/Web) strictly grounded in verified client SOPs, catalogs, and official documents.
• SAIF Agency OS × Waflare (3 isolated client workspaces on Growth tier): powered by a 28-tool Dual-Mode MCP Server, automated weekly client reporting, 2-second Pre-Action Snapshots, and 15-second Watchdog Auto-Rollback.
• Production open-source stack: waflare (Cloudflare Workers WhatsApp OS), saif-bot (pure-Rust Tailscale fleet control plane), agent-spend-kit, agent-undo, and edge-pulse.
• Commercial discipline: Rupiah PT invoicing, 7-day money-back SLA, and Zero Lock-In full data export with zero egress fees.

2. PRODUCTIVE WAQF & NAZHIR STANDARDS — Amal Produktif × ANI
As CEO of Yayasan Amal Produktif Indonesia (licensed National Cash Waqf Nazhir BWI STBPN 3.3.00386, 4 consecutive unqualified CPA opinions 2022–2025, 242+ programs, 250,000+ cumulative beneficiaries) and Head of Innovation & Nazhir Digitalization at Asosiasi Nazhir Indonesia (ANI 2025–2030):
• Forensic At-Tahqiq Audit: trimmed raw beneficiary claims by 32.7% to 26,357 verified beneficiaries across 41 community clusters, with 80.9% General Ledger cash traceability and strict 3-contract segregation (PSAK 412 & ISAK 335).
• Discounted 5-year SROI: 1 : 4.11 portfolio ratio (reaching 5.77x on zero-electricity gravity-fed piping).
• Open ecosystem: waqf-odoo-modules (Odoo 18–20 PSAK 412/112 & 109), waqf-agentic-workflow (10 LSP BWI schemes SS.001–SS.010), and quran.uno v1.2.0.

Governance: PT SAIF Digital Teknologi is legally, financially, and operationally segregated from Yayasan Amal Produktif Indonesia.

Credentials: B.Eng. (S.T.) Electrical Engineering ITB (ARC ITB), M.Sc. (M.Si.) Islamic Finance, CWC, CTA · ORCID 0009-0004-6302-5608 · Hugging Face @ridloabelian (28 public artifacts).

B2B SAIF Demo: https://saif.co.id/bisnis?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026
Forensic SROI Report: https://ridlo.id/posts/audit-forensik-at-tahqiq-sroi-air-bersih-wakaf?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026
```

---

## 4. Featured Section (5 Kartu Pin Terurut Prioritas)

Tambahkan sebagai **Links** di bagian *Featured* sesuai urutan prioritas konversi (B2B SAIF di posisi #1, bukti audit institusional di #2–#3, riset terbuka & dampak umat di #4–#5):

| Urutan | Judul Kartu (*Title*) | Ringkasan (*Description*) | URL (`edge-funnel` UTM) |
| :--- | :--- | :--- | :--- |
| **1** | `SAIF Agency OS × Waflare — Asisten AI Terisolasi untuk Agensi` | Branded WhatsApp/Telegram AI OS + 28-tool MCP + laporan mingguan otomatis. Mulai Starter hingga Growth 3 workspace (Rp 3,5–5 jt/bln). | `https://saif.co.id/bisnis?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026` |
| **2** | `Audit Forensik At-Tahqiq & Valuasi SROI Air Bersih 1:4,11` | Pemangkasan 32,7% klaim ke 26.357 jiwa unik, keterlacakan kas 80,9% ke Buku Besar WTP KAP, segregasi 3 akad PSAK 412 & ISAK 335. | `https://ridlo.id/posts/audit-forensik-at-tahqiq-sroi-air-bersih-wakaf?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026` |
| **3** | `WAQF Framework (Standard WAQF-v1.3) & Odoo PSAK 412 Suite` | Siklus manajemen profetik 2D (Wijhah–'Azam–Qiyam–Fahs × SAFT) & orkestrasi ERP Odoo 18–20 untuk 10 skema LSP BWI. | `https://ridlo.id/waqf-framework?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026` |
| **4** | `Open Sharia & Sovereign AI Lab (28 Artifacts on Hugging Face)` | 7 dataset (PSAK/ZISWAF, Fiqh Muashir, Turath NLI, TamengNusa), 11 model ONNX/LoRA, dan 10 static Spaces in-browser WASM. | `https://ridlo.id/lab?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026` |
| **5** | `quran.uno v1.2.0 — Mushaf Uthmani 604 Hal. & Tahfizh Suite` | Bebas iklan & tombol donasi, jadwal FSRS Sabaq–Sabqi–Manzil, indeks Mutasyabihat deterministik, Peer Tasmi', & simulator MHQ 30 Juz. | `https://quran.uno?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026` |

---

## 5. Experience Section (5 Peran Terstruktur · `<= 2,000` Karakter/Peran)

### Catatan Operator (Tanggal UI & Portfolio Pruning — di Luar Blok Copy-Paste)
- **Tanggal Mulai/Selesai di UI LinkedIn:** Untuk entri yang tanggal pastinya tidak tersimpan di repositori SSOT (`PT SAIF Digital Teknologi`, `Yayasan Amal Produktif Indonesia`, `PT PIB`, `USDI/LAPI/LPPM ITB`), pilih langsung bulan & tahun resmi akta/SK pada dropdown LinkedIn (untuk **ANI**, mandat tercatat `2025 – Present`, periode `2025–2030`).
- **Disiplin Pruning:** Jika di profil lama masih ada peran mikro/sampingan yang sudah selesai atau inisiatif yang sudah tidak aktif, **hapus atau arsipkan** agar 4 peran aktif teratas langsung mengunci otoritas di dua pilar utama (**SAIF B2B** dan **Amal Produktif × ANI**). Inisiatif pendukung seperti *SAIF Group Investments* dan *Prodig.id* cukup ditempatkan rapi di bagian **Projects** agar tidak memecah fokus di kartu *Experience* teratas.

---

### Role 1 — Founder
- **Title:** `Founder`
- **Employment type:** `Full-time`
- **Company:** `PT SAIF Digital Teknologi (SAIF)`
- **Location:** `Bandung, West Java, Indonesia · Remote`
- **Description (`1,062` karakter):**
```text
Membangun PT SAIF Digital Teknologi (SAIF) sebagai One-Person Company berbasis agen AI yang mengonversi repositori open-source teruji menjadi sistem produksi B2B yang diawasi manusia (Human-Governed AI Ops).

• SAIF Agency OS × Waflare (Growth Rp 3,5–5 jt/bln untuk 3 klien aktif): menyediakan asisten AI bermerk (WhatsApp/Telegram/Web) berbasis SOP/katalog resmi klien, isolasi workspace tunggal di server Jakarta, dan laporan mingguan otomatis.
• Arsitektur & Guardrail Produksi: waflare (28-tool Dual-Mode MCP Server di Cloudflare Workers + Durable Objects + D1), saif-bot (Pure-Rust Tailscale fleet control plane), agent-spend-kit (kontrol anggaran agen), agent-undo (firewall transaksi MCP), dan edge-pulse (uptime monitor multi-edge).
• Tata Kelola & SLA: Pre-Action Snapshot 2 detik, 15-Second Watchdog Auto-Rollback, tagihan Rupiah resmi PT (QRIS/VA), Garansi 7 Hari (SLA-03), dan Zero Lock-In ekspor penuh Rp 0 egress (SLA-04).

Demo & katalog: https://saif.co.id/bisnis?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026
```

### Role 2 — Chief Executive Officer / Chairman
- **Title:** `Chief Executive Officer & Chairman`
- **Employment type:** `Full-time`
- **Company:** `Yayasan Amal Produktif Indonesia`
- **Location:** `Bandung, West Java, Indonesia · Hybrid`
- **Description (`1,222` karakter):**
```text
Memimpin Yayasan Amal Produktif Indonesia, Nazhir Wakaf Uang Nasional terdaftar di Badan Wakaf Indonesia (BWI STBPN 3.3.00386), dengan opini Wajar Tanpa Pengecualian (WTP) Kantor Akuntan Publik 4 tahun berturut-turut (2022–2025), 242+ program, dan 250.000+ penerima manfaat kumulatif (65.000+ mauquf 'alaih).

• Audit Forensik At-Tahqiq & Valuasi SROI Air Bersih (cut-off 4 Nov 2026): menyandingkan 50 intervensi lapangan dengan Buku Besar Audited 2022–2026 (keterlacakan kas 80,9%), memangkas 32,7% klaim mentah menjadi 26.357 jiwa unik (41 klaster komunitas), dan membuktikan rasio SROI terdiskonto 5 tahun sebesar 1 : 4,11 (hingga 5,77x pada pipanisasi gravitasi OPEX listrik Rp 0/bulan).
• Segregasi Tiga Akad (Anti-Co-Mingling): menjaga utuh pokok abadi saham wakaf WPAIR (PSAK 412), memisahkan Wakaf Sarana berdokumen BAST, dan membebankan operasional survei ke Infak Terikat (ISAK 335).
• Ekosistem Terbuka Umat: merilis quran.uno v1.2.0 (Mushaf Uthmani 604 halaman bebas tombol donasi, FSRS Tahfizh Suite, Peer Tasmi', & simulator MHQ 30 Juz).

Laporan lengkap: https://ridlo.id/posts/audit-forensik-at-tahqiq-sroi-air-bersih-wakaf?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026
```

### Role 3 — Head of Innovation & Nazhir Digitalization
- **Title:** `Head of Innovation & Nazhir Digitalization`
- **Employment type:** `Full-time` (atau `Contract / Organizational Mandate` sesuai struktur asosiasi)
- **Company:** `Asosiasi Nazhir Indonesia (ANI)`
- **Dates:** `2025 – Present` *(Mandat periode 2025–2030)*
- **Location:** `Indonesia · Hybrid`
- **Description (`919` karakter):**
```text
Memimpin agenda inovasi digital dan standardisasi tata kelola Nazhir nasional di Asosiasi Nazhir Indonesia (ANI) untuk mendorong ekosistem Smart Nazhir 2030 bersama Forum Wakaf Produktif (FWP).

• Open-Source Sharia ERP (waqf-odoo-modules & waqf-odoo-docker): mengembangkan modul Odoo 18–20 berstandar OCA dengan kepatuhan akuntansi PSAK 412/112 (Wakaf), PSAK 109 (Zakat), ISAK 35, dan pelacakan akta AIW/APAIW.
• Orkestrasi Kompetensi LSP BWI: memetakan waqf-agentic-workflow (klaster 6-node) terhadap seluruh 10 skema sertifikasi kompetensi Nazhir LSP BWI (SS.001–SS.010).
• Infrastruktur & Riset Terbuka: merilis dataset indonesian-ziswaf-standards (153 standar PSAK/LSP BWI) dan model klasifikasi akun CoA syariah (ONNX) untuk mempercepat pelaporan teraudit lintas lembaga Nazhir.

Referensi standar: https://ridlo.id/waqf-framework?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026
```

### Role 4 — President Director
- **Title:** `President Director`
- **Employment type:** `Full-time`
- **Company:** `PT Produktif Indonesia Berdaya (PT PIB)`
- **Location:** `Bandung, West Java, Indonesia`
- **Description (`639` karakter):**
```text
Memimpin PT Produktif Indonesia Berdaya (PT PIB) sebagai lengan ekuitas syariah komersial (Lapisan 3 dalam arsitektur Islamic Blended Finance 3-Lapis) agar pertumbuhan usaha sektor riil berisiko tinggi tidak pernah membebani pokok abadi Wakaf Uang ritel (Hifz al-Ashl).

• Mengelola 4 pilar bisnis sektor riil halal: Nautera (rantai pasok perikanan & agribisnis), ProduktifFarm (peternakan & penggemukan berkelanjutan), Wakaffiliate (perniagaan afiliasi halal), dan ProduktifLabs (studio perangkat lunak & AI).
• Menerapkan tata kelola pemisahan entitas komersial, audit kas, dan metrik dampak yang selaras dengan ekosistem Amal Produktif.
```

### Role 5 — System Administrator (Part-Time) *(Pondasi Bare-Metal ITB)*
- **Title:** `System Administrator (Part-Time)`
- **Employment type:** `Part-time`
- **Company:** `USDI ITB, PT LAPI ITB & LPPM ITB`
- **Location:** `Bandung, West Java, Indonesia`
- **Description (`471` karakter):**
```text
Menangani administrasi sistem Linux/Unix produksi, jaringan TCP/IP, dan keandalan server operasional lintas unit di lingkungan Institut Teknologi Bandung (USDI ITB, PT LAPI ITB, dan LPPM ITB) selama menempuh studi S1 Teknik Elektro ITB.

Pengalaman bare-metal ini membentuk disiplin teknik zero-dependency, keamanan jaringan terenkripsi, dan arsitektur cloud berbiaya efisien yang saya terapkan di seluruh sistem produksi SAIF dan ekosistem wakaf digital hingga hari ini.
```

---

## 6. Education, Licenses & Certifications

### Education
1. **Institut Teknologi Bandung (ITB)**
   - **Degree:** `Sarjana Teknik (S.T.)`
   - **Field of Study:** `Teknik Elektro (Electrical Engineering · STEI ITB '10)`
   - **Activities and societies:** `Amateur Radio Club (ARC) ITB — pionir jaringan TCP/IP & laboratorium administrasi sistem Unix/Linux mahasiswa; Part-Time Sysadmin di USDI ITB, PT LAPI ITB, dan LPPM ITB.`
2. **Magister Sains (M.Si.) — Keuangan Syariah / Islamic Finance**
   - **Degree:** `Master of Science (M.Si.)`
   - **Field of Study:** `Islamic Finance (Keuangan Syariah)`
   - *Catatan Operator UI:* Pilih nama universitas dan tahun kelulusan resmi dari dropdown LinkedIn saat menginput bagian ini.
   - **Description:** `Menghubungkan rekayasa sistem kuantitatif dengan tata kelola keuangan syariah: Fikih Muamalah, instrumen pasar modal syariah (DES/ISSI), arsitektur Islamic Blended Finance 3-Lapis, dan ekonomi wakaf produktif.`

### Licenses & Certifications
*Catatan Operator UI:* Pilih nama lembaga penerbit resmi, tanggal terbit, dan *Credential ID* langsung dari sertifikat asli saat mengisi di UI LinkedIn.
1. **Certified Waqf Competence (CWC)**
   - *Fokus yang ditulis di detail/konteks:* Tata kelola Nazhir Wakaf Uang Nasional, kepatuhan `PSAK 412/112`, segregasi akad, dan standar kompetensi Nazhir LSP BWI (`SS.001–SS.010`).
2. **Certified Technical Analyst (CTA)**
   - *Fokus yang ditulis di detail/konteks:* Analisis kuantitatif lintas rezim pasar, penapisan saham syariah `DES`/`ISSI`, dan disiplin manajemen risiko portofolio (`0,5%–1,0%` risk cap).

---

## 7. Publications (4 Karya Terverifikasi + ORCID & Google Scholar)

Tambahkan di bagian **Publications** (*Add profile section → Additional → Publications*) untuk memperkuat otoritas riset B2B dan institusional:

1. **Turath-Guard: Zero-Leakage Trilingual Retrieval, Unquoted Citation Extraction, and Deterministic Dalil Verification for Islamic Jurisprudence**
   - **Publisher:** `arXiv cs.CL / OSF Preprints / Hugging Face Papers`
   - **Publication date:** `Dec 8, 2026`
   - **URL:** `https://ridlo.id/papers/turath-guard?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026`
   - **Description:** `Rangkaian neuro-simbolik edge ONNX (112,81–112,95 MB QInt8) + 3 dataset zero-null (86.666 baris trilingual NLI, 270 kasus Go-oracle dalil-citation-bench, 1.223 entri 4-madhhab turath-epistemic-graph) dengan F1 0,9890 pada ekstraksi dalil kajian & recall penolakan sitasi tidak sah 0,9919.`

2. **Audit Forensik At-Tahqiq dan Valuasi SROI Air Bersih Wakaf: Deduplikasi Klaim 32,7 Persen, Pemisahan Tiga Akad, dan Pembuktian Rasio 1:4,11**
   - **Publisher:** `SSRN / OSF Preprints (Yayasan Amal Produktif Indonesia)`
   - **Publication date:** `Dec 8, 2026`
   - **URL:** `https://ridlo.id/papers/sroi-waqf-clean-water?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026`
   - **Description:** `Audit forensik atas 50 intervensi air bersih pedesaan (41 klaster komunitas) dengan keterlacakan kas 80,9% ke Buku Besar WTP KAP, pemangkasan klaim -32,7% ke 26.357 jiwa unik, pemisahan 3 akad PSAK 412/ISAK 335, dan SROI terdiskonto 5 tahun 1:4,11 (pipanisasi gravitasi 5,77x).`

3. **Melampaui PDCA, POAC, dan OKR: Arsitektur Siklus Manajemen Profetik WAQF (Wijhah, 'Azam, Qiyam, Fahs) Berbasis Matriks Karakter SAFT**
   - **Publisher:** `SSRN / OSF Preprints`
   - **Publication date:** `Dec 8, 2026`
   - **URL:** `https://ridlo.id/papers/waqf-prophetic-management?utm_source=linkedin&utm_medium=social&utm_campaign=profile-2026&ef_ep=profile-2026`
   - **Description:** `Standar terbuka WAQF-v1.3 yang mengunci 4 tahap operasional (Wijhah, 'Azam, Qiyam, Fahs) dengan matriks karakter SAFT dan 13 protokol hadis (P01–P13), tervalidasi pada 6 operasi Sirah Nabawiyah & integrasi tata kelola agen AI.`

4. **Determinants that Influence the Decision of Nazhir in Investing in the Sharia Capital Market**
   - **Publisher:** `Jurnal Multidisiplin Madani (2024)`
   - **Authors:** `Ridlo Abelian, Jafril Khalil`
   - **Description:** `Kajian empiris faktor literasi Nazhir, motivasi tata kelola, dan ambang batas modal minimal terhadap keputusan investasi wakaf di pasar modal syariah Indonesia.`

*Referensi Indeks Penulis:* `ORCID: 0009-0004-6302-5608` (`https://orcid.org/0009-0004-6302-5608`) · `Google Scholar: wuQPeqoAAAAJ` (`https://scholar.google.com/citations?user=wuQPeqoAAAAJ`).

---

## 8. Providing Services Card (Opsional — Lead Magnet B2B SAIF)

Jika ingin mengaktifkan widget **Providing Services** di bagian atas profil khusus untuk menangkap *inbound* B2B:
- **Categories:** `AI Consulting`, `Custom Software Development`, `Cloud Computing`, `Business Process Automation`
- **Service Description (`<= 500` karakter — `414` karakter):**
```text
PT SAIF Digital Teknologi menyediakan SAIF Agency OS × Waflare (paket Growth Rp 3,5–5 jt/bln untuk 3 klien aktif): asisten AI bermerk di WhatsApp/Telegram/Web yang hanya menjawab dari SOP/katalog resmi klien, laporan mingguan otomatis, serta isolasi workspace di server Jakarta.

Dilengkapi Pre-Action Snapshot 2 detik, Watchdog Auto-Rollback 15 detik, Garansi 7 Hari, & Zero Lock-In ekspor data penuh Rp 0 egress.
```

---

## 9. Skills & Endorsements (Top 5 Pinned + 10 Pendukung)

Hapus skill generik atau *vanity* yang tidak relevan, lalu pin tepat **5 Top Skills** ini di posisi teratas:
1. `AI Agent Architecture`
2. `Enterprise Architecture`
3. `Productive Waqf Governance`
4. `Cloudflare Workers & Edge Computing`
5. `Odoo ERP (PSAK 412/109)`

**10 Skills Pendukung:** `Rust`, `Go`, `TypeScript`, `Model Context Protocol (MCP)`, `ONNX / Edge AI`, `Islamic Finance`, `Sharia Capital Markets (DES/ISSI)`, `Social Return on Investment (SROI)`, `WhatsApp Business Automation`, `Linux System Administration`.

---

## 10. Checklist Eksekusi 15 Menit & Rekomendasi Pin Post Pertama

- [ ] **Langkah 1:** Buka *Settings & Privacy → Visibility → Edit your public profile*, nyalakan **Public Visibility = ON**, dan verifikasi URL `linkedin.com/in/ridloabelian`.
- [ ] **Langkah 2:** Pastikan kolom nama `Ridlo Abelian` bersih tanpa gelar; aktifkan tombol **Follow** + **Custom Button** (`Demo SAIF Agency OS →`).
- [ ] **Langkah 3:** Unggah [linkedin-banner-1584x396.png](./assets/linkedin-banner-1584x396.png) dan foto headshot terbaru berlatar bersih.
- [ ] **Langkah 4:** Tempel **Headline (Opsi A)**, **About (Versi 1)**, dan perbarui **Contact Info** (3 URL ber-UTM + email `ceo@amalproduktif.or.id`).
- [ ] **Langkah 5:** Susun **5 kartu Featured** sesuai tabel prioritas B2B & Wakaf Institusional.
- [ ] **Langkah 6:** Rapihkan **5 kartu Experience** (isi tanggal resmi di dropdown LinkedIn; hapus/arsipkan peran lama atau sampingan agar 4 peran aktif teratas bersih).
- [ ] **Langkah 7:** Lengkapi **Education**, **Licenses & Certifications (CWC, CTA)**, **Publications (4 karya)**, dan pin **5 Top Skills**.
- [ ] **Langkah 8:** Isi field LinkedIn `ridloabelian` di `https://huggingface.co/settings/profile` agar tautan dua arah Hugging Face ↔ LinkedIn sinkron.
- [ ] **Langkah 9 (Pin Post Pertama):** Setelah profil rapi, publikasikan 1 artikel/post pembuka sesuai 3 rubrik playbook [linkedin.md](../../.agents/skills/tabligh-repurpose/references/linkedin.md) — disarankan membedah **Portfolio Freeze / ADR Keputusan CEO** atau **Bedah Sistem SAIF Agency OS × Waflare**, lalu pin ke **Featured**.
- [ ] **Langkah 10 (Tracking):** Catat setiap post & link aktif ke tabel log [channels/linkedin/README.md](./README.md) serta pantau kohort `D+1` / `D+7` di `edge-funnel`.
