# PRD — Radar Pola Pengadaan

> **Dokumen hidup.** Versi 1.0 — 10 Desember 2026. Perubahan lingkup setelah **Gate G2 (Sen 14 Des 21:00)** harus disetujui PM.
> Nama produk masih *working title*; boleh diganti sebelum G2. Arah visual memakai konsol gelap obsidian dengan aksen sinyal hijau tunggal (*Obsidian Engineering Console*, lihat §13.3).

| | |
|---|---|
| **Kompetisi** | Techcomfest 2027 — Web Application Competition (UKM PCC, Politeknik Negeri Semarang) |
| **Sub-tema** | 1 — Smart Governance & Public Service (SDG 16) |
| **Tema lomba** | "Dive into the Ultimate Tech Core of Digital Innovation" |
| **Tim** | 3 orang (PM, Data Lead, Frontend Lead) |
| **Deadline karya** | **18 Des 2026 23.59 WIB** (target internal submit: **17 Des 21.00**) |
| **Final** | 27 Jan 2027, luring di Polines (wajib bisa menunjukkan source code) |
| **Repo** | Monorepo GitHub (`web/` + `data-pipeline/`) |
| **Hosting** | VPS Ubuntu 24.04 (4 GB RAM, 2 vCPU, 60 GB SSD) + domain, cadangan di Vercel/Netlify |

---

## 1. Ringkasan

**Radar Pola Pengadaan** adalah aplikasi web yang mengubah data tender pemerintah menjadi peta jaringan instansi–vendor yang bisa dijelajahi warga. Aplikasi menandai **pola yang perlu dicek** (misalnya satu vendor mendominasi kontrak sebuah instansi), selalu disertai **penjelasan alternatif yang wajar**, dan membantu pengguna menyusun **draf permohonan informasi publik** sebagai langkah tindak lanjut yang sah.

**Proposisi nilai:** *mengubah tabel pengadaan yang panjang menjadi peta yang bisa dibaca warga, tanpa menuduh siapa pun.*

## 2. Latar belakang dan masalah

- Pengadaan barang/jasa pemerintah memakai uang publik (APBN/APBD). Datanya dibuka melalui portal LPSE dan platform data terbuka seperti Opentender, tetapi berbentuk tabel besar dan penuh istilah teknis.
- Warga, jurnalis lokal, dan mahasiswa kesulitan menjawab pertanyaan sederhana: *"Siapa saja yang mengerjakan proyek di kotaku, dan adakah hal yang janggal?"*
- Akibatnya pengawasan publik lemah, padahal transparansi dan akuntabilitas adalah inti SDG 16.

**Problem statement:** bagaimana warga awam bisa melihat pola pengadaan di daerahnya dan tahu langkah wajar berikutnya (bertanya), tanpa harus memahami data mentah dan tanpa risiko menuduh pihak tertentu?

## 3. Tujuan, non-tujuan, dan metrik

### 3.1 Tujuan
1. Menyajikan data pengadaan satu wilayah sebagai graf jaringan interaktif yang mulus.
2. Menjelaskan 3–4 indikator pola dengan bahasa sehari-hari beserta penjelasan alternatifnya.
3. Menyediakan jalur tindak lanjut (draf permohonan informasi publik).
4. Memenuhi seluruh ketentuan rulebook dan dikumpulkan sebelum deadline.

### 3.2 Non-tujuan
- Bukan alat pendeteksi atau pembuktian korupsi; tidak pernah menyimpulkan pelanggaran.
- Tidak ada akun, login, komentar, atau konten buatan pengguna.
- Tidak real-time (data berupa *snapshot* statis dengan tanggal data yang ditampilkan).
- Tidak mencakup seluruh Indonesia; bukan pengganti Opentender.
- Tidak memakai machine learning.

### 3.3 Metrik keberhasilan

| Metrik | Target | Cara ukur |
|---|---|---|
| Akurasi data | 20 dari 20 paket sampel acak: nilai di UI = sumber | Audit manual (T-QA) di G1 dan G3 |
| Waktu render graf | ≤ 3 detik untuk ≤ 400 node di laptop menengah | Pengukuran manual + Performance tab |
| LCP beranda (mobile, 4G throttled) | ≤ 2,5 detik | Lighthouse |
| Lighthouse (mobile) | Performance ≥ 85, Accessibility ≥ 90 | Lighthouse di staging |
| Bug P0/P1 saat submit | 0 | Board GitHub |
| Demo "temukan temuan" | ≤ 3 klik dari beranda ke penjelasan sebuah temuan | Uji dengan 3 orang di luar tim |

### 3.4 Pemetaan ke rubrik penilaian penyisihan

| Kriteria (bobot) | Bagaimana dipenuhi | Bukti |
|---|---|---|
| Kesesuaian tema & solusi (25%) | Sub-tema 1, narasi SDG 16, masalah & dampak jelas di beranda dan video | Beranda, Metodologi, video |
| Fungsionalitas & kinerja (30%) | Static export, data pra-komputasi, tanpa backend → minim bug; graf dengan layout preset | Staging, Lighthouse, 0 bug P0/P1 |
| UI/UX & estetika (25%) | Konsol gelap obsidian (`#132322`) berseling kartu terang (`#edf7f5`), aksen sinyal tunggal `#3ddc91`, komponen pil 56px & radius 20/60px, navigasi ≤ 3 klik, responsif, a11y | Mockup Pencil (`mockupBacaPagu.pen`), tokens, screenshot |
| Demo video (20%) | Alur masalah → solusi → demo → dampak, subtitle | Video di Google Drive |

## 4. Kepatuhan rulebook

