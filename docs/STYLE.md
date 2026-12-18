# Style Guide — Radar Pola Pengadaan

> **Glassnode × Steep Editorial Research Console** — kanvas monokrom abu-abu dingin (`#edeff2` Cloud) dan kartu putih berbingkai tipis (`#ffffff` + `#dedfe1`), berseling pita pernyataan gelap (`#1a1a1a` Obsidian), sudut presisi **`2px`**, satu aksen lembut `Glacier Tint` (`#e2e7fc`) / garis data `#4a6cf7`, serta tipografi **Steep** (`Source Serif 4` bobot `400` untuk judul utama H1/H2 + `Inter` untuk antarmuka dan data tabular).

Aturan produk & aksesibilitas: [`PRD.md §13`](PRD.md#13-uxui).

---

## 1. Filosofi & Ritme Gelap/Terang

Sistem ini mengekspresikan otoritas riset kelembagaan melalui **kepadatan informasi, ketegasan garis tipis 1 px, dan tipografi editorial**, bukan lewat tombol pil berwarna cerah atau gradien:
- **Pita kanvas terang (`#edeff2` Cloud / `#f7f8fa` Paper):** kanvas halaman default, header navigasi putih (`#ffffff` + border `#dedfe1`), hero, panel konsol graf, daftar peringkat, detail indikator, dan formulir PPID.
- **Kartu & panel putih (`#ffffff` White, radius `2px`, border `1px solid #dedfe1`):** kartu peringkat, kartu indikator temuan, input formulir, popover glosarium, serta Hero Chart Widget (satu-satunya kartu berbayangan `--shadow-sm-2`).
- **Pita & panel pernyataan gelap (`#1a1a1a` Obsidian):** announcement bar atas, pita statistik utama, panel telemetri instansi & vendor, kanvas graf Cytoscape, blok glosarium & sumber data, pratinjau surat PPID, dan footer.
- **Aksen tunggal (`#e2e7fc` Glacier Tint & `#4a6cf7` Signal Blue):** dipakai hemat sebagai latar sorotan kata di judul utama, area fill grafik hero, status perhatian *Sedang*, penanda tab navigasi aktif, dan vektor relasi dominan di graf.

---

## 2. Tokens — Warna

| Nama | Nilai | Token CSS | Peran di Radar Pola Pengadaan |
|---|---|---|---|
| Pure Black | `#000000` | `--color-pure-black` | Isi tombol CTA primer (`#ffffff` teks), garis fokus pada permukaan terang, teks judul utama |
| Obsidian | `#1a1a1a` | `--color-obsidian` | Pita gelap penuh, announcement bar, panel KPI, panggung graf Cytoscape, footer, badge tingkat *Tinggi* |
| Graphite | `#333333` | `--color-graphite` | Teks navigasi, teks sekunder ber-kontras tinggi pada `#edeff2` Cloud, divider halus pada latar gelap |
| Iron | `#5a5a5a` | `--color-iron` | Deskripsi tubuh & keterangan di atas `#ffffff` / `#f7f8fa` (≥ 15 px atau font-medium) |
| Slate | `#666666` | `--color-slate` | Placeholder input di atas putih & teks pelengkap ber-kontras terkendali |
| Steel | `#808080` | `--color-steel` | Garis edge non-dominan pada graf & bilah progres tingkat *Rendah* |
| Fog | `#a0a0a0` | `--color-fog` | Border node non-dominan / stroke ikon di permukaan gelap |
| Ash | `#bfbfbf` | `--color-ash` | Divider sekunder, garis batas tombol ghost pada pita gelap |
| Mist | `#dedfe1` | `--color-mist` | Border hairline `1px` universal antar permukaan terang; teks sekunder ber-kontras tinggi di atas `#1a1a1a` (`APCA Lc -85.9`) |
| Cloud | `#edeff2` | `--color-cloud` | Latar kanvas utama (`body`) |
| Paper | `#f7f8fa` | `--color-paper` | Panel bersarang terang, header tabel, baris kartu bagian dalam |
| White | `#ffffff` | `--color-white` | Permukaan kartu utama, topbar, input, teks utama di pita gelap, Dark Band CTA |
| Glacier Tint | `#e2e7fc` | `--color-glacier-tint` | Latar wash lembut (sorotan judul, tab aktif nav, badge *Sedang*, area fill grafik hero, focus ring di gelap) |
| Badge Slate | `#6f6f6f` | `--color-badge-slate` | Token rujukan badge netral non-teks kecil |
| Signal Blue | `#4a6cf7` | `--color-signal-blue` | Stroke grafik garis hero di atas `#e2e7fc`, border badge *Sedang*, penanda seleksi & relasi dominan di graf |

### Pemetaan Tingkat Perhatian & Aturan Kontras
Penanda tingkat selalu **warna + ikon + teks**:

| Tingkat | Latar | Border | Teks & Ikon | Ikon SVG | Node Graf (`#1a1a1a`) |
|---|---|---|---|---|---|
| **Rendah** | `#f7f8fa` (`Paper`) | `#dedfe1` (`Mist`) | `#333333` (`Graphite`) | `circle-check` | Persegi `#5a5a5a`, stroke `#dedfe1` |
| **Sedang** | `#e2e7fc` (`Glacier`) | `#4a6cf7/45` | `#1a1a1a` (`Obsidian`) | `info` | Persegi `#e2e7fc`, stroke `#4a6cf7` |
| **Tinggi** | `#1a1a1a` (`Obsidian`) | `#000000` (`Pure Black`) | `#ffffff` (`White`) | `triangle-alert` | Persegi `#ffffff`, stroke `#4a6cf7`, halo `#e2e7fc` |

> **Catatan Vendor:** Node vendor berbentuk lingkaran (`#2b2e35` / `#808080`, tanpa skor) dan seluruh tampilan `/vendor` memakai gaya netral murni tanpa warna tingkat perhatian.

### Kontras Terverifikasi (APCA-W3 & WCAG 2.1 AA+)
- **Permukaan terang (`#ffffff` / `#f7f8fa`):** `#000000` (`Lc +106.0`), `#1a1a1a` (`+104.3`), `#333333` (`+98.7`), `#5a5a5a` (`+83.9`), `#666666` (`+78.8` untuk placeholder/teks sedang).
- **Kanvas (`#edeff2`):** `#000000` (`+96.4`), `#1a1a1a` (`+94.6`), `#333333` (`+89.0`).
- **Permukaan gelap (`#1a1a1a`):** `#ffffff` (`-106.5`), `#e2e7fc` (`-91.3`), `#dedfe1` (`-85.9`). Hindari `#a0a0a0` untuk teks body di atas `#1a1a1a` karena APCA di bawah ambang baca teks kecil.

---

## 3. Tokens — Tipografi (Steep Typography)

Seluruh berkas font berlisensi **SIL OFL 1.1** di-*self-host* secara lokal sebagai `.woff2` lewat `next/font/local` (nol request pihak ketiga saat runtime):

| Peran | Font (`--font-*`) | Berkas Lokal OFL | Bobot | Tracking / Line Height | Pemakaian |
|---|---|---|---|---|---|
| Display & Judul Utama | `--font-display` | `Source Serif 4` (`SourceSerif4-latin.woff2` + italic) | **`400` (Reguler)** | `-0.018em` s.d. `-0.025em`, LH `1.16-1.30` | Eksklusif untuk `H1` dan `H2` utama (substitusi *Signifier* bobot 400) |
| Body, UI & Tabel | `--font-sans` | `Inter` (`Inter-latin.woff2`) | `400`, `500`, `700` | normal, `tabular-nums`, LH `1.4-1.55` | Paragraf, nav, tombol, `H3`/`H4`, KPI angka, badge, tabel |
| Mono Teknis | `--font-mono` | `IBM Plex Mono` (`IBMPlexMono-600-latin.woff2`) | `600` | tabular | ID entitas (`ag-0008`), rumus skor, ambang `lo / hi` |

---

## 4. Spasi, Radius, Bayangan & Layout

- **Base unit:** `8px` · **Kontainer maks:** `1200px` · **Section gap:** `80px` · **Card padding:** `16px-20px`.
- **Border Radius:** **`2px`** di semua komponen UI (navigasi, kartu, input, select, tab, tombol, badge, progress bar). Pengecualian geometris khusus node/emblem penyedia yang berbentuk lingkaran (`rounded-full`) guna membedakan entitas penyedia dan persegi instansi.
- **Bayangan:** hanya `--shadow-sm: rgba(0, 0, 0, 0.04) 0px 2px 4px 0px` (tombol primer) dan `--shadow-sm-2: rgba(0, 0, 0, 0.04) 0px 2px 4px 0px, rgba(0, 0, 0, 0.08) 0px 8px 32px 0px` (widget grafik hero & popover).

---

## 5. Do's & Don'ts

### Do
- Gunakan tombol primer hitam solid (`#000000` teks `#ffffff`) dan tombol sekunder ghost outline (`1px solid #dedfe1` / `#000000`), atau kebalikannya (`#ffffff` teks `#000000`) pada pita gelap `#1a1a1a`.
- Kunci seluruh radius komponen kotak ke `2px` dan pisahkan kartu putih dari kanvas `#edeff2`/`#f7f8fa` memakai border `1px solid #dedfe1`.
- Pertahankan bobot **`400`** pada `Source Serif 4` untuk `H1`/`H2`, serta pakai `Inter` dengan `tabular-nums` untuk angka statistik, tabel, dan `H3`.

### Don't
- **Jangan** mengembalikan warna neon (`#3ddc91`, `#ffcd48`), gradien, sudut pil (`56px`), atau radius bulat besar (`20px`/`60px`).
- **Jangan** memakai `Source Serif 4` dalam bobot tebal (`600-800`) atau memakainya pada angka KPI, tombol, atau sel tabel.
- **Jangan** memakai em-dash dekoratif (`—`) atau emoji di teks UI, maupun kata terlarang (`PRD §13.4` / `hygiene.py`).
