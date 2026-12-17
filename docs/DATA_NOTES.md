# Catatan Data (Data Lead)

Diisi dari hasil nyata (`audit_kolom.py` dan analisis awal atas berkas CSV di `data-pipeline/raw/`). Bagian bertanda `belum diisi` belum dikerjakan. Angka di bawah adalah hasil hitung pada berkas yang diunduh dan perlu dijalankan ulang bila data diunduh ulang.

## 1. Sumber unduhan (T-04)
- Sumber: Indonesia Corruption Watch (ICW) lewat Opentender.net, format OCDS, lisensi ODbL. Halaman: https://data.open-contracting.org/en/publication/101
- Rantai data: LKPP (SPSE/LPSE) → ICW/Opentender → registri Open Contracting Partnership (OCP) → berkas CSV yang kita unduh. Jadi ini sumber turunan, bukan unduhan langsung dari LKPP.
- Menurut halaman publikasi (dicek 12 Des 2026): rentang data Jan 1970–Jul 2025; terakhir diambil OCP dari Opentender 3 Agu 2026 (diperbarui bulanan); pemeriksaan kualitas terakhir Nov 2021. Tanggal 3 Agu 2026 adalah versi data yang kita pegang.
- Format: CSV per tahun (arsip `.tar.gz`), tahun 2023, 2024, 2025 (tambahan 2019–2022 untuk tren, lihat §8)
- Tanggal unduh oleh kita: 13 Des 2026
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
7. **Sebagian `minValue` janggal.** Dari tender Jawa Tengah 2023 yang tertaut ke tepat 1 rencana, 18 punya `minValue` di atas pagu RUP (selisih > 0,1%), padahal HPS tidak boleh melebihi pagu; semuanya dikeluarkan (lihat 5a). Hitungan awal 29 ikut memasukkan 11 tender yang tautan RUP-nya lebih dari satu (pagunya tidak lengkap), jadi tidak dianggap janggal. Terverifikasi di LPSE baru 1 paket (Labkesda Batang, kode 4222209: HPS LPSE Rp4,1 miliar, di data Rp8,2 miliar, tender ulang). Penyebabnya belum diketahui.
8. **Label LPSE janggal pada 6 tender.** `tender_procuringEntity_name` tidak sesuai `buyer_name` pada 6 dari 3.173 tender. Pada 5 tender (Batang, Kudus, Sragen, 2 Pekalongan) tiga digit akhir kode tender cocok dengan tender lain milik pemda yang sama, jadi kemungkinan hanya label LPSE yang salah (terbukti di LPSE untuk kode 4222209). Kode 4945029 (Pemalang, tercatat LPSE Universitas Diponegoro) masih perlu dicek manual.
9. **Nilai kontrak dan pemenang berasal dari tahap Pemenang di Opentender, bukan selalu Pemenang Berkontrak di LPSE.** Pada audit 20 paket, 13 dari 20 nilai kontrak berbeda dari LPSE dan 1 pemenang berbeda (no. 11). Rincian dan dampak ada di bagian 6.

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
| c | `tender_minValue_amount` dipakai sebagai HPS **dengan syarat**: cocokkan 5–10 paket acak ke Opentender/LPSE (HPS, bukan Pagu), lalu catat di sini | Dicek 13 Des 2026 (10 paket): 9 cocok HPS (no. 7 HPS = Pagu), 1 tidak cocok (no. 4). Tender dengan `minValue` di atas pagu dikeluarkan (lihat 5a); **beri tahu PM** |
| d | Ganti "Dinas ..." jadi "Pemda"; catat daftar pemda | Daftar ada di Lampiran A. Penggantian teks di UI/PRD ada di tim lain |

- Indikator `data_tidak_tersedia`: I3 (I4 memang nonaktif).

## 5. Ingest dan normalisasi (T-06)
Dijalankan dengan `python export.py` (`ingest.py`).

Aturan:
- Hanya tender `complete` 2023 milik 36 pemda Jawa Tengah. Rupiah dibulatkan ke integer.
- Tender dikeluarkan seluruhnya (dari indikator, total, dan graf) bila tanggal mulai tender janggal (sebelum 2008, mis. `1970-01-01`), HPS/nilai kontrak kosong atau nol, pemenang kosong, atau HPS di atas pagu RUP (> 0,1%). Pagu hanya dipakai bila tender tertaut ke tepat 1 rencana. Tanggal mulai yang kosong tidak dianggap janggal.
- Tahun tender ditetapkan **2023 menurut tanggal award** (semua award dari 3.173 tender bertahun 2023). Sebanyak 13 tender mulai Nov–Des 2022 tetap masuk karena award-nya 2023.
- Lebih dari 1 pemenang: nilai dibagi rata.
- Nama vendor digabung otomatis hanya bila bedanya huruf besar/kecil, spasi, tanda baca, atau letak bentuk usaha. `rapidfuzz` (>= 92) hanya dipakai untuk mendaftar nama mirip, **tidak digabung**.
- ID vendor (`vd-NNNN`) dibuat dari urutan abjad kunci vendor, jadi bergeser bila data berubah (satu tender dibuang menggeser 191 dari 364 ID di graf). JSON dibekukan setelah audit; jangan menyimpan tautan `/vendor/...` sebelum JSON final.
- Keterbatasan: penggabungan memakai nama. Ada 61 nama dengan lebih dari 1 `id` pemasok, jadi nama umum bisa saja milik badan usaha berbeda.