| # | Ketentuan | Implementasi | Pemilik |
|---|---|---|---|
| 1 | Karya orisinal, belum dipublikasikan, belum diikutkan lomba sejenis | Repo **private** sampai submit; tidak diunggah ke lomba lain | PM |
| 2 | Sesuai salah satu sub-tema | Sub-tema 1; SDG 16 eksplisit | PM |
| 3 | Framework bebas; **dilarang** website builder (Wix/WordPress) | Next.js + kode sendiri | FE |
| 4 | Ikon, logo, font, aset disediakan peserta | Ikon SVG inline, font lokal SIL OFL (`Plus Jakarta Sans`, `Archivo`, `IBM Plex Mono`), logo dan lambang entitas SVG buatan sendiri; daftar lisensi di README | PM |
| 5 | **Dilarang menggunakan template** | Desain sendiri di Pencil (`mockupBacaPagu.pen`) / Figma; boilerplate `create-next-app` dibersihkan; tidak memakai template dashboard | FE, PM |
| 6 | Dilarang SARA, pornografi, promosi; patuh hukum RI | Copy-lint di CI; tanpa iklan; disclaimer; vendor hanya ditampilkan sebagai data publik | Semua |
| 7 | AI boleh, dengan syarat paham kode dan bertanggung jawab atas keamanan data | Bagian "Transparansi AI" di tiap PR; tidak ada data pengguna; tidak ada secret | Semua |
| 8 | Kumpulkan: video demo, tautan web publik, tautan GitHub (monorepo jika terpisah) | Lihat §19 | PM |
| 9 | Batas pengumpulan 18 Des 2026 23.59 WIB; terlambat tidak dinilai | Target submit 17 Des 21.00 | PM |
| 10 | Pendaftaran: PDF gabungan `WebApplication-NamaTim.pdf` (kartu pelajar/KTM, bukti twibbon tiap anggota, bukti follow @techcomfest tiap anggota) + bayar online; **verifikasi s.d. 7 hari**; hanya tim terverifikasi yang boleh mengumpulkan karya | **Daftar hari ini (G0)**; cek status tiap hari | PM |
| 11 | Final luring 27 Jan 2027; wajib bisa menunjukkan source code | §20 | Semua |

> **Catatan:** tangkapan layar form pengumpulan di rulebook umum milik UI/UX (kolom Proposal, Video Simulasi, Prototype). Form Web App bisa berbeda. Cek halaman *Submission* di dashboard begitu tim terverifikasi, lalu sesuaikan §19.

**Narahubung panitia Web App:** Abimanyu 085642324087 · Ziddan 082138927414 · Labib 089603692648.

## 5. Pengguna

| Persona | Kebutuhan | Cara produk membantu |
|---|---|---|
| **Warga/jurnalis lokal** ("Rina", wartawan kota) | Tahu siapa mengerjakan proyek di kotanya dan apakah ada hal yang layak ditanyakan | Graf + pencarian + kartu temuan berbahasa sehari-hari |
| **Aktivis/pengawas masyarakat** ("Dimas", komunitas antikorupsi) | Membandingkan instansi, menemukan yang perlu didalami, punya dasar untuk bertanya | Tabel peringkat, filter, draf permohonan informasi |
| **Mahasiswa/peneliti** ("Sari") | Memahami metodologi, mengutip sumber, mengunduh data olahan | Halaman Metodologi, atribusi, unduh JSON (Could) |

## 6. Glosarium (ditampilkan juga di UI)

| Istilah | Arti sederhana |
|---|---|
| **Pengadaan** | Proses pemerintah membeli barang/jasa atau membangun sesuatu |
| **Tender** | Lelang terbuka: beberapa penyedia bersaing menawar |
| **Pagu** | Batas maksimal anggaran yang disediakan untuk sebuah kegiatan/paket |
| **HPS** (Harga Perkiraan Sendiri) | Perkiraan harga wajar yang dihitung instansi; penawaran tidak boleh melebihinya |
| **Nilai kontrak** | Harga akhir yang disepakati dengan pemenang |
| **Penyedia/vendor** | Perusahaan atau perorangan yang menawarkan barang/jasa |
| **LPSE** | Portal tempat tender diumumkan secara elektronik |
| **PPID** | Pejabat yang melayani permintaan informasi publik di tiap instansi |

## 7. Lingkup (MoSCoW)

- **Must:** graf jaringan interaktif, filter, pencarian, detail instansi, detail vendor, kartu temuan dengan penjelasan alternatif, halaman Metodologi, responsif, state loading/empty/error, aksesibilitas dasar.
- **Should:** tabel peringkat instansi, generator draf permohonan informasi publik, onboarding singkat "cara membaca".
- **Could:** indikator I4 (bawah ambang), bagikan tautan dengan state filter, unduh data olahan.
- **Won't:** akun, komentar, notifikasi, sinkronisasi real-time, ML, peta geospasial, multi-bahasa, mode terang.

## 8. Kebutuhan fungsional

