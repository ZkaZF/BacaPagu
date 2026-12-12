# Catatan Data (Data Lead)

Diisi dari hasil nyata (`audit_kolom.py` dan analisis awal atas berkas CSV di `data-pipeline/raw/`). Bagian bertanda `belum diisi` belum dikerjakan. Angka di bawah adalah hasil hitung pada berkas yang diunduh dan perlu dijalankan ulang bila data diunduh ulang.

## 1. Sumber unduhan (T-04)
- Sumber: Opentender.net, OCDS, lisensi ODbL (https://data.open-contracting.org/en/publication/101)
- Format: CSV per tahun (arsip `.tar.gz`), tahun 2023, 2024, 2025
- Tanggal unduh: **isi sendiri** (tanggal kamu mengunduh berkas)
- Struktur: `main.csv` plus tabel anak (`awards.csv`, `awards_suppliers.csv`, `parties*.csv`, dll.) yang terhubung lewat kolom `main_ocid`.

| Tahun | Baris `main.csv` | Isi |
|---|---|---|
| 2023 | 133.846 | 75.619 baris tender (`complete`) + 58.227 baris perencanaan (`planning`) |
| 2024 | 2.629 | seluruhnya tender (`complete`), bulan Jan–Nov |
| 2025 | 1 | 1 tender |

Setiap tender punya tepat 1 baris `awards.csv`. Pemenang ada di `awards_suppliers.csv`: 2023 = 75.620 baris (1 award punya 2 pemenang); 2024 = 2.643 baris untuk 2.629 award (14 award punya lebih dari 1 pemenang). Cara menghitung award dengan lebih dari 1 pemenang untuk I1 harus diputuskan di T-06.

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
1. **I3 (peserta tunggal) tidak bisa dihitung.** Tidak ada kolom jumlah peserta/penawar di berkas 2023–2025. Sesuai PRD §9, I3 berstatus `data_tidak_tersedia`. Skor instansi hanya dari I1 dan I2.
2. **HPS tidak diberi nama eksplisit.** Kandidatnya `tender_minValue_amount`. Pada 75.619 pasangan tender–award, rasio nilai kontrak / `tender_minValue_amount`: persentil 1% = 0,73, median = 0,979, persentil 99% = 1,0; tidak ada yang di atas 1,0; 30,3% bernilai >= 0,99. Pola ini konsisten dengan batas atas harga, tetapi **belum dikonfirmasi** sebagai HPS. Konfirmasi ke dokumentasi Opentender/ICW sebelum I2 dipakai. Pagu RUP (`planning_budget_amount_amount`) ada di baris perencanaan; tautannya ke tender lewat `relatedProcesses.csv` (64.215 baris) belum diuji.
3. **Tidak ada kolom wilayah.** `buyer_name` berbentuk "Pemerintah Daerah Kabupaten/Kota/Provinsi X" (582 buyer unik pada tender 2023, nasional). Jawa Tengah hanya bisa diturunkan dari teks nama (pencocokan teks, belum diverifikasi): 36 pemerintah daerah cocok (29 kabupaten + 6 kota + Provinsi Jawa Tengah) ditambah 1 salah cocok yang dikecualikan: `PD BKK Kesugihan Kabupaten Cilacap` (perusahaan daerah, hanya 6 baris di `main.csv`; dikonfirmasi lewat `cut`/`uniq`). Sekitar 3.173–3.179 tender, total nilai kontrak sekitar Rp 4,72 triliun (angka ini masih menyertakan baris BKK, jadi sedikit lebih besar dari angka bersih). Dari 37 buyer yang cocok, 35 punya >= 8 paket.
4. **Tahun 2024–2025 kosong untuk Jawa Tengah.** Pencocokan yang sama menghasilkan 0 tender Jawa Tengah di 2024 dan 2025 (2024 nasional hanya 2.629 tender dibanding 75.619 di 2023). Cakupan yang nyata adalah 2023.
5. **Unit "instansi" = pemerintah daerah**, bukan dinas (`buyer_name` hanya menyebut Pemda). PRD memberi contoh "Dinas ...".
6. `buyer_name` kosong pada 2.169 tender 2023 (2,9%) dan 46 tender 2024; baris ini tidak bisa dikaitkan ke instansi.

## 4. Keputusan cakupan (G0)
Status: **menunggu keputusan PM.** Pertanyaan dan usulan Data Lead (usulan, bukan keputusan):

| # | Pertanyaan | Usulan Data Lead |
|---|---|---|
| a | Cakupan tahun | Jawa Tengah **2023 saja** (`tahun: [2023]` di `meta.json`), karena 2024–2025 tidak punya data Jawa Tengah |
| b | I3 (peserta tunggal) tidak ada datanya | Tandai `data_tidak_tersedia`; skor dari I1 dan I2. Alternatif: scraping LPSE (tingkat 4, lambat dan rapuh) atau pivot |
| c | HPS | Pakai `tender_minValue_amount` hanya setelah dikonfirmasi ke sumber data |
| d | Unit "instansi" | Pemerintah daerah (Pemda), bukan dinas; teks contoh "Dinas ..." perlu disesuaikan |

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