### 5a. Tender dibuang: 19 (nilai kontrak sekitar Rp20.439.030.607)
| Kode | Pemda | Alasan |
|---|---|---|
| 10242211 | Kabupaten Grobogan | HPS di atas pagu RUP |
| 14601286 | Kabupaten Cilacap | HPS di atas pagu RUP |
| 14604286 | Kabupaten Cilacap | HPS di atas pagu RUP |
| 4222209 | Kabupaten Batang | HPS di atas pagu RUP |
| 4300140 | Kabupaten Purbalingga | tanggal mulai tender janggal (1970-01-01) |
| 5415051 | Kabupaten Klaten | HPS di atas pagu RUP |
| 5641146 | Kabupaten Purworejo | HPS di atas pagu RUP |
| 5642146 | Kabupaten Purworejo | HPS di atas pagu RUP |
| 5643146 | Kabupaten Purworejo | HPS di atas pagu RUP |
| 5644146 | Kabupaten Purworejo | HPS di atas pagu RUP |
| 5645146 | Kabupaten Purworejo | HPS di atas pagu RUP |
| 5713146 | Kabupaten Purworejo | HPS di atas pagu RUP |
| 6938160 | Kabupaten Sukoharjo | HPS di atas pagu RUP |
| 7847060 | Kabupaten Banyumas | HPS di atas pagu RUP |
| 7848060 | Kabupaten Banyumas | HPS di atas pagu RUP |
| 7861094 | Kabupaten Kudus | HPS di atas pagu RUP |
| 8024108 | Kota Semarang | HPS di atas pagu RUP |
| 8296202 | Kabupaten Pekalongan | HPS di atas pagu RUP |
| 9734104 | Kota Surakarta | HPS di atas pagu RUP |

### 5b. Nama digabung otomatis: 28
| Nama tampilan | Variasi penulisan |
|---|---|
| CV BINTANG SAKTI | CV BINTANG SAKTI ; cv. bintang sakti |
| CV KARYA PUTRA | CV KARYA PUTRA ; CV. KARYA PUTRA ; cv karya putra |
| CV REJEKI AGUNG | CV REJEKI AGUNG ; CV. REJEKI AGUNG |
| CV SINAR HARAPAN | CV SINAR HARAPAN ; CV. SINAR HARAPAN |
| CV. ANDALAN UTAMA | CV. ANDALAN UTAMA ; cv. andalan utama |
| CV. BANYU BIRU | CV. BANYU BIRU ; cv banyu biru |
| CV. BERINGIN JAYA | CV Beringin Jaya ; CV. BERINGIN JAYA |
| CV. BERKAH JAYA ABADI | CV. BERKAH JAYA ABADI ; Cv Berkah Jaya Abadi |
| CV. CAHAYA TEKNIK | CV. CAHAYA TEKNIK ; CV.CAHAYA TEKNIK |
| CV. CAHAYA UTAMA | CV. CAHAYA UTAMA ; cv cahaya utama |
| CV. EKA JAYA | CV. EKA JAYA ; cv.eka jaya |
| CV. GUNUNG GAJAH | CV. GUNUNG GAJAH ; cv.gunung gajah |
| CV. KARYA JAYA | CV. KARYA JAYA ; CV.KARYA JAYA |
| CV. KARYA NUGRAHA | CV. KARYA NUGRAHA ; CV.KARYA NUGRAHA |
| CV. MAS AGUNG | CV. MAS AGUNG ; CV. MASAGUNG |
| CV. MEKAR | CV. MEKAR ; CV.MEKAR |
| CV. SETIA MANDIRI | CV. SETIA MANDIRI ; cv setia mandiri |
| CV. SRIKANDI | CV. SRIKANDI ; cv. srikandi |
| CV. TULUS KARYA | CV TULUS KARYA ; CV. TULUS KARYA |
| CV. WIJAYA KUSUMA | CV .WIJAYA KUSUMA ; CV. WIJAYA KUSUMA |
| CV.ADITYA | CV. ADITYA ; CV.ADITYA |
| CV.CITRA MANDIRI UTAMA | CV.CITRA MANDIRI UTAMA ; cv. citra mandiri utama |
| CV.LANGGENG JAYA | CV.LANGGENG JAYA ; cv langgeng jaya |
| CV.SELOAJI | CV.SELOAJI ; cv. selo aji |
| CV.WAHANA KARYA | CV. WAHANA KARYA ; CV.WAHANA KARYA |
| KARYA SAKTI. CV | CV. KARYA SAKTI ; KARYA SAKTI. CV |
| PT. ASURANSI SINAR MAS | PT ASURANSI SINAR MAS ; PT. ASURANSI SINAR MAS |
| cv.sahabat | cv sahabat ; cv.sahabat |

