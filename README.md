# Radar Pola Pengadaan

> **Peta pola pengadaan pemerintah yang bisa dibaca warga.** Bukan alat penuduh, melainkan bahan untuk bertanya secara terukur.

**Radar Pola Pengadaan** mengubah data tender terbuka pemerintah (format OCDS) menjadi peta jaringan interaktif instansi–vendor, kartu temuan berbahasa sehari-hari lengkap dengan kemungkinan penjelasan alternatif, serta generator draf permohonan informasi publik berbasis UU No. 14 Tahun 2008.

Proyek ini dikembangkan oleh tim 3 orang untuk **Techcomfest 2027 — Web Application Competition** (Sub-tema 1: *Smart Governance & Public Service*, SDG 16).

- [PRD (`docs/PRD.md`)](docs/PRD.md) · [Style Guide (`docs/STYLE.md`)](docs/STYLE.md) · [Panduan Tim (`docs/PANDUAN_TIM.md`)](docs/PANDUAN_TIM.md) · [Progres (`docs/PROGRESS.md`)](docs/PROGRESS.md) · [Panduan Kontribusi (`CONTRIBUTING.md`)](CONTRIBUTING.md) · [Aturan AI (`AGENTS.md`)](AGENTS.md)

---

## Prinsip & Etika Produk

- **Menampilkan pola yang perlu dicek, bukan tuduhan.** Setiap indikator statistik disertai *kemungkinan penjelasan lain* yang wajar dan *hal yang bisa ditanyakan*.
- **Skor hanya untuk instansi pemerintah.** Penyedia/vendor ditampilkan murni secara deskriptif (tanpa skor maupun label negatif).
- **Tanpa mengarang angka.** Bila jumlah paket kurang dari batas minimum atau kolom sumber tidak tersedia, status ditandai `sampel_kurang` atau `data_tidak_tersedia` (`null`).
- **Privasi penuh.** Tidak ada akun pengguna, pelacak (*analytics*), maupun permintaan ke server pihak ketiga saat runtime; generator draf PPID berjalan 100% di browser.

---

## Fitur Utama & Peta Halaman

| Rute | Halaman | Ringkasan |
|---|---|---|
| `/` | Beranda + Konsol Graf | Ringkasan statistik snapshot, disclaimer, graf jaringan interaktif instansi–vendor (`≤ 400` node, layout deterministik), filter URL, pencarian cepat, dan panel detail ringkas |
| `/instansi` | Peringkat Instansi | Tabel peringkat instansi (*sortable* per skor, nilai, jumlah paket); menjadi tampilan default pada layar mobile `360 px` dengan tombol *"Lihat graf"* |
| `/instansi/[id]` | Detail Instansi & Temuan | Skor (0–100), tingkat perhatian (*Rendah / Sedang / Tinggi*), kartu indikator I1–I4 lengkap dengan penjelasan alternatif, 5 vendor teratas, tren tahunan, dan 10 paket terbesar |
| `/vendor/[id]` | Detail Vendor | Ringkasan deskriptif kontrak penyedia, instansi pemberi kerja, rasio rata-rata, dan paket terbesar (tanpa skor) |
| `/metodologi` | Metodologi & Sumber | Atribusi sumber & lisensi ODbL, rumus indikator dari `indikator.yaml`, keterbatasan data, glosarium istilah pengadaan, dan kontak koreksi data |
| `/permohonan` | Generator Draf PPID | Alat bantu penyusunan draf permohonan informasi publik (UU 14/2008) dengan pratinjau langsung serta tombol salin & unduh `.txt` (*bukan nasihat hukum*) |

---

## Indikator Pola (Pra-komputasi)

Parameter indikator dikendalikan dari satu sumber kebenaran di [`data-pipeline/config/indikator.yaml`](data-pipeline/config/indikator.yaml):

