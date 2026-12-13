# Catatan Data (Data Lead)

Diisi dari hasil nyata (`audit_kolom.py` dan analisis awal atas berkas CSV di `data-pipeline/raw/`). Bagian bertanda `belum diisi` belum dikerjakan. Angka di bawah adalah hasil hitung pada berkas yang diunduh dan perlu dijalankan ulang bila data diunduh ulang.

## 1. Sumber unduhan (T-04)
- Sumber: Indonesia Corruption Watch (ICW) lewat Opentender.net, format OCDS, lisensi ODbL. Halaman: https://data.open-contracting.org/en/publication/101
- Rantai data: LKPP (SPSE/LPSE) → ICW/Opentender → registri Open Contracting Partnership (OCP) → berkas CSV yang kita unduh. Jadi ini sumber turunan, bukan unduhan langsung dari LKPP.
- Menurut halaman publikasi (dicek 12 Des 2026): rentang data Jan 1970–Jul 2025; terakhir diambil OCP dari Opentender 3 Agu 2026 (diperbarui bulanan); pemeriksaan kualitas terakhir Nov 2021. Tanggal 3 Agu 2026 adalah versi data yang kita pegang.
- Format: CSV per tahun (arsip `.tar.gz`), tahun 2023, 2024, 2025
- Tanggal unduh oleh kita: **isi sendiri**
- Struktur: `main.csv` plus tabel anak (`awards.csv`, `awards_suppliers.csv`, `parties*.csv`, dll.) yang terhubung lewat kolom `main_ocid`.

| Tahun | Baris `main.csv` | Isi |
|---|---|---|
| 2023 | 133.846 | 75.619 baris tender (`complete`) + 58.227 baris perencanaan (`planning`) |
| 2024 | 2.629 | seluruhnya tender (`complete`), bulan Jan–Nov |
| 2025 | 1 | 1 tender |

Setiap tender punya tepat 1 baris `awards.csv`. Pemenang ada di `awards_suppliers.csv`: 2023 = 75.620 baris (1 award punya 2 pemenang); 2024 = 2.643 baris untuk 2.629 award (12 award punya lebih dari 1 pemenang: 11 punya 2 dan 1 punya 4). Cara menghitung award dengan lebih dari 1 pemenang untuk I1 harus diputuskan di T-06.

## 2. Audit kolom (T-04), 2023
Persentase terhadap seluruh baris berkas tersebut. Kolom `tender_*` terisi 100% pada baris tender (75.619) dan kosong pada baris perencanaan.

| Kelompok | Kolom (nama asli) | Terisi | Nilai <= 0 |
|---|---|---|---|
| pagu_hps | `tender_minValue_amount` (kandidat HPS, belum terbukti) | 56,5% (75.619) | 0 |
| pagu_hps | `planning_budget_amount_amount` (pagu RUP) | 43,5% (58.227) | 417 |
| nilai_kontrak | `awards.csv: value_amount` | 100% (75.619) | 0 |
| pemenang | `awards_suppliers.csv: name` | 100% (75.620) | - |
| jumlah_peserta | **tidak ada di berkas mana pun (2023–2025)** | 0% | - |
| instansi | `buyer_name` | 96,7% (129.491) | - |
| wilayah | **tidak ada kolom wilayah** | 0% | - |
| tanggal | `date`, `tender_tenderPeriod_startDate` | 100% / 56,5% | - |
| kategori | `tender_mainProcurementCategory` | 56,5% | - |

### 2b. Audit kolom, 2024
Sama dengan 2023 (kolom yang sama, tetap tanpa jumlah peserta dan wilayah). `buyer_name`, `buyer_id`, dan `tender_minValue_amount` terisi 98,3% (2.583 dari 2.629); `awards_value_amount` 100%. Berkas 2025 hanya berisi 1 baris.