### 5c. Nama mirip yang TIDAK digabung: 22 (perlu dicek manual)
| Nama 1 | Nama 2 |
|---|---|
| CV ADHI KARYA PERKASA | CV ADI KARYA PERKASA |
| CV ADI PERKASA | CV DWI PERKASA |
| CV ANUR MANDIRI | CV SYANUR MANDIRI |
| CV ARYA ABADI | CV BARA ABADI |
| CV ARYA PERKASA | CV KARYA PERKASA |
| CV ARYA PERKASA | CV WARA PERKASA |
| CV BINA KARSA UTAMA | CV BINA KARYA UTAMA |
| CV BINTANG HARAPAN | CV LINTANG HARAPAN |
| CV CITRA MANDIRI | CV MITRA MANDIRI |
| CV DANAN JAYA | CV HANAN JAYA |
| CV DUTA KARYA | CV DUTA KINARYA |
| CV HANAN JAYA | CV HANUN JAYA |
| CV IBRA KARYA | CV WIRA KARYA |
| CV JATI KARYA | CV TATI KARYA |
| CV KARYA AGUNG SEJAHTERA | CV KARYA BANGUN SEJAHTERA |
| CV KARYA HUTAMA | CV KARYA UTAMA |
| CV KARYA UTAMA | CV KARYA UTAMI |
| CV LIDYA PUTRA | CV WIDYA PUTRA |
| CV MATRA MANDIRI | CV MITRA MANDIRI |
| CV SETIA BUDI | CV SETYA BUDI |
| CV SETIA MANDIRI | CV SETYA MANDIRI |
| CV TANJUNG JAYA | CV TUNJUNG JAYA |

## 6. Rekonsiliasi dan audit 20 paket (T-09, T-19)
- Total nilai data bersih = `meta.json`: Rp4.685.945.684.584 dari 3.154 tender. Ditambah yang dibuang (lihat 5a) = total Lampiran A Rp4.706.384.715.176 (selisih beberapa rupiah karena pembulatan).

### Audit 20 paket acak pertama (`random_state=42`)
Cocokkan nama pemda, pemenang, dan nilai kontrak dengan tab "Pemenang Berkontrak" di LPSE (spse.inaproc.id). HPS dan nama paket dicocokkan dengan tab "Pengumuman". Dicek 13 Des 2026.