| ID | Kebutuhan | Prioritas | Kriteria penerimaan | Owner |
|---|---|---|---|---|
| FR-01 | **Beranda**: judul, penjelasan satu kalimat, statistik (jumlah paket, total nilai, instansi, rentang tahun, tanggal data), CTA ke graf, disclaimer singkat | Must | Semua angka berasal dari `meta.json`; disclaimer terlihat tanpa scroll pada desktop | FE |
| FR-02 | **Graf jaringan**: node persegi = instansi, bulat = vendor; ukuran = nilai; warna + ikon = tingkat perhatian (instansi); garis tebal = nilai kontrak; garis disorot bila hubungan dominan; legenda; tombol reset | Must | Render ≤ 400 node < 3 dtk; zoom/pan/drag; hover = tooltip; klik = panel samping; layout dari `x,y` preset | FE |
| FR-03 | **Filter**: rentang tahun, tingkat perhatian, nilai minimum *(pencarian cepat tersedia di FR-04; filter kategori pengadaan ditunda ke pasca-penyisihan karena membutuhkan perluasan kontrak data)* | Must | Filter hanya menyembunyikan/menampilkan node (tanpa hitung ulang layout); state tersimpan di query string | FE |
| FR-04 | **Pencarian** instansi/vendor | Must | Ketik ≥ 2 huruf → ≤ 10 saran < 100 ms; pilih saran → fokus ke node atau buka detail | FE |
| FR-05 | **Detail instansi**: ringkasan, skor dan tingkat, 3–4 kartu indikator, 5 vendor teratas (bar), tren per tahun, 10 paket terbesar, tautan sumber | Must | Angka sama dengan `agency/{id}.json`; kartu indikator memuat nilai, ambang, penjelasan, penjelasan alternatif | FE |
| FR-06 | **Detail vendor**: ringkasan, instansi pemberi kerja, paket terbesar, rasio rata-rata | Must | **Tanpa skor atau label negatif**; hanya data deskriptif | FE |
| FR-07 | **Kartu temuan** berlabel "pola yang perlu dicek": apa polanya, mengapa dilihat, **kemungkinan penjelasan lain**, **hal yang bisa ditanyakan** | Must | Setiap indikator berstatus `ok` punya teks ketiga bagian itu (dari `config/penjelasan.yaml`) | Data+PM (teks), FE (UI) |
| FR-08 | **Metodologi & Sumber**: sumber dan lisensi (atribusi), rumus, ambang, keterbatasan, disclaimer, glosarium, kontak koreksi data | Must | Semua rumus di halaman sama dengan `config/indikator.yaml` | PM |
| FR-09 | **Responsif** 360–1920 px | Must | Di mobile, default ke daftar peringkat dengan tombol "Lihat graf"; tidak ada scroll horizontal | FE |
| FR-10 | **Tabel peringkat instansi** (sortable) | Should | Urut per skor/nilai/jumlah paket; bisa difokuskan ke graf | FE |
| FR-11 | **Generator draf permohonan informasi publik** untuk satu paket/instansi | Should | Berjalan di browser; salin/unduh `.txt`; tidak menyimpan data; mengacu pada UU 14/2008 tentang Keterbukaan Informasi Publik; ada catatan "bukan nasihat hukum" | FE+PM |
| FR-12 | **Onboarding** 3 langkah "cara membaca graf" | Should | Dapat dilewati; tidak muncul lagi di sesi yang sama | FE |
| FR-13 | **State loading/empty/error** dan halaman 404 | Must | Tidak ada layar kosong tanpa penjelasan | FE |
| FR-14 | **Bagikan tautan** dan **unduh data olahan** | Could | URL membawa filter; unduhan sama dengan JSON publik. Implementasi bagikan/cetak: tombol "Salin tautan" + gaya `@media print` pada detail instansi dan `/bandingkan` (tombol "Cetak / Simpan PDF" atau `Ctrl+P`) | FE |
| FR-16 | **Bandingkan 2–3 instansi** (`/bandingkan?a=&b=&c=`) | Could | Skor, tingkat, indikator I1–I4, dan 5 penyedia teratas berdampingan; angka sama dengan `agency/{id}.json`; pilihan tersimpan di query string; vendor tanpa skor; mobile 360 px tanpa scroll horizontal pada halaman | FE |
| FR-15 | **Aksesibilitas dasar** | Must | Kontras ≥ 4,5:1; fokus terlihat; daftar/tabel bisa dioperasikan keyboard; warna tidak jadi satu-satunya penanda; alt text | FE |

## 9. Spesifikasi indikator dan skor

Seluruh indikator I1–I2 dan skor dihitung **per instansi** pada **tahun fokus 2023** (satu-satunya tahun dengan pagu RUP lengkap dan telah diaudit ke LPSE), sedangkan ringkasan tren per tahun mencakup **2019–2023**. Parameter ada di `data-pipeline/config/indikator.yaml` (satu sumber kebenaran, dikutip otomatis di halaman Metodologi).

| Kode | Nama | Definisi `x` | n minimum | lo | hi | Bobot | Prioritas |
|---|---|---|---|---|---|---|---|
| I1 | Konsentrasi pemenang | Porsi nilai kontrak terbesar yang dipegang satu vendor di instansi itu | 8 kontrak | 0,25 | 0,60 | 0,35 | Must |
| I2 | Kontrak mendekati HPS | Porsi tender dengan `nilai_kontrak / HPS ≥ 0,99` | 10 tender | 0,20 | 0,60 | 0,25 | Must |
| I3 | Peserta tunggal | Porsi tender dengan hanya 1 peserta/penawar | 10 tender | 0,10 | 0,40 | 0,25 | Must (nonaktif sementara) |
| I4 | Menumpuk di bawah ambang | Porsi paket non-tender bernilai pada rentang `[0,9T, T)` dengan `T` = ambang metode pengadaan langsung | 15 paket | 0,15 | 0,50 | 0,15 | Could (nonaktif) |

> **Verifikasi `T` sebelum dipakai.** Isi dari regulasi pengadaan yang berlaku saat ini (ambang pernah berubah). Jangan memakai angka dari ingatan atau dokumen ini. I4 hanya aktif bila data non-tender tersedia.
>
> **Status implementasi di `data-pipeline/config/indikator.yaml`:** **I1** dan **I2** aktif; **I3** (`peserta_tunggal`) dinonaktifkan sementara karena berkas OCDS Opentender tidak memuat jumlah peserta (`docs/DATA_NOTES.md §3`); **I4** (`bawah_ambang`) nonaktif karena data non-tender belum tersedia.

**Skor indikator:** `s_i = clamp((x_i − lo_i) / (hi_i − lo_i), 0, 1)`
**Skor instansi (0–100):** `100 × Σ(w_i · s_i) / Σ(w_i)` hanya atas indikator yang `status = ok` (sampel cukup dan data tersedia).
**Tingkat perhatian:** `< 34` Rendah · `34–66` Sedang · `≥ 67` Tinggi.

Aturan wajib:
1. Sampel di bawah `n minimum` → `status = "sampel_kurang"`, tidak ikut skor, UI menulis "data belum cukup".
2. Kolom sumber tidak ada → `status = "data_tidak_tersedia"`. **Jangan mengarang atau memperkirakan nilai.**
3. `lo`/`hi` adalah **heuristik tim**, bukan standar hukum. Dikalibrasi di G1 agar sebaran tingkat informatif (kira-kira mayoritas Rendah, minoritas Tinggi). Tingkat bersifat **relatif terhadap cakupan data**, dan ini ditulis di Metodologi.
4. **Hanya instansi yang diberi skor.** Vendor tidak diberi skor/label; hubungan dominan disorot pada garis (edge), bukan pada vendor.

