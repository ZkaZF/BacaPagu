# Panduan Pengerjaan per Orang

Acuan kebutuhan: [PRD §8](PRD.md#8-kebutuhan-fungsional) (FR) dan [PRD §11](PRD.md#11-kebutuhan-non-fungsional) (non-fungsional). Panduan desain & token UI ada di [`STYLE.md`](STYLE.md) dan [`mockupBacaPagu.pen`](../mockupBacaPagu.pen). Status harian tetap di [`PROGRESS.md`](PROGRESS.md). Aturan alur Git & PR ada di [`CONTRIBUTING.md`](../CONTRIBUTING.md).

---

## 1. Ringkasan pembagian & batas kepemilikan

| Peran | Tanggung jawab utama | Folder utama | Cadangan |
|---|---|---|---|
| **Data Lead** | Pipeline OCDS, indikator, skor, JSON publik; lalu bantu **FR-06** (data & halaman vendor) dan **FR-10** (logika tabel peringkat) | `data-pipeline/`, `web/public/data/`, sebagian `web/` | PM |
| **Frontend Lead** | Arsitektur Next.js, design tokens, graf jaringan, halaman utama (**FR-01–05, 09, 12–15**), plus review teknis PR `web/` dari Data Lead/PM | `web/` | Data Lead (halaman data), PM (UI/copy) |
| **PM / Design & Ops** | Desain UI (`mockupBacaPagu.pen`), teks temuan (**FR-07**), Metodologi (**FR-08**), teks surat PPID (**FR-11**), pendaftaran, VPS pribadi + deploy + domain, video, submit | `docs/`, `.github/`, infra VPS | Frontend |

### Pembagian per halaman & file di `web/` (anti-bentrok)

Supaya 3 orang bisa kerja paralel tanpa konflik merge atau saling tunggu:

| Halaman / Modul (`web/`) | Pemilik Utama | Kontribusi Peran Lain | Catatan Teknis |
|---|---|---|---|
| `app/globals.css`, `app/layout.tsx`, komponen UI dasar (`Navbar`, `Footer`, `BadgeLevel`, `Disclaimer`) | **Frontend Lead** | PM cek kesesuaian dengan `mockupBacaPagu.pen` & PRD §13.3 | Pakai token `@theme` Tailwind v4, tombol/tab pil `56px`, `Inter` via `next/font` |
| `lib/types.ts` & `lib/data.ts` | **Frontend Lead + Data Lead** | PM review jika ada `contract-change` | Dikunci di Gate G1; periksa kecocokan dengan `validate_output.py` |
| `/` (`app/page.tsx`) — Beranda, graf Cytoscape, filter, pencarian, panel ringkas | **Frontend Lead** | Data Lead pasok `meta.json` & `graph.json` | Cytoscape wajib `dynamic(..., { ssr: false })`, `useSearchParams` dalam `<Suspense>` |
| `/instansi` (`app/instansi/page.tsx`) — Tabel peringkat instansi (**FR-10**) | **Frontend Lead** (shell & tampilan) | **Data Lead** bantu logika sort/filter & integrasi `agencies.json` (atau ambil penuh bila pipeline selesai duluan) | Wajib mendukung mode mobile `360px` (default daftar kartu + tombol "Lihat graf") |
| `/instansi/[id]` (`app/instansi/[id]/page.tsx`) — Detail instansi & kartu temuan (**FR-05, FR-07**) | **Frontend Lead** | Data Lead pasok `agency/{id}.json`; **PM** pasok teks `penjelasan` | Wajib `generateStaticParams`; grafik pakai Recharts |
| `/vendor/[id]` (`app/vendor/[id]/page.tsx`) — Detail vendor deskriptif (**FR-06**) | **Data Lead** (isi & data) | **Frontend Lead** sediakan shell/komponen dasar + review PR | **Tanpa skor atau label negatif**; skema JSON vendor wajib dibekukan di G1 |
| `/metodologi` (`app/metodologi/page.tsx`) — Metodologi, sumber, glosarium (**FR-08**) | **PM** (konten & rumus) | **Frontend Lead** buat layout/shell halaman + review PR | Rumus & ambang harus sama persis dengan `data-pipeline/config/indikator.yaml` |
| `/permohonan` (`app/permohonan/page.tsx`) — Generator draf PPID (**FR-11**) | **Frontend Lead** (form, salin/unduh `.txt`) | **PM** tulis template teks surat UU 14/2008 & disclaimer | Jalan 100% di browser; cantumkan catatan *"bukan nasihat hukum"* |
| `app/not-found.tsx` (`404`) & state loading/empty/error (**FR-13**) | **Frontend Lead** | — | Tidak boleh ada layar kosong tanpa pesan |

> **Aturan golden path:** Jangan menunggu PR orang lain selesai untuk mulai. Frontend Lead mulai dengan JSON dummy berlabel `"Contoh"` mengikuti kontrak PRD §10.4; Data Lead menulis pipeline dari skema kontrak yang sama; PM menyelesaikan teks copy di `docs/` atau YAML lebih awal.

---

## 2. Jadwal serah terima (handoff — jangan sampai telat)

| Batas (WIB) | Dari → ke | Yang diserahkan | Dampak jika telat |
|---|---|---|---|
| **10 Des 22:00 (G0)** | Data → Semua | Laporan ketersediaan kolom (`pagu`/`HPS`, nilai kontrak, pemenang, peserta) & pilihan tingkat cakupan | Menentukan go / no-go proyek |
| **10–11 Des** | PM → Frontend | Mockup UI final di [`mockupBacaPagu.pen`](../mockupBacaPagu.pen) + token PRD §13.3 | FE bisa langsung lanjut dari `T-05` ke `T-07` |
| **11 Des** | Frontend → Semua | Scaffold `web/` di `main` dengan CI job `web` hijau + contoh JSON sementara (`"Contoh"`) | Data Lead punya target folder `web/public/data/` yang jelas |
| **12 Des 21:00 (G1)** | Data → Frontend | JSON nyata (`meta.json`, `agencies.json`, `agency/{id}.json`, `graph.json`, plus skema vendor) & `types.ts` beku | Membuka pekerjaan `T-10` dan `T-12` dengan data asli |
| **13 Des** | PM → Frontend | Teks final temuan (`penjelasan.yaml`/copy FR-07), Metodologi (FR-08), dan template surat PPID (FR-11) | Membuka integrasi final sebelum feature freeze G2 |

---

## 3. Rincian tugas per peran

### A. Data Lead

| Urutan | Kerjakan | Detail teknis & file | Selesai bila | Tugas |
|---|---|---|---|---|
| 1 | Unduh OCDS & audit kolom | Unduh dari Opentender.net ke `data-pipeline/raw/` (tidak di-commit); cek persentase terisi kolom pagu/HPS, nilai kontrak, pemenang, jumlah peserta | Persentase terisi tiap kolom & cakupan terpilih dicatat di `docs/DATA_NOTES.md` | T-04 |
| 2 | `ingest` & normalisasi | Buat modul ingest + normalisasi nama instansi/vendor (`rapidfuzz`), tahun, rupiah integer | Baris yang dibuang & pasangan nama yang digabung otomatis tercatat di `docs/DATA_NOTES.md` | T-06 |
| 3 | Indikator I1–I3 & skor | Hitung indikator & skor instansi murni dari `data-pipeline/config/indikator.yaml` (jangan *hardcode* ambang) | `pytest` lulus untuk kasus normal, `sampel_kurang`, dan `data_tidak_tersedia` | T-09 |
| 4 | Graf, export JSON & audit | Susun graf ≤ 400 node (`networkx` dengan seed tetap), export ke `web/public/data/`, pastikan ada data untuk `/vendor/[id]` | `validate_output.py --require` lolos; audit manual 20 paket acak cocok dengan sumber | T-09 |
| 5 | Kalibrasi & CI wajib data | Kalibrasi `lo`/`hi` bersama PM agar sebaran tingkat informatif; aktifkan `--require` di `.github/workflows/ci.yml` | Sebaran tingkat masuk akal; CI `data` hijau dengan `--require` | T-13 |
| 6 | Detail vendor (FR-06) | Bantu lengkapi data & halaman `/vendor/[id]` (review oleh FE) | Hanya data deskriptif (kontrak, instansi, rasio); **tanpa skor atau label negatif** | T-15 |
| 7 | Bantu tabel peringkat (FR-10) | Bantu logika pengurutan/filter pada `/instansi` bila seluruh Must selesai | Bisa diurutkan per skor, nilai, dan jumlah paket | T-16 |
| 8 | Audit 20 paket kedua | Verifikasi ulang 20 paket acak setelah kalibrasi/perbaikan UI | Hasil audit & rekonsiliasi total nilai tercatat di `docs/DATA_NOTES.md` | T-19 |

### B. Frontend Lead (diperinci per fase agar tidak ada miskomunikasi)

#### Urutan 1 — Scaffold & pondasi `web/` (`T-05` · target 10–11 Des)
- **Yang dikerjakan:**
  - Jalankan `npx create-next-app@latest web --ts --tailwind --eslint --app`, bersihkan halaman bawaan.
  - Tambah script `"typecheck": "next typegen && tsc --noEmit"` di `web/package.json`; commit `web/package-lock.json`.
  - Set `output: 'export'` dan `images: { unoptimized: true }` di `web/next.config.*`.
  - Pasang token Tailwind v4 (`@theme` di `web/app/globals.css`) dan font `Inter` via `next/font/google` sesuai [PRD §13.3](PRD.md#133-design-system--tokens-obsidian-engineering-console-tidak-boleh-menambah-warna-di-luar-daftar-tanpa-persetujuan-pm).
  - Buat folder `web/public/data/` berisi contoh minimal (`meta.json`, `agencies.json`, `agency/ag-0001.json`, `graph.json`) berlabel `"Contoh"`.
- **Selesai bila:** `npm run lint && npm run typecheck && npm run build` lolos menghasilkan `web/out/`, ukuran `out/_next/static <= 4 MB`, dan job `web` di CI hijau.

#### Urutan 2 — Komponen sistem, Beranda, & Graf dengan data contoh (`T-07` · target 11 Des)
- **Acuan desain:** [`mockupBacaPagu.pen`](../mockupBacaPagu.pen) Screen 1 & Screen 5.
- **Yang dikerjakan:**
  - Bangun `Navbar`, `AnnouncementBanner` (`#3ddc91`), `Footer` (atribusi Opentender ODbL + tautan Metodologi), `BadgeLevel` (**wajib warna + ikon + teks**, tidak ada warna di luar token §13.3), tombol pil `56px`, kartu `#edf7f5` radius `60px`.
  - Bangun halaman `/` (**FR-01**): judul, penjelasan 1 kalimat, 4 statistik dari `meta.json`, CTA ke graf/peringkat, dan **disclaimer terlihat tanpa scroll** di desktop.
  - Bangun komponen graf Cytoscape.js (**FR-02**): muat dengan `dynamic(..., { ssr: false })`, baca koordinat `x, y` (`layout: 'preset'`), node instansi persegi (warna tingkat + ukuran nilai), node vendor bulat (tanpa skor!), garis dominan disorot, legenda, tombol reset, hover tooltip, dan klik node → panel samping ringkas.
- **Selesai bila:** beranda & graf jalan mulus dengan data `"Contoh"`, render ≤ 400 node di bawah 3 detik.

#### Urutan 3 — Integrasi data nyata (`T-10` · target 12 Des setelah G1)
- **Ketergantungan:** JSON nyata dari Data Lead (G1).
- **Yang dikerjakan:**
  - Samakan `web/lib/types.ts` dengan hasil akhir `validate_output.py` (termasuk skema vendor jika ditambah).
  - Ganti seluruh data `"Contoh"` dengan JSON nyata dari `web/public/data/` dan pastikan tidak ada string `"Contoh"` tersisa di UI produksi.
- **Selesai bila:** seluruh angka statistik, node, dan detail instansi cocok dengan file JSON nyata dan lolos `npm run build`.

#### Urutan 4 — Filter, Pencarian, & Detail Instansi (`T-12` · target 13 Des)
- **Acuan desain:** [`mockupBacaPagu.pen`](../mockupBacaPagu.pen) Screen 1 (console bar) & Screen 2.
- **Yang dikerjakan:**
  - **Filter (FR-03):** rentang tahun, tingkat perhatian, nilai minimum *(filter kategori pengadaan ditunda ke pasca-penyisihan sesuai keputusan PM pra-G3)*. Hanya show/hide elemen graf (jangan hitung ulang layout); simpan state di query string (`useSearchParams` wajib dibungkus `<Suspense>`).
  - **Pencarian (FR-04):** ketik ≥ 2 huruf → muncul ≤ 10 saran < 100 ms; pilih saran → fokus node di graf atau buka halaman detail.
  - **Detail Instansi `/instansi/[id]` (FR-05, FR-07):** wajib `generateStaticParams()`. Tampilkan skor & tingkat, 3–4 kartu indikator + temuan (integrasikan teks dari PM: *apa polanya*, *kemungkinan penjelasan lain*, *hal yang bisa ditanyakan*, serta state `"Data belum cukup"` bila status bukan `ok`), grafik Recharts (5 vendor teratas + tren tahunan), 10 paket terbesar, tautan sumber & tombol ke `/permohonan`.
- **Selesai bila:** filter bisa di-refresh/bagikan via URL; seluruh angka di `/instansi/[id]` persis sama dengan `agency/{id}.json`.

#### Urutan 5 — Halaman Kolaborasi, Responsif, State, & Aksesibilitas (`T-15` · target 14 Des / batas G2)
- **Yang dikerjakan:**
  - Siapkan shell & review PR untuk halaman kolaborasi: `/vendor/[id]` (bersama Data Lead), `/metodologi` (bersama PM), dan bangun interaktivitas form `/permohonan` (template surat dari PM, berjalan 100% di browser, tombol salin & unduh `.txt`, catatan *"bukan nasihat hukum"* — **FR-11**).
  - **Responsif `360–1920 px` (FR-09):** di layar `360 px`, default tampilkan daftar instansi + tombol `"Lihat graf"` sesuai Screen 5 di `mockupBacaPagu.pen`; pastikan 0 horizontal scroll.
  - **State lengkap (FR-13):** loading skeleton, empty (`"Tidak ada data untuk filter ini"` + tombol reset), error (pesan + coba lagi), data tidak cukup, dan halaman `404`.
  - **Aksesibilitas (FR-15):** kontras sesuai aturan PRD §13.3 (≥ 4,5:1), fokus keyboard terlihat, daftar/tabel bisa dioperasikan keyboard, `alt` text lengkap.
- **Selesai bila:** seluruh kebutuhan **Must** di PRD §7–8 lulus dan ter-merge sebelum **G2 (14 Des 21:00)**.

#### Urutan 6 — Fitur Should/Could & Uji Akhir (`T-16`, `T-17` · 14–15 Des)
- **T-16 (bila seluruh Must selesai):** tabel peringkat sortable `/instansi` (**FR-10**, dibantu Data Lead), onboarding 3 langkah yang bisa dilewati (**FR-12**), bagikan tautan filter & unduh JSON olahan (**FR-14**).
- **T-17:** uji lintas perangkat (desktop & HP), cek Lighthouse mobile (Performance ≥ 85, Accessibility ≥ 90), pastikan tidak ada `console.error` dan aset statis ≤ 4 MB.

### C. PM / Design & Ops

| Urutan | Kerjakan | Detail teknis & tanggung jawab | Selesai bila | Tugas |
|---|---|---|---|---|
| 1 | Pendaftaran, repo, domain | Daftar lomba + bayar; setup repo `ZkaZF/BacaPagu` (private), kolaborator, label, project board, branch protection `CI Gate`; beli domain | Bukti pendaftaran terkirim; aturan `main` aktif | T-01–03 |
| 2 | Desain UI & hardening VPS pribadi | Finalisasi mockup [`mockupBacaPagu.pen`](../mockupBacaPagu.pen); siapkan **VPS Ubuntu 24.04 pribadi milik PM** (`deploy` user, SSH key, `ufw`, Nginx) | Mockup diserahkan ke FE; Nginx aktif di VPS | T-08 |
| 3 | Staging HTTPS & teks temuan | Pasang domain + Certbot HTTPS + deploy atomik di VPS pribadi; tulis teks kartu temuan I1–I3 (FR-07) sesuai aturan copy PRD §13.4 | Staging HTTPS terbuka dari data seluler; teks lolos `copy-lint` | T-11 |
| 4 | Halaman Metodologi (FR-08) | Isi halaman `/metodologi` (dibantu review FE): sumber & lisensi ODbL, rumus & ambang dari `indikator.yaml`, glosarium, keterbatasan, kontak koreksi | Semua rumus sama persis dengan `config/indikator.yaml` | T-14 |
| 5 | Teks draf PPID (FR-11) | Susun template surat UU 14/2008 & disclaimer *"bukan nasihat hukum"* untuk diintegrasikan FE di `/permohonan` | Template siap disalin/unduh di halaman `/permohonan` | T-16 |
| 6 | Uji akhir, video, cadangan, submit | Uji multi-perangkat, rekam video demo ±3–4 menit (1080p, subtitle ID), deploy final ke VPS pribadi + cadangan Vercel, submit sebelum 17 Des 21:00 | Seluruh checklist [PRD §19.1](PRD.md#191-checklist-submit-pm-h-0--17-des) tercentang | T-17, 18, 20 |

---

## 4. Infrastruktur VPS pribadi & opsi database

- **Target deploy utama:** Aplikasi web ini akan di-deploy di **VPS Ubuntu 24.04 pribadi milik pemilik proyek / PM** (lihat [PRD §15](PRD.md#15-deploy-dan-operasi-vps-pribadi-ubuntu-2404)), bukan sekadar *static hosting* pihak ketiga.
- **Kemungkinan database:** Karena berjalan di VPS sendiri yang bisa menjalankan service backend, **penambahan database (seperti PostgreSQL atau SQLite) dan API server di VPS memang dimungkinkan (*possible*)** apabila dibutuhkan untuk query dinamis, cakupan data lebih besar, atau pembaruan berkala (misalnya untuk tahap final atau pengembangan pasca-penyisihan).
- **Acuan sprint saat ini:** Selama sprint penyisihan 10–17 Des 2026, arsitektur default tetap **static export + JSON pra-komputasi** (`ADR-01` di PRD §12) agar ringan, cepat, dan tidak ada proses backend yang berisiko crash saat juri menilai. Jika tim memutuskan memakai database di VPS, PM + Data Lead + Frontend Lead wajib menyepakati perubahannya terlebih dahulu karena berdampak pada `web/next.config`, kontrak data, dan `.github/workflows/ci.yml`.

---

## 5. Alur kerja tiap tugas (wajib diikuti semua anggota)
1. Ambil issue di GitHub Project, pindahkan ke *In Progress*, buat branch pendek (`<tipe>/<area>-<deskripsi>`).
2. Baca bagian FR terkait di [`PRD.md`](PRD.md) dan acuan layar di [`mockupBacaPagu.pen`](../mockupBacaPagu.pen) sebelum menulis kode.
3. Jalankan cek lokal ([`CONTRIBUTING.md §3`](../CONTRIBUTING.md#3-setup-lokal)) sebelum membuka PR.
4. Buka PR kecil (< 400 baris diff), isi template PR termasuk **Transparansi AI**, dan minta review pemilik folder terkait (lihat tabel §1).
5. Setelah `CI Gate` hijau dan di-approve, *Squash and merge*, lalu pindahkan issue ke *Done*.