| No | Kode | Pemda | Paket | Pemenang | Kontrak (Rp) | HPS (Rp) | Hasil |
|---|---|---|---|---|---|---|---|
| 1 | 7739060 | Pemda Kabupaten Banyumas | Pembangunan Tangki Septik Skala Individual Kec. Patikraja | CV. Pratama Wijaya | 626.828.192 | 630.000.000 | Pemda, pemenang, HPS cocok. Kontrak **TIDAK COCOK**: LPSE 625.925.000; data 626.828.192 (+903.192), 13 Des 2026 |
| 2 | 7778060 | Pemda Kabupaten Banyumas | Pembangunan dan Rehabilitasi Gedung SD N 2 Karangjati, Kec. Kemranjen | CV. MITRA NIAGA | 1.105.183.004 | 1.112.911.050 | Cocok semua (kontrak 1.105.183.004), 13 Des 2026 |
| 3 | 7457257 | Pemda Kabupaten Blora | Peningkatan Jalan Sarimulyo - Pengkolrejo Kec. Ngawen/Japah | tigaserangkai | 444.850.627 | 453.900.204 | Pemda, pemenang, HPS cocok. Kontrak **TIDAK COCOK**: LPSE 444.295.000; data 444.850.627 (+555.627), 13 Des 2026 |
| 4 | 14187286 | Pemda Kabupaten Cilacap | Rehabilitasi Ruang Kelas SDN Tambakreja 09, 10 Kec. Cilacap Selatan | CV. FINA FIYA FANDI | 222.656.951 | 236.236.000 | Cocok semua (kontrak LPSE 222.656.950,51 = 222.656.951 setelah pembulatan), 13 Des 2026 |
| 5 | 14609286 | Pemda Kabupaten Cilacap | Rehabilitasi dan Pembangunan Jaringan Irigasi Tingkat Usaha Tani Desa Sidanegara Kecamatan Kedungreja | CV. SARI WIBISONO & CO | 259.978.106 | 327.302.004 | Pemda, pemenang, HPS cocok. Kontrak **TIDAK COCOK**: LPSE 259.978.100; data 259.978.106 (+6), 13 Des 2026 |
| 6 | 10226211 | Pemda Kabupaten Grobogan | REVITALISASI SMPN 4 SATU ATAP KARANGRAYUNG (DAK FISIK) | CV. INTI BUMI | 1.343.339.944 | 1.580.925.901 | Pemda, pemenang, HPS cocok. Kontrak **TIDAK COCOK**: LPSE 1.343.339.000; data 1.343.339.944 (+944), 13 Des 2026 |
| 7 | 2732141 | Pemda Kabupaten Karanganyar | Penanganan Long Segment ( Pemeliharaan rutin, Pemeliharaan Berkala, Peningkatan/ Rekontuksi) Ruas Jalan Pendem - Ngargoyoso | LEGRA SEJAHTERA. CV | 5.048.365.080 | 6.599.958.537 | Pemda, pemenang, HPS cocok. Kontrak **TIDAK COCOK**: LPSE 5.048.365.000; data 5.048.365.080 (+80), 13 Des 2026 |
| 8 | 2741141 | Pemda Kabupaten Karanganyar | Peningkatan SPAM Jaringan Perpipaan Desa Jatikuwung Kecamatan Gondangrejo | CV. LIA | 443.253.710 | 452.306.553 | Cocok semua (kontrak LPSE 443.253.710,14 = 443.253.710 setelah pembulatan), 13 Des 2026 |
| 9 | 5188051 | Pemda Kabupaten Klaten | Belanja Bahan-Bahan Bangunan dan Konstruksi | PRAMULYATAMA | 522.150.000 | 633.260.000 | Cocok semua (kontrak 522.150.000), 13 Des 2026 |
| 10 | 5304051 | Pemda Kabupaten Klaten | Belanja Hibah Barang kepada Badan dan Lembaga yang Bersifat Nirlaba, Sukarela dan Sosial yang Dibentuk Berdasarkan Peraturan Perundang-Undangan (Paket Budidaya Pokdakan Lele) | CV. Pradhana Surya Tehnik | 339.300.000 | 397.894.625 | Cocok semua (kontrak 339.300.000), 13 Des 2026 |
| 11 | 7865094 | Pemda Kabupaten Kudus | Rehabiliatasi/Pemeliharaan Ruang Arsip, Rehabilitasi/Pemeliharaan Kantor Dinas PUPR, Rehabiltasi/pemeliharaan Atap Gedung Bidang SDA | CV. NAYAKA | 255.300.000 | 276.588.000 | Pemda dan HPS cocok. **PEMENANG dan KONTRAK TIDAK COCOK**: LPSE (Pemenang Berkontrak) CV. UTAMA KARYA Rp272.788.785,87; data CV. NAYAKA Rp255.300.000. Lihat temuan 3 di bawah, 13 Des 2026 |
| 12 | 8481202 | Pemda Kabupaten Pekalongan | LOLONG - MENDOLO | CV. AZZURA MAHESWARI | 997.333.328 | 999.398.000 | Pemda, pemenang, HPS cocok. Kontrak **TIDAK COCOK**: LPSE 994.923.000; data 997.333.328 (+2.410.328). Tender ulang, 13 Des 2026 |
| 13 | 8484202 | Pemda Kabupaten Pekalongan | Penataan Koramil Buaran | JANUR KUNING | 236.000.000 | 239.759.000 | Cocok semua (kontrak 236.000.000). Tender ulang, 13 Des 2026 |
| 14 | 6408032 | Pemda Kabupaten Semarang | Pembangunan Gedung Lantai 4 beserta Jembatan PenghubungdanRamp | CV. PUTRA TUNGGAL BUDI MULYA | 12.746.878.380 | 13.855.369.665 | Cocok semua (kontrak LPSE 12.746.878.379,81 = 12.746.878.380 setelah pembulatan). Sumber dana BLUD, 13 Des 2026 |
| 15 | 8568220 | Pemda Kabupaten Wonosobo | Penyusunan RDTR Kawasan Perkotaan Sapuran | CV. WISANGGENI KONSULTAN | 170.085.300 | 189.893.805 | Pemda, pemenang, HPS cocok. Kontrak **TIDAK COCOK**: LPSE 168.357.030; data 170.085.300 (+1.728.270), 13 Des 2026 |
| 16 | 4763091 | Pemda Kota Pekalongan | Penyelesaian Pekerjaan Lt 1 dan 2 Gedung Kecamatan | CV. BANGUN CAKA | 321.290.046 | 386.072.000 | Pemda, pemenang, HPS cocok. Kontrak **TIDAK COCOK**: LPSE 321.290.000; data 321.290.046 (+46), 13 Des 2026 |
| 17 | 9615104 | Pemda Kota Surakarta | Belanja Jasa Konsultan Penyusunan Dokumen Teknokratis RPJPD Kota Surakarta Tahun 2025-2045 | PT.Indonesian Consultant for Development and Empowerment | 148.740.000 | 149.963.220 | Pemda, pemenang, HPS cocok. Kontrak **TIDAK COCOK**: LPSE 146.686.500; data 148.740.000 (+2.053.500), 13 Des 2026 |
| 18 | 9696104 | Pemda Kota Surakarta | Belanja Jasa Konsultan Penyusunan SKJ | PT. Multi Area Desentralisasi Pembangunan (MADEP) | 199.245.000 | 199.960.950 | Pemda, pemenang, HPS cocok. Kontrak **TIDAK COCOK**: LPSE 197.580.000; data 199.245.000 (+1.665.000), 13 Des 2026 |
| 19 | 9813104 | Pemda Kota Surakarta | Penyusunan Dokumen Strategi  dan Pengembangan Inter  Koneksi  Kawasan Pusat dan Sub  Pusat Kegiatan | PT. Vasa Sarwahita | 199.716.750 | 199.913.220 | Pemda, pemenang, HPS cocok. Kontrak **TIDAK COCOK**: LPSE 198.190.500; data 199.716.750 (+1.526.250), 13 Des 2026 |
| 20 | 4779048 | Pemda Kota Tegal | Rehabilitasi Ruang Kelas SDN Tegalsari 8 | CV. JAGAD RAYA | 1.493.423.675 | 1.799.270.144 | Pemda, pemenang, HPS cocok. Kontrak **TIDAK COCOK**: LPSE 1.493.394.000; data 1.493.423.675 (+29.675), 13 Des 2026 |

### Hasil audit 20 paket pertama (13 Des 2026)
| Yang dicek | Cocok |
|---|---|
| Pemda | 20 dari 20 |
| Nama paket | 20 dari 20 |
| HPS | 20 dari 20 |
| Pemenang | 19 dari 20 (no. 11 berbeda) |
| Nilai kontrak | 7 dari 20 (13 tidak cocok, termasuk no. 11) |