| Kode | Nama | Ukuran (`x`) | `n` min | `lo` – `hi` | Bobot | Status |
|---|---|---|---|---|---|---|
| **I1** | Konsentrasi pemenang | Porsi nilai kontrak terbesar oleh satu vendor di instansi tersebut | `8` | `0.25 – 0.60` | `0.35` | Aktif |
| **I2** | Kontrak mendekati HPS | Porsi tender dengan `nilai_kontrak / HPS ≥ 0.99` | `10` | `0.20 – 0.60` | `0.25` | Aktif |
| **I3** | Peserta tunggal | Porsi tender dengan hanya 1 peserta/penawar | `10` | `0.10 – 0.40` | `0.25` | Aktif |
| **I4** | Menumpuk di bawah ambang | Porsi paket non-tender pada rentang `[0.9T, T)` | `15` | `0.15 – 0.50` | `0.15` | Nonaktif (`T: null`, wajib verifikasi regulasi terbaru sebelum diaktifkan) |

Tingkat perhatian instansi: **Rendah** (`< 34`) · **Sedang** (`34–66`) · **Tinggi** (`≥ 67`), selalu ditampilkan dengan **warna + ikon + teks**.

---

## Arsitektur & Struktur Monorepo

```text
Opentender OCDS ──► data-pipeline/ (Python 3.12) ──► web/public/data/*.json ──► web/ (Next.js static export) ──► VPS Ubuntu 24.04 (Nginx)
```

| Jalur | Isi | Status Saat Ini |
|---|---|---|
| `data-pipeline/` | Konfigurasi `indikator.yaml`, validasi skema `validate_output.py`, unit test `pytest`, dan pipeline ingest/indikator/graf | Kerangka validasi & config tersedia (`T-04`, `T-06`, `T-09` dalam pengerjaan) |
| `web/` | Aplikasi Next.js (App Router, TypeScript strict, Tailwind CSS v4, Cytoscape.js, Recharts) | Belum di-scaffold (`T-05`) |
| `docs/` | [PRD](docs/PRD.md), [Style Guide](docs/STYLE.md), [Panduan Tim](docs/PANDUAN_TIM.md), [Progres Sprint](docs/PROGRESS.md) | Tersedia |
| `.github/` | Workflow CI (`ci.yml`), script cek keamanan & `copy-lint` (`hygiene.py`), template Issue & PR | Aktif (`CI Gate` hijau) |
| `mockupBacaPagu.pen` | Mockup desain UI 5 layar (Desktop `1440px` + Mobile `360px`) bergaya *Obsidian Engineering Console* | Tersedia (buka di Pencil / pen.dev) |

---

## Cara Menjalankan di Lokal

### Prasyarat
- **Git**
- **Node.js 22** (untuk `web/`)
- **Python 3.12** (untuk `data-pipeline/` dan skrip hygiene)

```bash
git clone https://github.com/ZkaZF/BacaPagu.git
cd BacaPagu
```

### 1. Data Pipeline (`data-pipeline/`)

**Windows (PowerShell):**
```powershell
cd data-pipeline
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt -r requirements-dev.txt
```

**macOS / Linux (Bash):**
```bash
cd data-pipeline
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
```

> Catatan: folder `data-pipeline/raw/` di-ignore oleh Git dan **tidak boleh** di-commit. Hanya JSON olahan di `web/public/data/` yang masuk ke repositori.

### 2. Aplikasi Web (`web/`)

**Langkah scaffold awal (sekali oleh Frontend Lead, tugas `T-05`):**
```bash
npx create-next-app@latest web --ts --tailwind --eslint --app
```
Lalu di dalam `web/`:
1. Tambahkan skrip `"typecheck": "next typegen && tsc --noEmit"` di `web/package.json`.
2. Atur `output: 'export'` dan `images: { unoptimized: true }` di `web/next.config.*`.
3. Pasang token `@theme` Tailwind v4 sesuai [`docs/STYLE.md`](docs/STYLE.md) dan font `Inter` via `next/font/google`.
4. Bersihkan halaman bawaan template, pasang data fixture berlabel `"Contoh"`, dan commit `web/package-lock.json`.