## 3. Temuan yang memengaruhi cakupan dan indikator
1. **I3 (peserta tunggal) tidak bisa dihitung.** Tidak ada kolom jumlah peserta/penawar di berkas 2023–2025. **Halaman publikasi sendiri mencatat jumlah tenderer = 0**, jadi ini keterbatasan dataset, bukan salah baca kolom. Dicek ulang pada seluruh header CSV 2023, 2024, 2025: tidak ada kolom bernama tenderer, numberOfTenderers, bidder, penawar, peserta, atau participant. Arsip JSONL tidak diunduh; untuk itu kita berpegang pada catatan halaman publikasi. Sesuai PRD §9, I3 berstatus `data_tidak_tersedia`. Skor instansi hanya dari I1 dan I2.
2. **HPS tidak diberi nama eksplisit.** Kandidatnya `tender_minValue_amount`. Pada 75.619 pasangan tender–award, rasio nilai kontrak / `tender_minValue_amount`: persentil 1% = 0,73, median = 0,979, persentil 99% = 1,0; tidak ada yang di atas 1,0; 30,3% bernilai >= 0,99. Pola ini konsisten dengan batas atas harga, dan **sudah dicocokkan ke LPSE pada 10 paket sampel** (13 Des 2026): 9 cocok HPS, 1 tidak cocok (lihat temuan 7 dan Lampiran B). Pagu RUP (`planning_budget_amount_amount`) ada di baris perencanaan dan tertaut ke tender lewat `relatedProcesses.csv` (64.215 baris; 90,5% identifier-nya ditemukan di baris perencanaan). Pada 55.437 tender yang tertaut ke tepat 1 rencana, `tender_minValue_amount` <= pagu pada 95,8% pasangan, sama persis pada 20,9%, dan lebih besar dari pagu pada 4,2%. Ini sejalan dengan HPS (HPS biasanya <= pagu) tetapi analisis ini sendiri **tidak membuktikan** bahwa kolom itu HPS. Cek manual ke LPSE ada di Lampiran B.
3. **Tidak ada kolom wilayah.** `buyer_name` berbentuk "Pemerintah Daerah Kabupaten/Kota/Provinsi X" (582 buyer unik pada tender 2023, nasional). Jawa Tengah diturunkan dari nama (pencocokan persis terhadap 36 nama: Provinsi Jawa Tengah + 29 kabupaten + 6 kota). Hasil: **36 dari 36 pemda ditemukan, 3.173 tender, total nilai kontrak Rp 4.706.384.715.176 (sekitar Rp 4,71 triliun)**. Semua tender punya tepat 1 award, tidak ada nilai kontrak <= 0, dan `tender_minValue_amount` terisi pada semua 3.173 tender. `PD BKK Kesugihan Kabupaten Cilacap` (6 baris di `main.csv`) tidak termasuk karena bukan pemda. Tender per pemda: min 3, median 74,5, maks 331; hanya 1 pemda di bawah 8 tender (Kabupaten Kebumen, 3 tender) sehingga akan berstatus `sampel_kurang`. Daftar lengkap ada di Lampiran A.
4. **Tahun 2024–2025 kosong untuk Jawa Tengah.** Pencocokan yang sama menghasilkan 0 tender Jawa Tengah di 2024 dan 2025 (2024 nasional hanya 2.629 tender dibanding 75.619 di 2023). Cakupan yang nyata adalah 2023. **Dicek bukan karena beda format nama:** 2024 hanya memuat 41 buyer (mis. kementerian dan beberapa pemda provinsi/kota di luar Jawa Tengah); pencocokan longgar (nama kabupaten/kota Jawa Tengah tanpa awalan) juga menghasilkan 0 buyer. Ada 3 baris 2024 yang menyebut "Jawa Tengah", tetapi hanya di judul paket milik kementerian (lokasi pekerjaan), bukan pemda Jawa Tengah. Berkas 2025 hanya 1 baris tanpa buyer.
5. **Unit "instansi" = pemerintah daerah**, bukan dinas (`buyer_name` hanya menyebut Pemda). PRD memberi contoh "Dinas ...".
6. `buyer_name` kosong pada 2.169 tender 2023 (2,9%) dan 46 tender 2024; baris ini tidak bisa dikaitkan ke instansi.
7. **Sebagian `minValue` janggal.** Dari 1.787 tender Jawa Tengah 2023 yang tertaut ke tepat 1 rencana, 29 punya `minValue` di atas pagu RUP (selisih > 0,1%), 28 di antaranya >= 1,5 kali pagu, padahal HPS tidak boleh melebihi pagu. Nilai kontrak 28 tender itu sekitar Rp35,5 miliar (0,75% dari total). Terverifikasi di LPSE baru 1 paket (Labkesda Batang, kode 4222209: HPS LPSE Rp4,1 miliar, di data Rp8,2 miliar, tender ulang). Penyebabnya belum diketahui; dugaan nilai terhitung dua kali atau tautan RUP tidak lengkap. Nilai kontrak Labkesda (Rp7,6 miliar, di atas HPS LPSE) juga belum dicek.
8. **Label LPSE janggal pada 6 tender.** `tender_procuringEntity_name` tidak sesuai `buyer_name` pada 6 dari 3.173 tender. Pada 5 tender (Batang, Kudus, Sragen, 2 Pekalongan) tiga digit akhir kode tender cocok dengan tender lain milik pemda yang sama, jadi kemungkinan hanya label LPSE yang salah (terbukti di LPSE untuk kode 4222209). Kode 4945029 (Pemalang, tercatat LPSE Universitas Diponegoro) masih perlu dicek manual.

