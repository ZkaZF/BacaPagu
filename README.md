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
| `/` | Beranda | Ringkasan statistik snapshot, disclaimer, pratinjau graf jaringan, dan panduan pembacaan tiga langkah |
| `/graf` | Peta Graf Jaringan | Konsol graf jaringan interaktif instansi–vendor (`≤ 400` node, layout preset deterministik), filter URL, pencarian cepat, dan panel ringkas |
| `/instansi` | Peringkat Instansi | Tabel peringkat instansi (*sortable* per skor, nilai, jumlah paket); menjadi tampilan default pada layar mobile `360 px` dengan tombol *"Lihat graf"* |
| `/instansi/[id]` | Detail Instansi & Temuan | Skor (0–100), tingkat perhatian (*Rendah / Sedang / Tinggi*), kartu indikator I1–I4 lengkap dengan penjelasan alternatif, 5 vendor teratas, tren tahunan, dan 10 paket terbesar; tombol **Salin tautan**, tombol **Cetak / Simpan PDF** (atau `Ctrl+P`), dan gaya cetak yang rapi |
| `/bandingkan?a=…&b=…&c=…` | Bandingkan Instansi | Tampilan berdampingan 2–3 instansi: skor, tingkat, indikator I1–I4, dan 5 penyedia teratas (deskriptif). Pilihan tersimpan di URL sehingga bisa dibagikan dan dicetak |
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
| **I3** | Peserta tunggal | Porsi tender dengan hanya 1 peserta/penawar | `10` | `0.10 – 0.40` | `0.25` | Nonaktif sementara (berkas OCDS Opentender tidak memuat jumlah peserta) |
| **I4** | Menumpuk di bawah ambang | Porsi paket non-tender pada rentang `[0.9T, T)` | `15` | `0.15 – 0.50` | `0.15` | Nonaktif (`T: null`, wajib verifikasi regulasi terbaru sebelum diaktifkan) |

Tingkat perhatian instansi: **Rendah** (`< 34`) · **Sedang** (`34–66`) · **Tinggi** (`≥ 67`), selalu ditampilkan dengan **warna + ikon + teks**.

---

## Arsitektur & Struktur Monorepo

```text
Opentender OCDS ──► data-pipeline/ (Python 3.12) ──► web/public/data/*.json ──► web/ (Next.js static export) ──► VPS Ubuntu 24.04 (Nginx)
```

| Jalur | Isi | Status Saat Ini |
|---|---|---|
| `data-pipeline/` | Konfigurasi `indikator.yaml`, pipeline ingest/indikator/graf/export, validasi skema `validate_output.py`, dan unit test `pytest` | Aktif (snapshot 36 pemda Jawa Tengah 2019–2023: 22.762 tender bersih untuk tren & graf; tahun fokus 2023 dengan 3.154 tender untuk indikator & skor) |
| `web/` | Aplikasi Next.js (App Router, TypeScript strict, Tailwind CSS v4, Cytoscape.js) | Aktif (`output: 'export'`, `/graf`, `/instansi`, 2.888 halaman `/vendor/[id]`) |
| `docs/` | [PRD](docs/PRD.md), [Style Guide](docs/STYLE.md), [Panduan Tim](docs/PANDUAN_TIM.md), [Progres Sprint](docs/PROGRESS.md) | Tersedia |
| `.github/` | Workflow CI (`ci.yml`), script cek keamanan & `copy-lint` (`hygiene.py`), template Issue & PR | Aktif (`CI Gate` hijau) |
| `mockupBacaPagu.pen` | Arsip wireframe awal 5 layar (Desktop `1440px` + Mobile `360px`); tampilan produksi mengikuti token *Glassnode* & tipografi *Steep* di [`docs/STYLE.md`](docs/STYLE.md) | Tersedia |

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

Aplikasi Next.js berada di `web/` dengan `output: 'export'`, `images: { unoptimized: true }`, skrip `typecheck`, token Tailwind v4 (`web/app/globals.css`), serta font lokal `.woff2` via `next/font/local`.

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
ruff check . && ruff format --check . && pytest -q && python validate_output.py ../web/public/data --require

# 3. Web (di dalam web/)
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
| Ikon antarmuka | Ikon SVG inline buatan/adaptasi internal (tanpa paket ikon eksternal) | Milik tim |
| Tipografi (`Source Serif 4`, `Inter`, `IBM Plex Mono`) | Berkas lokal `.woff2` via `next/font/local` | SIL Open Font License (OFL) |
| Web framework & UI | Next.js, React, Tailwind CSS, Cytoscape.js | MIT |
| Pipeline data | Python, pandas, PyYAML (BSD-3 / MIT), NetworkX (BSD-3), RapidFuzz, Ruff, pytest (MIT) | Open-source (BSD / MIT) |

---

## Pembagian Tim (Sprint 10–17 Des 2026)

| Peran | Fokus Utama | Panduan |
|---|---|---|
| **PM / Design & Ops** | Pendaftaran, desain UI, teks temuan & Metodologi, draf PPID, setup repo & VPS pribadi, video, submit | [`docs/PANDUAN_TIM.md`](docs/PANDUAN_TIM.md) |
| **Data Lead** | Ingest OCDS, normalisasi, indikator I1–I3, graf preset, validasi JSON, bantuan FR-06 & FR-10 | [`data-pipeline/`](data-pipeline/) |
| **Frontend Lead** | Scaffold Next.js static export, design tokens, graf Cytoscape, filter, pencarian, detail & a11y | [`docs/STYLE.md`](docs/STYLE.md) |