**Setelah `web/` tersedia di repo:**
```bash
cd web
npm ci
npm run dev    # http://localhost:3000
```

### 3. Cek Lokal Sebelum Membuka PR (Sama dengan CI)

```bash
# 1. Hygiene & copy-lint (dari root repo)
python .github/scripts/hygiene.py

# 2. Data pipeline (di dalam data-pipeline/ dengan .venv aktif)
ruff check . && ruff format --check . && pytest -q && python validate_output.py ../web/public/data

# 3. Web (di dalam web/ setelah T-05 selesai)
npm run lint && npm run typecheck && npm run build
```

---

## Deployment & Infrastruktur

- **Target deploy utama:** **VPS Ubuntu 24.04 pribadi milik PM / pemilik proyek** menggunakan Nginx + Certbot HTTPS + deploy atomik berbasis symlink (`/var/www/radar/current`), dengan cadangan opsional ke Vercel/Netlify (lihat [PRD §15](docs/PRD.md#15-deploy-dan-operasi-vps-pribadi-ubuntu-2404)).
- **Baseline & opsi database:** Baseline sprint penyisihan menggunakan *static export* (`web/out`) dan JSON pra-komputasi (`ADR-01`) untuk meminimalkan risiko downtime saat penilaian. Karena dijalankan di VPS pribadi, penambahan **database** (mis. PostgreSQL atau SQLite) dan layanan API backend di VPS tetap dimungkinkan untuk kebutuhan lanjutan atau query dinamis.

---

## Sumber Data & Atribusi

- **Sumber data utama:** [Opentender.net](https://data.open-contracting.org/en/publication/101) (dikelola ICW, bersumber dari LKPP) dalam format **OCDS** (*Open Contracting Data Standard*).
- **Lisensi data:** **Open Database License (ODbL)**. Atribusi sumber dan tanggal snapshot data ditampilkan pada halaman beranda, footer, halaman Metodologi, dan repositori ini. *(Catatan: ODbL memiliki ketentuan share-alike untuk basis data turunan yang dipublikasikan; informasi ini bukan nasihat hukum.)*

---

## Lisensi Aset & Pustaka

Seluruh tampilan antarmuka dirancang mandiri di [`mockupBacaPagu.pen`](mockupBacaPagu.pen) tanpa menggunakan template UI pihak ketiga.

| Komponen / Aset | Sumber | Lisensi |
|---|---|---|
| Desain UI, logo & tata letak layar | Karya tim sendiri (`mockupBacaPagu.pen`) | Milik tim (orisinal) |
| Ikon antarmuka | [Lucide](https://lucide.dev) | ISC |
| Tipografi (`Inter` sebagai substitusi OFL `Aeonik` / `AeonikFono`) | Google Fonts (di-*self-host* lewat `next/font`) | SIL Open Font License (OFL) |
| Web framework & UI | Next.js, React, Tailwind CSS, Cytoscape.js, Recharts | MIT |
| Pipeline data | Python, pandas, PyYAML (BSD-3 / MIT), NetworkX (BSD-3), RapidFuzz, Ruff, pytest (MIT) | Open-source (BSD / MIT) |

---

## Pembagian Tim (Sprint 10–17 Des 2026)

| Peran | Fokus Utama | Panduan |
|---|---|---|
| **PM / Design & Ops** | Pendaftaran, desain UI, teks temuan & Metodologi, draf PPID, setup repo & VPS pribadi, video, submit | [`docs/PANDUAN_TIM.md`](docs/PANDUAN_TIM.md) |
| **Data Lead** | Ingest OCDS, normalisasi, indikator I1–I3, graf preset, validasi JSON, bantuan FR-06 & FR-10 | [`data-pipeline/`](data-pipeline/) |
| **Frontend Lead** | Scaffold Next.js static export, design tokens, graf Cytoscape, filter, pencarian, detail & a11y | [`docs/STYLE.md`](docs/STYLE.md) |
