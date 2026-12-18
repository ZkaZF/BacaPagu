# AGENTS.md — Aturan untuk Agen AI

Berlaku untuk semua asisten/agen AI yang membantu proyek **Radar Pola Pengadaan**. Anggota tim tetap bertanggung jawab atas hasilnya.

## Baca dulu
1. `docs/PRD.md` — lingkup, kebutuhan (FR-xx), kontrak data (§10.4), aturan copy (§13.4)
2. `CONTRIBUTING.md` — alur Git, PR, CI, Definition of Done
3. `docs/PROGRESS.md` — tugas (T-xx) yang sedang berjalan
4. `docs/PANDUAN_TIM.md` — urutan pengerjaan dan serah terima per peran
5. `docs/STYLE.md` — panduan desain UI, token warna/tipografi, dan komponen Tailwind v4

## Peta repo
| Folder | Isi | Pemilik |
|---|---|---|
| `web/` | Next.js (App Router, TS strict), Tailwind, Cytoscape.js | Frontend Lead |
| `data-pipeline/` | Python 3.12, pandas, indikator, validasi | Data Lead |
| `docs/`, `.github/` | PRD, progres, CI | PM |

## Perintah verifikasi (jalankan sebelum menyatakan selesai)
```bash
python .github/scripts/hygiene.py
cd web && npm run lint && npm run typecheck && npm run build
cd data-pipeline && ruff check . && ruff format --check . && pytest -q && python validate_output.py ../web/public/data --require
```
Jika sebuah perintah tidak bisa dijalankan, katakan terus terang. Jangan mengaku sudah diuji.

## Cara kerja
- Satu tugas = satu issue = satu PR kecil (target < 400 baris diff).
- Kerjakan hanya yang diminta. Jangan menambah fitur di luar PRD; usulkan ke PM.
- Tanya dulu sebelum: menambah dependensi, mengubah kontrak data, mengubah `.github/` atau `docs/PRD.md`, menghapus file.
- Commit dan judul PR memakai Conventional Commits, mis. `feat(web): tambah filter tahun`.
- Di akhir tugas, tulis ringkas: apa yang diubah, cara mengujinya, dan hal yang belum yakin.

## Aturan Frontend
- **Static export** (`output: 'export'`): tanpa API route dinamis, cookies/headers, atau optimisasi gambar (`images.unoptimized: true`).
- Route dinamis wajib `generateStaticParams`; `useSearchParams` dibungkus `Suspense`.
- Cytoscape hanya di client component, dimuat `dynamic(..., { ssr: false })`; posisi node dari `x,y` (layout `preset`).
- Warna, tipografi (`Source Serif 4` bobot `400` untuk judul H1/H2, `Inter` untuk body/UI/angka tabular, dan `IBM Plex Mono` bobot `600`, seluruhnya lokal `.woff2`), radius seragam (`2px`), border hairline `#dedfe1`, dan ritme kanvas `#edeff2`/`#ffffff` berseling `#1a1a1a` wajib mengikuti design token PRD §13.3 (`docs/STYLE.md`). Tingkat perhatian = warna + ikon + teks.
- `#e2e7fc` (`Glacier Tint`) dan `#4a6cf7` dipakai hemat sebagai aksen lembut (sorotan judul, tab/status aktif, grafik hero); tanpa gradien warna dan tanpa bayangan lebih berat dari `--shadow-sm-2`.
- Cek lebar 360 px dan ≥ 1280 px, keyboard, serta state loading/kosong/error.
- Tidak ada request pihak ketiga saat runtime, tanpa analytics, tanpa template UI.

## Aturan Data
- Rumus dan ambang hanya dari `data-pipeline/config/indikator.yaml`; jangan *hardcode*.
- Data tidak tersedia = `null` + `status`. **Dilarang mengarang atau mengisi perkiraan.**
- Data contoh/dummy harus jelas berlabel "Contoh" dan tidak boleh masuk rilis.
- Pipeline deterministik (seed tetap). `data-pipeline/raw/` tidak di-commit.
- Setiap logika indikator punya tes, termasuk kasus sampel kurang dan kolom kosong.
- Uang disimpan sebagai integer rupiah.

## Aturan Konten
- Produk menampilkan **pola yang perlu dicek**, bukan tuduhan. Ikuti PRD §13.4.
- Hanya instansi yang diberi skor. Vendor ditampilkan deskriptif.
- Jangan mengarang angka, regulasi, atau ambang `T`; verifikasi ke sumber resmi.

## Larangan
- Meng-commit secret, `.env`, kunci SSH, atau data mentah.
- Mematikan lint, tes, atau CI agar hijau.
- Push langsung ke `main`, force-push, atau deploy ke VPS tanpa persetujuan PM.
- Menyalin kode/aset tanpa lisensi yang jelas.
