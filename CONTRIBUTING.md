# Panduan Kontribusi — Radar Pola Pengadaan

Panduan ini dibuat agar tiga orang bisa bekerja paralel selama sprint singkat tanpa saling menimpa pekerjaan, dan agar PM bisa memeriksa progres kapan saja. Baca juga [`docs/PRD.md`](docs/PRD.md) (apa yang dibangun) dan [`AGENTS.md`](AGENTS.md) (aturan untuk AI).

**Sumber kebenaran:** GitHub Project board + `docs/PROGRESS.md`. Grup WhatsApp hanya untuk koordinasi cepat. Keputusan dan tugas yang hanya ada di chat dianggap belum ada.

## 1. Peran

| Peran | Fokus | Folder utama |
|---|---|---|
| **PM / Design & Ops** | Prioritas, review akhir, desain, konten, VPS/deploy, video, submit | `docs/`, `.github/` |
| **Data Lead** | Pipeline, indikator, skor, kontrak data | `data-pipeline/` |
| **Frontend Lead** | Next.js, graf, halaman, performa | `web/` |

Boleh membantu di luar folder sendiri, tetapi **PR-nya harus direview oleh pemilik folder tersebut**. Rincian urutan pengerjaan per orang dan jadwal serah terima ada di [`docs/PANDUAN_TIM.md`](docs/PANDUAN_TIM.md).

## 2. Ritme kerja (sprint 10–17 Des 2026)

| Kapan | Apa |
|---|---|
| **Sebelum 09:00** | Standup tertulis di grup: *Kemarin / Hari ini / Hambatan* (3 baris) |
| **20:00 (15 menit)** | Sinkron singkat (voice/video): demo apa yang jalan, hambatan, rencana besok |
| **Sepanjang hari** | PR kecil dan sering; review dalam **≤ 4 jam** pada 08:00–22:00 |
| **Setiap malam** | PM memperbarui `docs/PROGRESS.md` dari board |
| **Macet > 60 menit** | Wajib bilang di grup. Jangan diam |

Gate (G0–G4) ada di PRD §16. PM memegang keputusan lolos/tidaknya gate.

## 3. Setup lokal

Prasyarat: Git, **Node.js 22**, **Python 3.12**.

```bash
git clone <url-repo> && cd radar-pola-pengadaan

# Web
cd web
npm ci
npm run dev            # http://localhost:3000

# Data pipeline
cd ../data-pipeline
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
```

Proyek ini **tidak membutuhkan secret**. Jika suatu hari ada variabel lingkungan, tambahkan contohnya ke `.env.example`, jangan pernah meng-commit `.env`.

### Cek lokal sebelum membuka PR (sama dengan yang dijalankan CI)

```bash
# Web
cd web && npm run lint && npm run typecheck && npm run build

# Data
cd data-pipeline && ruff check . && ruff format --check . && pytest -q && python validate_output.py ../web/public/data
```

Perbaikan format otomatis: `ruff format .` (Python) dan `npm run lint -- --fix` (web).

## 4. Alur kerja Git

**Trunk-based:** `main` selalu bisa di-deploy. Semua perubahan lewat PR dari branch pendek (idealnya selesai < 1 hari).

### Nama branch
`<tipe>/<area>-<deskripsi-singkat>` — contoh: `feat/web-graph-filter`, `data/indikator-konsentrasi`, `fix/web-tooltip-mobile`, `docs/metodologi`.

### Pesan commit dan judul PR (Conventional Commits)
`<tipe>(<area opsional>): <ringkasan imperatif>`

Tipe yang diizinkan: `feat`, `fix`, `data`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.

Contoh: `feat(web): tambah filter rentang tahun pada graf` · `data: hitung indikator konsentrasi pemenang` · `fix(web): perbaiki tooltip terpotong di mobile`.

**Judul PR divalidasi CI**, karena PR di-*squash merge* dan judulnya menjadi pesan commit di `main`.

### Merge
- **Squash and merge** saja; branch dihapus otomatis.
- Dilarang push langsung ke `main` (kecuali PM pada keadaan darurat, dan dicatat di PR/issue).
- Konflik: `git fetch && git merge origin/main` di branch sendiri, selesaikan, lalu push.

## 5. Issue dan board

Gunakan template **Tugas** (`.github/ISSUE_TEMPLATE/task.yml`). Satu issue = satu hasil yang bisa diuji (≤ ½ hari ideal).

Kolom board: `Backlog → In Progress → In Review → Done` + `Blocked`.