## 10. Data

### 10.1 Sumber
- **Utama:** data OCDS Opentender.net (dikelola ICW, bersumber dari LKPP), halaman unduhan: `https://data.open-contracting.org/en/publication/101`. Format JSON/CSV/Excel per tahun atau seluruh periode, lisensi **ODbL**. Menurut halaman publikasinya, cakupan s.d. Juli 2025 (cek ulang saat mengunduh).
- **Kewajiban lisensi:** cantumkan atribusi (footer + Metodologi + README). ODbL juga punya ketentuan *share-alike* untuk basis data turunan yang dipublikasikan, jadi baca lisensinya dan terapkan pada data olahan. Ini bukan nasihat hukum.
- **Cadangan:** scraper/pustaka komunitas untuk SPSE/LPSE (mis. PyProc) hanya jika OCDS tidak memuat kolom yang dibutuhkan. Lambat dan rapuh; gunakan satu portal saja.

### 10.2 Tangga cakupan (diputuskan di Gate G0)

| Tingkat | Cakupan | Syarat |
|---|---|---|
| 1 | Jawa Tengah, 2023–2025 | Kolom I1–I3 tersedia dan terisi memadai |
| 2 | Kota Semarang + Provinsi Jawa Tengah (+ beberapa kabupaten) | Jika tingkat 1 terlalu berat/kotor |
| 3 | Sampel nasional (50 instansi terbesar) | Jika data daerah terlalu tipis |
| 4 | Scraping satu portal LPSE | Jika OCDS tidak memuat kolom wajib |
| **No-go** | **Pivot ide** (kandidat: Sidang Warga Real-time) | Jika tidak ada tingkat yang layak pada **G0, Kam 10 Des 22:00** |