## 3b. Catatan kualitas dari halaman publikasi
- Ada salah ketik tanggal (sampai tahun 3020); data benar hanya 2008 sampai tahun berjalan, jadi tanggal di luar itu harus difilter.
- Sebagian kecil proses tanpa pembeli (`buyer`) dan sebagian kecil nama pemasok kosong.
- Sebagian kecil kombinasi `ocid` dan `id` tidak unik; organisasi yang sama bisa punya beberapa `id` berbeda (cadangan: pakai nama).
- Pengadaan BUMN/BUMD tanpa komponen APBN/APBD tidak tercakup.
- Rentang halaman sampai Jul 2025, tetapi isi 2024 hanya 2.629 tender dan 2025 hanya 1; penyebabnya belum diketahui. Pertanyaan ini bisa diajukan ke tim dukungan data OCP/ICW.

## 4. Keputusan cakupan (G0)
Keputusan kerja Data Lead (cakupan data adalah wewenang Data Lead, PRD §21 no. 4):

| # | Keputusan | Status tindak lanjut |
|---|---|---|
| a | Jawa Tengah **2023 saja**: GO (36 pemda, sekitar 3.170 tender, Rp 4,7 T). Cek 2024–2025 bukan karena beda format nama buyer | Selesai: lihat temuan 4 |
| b | I3 = `data_tidak_tersedia`, skor dari I1 + I2. Tanpa scraping LPSE/pivot. Pastikan data peserta memang tidak ada | Selesai pada CSV semua tahun: lihat temuan 1. JSONL tidak diunduh |
| c | `tender_minValue_amount` dipakai sebagai HPS **dengan syarat**: cocokkan 5–10 paket acak ke Opentender/LPSE (HPS, bukan Pagu), lalu catat di sini | Dicek 13 Des 2026 (10 paket): 9 cocok HPS (no. 7 HPS = Pagu), 1 tidak cocok (no. 4). **Perlu dibahas dengan PM:** penanganan tender dengan `minValue` di atas pagu |
| d | Ganti "Dinas ..." jadi "Pemda"; catat daftar pemda | Daftar ada di Lampiran A. Penggantian teks di UI/PRD ada di tim lain |

- Indikator `data_tidak_tersedia`: I3 (I4 memang nonaktif).

## 5. Ingest dan normalisasi (T-06)
- Baris dibuang dan alasannya: belum diisi
- Pasangan nama yang digabung otomatis (rapidfuzz): belum diisi

## 6. Rekonsiliasi dan audit 20 paket (T-09, T-19)
- Total nilai di data bersih vs `meta.json`: belum diisi
- Audit 20 paket acak pertama: belum diisi
- Audit 20 paket acak kedua (setelah kalibrasi): belum diisi

