# Progres Sprint 10–17 Des 2026

Diperbarui PM setiap malam dari GitHub Project. Status: ⬜ belum · 🟨 jalan · ✅ selesai · 🟥 terhambat. Urutan kerja per orang ada di [`docs/PANDUAN_TIM.md`](PANDUAN_TIM.md).

**Update terakhir:** 17 Des 2026 (PR #25, #26, dan #27 sudah di-merge ke `main`; cakupan 36 pemda Jawa Tengah 2019–2023 dengan 22.762 paket untuk tren & graf, tahun fokus 2023 untuk indikator/skor/relasi dominan, serta 2.888 halaman `/vendor/[id]` aktif; PR #28 QA FE dalam revisi) · **Hambatan:** branch protection dikunci GitHub Free pada repo private (pakai disiplin PR + `CI Gate`); deploy VPS & domain (`T-03`, `T-08`), penyelarasan copy `/metodologi` pasca-#27, dan video (`T-18`) perlu diselesaikan sebelum submit

## Gate
| Gate | Batas (WIB) | Status |
|---|---|---|
| G0 Go/No-Go data | 10 Des 22:00 | ✅ |
| G1 Kontrak data | 12 Des 21:00 | ✅ |
| G2 Feature freeze | 14 Des 21:00 | ✅ |
| G3 Siap rilis | 16 Des 21:00 | 🟨 |
| G4 Submit | 17 Des 21:00 | ⬜ |

## Tugas
| ID | Hari | PIC | Tugas | Ref | Status |
|---|---|---|---|---|---|
| T-01 | 10 | PM | Daftar + bayar, cek status verifikasi tiap hari | §4 | ⬜ |
| T-02 | 10 | PM | Repo, label, board, branch protection | CONTRIBUTING §14 | ✅ |
| T-03 | 10 | PM | Beli domain | §21 | ⬜ |
| T-04 | 10 | Data | Unduh OCDS, cek kolom I1–I3, pilih cakupan | §10 | ✅ |
| T-05 | 10 | FE | Scaffold Next.js (static export, script `typecheck`), CI hijau | ADR-01 | ✅ |
| T-06 | 11 | Data | Ingest + normalisasi nama | §10.3 | ✅ |
| T-07 | 11 | FE | Design token, layout, graf dengan data contoh | FR-02 | ✅ |
| T-08 | 11 | PM | Desain UI (`mockupBacaPagu.pen`), hardening VPS + Nginx | §13, §15 | 🟨 |
| T-09 | 12 | Data | I1–I3, skor, export JSON, tes, audit 20 paket | §9 | ✅ |
| T-10 | 12 | FE | `types.ts`, graf memakai data nyata | §10.4 | ✅ |
| T-11 | 12 | PM | Staging HTTPS; teks penjelasan temuan | §15, FR-07 | 🟨 |
| T-12 | 13 | FE | Filter, pencarian, detail instansi | FR-03–05 | ✅ |
| T-13 | 13 | Data | Kalibrasi ulang, `DATA_NOTES.md`; CI wajibkan data (`--require`) | §10.5 | ✅ |
| T-14 | 13 | PM | Halaman Metodologi (konten) | FR-08 | 🟨 |
| T-15 | 14 | FE | Detail vendor, responsif, state, aksesibilitas | FR-06, 09, 13, 15 | ✅ |
| T-16 | 14 | Data+FE | Peringkat dan draf PPID (bila Must selesai) | FR-10, 11 | ✅ |
| T-17 | 15 | Semua | Perbaiki bug, performa, uji multi-perangkat | §11 | 🟨 |
| T-18 | 16 | PM | Video, walkthrough kode, cadangan Vercel | §19, §20 | ⬜ |
| T-19 | 16 | Data | Audit 20 paket kedua | §10.5 | ✅ |
| T-20 | 17 | PM | Deploy final dan submit sebelum 21:00 | §19.1 | ⬜ |