| Label | Arti |
|---|---|
| `area:data` `area:web` `area:design` `area:infra` `area:docs` | Area kerja |
| `P0` | Menghalangi submit/demo; kerjakan sekarang |
| `P1` | Wajib sebelum G2/G3 |
| `P2` | Bagus jika sempat |
| `type:bug` `type:task` | Jenis |
| `contract-change` | Mengubah skema JSON (lihat §9) |
| `blocked` | Menunggu pihak lain; wajib tulis menunggu siapa |

Setiap issue merujuk ID kebutuhan PRD (mis. `FR-02`) dan ID tugas (mis. `T-12`) dari `docs/PROGRESS.md`.

## 6. Pull request

1. Buka **Draft PR** lebih awal bila pekerjaan > 2 jam, agar terlihat di board.
2. Gunakan template PR; isi semua bagian termasuk **Transparansi AI**.
3. **Ukuran:** target < 400 baris diff. Lebih besar → pecah.
4. UI berubah → sertakan screenshot/rekaman layar (desktop dan mobile).
5. Ubah dari Draft ke *Ready for review* hanya jika **CI Gate hijau**.
6. **Satu persetujuan** + CI Gate hijau → boleh di-merge oleh penulis PR.
7. Review PM wajib untuk: perubahan `.github/`, `docs/PRD.md`, copy yang menyangkut temuan/penjelasan, dan semua `contract-change`.
8. PR milik PM direview oleh Data Lead atau Frontend Lead.

### Yang dicek reviewer
- Sesuai kriteria penerimaan issue dan PRD?
- Tidak ada secret, data mentah, atau file > 8 MB?
- Teks UI mengikuti aturan copy PRD §13.4?
- Penulis bisa menjelaskan kodenya (terutama bagian bantuan AI)?
- Tes ditambah/diperbarui untuk logika baru (terutama indikator)?

## 7. CI: apa yang dicek tiap PR

Workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml). Satu check wajib untuk branch protection: **`CI Gate`**.

| Job | Memeriksa |
|---|---|
| `pr-title` | Judul PR mengikuti Conventional Commits |
| `hygiene` | Tidak ada file sensitif (`.env`, kunci), tidak ada pola secret, tidak ada file > 8 MB, **copy-lint** (kata terlarang pada teks UI) |
| `web` | `npm ci`, `lint`, `typecheck`, `test` (jika ada), `build` (static export), anggaran ukuran aset; mengunggah artifact `web-out-<sha>` selama 7 hari |
| `data` | `ruff check`, `ruff format --check`, `pytest`, `validate_output.py` pada `web/public/data` |
| `ci-gate` | Hijau hanya jika semua job di atas lolos |

**CI merah?** Buka tab *Checks* → baca log langkah yang gagal → reproduksi dengan perintah §3 → perbaiki → push. Jangan menonaktifkan lint/tes agar hijau.

Kegagalan umum:
- `copy-lint`: ada kata terlarang di teks UI. Ganti dengan frasa baku (PRD §13.4). Jika memang kutipan sah (misalnya nama sub-tema), tambahkan `copy-lint-ignore` pada baris yang sama dan sebutkan alasannya di PR.
- `File > 8 MB`: data mentah ter-commit. Hapus dari riwayat PR dan taruh di `data-pipeline/raw/` (di-ignore Git).
- `static export gagal`: cek route dinamis tanpa `generateStaticParams`, penggunaan cookies/headers, atau `useSearchParams` tanpa `Suspense`.
- `validate_output`: JSON tidak sesuai kontrak; perbaiki pipeline atau, bila perubahan disengaja, ikuti §9.

## 8. Definition of Done

**Issue/PR dianggap selesai bila:**
- [ ] Kriteria penerimaan terpenuhi dan diuji (manual atau otomatis)
- [ ] CI Gate hijau; PR disetujui dan di-merge
- [ ] UI diperiksa di lebar 360 px dan ≥ 1280 px
- [ ] Teks UI sesuai aturan copy; tidak ada klaim yang tidak didukung data
- [ ] Dokumentasi/README/PROGRESS ikut diperbarui bila perlu

**Fitur dianggap selesai bila,** selain di atas: ada keadaan loading/kosong/error, bisa dioperasikan keyboard, dan sudah tampil benar di staging (VPS).

## 9. Aturan data

- Data mentah (`data-pipeline/raw/`) **tidak** di-commit. Hanya hasil olahan di `web/public/data/` yang di-commit.
- Pipeline harus **deterministik**: input sama → output sama (seed tetap untuk layout).
- **Kontrak data** (PRD §10.4) dibekukan di G1. Mengubahnya butuh: label `contract-change`, pembaruan `web/lib/types.ts` dan `validate_output.py`, serta persetujuan **Data Lead dan Frontend Lead**.
- Nilai yang tidak tersedia ditulis `null` + `status`. Jangan mengarang data.
- Catat keputusan pembersihan data di `docs/DATA_NOTES.md`.