## 7. Kalibrasi `lo`/`hi` (T-13)
- Sebaran tingkat Rendah/Sedang/Tinggi sebelum dan sesudah: belum diisi
- Perubahan di `config/indikator.yaml` dan alasannya: belum diisi

## Lampiran A. 36 pemda Jawa Tengah di data 2023
Pencocokan persis nama `buyer_name`; tender berstatus `complete`; nilai = jumlah `awards_value_amount`, dibulatkan ke rupiah (total dihitung dari nilai tak dibulatkan, jadi bisa selisih beberapa rupiah dari jumlah baris).

| No | Pemda | Tender | Nilai kontrak (Rp) |
|---|---|---|---|
| 1 | Kabupaten Cilacap | 331 | 222.845.886.461 |
| 2 | Provinsi Jawa Tengah | 206 | 594.883.392.585 |
| 3 | Kabupaten Blora | 188 | 126.233.065.005 |
| 4 | Kabupaten Grobogan | 158 | 171.163.768.092 |
| 5 | Kabupaten Klaten | 144 | 249.327.621.622 |
| 6 | Kabupaten Purworejo | 139 | 182.933.873.604 |
| 7 | Kabupaten Banyumas | 139 | 110.267.280.247 |
| 8 | Kota Surakarta | 129 | 381.850.790.800 |
| 9 | Kabupaten Pekalongan | 129 | 152.420.616.610 |
| 10 | Kabupaten Temanggung | 122 | 100.241.217.535 |
| 11 | Kabupaten Sragen | 120 | 302.518.827.926 |
| 12 | Kabupaten Sukoharjo | 109 | 166.401.841.265 |
| 13 | Kota Semarang | 108 | 258.905.239.668 |
| 14 | Kabupaten Tegal | 108 | 96.331.251.731 |
| 15 | Kabupaten Wonogiri | 94 | 222.881.808.603 |
| 16 | Kabupaten Brebes | 88 | 106.105.051.681 |
| 17 | Kabupaten Semarang | 84 | 78.999.639.984 |
| 18 | Kabupaten Rembang | 79 | 59.408.080.673 |
| 19 | Kabupaten Kendal | 70 | 191.275.505.777 |
| 20 | Kabupaten Wonosobo | 67 | 92.303.764.797 |
| 21 | Kabupaten Pemalang | 65 | 89.663.254.562 |
| 22 | Kabupaten Batang | 59 | 49.933.355.949 |
| 23 | Kabupaten Magelang | 57 | 144.871.306.262 |
| 24 | Kabupaten Purbalingga | 57 | 44.996.090.557 |
| 25 | Kota Magelang | 53 | 49.405.590.348 |
| 26 | Kabupaten Kudus | 50 | 75.430.832.025 |
| 27 | Kota Salatiga | 49 | 44.727.809.745 |
| 28 | Kabupaten Karanganyar | 42 | 84.909.195.731 |
| 29 | Kota Pekalongan | 36 | 61.645.648.227 |
| 30 | Kota Tegal | 24 | 40.406.994.254 |
| 31 | Kabupaten Banjarnegara | 16 | 68.951.373.710 |
| 32 | Kabupaten Pati | 14 | 27.332.740.105 |
| 33 | Kabupaten Jepara | 13 | 11.550.620.406 |
| 34 | Kabupaten Boyolali | 12 | 22.725.010.617 |
| 35 | Kabupaten Demak | 11 | 11.864.818.450 |
| 36 | Kabupaten Kebumen | 3 | 10.671.549.565 |
| | **Total** | **3.173** | **4.706.384.715.176** |

Pemda di bawah 10 tender: Kabupaten Kebumen (di bawah 8 pada I1, jadi `sampel_kurang`). Ambang resmi tiap indikator ada di `config/indikator.yaml`.

## Lampiran B. Sampel 10 paket untuk cek HPS vs Pagu
Dipilih acak dari 3.173 tender Jawa Tengah 2023 dengan `random_state=42`, jadi bisa dihasilkan ulang. Cari paketnya di Opentender atau di LPSE pemda terkait, lalu isi kolom terakhir dengan nilai **HPS** dan **Pagu** yang tertera di sana. `minValue` cocok HPS bila sama dengan HPS di LPSE.