Target PRD §3.3 (20 dari 20) **tidak tercapai** untuk nilai kontrak dan pemenang. Temuannya:

1. **Data olahan sama dengan data mentah.** Untuk 13 paket yang kontraknya berbeda, nilai di `awards.csv` dan pemenang di `awards_suppliers.csv` sama persis dengan data olahan kita (mis. kode 7739060: 626.828.192,47 di berkas mentah). Angka LPSE tidak ditemukan di kolom mana pun pada berkas mentah (`awards`, `awards_items`, `tender_items`). Jadi selisih berasal dari sumber (Opentender dibanding LPSE), bukan dari `ingest.py`.
2. **Dua pola selisih nilai kontrak.** (a) Selisih Rp6 sampai Rp944 pada no. 5, 6, 7, 16: berkas mentah berpecahan, LPSE menampilkan angka bulat; kemungkinan pembulatan. (b) Selisih 0,002% sampai 1,4% pada no. 1, 3, 12, 15, 17, 18, 19, 20: nilai data lebih besar dari harga kontrak LPSE. Dugaan: Opentender mencatat nilai tahap Pemenang (harga penawaran/terkoreksi), sedangkan LPSE menampilkan harga kontrak final. **Dugaan ini belum dibuktikan** untuk pola (b); bukti baru ada pada no. 11.
3. **No. 11 (Kab. Kudus, 7865094): pemenang berbeda.** Di LPSE, tab Hasil Evaluasi menandai CV. NAYAKA (Rp255.300.000) sebagai Pemenang (peringkat 1) dan CV. UTAMA KARYA (Rp272.788.785,87) sebagai Pemenang Berkontrak. Tab Pemenang di LPSE memuat CV. NAYAKA. Data mentah Opentender juga mencatat CV. NAYAKA. Jadi Opentender memuat tahap Pemenang, bukan Pemenang Berkontrak. Alasan penggantian tidak tertera di halaman LPSE yang dilihat. Ini keterbatasan sumber, bukan salah tautan di pipeline.
4. **Dampak ke I2 (rasio kontrak/HPS >= 0,99).** Bila memakai harga LPSE, hanya no. 17 (0,9918 menjadi 0,9781) dan no. 18 (0,9964 menjadi 0,9881) yang berpindah kategori. Paket lain tidak berubah. Pada no. 11 rasio tetap di bawah 0,99 (data 0,9230; LPSE 0,9863).
5. **Keputusan PM (review PR #22, 15 Des 2026):** tetap memakai angka Opentender, tanpa edit manual. Nilai kontrak dan pemenang berasal dari tahap **Pemenang** arsip OCDS Opentender, sehingga dapat berbeda dari **Pemenang Berkontrak** final di LPSE (terbukti pada no. 11; untuk selisih nilai kecil penyebabnya masih dugaan). Paket no. 11 (7865094) tetap dimasukkan dengan catatan ini agar aturan pembersihan konsisten dan ID vendor tidak bergeser. Keterbatasan ini juga perlu ditulis di `/metodologi` dan deskripsi indikator `rasio_hps` (belum dikerjakan).
6. **Audit kedua membuktikan pola (b)** (15 Des 2026). Pada empat paket dengan Harga Negosiasi (no. 4, 10, 18, 19 audit kedua), nilai di data sama dengan Harga Terkoreksi di tab Pemenang, sedangkan Harga Kontrak LPSE sama dengan Harga Negosiasi. Selisih terbesar 3,5% (Kota Salatiga, 4168088), lebih besar dari kisaran 1,4% pada audit pertama. Pada paket tanpa negosiasi, selisih hanya pembulatan (di bawah Rp1.000). Dampak ke I2 (kontrak/HPS >= 0,99): tidak ada paket yang berpindah kategori. Pengecekan tab Pemenang kode 9813104 tidak lagi diperlukan untuk pembuktian, tetapi belum dilakukan.

### Audit 20 paket acak kedua (`random_state=7`, di luar sampel pertama)
Dicek 15 Des 2026 lewat tangkapan layar tab Pengumuman, Pemenang, dan Pemenang Berkontrak di LPSE.

| No | Kode | Pemda | Paket | Pemenang | Kontrak (Rp) | HPS (Rp) | Hasil |
|---|---|---|---|---|---|---|---|
| 1 | 7823060 | Pemda Kabupaten Banyumas | Pembangunan Pustu Banyumas | CV. PANDU KARYA UTAMA | 499.999.323 | 600.021.650 | Pemda, nama paket, HPS, pemenang cocok. Kontrak cocok (LPSE 499.999.322,74; data dibulatkan) |
| 2 | 7353257 | Pemda Kabupaten Blora | Belanja Bahan-Bahan Bangunan dan Konstruksi | CV. ADHI KARYA MANDIRI | 399.104.829 | 421.091.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak cocok (LPSE 399.104.829) |
| 3 | 14271286 | Pemda Kabupaten Cilacap | Peningkatan Jalan Cikedondong - Kedungwadas (Bantarsari) | CV.PIRAMIDA PERKASA | 690.663.652 | 773.873.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak beda Rp652 (LPSE 690.663.000; Pemenang 690.663.651,66): pembulatan |
| 4 | 14416286 | Pemda Kabupaten Cilacap | Peningkatan Jalan Jl. Mangga 1 (Patimuan) | CV. SUKSES ABADI | 471.029.899 | 488.634.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak **TIDAK COCOK**: LPSE 470.447.000; data 471.029.899 (+582.899). Data = Harga Terkoreksi, LPSE = Harga Negosiasi |
| 5 | 10166211 | Pemda Kabupaten Grobogan | REVITALISASI SDN 2 NGROTO KEC. GUBUG (DAU MANDATORY TAHUN 2023) | CV. KARYA LESTARI | 745.455.023 | 756.754.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak beda Rp23 (LPSE 745.455.000; Pemenang 745.455.022,64): pembulatan |
| 6 | 5266051 | Pemda Kabupaten Klaten | Rekonstruksi Jalan Kaliwuluh - Deles | cv.technicsi | 9.242.000.000 | 9.477.620.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak cocok (LPSE 9.242.000.000) |
| 7 | 7949094 | Pemda Kabupaten Kudus | Peningkatan SPAM Jaringan Perpipaan Desa Menawan Kecamatan Gebog | INTI DAYA PERSADA | 540.098.213 | 550.812.000 | Pemda, nama paket, HPS, pemenang cocok. Tab Pemenang cocok (terkoreksi 540.098.213,07). Tab Pemenang Berkontrak **kosong** di LPSE, kontrak tidak bisa diverifikasi |
| 8 | 7976094 | Pemda Kabupaten Kudus | Belanja Modal Bangunan Gedung Tempat Ibadah- Pembangunan Tempat Ibadah-Gedung Tidak Sederhana | CV.DIAFRAGMA EL NUSA | 1.994.371.293 | 2.033.185.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak cocok (LPSE 1.994.371.293,13; data dibulatkan) |
| 9 | 8410202 | Pemda Kabupaten Pekalongan | Pembangunan Toilet, Rehabilitasi Ruang Kelas dan Rehabilitasi Ruang Guru/Kepala Sekolah/TU SD NEGERI 01 KAJEN | cv. agung mandiri | 518.061.000 | 521.738.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak cocok (LPSE 518.061.000) |
| 10 | 5663146 | Pemda Kabupaten Purworejo | Rehabilitasi Ruang Kelas SDN 1 Tlogorejoguwo Kecamatan Kaligesing | CV. WIDYA PUTRA | 473.292.492 | 475.144.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak **TIDAK COCOK**: LPSE 473.236.900; data 473.292.492 (+55.592). Data = Harga Terkoreksi, LPSE = Harga Negosiasi |
| 11 | 6366375 | Pemda Kabupaten Rembang | Rehabilitasi ruang kelas dengan tingkat kerusakan minimal sedang beserta perabotnya SD Negeri 1 Kedungasem Kec. Sumber (DAK) | IDEA CAHAYA MUDA | 379.640.431 | 394.738.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak beda Rp431 (LPSE 379.640.000; Pemenang 379.640.430,89): pembulatan |
| 12 | 6414032 | Pemda Kabupaten Semarang | Rehabilitasi Ruang Kelas SDN Candirejo 03 Pringapus (APBD) | CV. PUTRA DARMAWAN | 479.881.375 | 497.142.673 | Pemda, nama paket, HPS, pemenang cocok. Kontrak beda Rp375 (LPSE 479.881.000; Pemenang 479.881.374,70): pembulatan |
| 13 | 6929160 | Pemda Kabupaten Sukoharjo | Rehabilitasi Ruang Kelas Rusak Sedang Beserta Perabotnya SMP Negeri 1 Baki (DAK) | CV. SHINTA | 282.220.000 | 357.149.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak cocok (LPSE 282.220.000) |
| 14 | 3623287 | Pemda Kabupaten Tegal | Pembangunan Ruang Kelas SMP Negeri 3 Warureja (DAU Terikat) | CV. LUMINTIR JAYA | 543.724.720 | 679.655.900 | Pemda, nama paket, HPS, pemenang cocok. Kontrak beda Rp20 (LPSE 543.724.700; Pemenang 543.724.720): pembulatan |
| 15 | 4810138 | Pemda Kabupaten Temanggung | PEMBANGUNAN RUANG LABORATORIUM KOMPUTER SD NEGERI CARUBAN | Lumintuning Dhamar | 213.636.556 | 239.300.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak cocok (LPSE 213.636.556) |
| 16 | 4746314 | Pemda Kabupaten Wonogiri | Belanja Modal Bangunan Pembuang Pengaman Sungai Peningkatan Saluran Drainase Kali Krawang, Kelurahan Giriwono Kecamatan Wonogiri (Bantuan Keuangan Provinsi Jawa Tengah - Bantuan Sarana Prasarana) | CV. NORMA KARYA UTAMA | 1.855.734.000 | 2.474.400.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak cocok (LPSE 1.855.734.000) |
| 17 | 4729091 | Pemda Kota Pekalongan | Penataan Pedestrian Jalan HOS Cokroaminoto (sekitar saluran larangan) | RAHAYU SAMUDRA | 454.707.556 | 459.882.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak beda Rp556 (LPSE 454.707.000; Pemenang 454.707.556,26): pembulatan |
| 18 | 4168088 | Pemda Kota Salatiga | Jasa Konsultansi Masterplan Sistem Jaringan Jalan Kota Salatiga | CV. ANINDYA KARYA KONSULTAN | 201.825.000 | 220.582.000 | Pemda, nama paket, HPS, pemenang cocok. Kontrak **TIDAK COCOK**: LPSE 194.999.000; data 201.825.000 (+6.826.000, 3,5%). Data = Harga Terkoreksi, LPSE = Harga Negosiasi |
| 19 | 9585104 | Pemda Kota Surakarta | Konsultan Pendataan Rumah di Kota Surakarta | CV.Mentari Abadi | 562.409.250 | 589.897.290 | Pemda, nama paket, HPS, pemenang cocok. Kontrak **TIDAK COCOK**: LPSE 559.312.350; data 562.409.250 (+3.096.900). Data = Harga Terkoreksi, LPSE = Harga Negosiasi |
| 20 | 9710104 | Pemda Kota Surakarta | Pembangunan Lanjutan Gedung Pertemuan Kelurahan Banyuanyar | CV WAHYU MULIA | 562.534.546 | 703.166.345 | Pemda, nama paket, HPS, pemenang cocok. Kontrak beda Rp546 (LPSE 562.534.000; Pemenang 562.534.545,86): pembulatan |

Ringkasan audit kedua: pemda 20/20, nama paket 20/20, HPS 20/20, pemenang 20/20 cocok. Nilai kontrak: 8 cocok (dalam pembulatan), 7 selisih di bawah Rp1.000 (pembulatan), 4 selisih lebih besar (0,01% sampai 3,5%), 1 tidak dapat diverifikasi (no. 7, tab Pemenang Berkontrak kosong).

## 7. Kalibrasi `lo`/`hi` (T-13)
- Sebaran awal (ambang PRD §9): Rendah 30, Sedang 4, Tinggi 1, tanpa skor 1 (Kabupaten Kebumen, sampel kurang).
- Perubahan `lo`/`hi` di `config/indikator.yaml`: belum ada. Perubahan lain (13 Des 2026): `peserta_tunggal` diberi `aktif: false` dan ambang `rasio_dekat: 0.99` pindah dari kode ke config. Sebaran sudah sesuai target PRD (mayoritas Rendah). **Disetujui PM** (review PR #22, 15 Des 2026), termasuk I3 nonaktif.
- "Hubungan dominan" pada graf: porsi vendor >= `konsentrasi.lo` (0,25) pada pemda dengan >= `n_min` paket. PRD tidak menetapkan angkanya; **disetujui PM** (review PR #22, 15 Des 2026).

## 8. Perluasan tahun 2019–2023 (permintaan PM untuk tren)

Data 2019–2023 sudah diproses: 36 pemda, 22.762 paket, total nilai Rp33.918.372.630.652. Dibuang 191 tender (180 HPS di atas pagu RUP, 11 tanggal mulai janggal).

- Alasan rentang: berkas 2024 hanya 2.629 baris dan 2025 hanya 1 baris (§1), jadi tidak cukup untuk tren.
- Aturan pipeline: tahun tender = tahun berkas; `ocid` yang sama di dua berkas hanya dipakai sekali; nama vendor disatukan lintas tahun (155 nama digabung, 184 nama mirip tidak digabung); pagu RUP hanya dibandingkan bila rencananya ada di berkas tahun yang sama.
- **Tahun fokus 2023 (keputusan PM, review PR #27, Opsi B).** `indikator`, `skor`, `tingkat`, dan penanda `dominan` pada graf dihitung hanya dari tahun fokus 2023 (`TAHUN_FOKUS` di `export.py`): satu-satunya tahun dengan pagu RUP lengkap dan sudah diaudit ke LPSE. Jadi `indikator[*].n` mengikuti paket 2023 (mis. Kab. Demak n = 11, Kab. Kebumen n = 3 yang berstatus `sampel_kurang`).
- Ringkasan lain mencakup 2019–2023: `n_paket`, `total_nilai`, `per_tahun`, `top_vendor`, `paket_terbesar`, `vendor/*.json`, serta node dan edge graf (`value`, `count`, `tahun`). `per_tahun` hanya berisi `tahun`, `n`, `nilai`; indikator per tahun tidak ditambahkan (menghindari `contract-change`).
- Vendor yang dominan pada 2023 (porsi >= `konsentrasi.lo` dari nilai tender 2023, pemda dengan >= `n_min` paket 2023) selalu dimasukkan ke graf, walau tidak termasuk 5 besar atau 10 paket terbesar lintas tahun.
- Alasan tidak memakai gabungan 5 tahun: porsi vendor terbesar (I1) seluruh 36 pemda turun ke 0,0309–0,1549, semuanya di bawah `konsentrasi.lo` = 0,25. Akibatnya 36/36 pemda berskor I1 0,0, 29/36 berskor akhir 0, tidak ada pemda berstatus tinggi, dan 0 dari 952 relasi di graf berstatus dominan.
- `gabung_tahun` (`ingest.py`): berkas dibaca berurutan 2019 → 2023. Bila `ocid` yang sama ada di dua berkas, yang dipertahankan adalah berkas yang dibaca lebih dulu (tahun lebih awal). Irisan 2023 sudah diverifikasi utuh (3.154 paket, Rp4.685.945.684.584), jadi urutan `TAHUN_DATA` tidak dibalik dan angka tabel di bawah serta audit 2019–2022 tetap konsisten.
- Angka di §1–§7 dan lampiran adalah hasil untuk 2023 saja, kecuali disebut lain.

| Tahun | Baris `main.csv` | Tender Jateng sebelum dibersihkan | Pemda | Pagu RUP | Tender dibuang | Paket dipakai |
|---|---|---|---|---|---|---|
| 2019 | 115.354 | 6.656 | 36/36 | tidak ada | 2 | 6.654 |
| 2020 | 84.673 | 3.312 | 35/36 (tanpa Kab. Kebumen) | ada, 10,5% baris | 2 | 3.310 |
| 2021 | 175.170 | 5.193 | 36/36 | ada, 45,0% baris | 76 | 5.117 |
| 2022 | 156.377 | 4.619 | 36/36 | ada, 45,1% baris | 92 | 4.527 |
| 2023 | 133.846 | 3.173 | 36/36 | ada | 19 | 3.154 |

- Cek HPS vs pagu tidak berjalan pada 2019 dan kemungkinan terbatas pada 2020, sehingga pembersihan antartahun tidak setara.
- Perbedaan jumlah paket antartahun belum tentu perubahan nyata; kelengkapan sumber per tahun belum dibuktikan.
- Sebaran tingkat (tahun fokus 2023): 30 Rendah, 4 Sedang (Kab. Banjarnegara 58, Kab. Pekalongan 49, Kota Tegal 40, Kab. Purworejo 35), 1 Tinggi (Kab. Demak 73), 1 tanpa skor (Kab. Kebumen, `sampel_kurang`), dengan 13 relasi dominan di graf. Sama dengan sebaran kalibrasi §7. Sebagai pembanding, skor gabungan 5 tahun: 35 Rendah, 1 Sedang, 0 Tinggi.

### Audit sampel 12 paket 2019–2022 (`random_state=42`, 3 per tahun)
Dicek 16 Des 2026 lewat tab Pengumuman, Pemenang, dan Pemenang Berkontrak di LPSE.

| No | Tahun | Kode | Pemda | Kontrak di data (Rp) | Kontrak di LPSE (Rp) | Hasil kontrak |
|---|---|---|---|---|---|---|
| 1 | 2019 | 4498094 | Kab. Kudus | 1.623.834.460 | kosong | Tidak dapat diverifikasi |
| 2 | 2019 | 14387042 | Prov. Jawa Tengah | 239.626.400 | kosong | Tidak dapat diverifikasi |
| 3 | 2019 | 2571051 | Kab. Klaten | 434.588.000 | kosong | Tidak dapat diverifikasi |
| 4 | 2020 | 17654042 | Prov. Jawa Tengah | 1.090.914.000 | kosong | Tidak dapat diverifikasi |
| 5 | 2020 | 2426280 | Kab. Boyolali | 419.540.000 | kosong | Tidak dapat diverifikasi |
| 6 | 2020 | 3346060 | Kab. Banyumas | 486.386.249 | 486.386.000 | Pembulatan (+249) |
| 7 | 2021 | 22706042 | Prov. Jawa Tengah | 4.990.495.350 | 4.620.243.000 | **Tidak cocok** (+370.252.350); LPSE = hasil Reverse Auction |
| 8 | 2021 | 8329423 | Kab. Demak | 997.711.336 | 997.500.000 | **Tidak cocok** (+211.336); LPSE = Harga Negosiasi |
| 9 | 2021 | 8277423 | Kab. Demak | 998.942.114 | 998.733.000 | **Tidak cocok** (+209.114); LPSE = Harga Negosiasi |
| 10 | 2022 | 5560146 | Kab. Purworejo | 254.783.813 | 254.338.000 | **Tidak cocok** (+445.813); penyebab tidak tertera |
| 11 | 2022 | 4556314 | Kab. Wonogiri | 800.000.312 | 800.000.000 | Pembulatan (+312) |
| 12 | 2022 | 3290287 | Kab. Tegal | 1.128.009.698 | 1.128.009.698 | Cocok |

Ringkasan:
- Pemda, nama paket, HPS, dan pemenang (tab Pemenang): 12 dari 12 cocok.
- Nilai kontrak: 7 dapat diverifikasi (3 cocok atau pembulatan, 4 tidak cocok), 5 tidak dapat diverifikasi karena tab Pemenang Berkontrak kosong.
- Seluruh nilai kontrak di data sama dengan Harga Terkoreksi di tab Pemenang (setelah pembulatan).
- Selisih terbesar 7,4% dari nilai data (no. 7), lebih besar dari temuan 2023 (3,5%). Reverse Auction adalah sumber selisih yang belum tercatat pada audit 2023.
- HPS tiga paket 2019 tidak melebihi pagu di LPSE.
- Pada paket yang dapat diverifikasi, tidak ada yang berpindah kategori I2 (kontrak/HPS >= 0,99).
- No. 1: tab Pemenang juga menampilkan nilai Reverse Auction Rp1.622.046.960 (di bawah nilai data Rp1.623.834.460), padahal Pengumuman menyebut tender tanpa Reverse Auction. Harga kontrak final tidak tersedia.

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