## 10. Aturan konten

Produk ini menampilkan **pola yang perlu dicek, bukan tuduhan**. Wajib:
- Pakai frasa baku: "pola yang perlu dicek", "perlu ditanyakan", "kemungkinan penjelasan lain".
- Jangan memakai kata terlarang (daftar di PRD §13.4); CI akan menolaknya.
- Jangan memberi skor atau label negatif pada vendor; hanya instansi yang diberi skor.
- Setiap temuan menyertakan penjelasan alternatif dan tautan ke Metodologi.

## 11. Penggunaan AI

Rulebook membolehkan AI dengan syarat kita **bertanggung jawab atas keamanan data** dan **memahami serta mampu menjelaskan** bagian yang dibantu AI saat verifikasi/final. Aturan tim:

1. Isi bagian **Transparansi AI** di setiap PR (ya/tidak, bagian mana, dan konfirmasi paham).
2. Jangan menempelkan secret, kunci, atau data pribadi ke alat AI.
3. Baca dan uji hasil AI. Jangan menerima kode yang tidak bisa dijelaskan.
4. Jangan menuruti saran AI untuk mematikan lint, tes, atau CI.
5. Agen AI wajib mengikuti [`AGENTS.md`](AGENTS.md).
6. Sebelum G3, PM menjadwalkan sesi *walkthrough* 15 menit per orang: jelaskan alur dan bagian milik masing-masing tanpa melihat catatan.

## 12. Keamanan

- Jangan commit `.env`, kunci SSH, token, atau kredensial VPS.
- Tidak ada request ke layanan pihak ketiga saat runtime; aset (font, ikon) di-*bundle*.
- Tidak ada analytics/tracker, tidak ada penyimpanan data pengguna.
- Jika ada secret yang terlanjur ter-commit: **anggap sudah bocor**, ganti/putar kuncinya, lalu laporkan ke PM. Menghapus commit saja tidak cukup.

## 13. Hotfix setelah G3 (Rab 16 Des 21:00)

Hanya perbaikan **P0/P1**. Format PR: `fix: ...` + label `P0`, direview PM, di-deploy ulang dan diuji di tautan publik. Tidak ada fitur baru.

## 14. Checklist setup repo oleh PM (sekali di awal)

- [ ] Buat repo (private dulu), tambahkan dua anggota sebagai kolaborator dengan akses *Write*
- [ ] Commit awal berisi scaffold (`web/`, `data-pipeline/`), `docs/`, `.github/`, `.gitignore`
- [ ] **Settings → General → Pull Requests:** izinkan hanya *Squash merging*; aktifkan *Automatically delete head branches*
- [ ] **Settings → Branches (atau Rulesets) → `main`:** wajib PR, 1 approval, wajib status check **`CI Gate`**, wajib *resolve conversations*, blokir force-push, sertakan admin
- [ ] Buat label (perintah di bawah) dan GitHub Project (Board) dengan kolom di §5
- [ ] Buka issue untuk tugas T-xx dari `docs/PROGRESS.md`
- [ ] Pastikan skrip wajib ada (lihat tabel di bawah) sebelum PR pertama

> **Perhatian:** pada repo *private* di akun gratis, branch protection/rulesets mungkin tidak tersedia. Cek di Settings. Opsi: GitHub Student Developer Pack (bila memenuhi syarat), atau menjadikan repo public di waktu yang aman, atau mengandalkan disiplin tim sambil CI tetap berjalan.

Skrip yang **wajib ada** agar CI bisa jalan:

| Lokasi | Yang dibutuhkan |
|---|---|
| `web/package.json` | skrip `lint` (ESLint CLI), `typecheck` (`tsc --noEmit`), `build`; `package-lock.json` ter-commit; `next.config` memakai `output: 'export'` |
| `data-pipeline/` | `requirements.txt`, `requirements-dev.txt` (berisi `ruff`, `pytest`), `validate_output.py` (menerima path folder data), folder `tests/` |

Perintah label:

```bash
for l in area:data=0E8A16 area:web=1D76DB area:design=D93F0B area:infra=5319E7 area:docs=C5DEF5 \
         P0=B60205 P1=FBCA04 P2=C2E0C6 type:bug=D73A4A type:task=0075CA \
         contract-change=FF7619 blocked=000000; do
  gh label create "${l%=*}" --color "${l#*=}" --force
done
```