| No | ID (ocid) | Paket | Pemda | minValue (Rp) | Pagu RUP (Rp) | Kontrak (Rp) | Hasil cek (HPS / Pagu di LPSE) |
|---|---|---|---|---|---|---|---|
| 1 | ocds-20h3g7-9846104 | Rehabilitasi Sedang/Berat Ruang Kelas SMPN 14 Surakarta (DAU) | Kota Surakarta | 342624000 | 343000000 | 317604592 | Cocok HPS (HPS 342.624.000; Pagu 343.000.000), 13 Des 2026 |
| 2 | ocds-20h3g7-4203115 | Pembangunan Saluran Irigasi D.I.Gembyang Ds.Sutopati Kec.Kajoran | Kabupaten Magelang | 269996177.16 | - | 267398545.03 | Cocok HPS (HPS 269.996.177; Pagu 270.000.000), 13 Des 2026 |
| 3 | ocds-20h3g7-5742146 | Rehabilitasi Ruang Kelas SDN Kambangan Kecamatan Bruno | Kabupaten Purworejo | 356346000 | - | 353928704.45 | Cocok HPS (HPS 356.346.000; Pagu 356.400.000; tender ulang), 13 Des 2026 |
| 4 | ocds-20h3g7-4222209 | Pembangunan Gedung Labkesda | Kabupaten Batang | 8200000000 | 4100000000 | 7602190390.9 | **TIDAK COCOK** (LPSE Batang: HPS = Pagu = 4.100.000.000; di data 8.200.000.000; tender ulang), 13 Des 2026 |
| 5 | ocds-20h3g7-6424375 | Rehabilitasi toilet (jamban) dengan tingkat kerusakan minimal sedang beserta sanitasinya S | Kabupaten Rembang | 203217000 | 209242000 | 194564741.73 | Cocok HPS (HPS 203.217.000; Pagu 209.242.000), 13 Des 2026 |
| 6 | ocds-20h3g7-2126279 | DID Fisik Peningkatan Jalan Lingkungan Kelurahan Jurangombo Selatan (2 Lokasi) | Kota Magelang | 272570000 | 272900000 | 267000034.12 | Cocok HPS (HPS 272.570.000; Pagu 272.900.000), 13 Des 2026 |
| 7 | ocds-20h3g7-4282140 | Peningkatan SPAM Jaringan Perpipaan Desa Pangempon Kecamatan Kejobong | Kabupaten Purbalingga | 400000000 | 400000000 | 377489000 | Cocok HPS, tetapi HPS = Pagu = 400.000.000 sehingga tidak bisa membedakan, 13 Des 2026 |
| 8 | ocds-20h3g7-7526257 | Pembangunan Jembatan Desa Prantaan | Kabupaten Blora | 896991158.91 | 928700000 | 874129556.67 | Cocok HPS (HPS 896.991.159; Pagu 928.700.000), 13 Des 2026 |
| 9 | ocds-20h3g7-7896108 | Pembangunan Gedung PLUT KUMKM | Kota Semarang | 5498643868.87 | 5500000000 | 4936756299.52 | Cocok HPS (HPS 5.498.643.869; Pagu 5.500.000.000), 13 Des 2026 |
| 10 | ocds-20h3g7-9915104 | Peningkatan Kualitas Jalan Lingkungan Paket XIII | Kota Surakarta | 1385932000 | - | 1108745600 | Cocok HPS (HPS 1.385.932.000; Pagu 1.390.000.000), 13 Des 2026 |

Catatan: paket no. 4 (Gedung Labkesda, Kabupaten Batang) memiliki `minValue` 8,2 miliar, dua kali pagu RUP 4,1 miliar, contoh dari 4,2% pasangan yang minValue-nya lebih besar dari pagu. Cek paket ini dengan teliti. Beberapa paket tidak tertaut ke rencana (`-`), sehingga pagunya harus dilihat langsung di LPSE.