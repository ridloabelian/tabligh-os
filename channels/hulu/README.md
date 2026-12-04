# Log & Evaluasi Kanal — `[00-Hulu] Dispatcher Mingguan`

**Peran:** Intake bahan mentah (`~/github/obsidian`, `~/github/ridlo.id`, rilis repo, `motion-reel`), generate `publish.json`, validasi, dan dispatch ke 7 kanal sosial media + `emdash` + `whatsapp_channel`.  
**Playbook:** [00-hulu-dispatcher.md](../../.agents/skills/tabligh-repurpose/references/00-hulu-dispatcher.md)

| Tanggal | Episode ID | Sumber Hulu | Status Publish | Kohort D+1 / D+3 / D+7 (`edge-funnel`) | Catatan Evaluasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-04 | `ep-20261204-quran-uno-v120` | `quran.uno v1.2.0` (`6633d91` + `6abdaf2`) | `VALIDATED` (9/9 di `./data/tabligh.db`, dry-run terisolasi 9/9 lulus dengan `tiktok` di `PENDING_HUMAN_CLICK`; siap handoff 7 kanal) | Menunggu publish (D+1/D+3/D+7) | Bundle & handoff di `data/bundles/ep-20261204-quran-uno-v120*.{md,json}`; `youtube` (`landscape-16x9.mp4`), `instagram` (`slide-1..5.png`), & `tiktok` (`vertical-9x16.mp4`) perlu render + `tabligh validate` tanpa `--no-file-check` sebelum `run` live. |