> **Keputusan cakupan aktual (G0 + perluasan tren PR #27):** Cakupan snapshot aktif adalah **36 pemda di Jawa Tengah rentang 2019–2023** (22.762 tender bersih senilai `Rp33.918.372.630.652`) untuk tren dan graf jaringan, dengan **tahun fokus 2023** (3.154 tender bersih senilai `Rp4.685.945.684.584`) sebagai dasar perhitungan indikator, skor instansi, dan penanda hubungan dominan; rincian audit serta keterbatasan antartahun dicatat di `docs/DATA_NOTES.md`.

### 10.3 Alur pipeline (`data-pipeline/`)

```
raw/ (tidak di-commit)
  → ingest        baca OCDS, ambil kolom yang dibutuhkan
  → normalisasi   nama instansi/vendor (rapidfuzz), tipe data, tahun, rupiah (integer)
  → filter        sesuai tingkat cakupan
  → agregat       per instansi, vendor, tahun, kategori
  → indikator     I1–I3 (+I4) sesuai config
  → skor          skor instansi + tingkat + teks penjelasan
  → graf          pilih ≤ 400 node, layout (networkx, seed tetap) → x,y
  → export        web/public/data/*.json
  → validate      validate_output.py (skema, rentang nilai, ukuran)
```

### 10.4 Kontrak data (dibekukan di G1; perubahan butuh label `contract-change`)

Semua uang berupa **integer rupiah**. Semua nilai yang tak tersedia `null` + `status`. Tipe TypeScript tercermin di `web/lib/types.ts`.

`web/public/data/meta.json`
```json
{
  "versi_data": "2026-12-12",
  "sumber": "Opentender.net (ICW/LKPP) — OCDS, lisensi ODbL",
  "tahun": [2023, 2024, 2025],
  "tahun_fokus": 2023,
  "cakupan": "Jawa Tengah",
  "n_paket": 0,
  "total_nilai": 0,
  "n_instansi": 0,
  "versi_metodologi": "1.0"
}
```

`web/public/data/agencies.json` (ringkas, untuk daftar/tabel/pencarian) dan `web/public/data/agency/{id}.json` (detail):
```json
{
  "id": "ag-0001",
  "nama": "Dinas Contoh Kota X",
  "tipe": "kota",
  "wilayah": "Jawa Tengah",
  "n_paket": 128,
  "total_nilai": 45200000000,
  "skor": 58,
  "tingkat": "sedang",
  "indikator": {
    "konsentrasi":     { "nilai": 0.46, "skor": 0.60, "n": 128, "status": "ok" },
    "rasio_hps":       { "nilai": 0.41, "skor": 0.52, "n": 120, "status": "ok" },
    "peserta_tunggal": { "nilai": 0.18, "skor": 0.27, "n": 120, "status": "ok" },
    "bawah_ambang":    { "nilai": null, "skor": null, "n": 0,   "status": "data_tidak_tersedia" }
  },
  "top_vendor": [{ "vendor_id": "vd-0042", "nilai": 9100000000, "porsi": 0.20, "n": 7 }],
  "per_tahun": [{ "tahun": 2024, "n": 60, "nilai": 20000000000 }],
  "paket_terbesar": [
    {
      "nama": "…",
      "vendor_id": "vd-0042",
      "nilai": 2100000000,
      "tahun": 2024,
      "id_tender": "4222209",
      "url_sumber": "https://lpse.contoh.go.id/..."
    }
  ]
}
```

`web/public/data/graph.json`
```json
{
  "nodes": [
    { "id": "ag-0001", "type": "agency", "label": "Dinas Contoh", "value": 45200000000, "tingkat": "sedang", "x": 120.5, "y": -40.2 },
    { "id": "vd-0042", "type": "vendor", "label": "CV Contoh", "value": 9100000000, "x": 80.1, "y": 15.9 }
  ],
  "edges": [
    { "source": "ag-0001", "target": "vd-0042", "value": 9100000000, "count": 7, "dominan": false, "tahun": [2024] }
  ]
}
```

`web/public/data/vendor/{id}.json`
```json
{
  "id": "vd-0009",
  "nama": "AESAR MITRA UTAMA",
  "n_kontrak": 4,
  "total_nilai": 3330004800,
  "rasio_rata_rata": 0.8,
  "instansi": [{ "agency_id": "ag-0026", "n": 3, "nilai": 2702005600 }],
  "paket_terbesar": [
    {
      "nama": "…",
      "agency_id": "ag-0026",
      "nilai": 1039216000,
      "tahun": 2023,
      "id_tender": "4222209",
      "url_sumber": "https://lpse.contoh.go.id/..."
    }
  ]
}
```
(`id_tender` dan `url_sumber` pada `paket_terbesar` bersifat opsional bila tersedia di arsip.)

Anggaran ukuran: `graph.json` ≤ 2 MB, seluruh `public/data` ≤ 15 MB. Halaman statis `/vendor/[id]` dibuat untuk semua vendor dengan ≥ 3 kontrak atau yang tampil di graf (2.888 vendor pada snapshot aktif).

### 10.5 Kualitas data
- Audit 20 paket acak melawan sumber (G1 dan G3), hasilnya dicatat di `docs/DATA_NOTES.md`.
- Rekonsiliasi: total nilai di UI = total di data bersih; catat baris yang dibuang beserta alasannya.
- Normalisasi nama ("PT ABC" vs "P.T. ABC"); catat pasangan yang digabung otomatis.
- Pencilan (nilai nol/negatif, tahun janggal) dikeluarkan dan dicatat, bukan diperbaiki diam-diam.

## 11. Kebutuhan non-fungsional

| Area | Persyaratan |
|---|---|
| Performa | LCP beranda ≤ 2,5 dtk (mobile 4G); JS awal ≤ 250 KB gzip di luar chunk graf; chunk graf dimuat malas; total `out/_next/static` ≤ 4 MB (dijaga CI) |
| Kompatibilitas | Chrome/Edge/Firefox/Safari terbaru; Chrome Android; layar 360 px ke atas |
| Keamanan | Tanpa secret, tanpa data pribadi, HTTPS, header keamanan dasar di Nginx, tidak ada request ke server pihak ketiga saat runtime |
| Aksesibilitas | WCAG 2.1 AA untuk kontras dan keyboard pada fitur Must |
| Keandalan | Situs statis; tidak ada proses yang bisa mati; tautan cadangan di Vercel/Netlify |
| Privasi | Tanpa analytics/tracker; generator PPID berjalan 100% di browser |
| Maintainability | TypeScript strict, ESLint, ruff, tes untuk tiap indikator, kontrak data tervalidasi di CI |

## 12. Arsitektur dan keputusan teknis

```
Opentender OCDS ──► data-pipeline (Python) ──► web/public/data/*.json ──► Next.js (static export) ──► Nginx @ VPS
                      ruff · pytest · validate                         lint · typecheck · build           HTTPS · rsync atomik
```

| ADR | Keputusan | Alasan |
|---|---|---|
| 01 | **Static export, tanpa backend/DB** | Cepat, minim bug, tidak ada proses yang bisa crash saat juri menilai |
| 02 | **Pra-komputasi di Python**, hasil JSON di-commit | Pemrosesan berat dilakukan sekali; UI hanya membaca |
| 03 | **Cytoscape.js + layout preset** deterministik (koordinat terstruktur `x, y` dihitung di `data-pipeline/graf.py` memakai `networkx` seed tetap + cincin radial) | Render instan dan deterministik; filter hanya show/hide |
| 04 | **Skor hanya untuk instansi** | Mengurangi risiko pencemaran nama baik; fokus pada akuntabilitas lembaga publik |
| 05 | **Deploy atomik** dengan symlink rilis di VPS | Rollback satu perintah |
| 06 | **Monorepo** | Disyaratkan rulebook bila ada lebih dari satu proyek |
| 07 | **CI gate wajib hijau** sebelum merge | Menjaga `main` selalu bisa di-deploy |

**Stack:** Next.js (App Router, TypeScript strict) · Tailwind CSS v4 · Cytoscape.js (client component, `dynamic(..., { ssr: false })`) · Komponen bar/ikon SVG inline (tanpa library chart/ikon eksternal saat runtime) · Plus Jakarta Sans, Archivo & IBM Plex Mono (OFL) via `next/font/local` (`.woff2`) · Python 3.12 + pandas + networkx + rapidfuzz + ruff + pytest · GitHub Actions · Nginx + Let's Encrypt.

**Batasan static export yang harus diingat:** semua route dinamis wajib `generateStaticParams`; tanpa route handler dinamis, cookies/headers, atau optimisasi gambar bawaan (`images.unoptimized: true`); `useSearchParams` harus dibungkus `Suspense`.

## 13. UX/UI

### 13.1 Peta situs
`/` Beranda (ringkasan & pratinjau graf) · `/graf` Peta graf jaringan penuh · `/instansi` Peringkat · `/instansi/[id]` Detail · `/bandingkan` Bandingkan instansi · `/vendor` Indeks penyedia · `/vendor/[id]` Detail vendor · `/metodologi` Metodologi & sumber · `/permohonan` Generator draf PPID · `404`.

### 13.2 Alur utama
1. **Temukan:** Beranda → graf → klik node instansi berwarna kuning sinyal (`#ffcd48`) atau mint (`#97ddbc`) → panel ringkas → "Lihat detail".
2. **Pahami:** Detail instansi → kartu temuan → baca penjelasan alternatif → baca "hal yang bisa ditanyakan".
3. **Tindak lanjut:** "Buat draf permohonan informasi" → pilih paket → salin/unduh teks.

### 13.3 Design System & Tokens (Obsidian Engineering Console; tidak boleh menambah warna di luar daftar tanpa persetujuan PM)

**Arah visual:** *Neon-lit command center on obsidian glass* — kanvas gelap `#132322` dengan tipografi putih presisi dan satu aksen hijau elektrik (`#3ddc91`) yang dijatah khusus untuk sinyal interaktif. Halaman berseling antara pita struktural gelap (`#132322`) dan kartu konten terang (`#edf7f5`, radius `60px`) untuk menciptakan ritme lewat kontras luminans, tanpa gradien warna dan tanpa bayangan berat. Rujukan mockup: [`mockupBacaPagu.pen`](../mockupBacaPagu.pen) · Panduan style & komponen lengkap: [`docs/STYLE.md`](STYLE.md).

#### Palet Warna

| Nama | Nilai | Token CSS | Peran |
|---|---|---|---|
| Obsidian Shell | `#132322` | `--color-obsidian-shell` | Latar halaman utama, navigasi gelap, teks gelap di atas permukaan terang |
| Pure White | `#ffffff` | `--color-pure-white` | Teks utama di permukaan gelap, panel UI/surat/tabel putih |
| Mint Frost | `#edf7f5` | `--color-mint-frost` | Permukaan kartu konten terang (`60px` radius) yang memutus pita gelap |
| Deep Abyss | `#0e1a19` | `--color-deep-abyss` | Permukaan gelap bersarang, kartu KPI, frame konsol/graf |
| Charcoal | `#070f0f` | `--color-charcoal` | Permukaan terdalam untuk kanvas graf, input gelap, overlay/modal |
| Fog Border | `#d0d3d3` | `--color-fog-border` | Divider tipis & border kartu terang; teks sekunder ber-kontras tinggi di permukaan gelap |
| Stone Border | `#b2b6b4` | `--color-stone-border` | Border medium pada input, kartu terang, dan badge netral |
| Slate Text | `#828786` | `--color-slate-text` | Garis sekunder/non-teks; jangan dipakai untuk teks kecil di atas `#132322` atau `#edf7f5` |
| Graphite Fill | `#424f4f` | `--color-graphite-fill` | Teks sekunder di atas kartu terang (`#edf7f5`/`#ffffff`), stroke di kanvas gelap |
| Pure Black | `#000000` | `--color-pure-black` | Aset grafis/ikon kontras tinggi |
| Neon Pulse | `#3ddc91` | `--color-neon-pulse` | **Dijatah eksklusif** untuk tombol CTA primer, tab aktif, banner pengumuman atas, sorotan angka statistik hero, dan ring seleksi aktif — jangan dipakai untuk dekorasi pasif |
| Mint Whisper | `#97ddbc` | `--color-mint-whisper` | Latar lembut/penekanan konten, grafik batang sekunder, dan tingkat perhatian Sedang; **jangan** dipromosikan menjadi warna CTA primer |
| Signal Yellow | `#ffcd48` | `--color-signal-yellow` | Aksentuasi hangat untuk node/badge tingkat perhatian Tinggi dan penanda modul |

#### Pemetaan Tingkat Perhatian & Aturan Kontras
Penanda tingkat selalu **warna + ikon + teks** (tidak hanya warna), tanpa menambah hue baru di luar 13 token di atas:
- **Rendah:** Latar `#424f4f` (`--color-graphite-fill`) + teks/ikon `#ffffff` (`circle-check`, teks `"Rendah"`). Di graf gelap: isi `#424f4f` + stroke `#b2b6b4`.
- **Sedang:** Latar `#97ddbc` (`--color-mint-whisper`) + teks/ikon `#132322` (`info`, teks `"Sedang"`).
- **Tinggi:** Latar `#ffcd48` (`--color-signal-yellow`) + teks/ikon `#132322` (`triangle-alert`, teks `"Tinggi"`).
- **Kepatuhan kontras (teruji WCAG AA & APCA):** Di atas `#132322`/`#0e1a19` gunakan `#ffffff`, `#d0d3d3`, `#97ddbc`, `#3ddc91`, atau `#ffcd48`. Di atas `#edf7f5`/`#ffffff` gunakan `#132322` atau `#424f4f`.

#### Tipografi
- **Body & UI (`--font-sans` / alias `--font-aeonik`):** `Plus Jakarta Sans` (OFL, berkas lokal `PlusJakartaSans-latin.woff2` via `next/font/local`). Bobot dasar **500** (`600–700` untuk label tombol/penekanan), tracking `-0.01em` pada `16px`, line-height `1.48`.
- **Display, Heading & Mono (`--font-display` / alias `--font-aeonikfono`, `--font-mono`):** `Archivo` (`Archivo-latin.woff2`, bobot **700** untuk heading `h1–h3` dan **800** untuk display/judul utama) serta `IBM Plex Mono` (`IBMPlexMono-600-latin.woff2`, bobot **600**) untuk kode/ID.
- **Skala:** `--text-body-sm` (`14px` / `1.45`), `--text-body` (`16px` / `1.5`, tracking `-0.01em`), `--text-body-lg` (`18px` / `1.45`), `--text-subheading` (`24px` / `1.3`, tracking `-0.02em`), `--text-heading-sm` (`32px` / `1.18`), `--text-heading` (`40px` / `1.14`), `--text-heading-lg` (`48px` / `1.08`), `--text-display` (`64px` / `1.04`).

#### Spasi, Bentuk & Larangan Gaya
- **Layout & Spasi:** unit dasar `8px` (`--spacing-8` s.d. `--spacing-96`), lebar maks kontainer `1200px`, jarak antar-section `80px`, padding kartu `24px` (`48px` untuk kartu konten besar), jarak elemen `24px`.
- **Border Radius:** tombol & tab **wajib pil `56px`** (`--radius-buttons`, `--radius-tabs`), kartu konten besar `60px` (`--radius-largecards`), kartu bersarang `20px` (`--radius-cards`), elemen kecil/input/disclaimer `10px` (`--radius-smallelements`).
- **Elevasi & Ritme:** bayangan maksimal `--shadow-md: rgba(0, 0, 0, 0.04) 1px 0px 9px 2px`. Selalu selingi pita `#132322` dan kartu `#edf7f5` (dilarang menaruh kartu terang langsung bersebelahan tanpa pemisah gelap). Dilarang memakai gradien warna, gelembung dekoratif, atau sudut tombol kotak.

```css
/* Rujukan token Tailwind v4 (@theme di web/app/globals.css) */
@theme {
  --color-obsidian-shell: #132322;
  --color-pure-white: #ffffff;
  --color-mint-frost: #edf7f5;
  --color-deep-abyss: #0e1a19;
  --color-charcoal: #070f0f;
  --color-fog-border: #d0d3d3;
  --color-stone-border: #b2b6b4;
  --color-slate-text: #828786;
  --color-graphite-fill: #424f4f;
  --color-pure-black: #000000;
  --color-neon-pulse: #3ddc91;
  --color-mint-whisper: #97ddbc;
  --color-signal-yellow: #ffcd48;

  --font-sans: var(--font-jakarta), ui-sans-serif, system-ui, sans-serif;
  --font-display: var(--font-archivo), var(--font-jakarta), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-ibm-plex-mono), ui-monospace, SFMono-Regular, Menlo, monospace;
  --font-aeonik: var(--font-jakarta), ui-sans-serif, system-ui, sans-serif;
  --font-aeonikfono: var(--font-archivo), var(--font-jakarta), ui-sans-serif, system-ui, sans-serif;

  --radius-smallelements: 10px;
  --radius-cards: 20px;
  --radius-buttons: 56px;
  --radius-tabs: 56px;
  --radius-largecards: 60px;

  --shadow-md: rgba(0, 0, 0, 0.04) 1px 0px 9px 2px;
}
```

### 13.4 Aturan teks (copy)
- Bahasa UI: Indonesia, ramah, tanpa jargon; istilah teknis selalu punya tooltip glosarium.
- **Frasa baku:** "pola yang perlu dicek", "perlu ditanyakan", "kemungkinan penjelasan lain".
- **Dilarang di UI:** korupsi, curang, mark-up, tersangka, bersalah, penipu, merugikan negara, menggelapkan, kolusi, nepotisme (kecuali dengan penanda `copy-lint-ignore` setelah disetujui reviewer, misalnya saat mengutip nama sub-tema).
- Setiap halaman instansi dan temuan memuat tautan ke Metodologi.

### 13.5 State
Loading (skeleton), kosong ("Tidak ada data untuk filter ini" + tombol reset), error (pesan + coba lagi), data tidak cukup ("Data belum cukup untuk menilai indikator ini").

## 14. Etika dan hukum

- Semua data berasal dari sumber publik; sumber dan tanggal data selalu tampak.
- **Bukan tuduhan.** Disclaimer di beranda, tiap kartu temuan, dan Metodologi: *temuan hanya menunjukkan pola statistik yang layak ditanyakan; penjelasan wajar sering ada.*
- Hanya instansi yang diberi skor; vendor hanya ditampilkan deskriptif.
- Sediakan kontak **koreksi data** (email/WA tim) di Metodologi.
- Hindari nama orang perseorangan bila tidak ada di data sumber; jangan menambahkan informasi di luar sumber.
- Dokumen ini bukan nasihat hukum. Jika ragu soal framing, konsultasikan dengan dosen atau pembimbing sebelum submit.

## 15. Deploy dan operasi (VPS pribadi Ubuntu 24.04)

Aplikasi utama di-deploy ke **VPS Ubuntu 24.04 pribadi milik pemilik proyek / PM** (cadangan statis opsional di Vercel/Netlify):

1. **Domain:** beli, buat A record ke IP VPS, tunggu propagasi. Domain minimal aktif 1 tahun.
2. **Hardening:** user non-root `deploy`, login SSH hanya kunci, `ufw allow OpenSSH 80 443`, `unattended-upgrades`, opsional `fail2ban`.
3. **Nginx:** `root /var/www/radar/current;`, `try_files $uri $uri.html $uri/ =404;`, cache panjang untuk `/_next/static/`, header `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` (HSTS setelah HTTPS stabil).
4. **HTTPS:** `certbot --nginx -d domain.id -d www.domain.id`.
5. **Deploy atomik:** artifact `web/out` (dari CI atau build lokal) → `rsync -az --delete out/ deploy@HOST:/var/www/radar/releases/<timestamp>/` → `ln -sfn releases/<timestamp> /var/www/radar/current` → `nginx -t && systemctl reload nginx`. Rollback = arahkan symlink ke rilis sebelumnya. Simpan 5 rilis terakhir.
6. **Cadangan:** deploy paralel ke Vercel/Netlify; kirim yang utama (VPS), simpan cadangan di catatan PM.
7. **Masa aktif:** VPS dan domain harus aktif **sampai ≥ 31 Jan 2027** (penilaian penyisihan 19–28 Des, final 27 Jan).
8. **Pemantauan:** uji tautan dari data seluler dan perangkat lain tiap hari menjelang submit; opsional uptime monitor gratis.
9. **Opsi database & backend di VPS (skalabilitas):** Karena berjalan di VPS pribadi, penambahan **database** (mis. PostgreSQL atau SQLite) dan layanan API di VPS **dimungkinkan** bila dibutuhkan untuk query dinamis atau cakupan data lebih besar (mis. pasca-penyisihan/tahap final). Untuk sprint penyisihan saat ini, baseline tetap memakai *static export* + JSON pra-komputasi (ADR-01); perubahan ke mode database harus disepakati PM, Data Lead, dan Frontend Lead beserta pembaruan `ci.yml`.

## 16. Rencana kerja dan gate

| Gate | Waktu (WIB) | Kriteria lolos |
|---|---|---|
| **G0** Go/No-Go data | Kam 10 Des 22:00 | Pendaftaran + pembayaran terkirim; tingkat cakupan dipilih; kolom I1–I3 terkonfirmasi; scaffold + CI hijau di `main` |
| **G1** Kontrak data | Sab 12 Des 21:00 | Skema JSON beku; data nyata sampel di `main`; staging HTTPS hidup di VPS; kalibrasi ambang; audit 20 paket |
| **G2** Feature freeze | Sen 14 Des 21:00 | Semua Must selesai dan ter-merge; setelah ini hanya perbaikan bug dan polesan |
| **G3** Siap rilis | Rab 16 Des 21:00 | Video selesai; 0 bug P0/P1; uji multi-perangkat lolos; status verifikasi tim = terverifikasi |
| **G4** Code freeze & submit | Kam 17 Des 12:00 / 21:00 | Deploy final; tautan diuji dari incognito; submit sebelum 21:00. **18 Des = buffer, bukan rencana** |

Rincian tugas harian per orang ada di [`docs/PROGRESS.md`](PROGRESS.md) dan panduan pembagian kerja detail ada di [`docs/PANDUAN_TIM.md`](PANDUAN_TIM.md).

## 17. Peran dan kepemilikan

| Peran | Tanggung jawab utama | Memiliki folder | Cadangan |
|---|---|---|---|
| **PM / Design & Ops** | Koordinasi, pendaftaran, desain UI (Pencil / Figma), konten Metodologi dan penjelasan, VPS/domain/deploy, video, review akhir, submit | `docs/`, `.github/`, infra | Frontend |
| **Data Lead** | Pipeline, indikator, skor, kontrak data, tes, audit data | `data-pipeline/` | PM |
| **Frontend Lead** | Next.js, graf, halaman, performa, aksesibilitas | `web/` | Data Lead (halaman data), PM (desain) |

Aturan: tiap anggota harus bisa menjelaskan **seluruh alur** secara garis besar dan **bagian miliknya** secara rinci, karena juri dapat meminta kode sumber pada final.

## 18. Risiko

| ID | Risiko | Peluang | Dampak | Mitigasi | Pemilik |
|---|---|---|---|---|---|
| R1 | Kolom data (HPS, peserta, pemenang) tidak lengkap | Sedang | Tinggi | Audit di G0; tangga cakupan; status `data_tidak_tersedia`; pivot ide bila no-go | Data |
| R2 | Verifikasi pendaftaran lambat (s.d. 7 hari) | Sedang | **Kritis** | Daftar hari ini; cek harian; hubungi narahubung bila belum verifikasi di 15 Des | PM |
| R3 | Graf lambat/berat | Rendah | Tinggi | Preset layout, batas 400 node, chunk malas, anggaran ukuran di CI | FE |
| R4 | Framing dianggap menuduh | Rendah | Tinggi | Skor hanya instansi, penjelasan alternatif, copy-lint, review PM | PM |
| R5 | Data kotor (nama vendor/instansi tidak konsisten) | Tinggi | Sedang | Normalisasi, catatan penggabungan, audit manual | Data |
| R6 | Lingkup membengkak | Tinggi | Tinggi | MoSCoW, G2 freeze, tolak fitur baru tanpa persetujuan PM | PM |
| R7 | VPS/DNS/HTTPS bermasalah di menit akhir | Sedang | Tinggi | Staging di G1; cadangan Vercel; uji dari jaringan lain | PM |
| R8 | Anggota tidak bisa menjelaskan kode hasil AI | Sedang | Tinggi | Transparansi AI di PR; sesi "walkthrough" 15 menit sebelum G3 | Semua |
| R9 | Repo private tidak bisa dibuka juri | Sedang | Sedang | Cek aturan dengan narahubung; ubah ke public atau undang akun saat submit | PM |
| R10 | Branch protection tidak tersedia di repo private akun Free | Sedang | Rendah | Cek pengaturan; GitHub Student Developer Pack; atau disiplin manual + CI tetap berjalan | PM |

## 19. Submission dan video

### 19.1 Checklist submit (PM, H-0 = 17 Des)
- [ ] Status tim **Terverifikasi** di dashboard
- [ ] Tautan web publik dibuka dari data seluler dan mode incognito
- [ ] Tautan repo GitHub dapat dibuka juri; repo monorepo; README berisi cara menjalankan, sumber data, lisensi aset
- [ ] Video di Google Drive, akses *anyone with the link – viewer*, diuji di incognito
- [ ] Form di halaman Submission diisi sesuai kolom yang tersedia; simpan perubahan; screenshot konfirmasi
- [ ] Tidak ada secret, `.env`, atau data mentah besar di repo
- [ ] Semua anggota membaca checklist kepatuhan §4

### 19.2 Storyboard video (±3–4 menit, subtitle Indonesia, 1080p)

| Waktu | Isi |
|---|---|
| 0:00–0:20 | **Masalah:** uang publik besar, datanya ada, tapi sulit dibaca |
| 0:20–0:35 | **Solusi:** Radar Pola Pengadaan dan prinsip "bukan tuduhan" |
| 0:35–2:30 | **Demo:** graf → filter tahun → klik instansi → kartu temuan + penjelasan alternatif → detail vendor → draf permohonan informasi |
| 2:30–3:10 | **Di balik layar:** sumber data, pipeline, performa |
| 3:10–3:40 | **Dampak:** SDG 16, siapa yang terbantu, rencana lanjutan |

## 20. Persiapan final (setelah submit)

- Latihan presentasi 7 menit + demo langsung; siapkan demo *offline-safe* (rekaman cadangan dan salinan lokal build).
- Daftar tanya-jawab: "mengapa skornya begini?", "bagaimana jika datanya salah?", "apa bedanya dengan Opentender?", "bagian mana yang dibantu AI?", "keamanan data?".
- Tiap anggota siap membuka dan menjelaskan kodenya di editor.
- Konfirmasi finalis dengan narahubung dan ikuti jadwal registrasi ulang/technical meeting sesuai rulebook tahap final.

## 21. Keputusan terbuka

| # | Pertanyaan | Pemilik | Batas |
|---|---|---|---|
| 1 | Status peserta: SMA/SMK (butuh guru pendamping dan surat keterangan aktif) atau mahasiswa? | PM | 10 Des |
| 2 | Nama tim dan nama produk final | PM | 11 Des |
| 3 | Domain yang dibeli | PM | 10 Des |
| 4 | Tingkat cakupan data (§10.2) | Data | G0 |
| 5 | Repo private atau public saat penilaian | PM | 15 Des |
| 6 | Nilai ambang `T` untuk I4 (dari regulasi terbaru) | Data | G1 (jika I4 dikerjakan) |
