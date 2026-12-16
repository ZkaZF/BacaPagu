# Style Guide — Radar Pola Pengadaan

> **Obsidian Engineering Console** (diadaptasi dari *Sauce Labs — Style Reference*) — kanvas gelap obsidian (`#132322`) dengan tipografi putih presisi dan satu aksen hijau elektrik (`#3ddc91`) yang dijatah khusus untuk sinyal interaktif.

Acuan visual utama: [`mockupBacaPagu.pen`](../mockupBacaPagu.pen) · Aturan produk & aksesibilitas: [`PRD.md §13`](PRD.md#13-uxui).

---

## 1. Filosofi & Ritme Gelap/Terang

Sistem ini menciptakan ritme melalui **kontras luminans**, bukan lewat ornamen, gradien, atau bayangan berat:
- **Pita struktural gelap (`#132322` Obsidian Shell):** menampung banner, navigasi, hero, blok statistik, alur 3 langkah, analitik bawah, dan footer.
- **Kartu konten terang (`#edf7f5` Mint Frost, radius `60px`):** mengapung di atas kanvas gelap untuk membedah fitur inti (konsol graf interaktif, daftar kartu indikator, tabel peringkat, form draf PPID, detail vendor).
- **Panel dalam (`#0e1a19` Deep Abyss / `#070f0f` Charcoal / `#ffffff` Pure White):** membungkus kanvas graf Cytoscape, input pencarian gelap, panel ringkas instansi, dan pratinjau surat PPID.
- **Aturan ritme wajib:** **jangan pernah** menumpuk kartu terang langsung bersebelahan dengan kartu terang, atau kartu gelap di atas kartu gelap tanpa selingan kontras.

---

## 2. Tokens — Warna

| Nama | Nilai | Token CSS | Peran di Radar Pola Pengadaan |
|---|---|---|---|
| Obsidian Shell | `#132322` | `--color-obsidian-shell` | Latar halaman utama, navbar, teks utama di atas permukaan terang (`#edf7f5` / `#ffffff`) |
| Pure White | `#ffffff` | `--color-pure-white` | Teks utama di permukaan gelap, kartu indikator dalam, panel detail, tabel peringkat, lembar surat PPID |
| Mint Frost | `#edf7f5` | `--color-mint-frost` | Kartu konten terang utama (`60px` radius) dan kotak sub-bagian (*Apa polanya / Penjelasan lain*) |
| Deep Abyss | `#0e1a19` | `--color-deep-abyss` | Kartu KPI gelap, kartu 3 langkah, frame konsol graf, pratinjau surat PPID, footer |
| Charcoal | `#070f0f` | `--color-charcoal` | Kanvas terdalam untuk stage graf Cytoscape, input pencarian gelap, modal/overlay |
| Fog Border | `#d0d3d3` | `--color-fog-border` | Border tipis & divider di permukaan terang; teks sekunder ber-kontras tinggi di permukaan gelap (`10.80:1`) |
| Stone Border | `#b2b6b4` | `--color-stone-border` | Border medium input, kartu, dan badge tingkat Rendah |
| Slate Text | `#828786` | `--color-slate-text` | Garis sekunder/non-teks. **Jangan** dipakai untuk teks body/caption kecil di atas `#132322` (`4.46:1`) atau `#edf7f5` (`3.34:1`) |
| Graphite Fill | `#424f4f` | `--color-graphite-fill` | Teks sekunder di atas kartu terang `#edf7f5` (`7.81:1`) & `#ffffff` (`8.53:1`), garis edge non-dominan di kanvas gelap |
| Pure Black | `#000000` | `--color-pure-black` | Aset grafis/ikon kontras tinggi |
| Neon Pulse | `#3ddc91` | `--color-neon-pulse` | **Dijatah eksklusif** untuk tombol CTA primer, tab aktif, banner pengumuman atas, sorotan angka statistik hero, dan ring seleksi aktif — **jangan** dipakai untuk dekorasi non-interaktif |
| Mint Whisper | `#97ddbc` | `--color-mint-whisper` | Latar lembut penekanan konten, grafik batang Top Vendor, dan badge tingkat perhatian **Sedang** — **jangan** dipromosikan menjadi CTA primer |
| Signal Yellow | `#ffcd48` | `--color-signal-yellow` | Aksentuasi hangat untuk node/badge tingkat perhatian **Tinggi**, sorotan hubungan dominan pada graf, dan penanda modul |

### Pemetaan Tingkat Perhatian & Aturan Kontras

Penanda tingkat selalu **warna + ikon + teks** (tanpa menambah hue baru di luar 13 token):

| Tingkat | Latar | Border | Teks & Ikon | Ikon (SVG inline) | Node Graf (`#070f0f`) |
|---|---|---|---|---|---|
| **Rendah** | `#424f4f` | — | `#ffffff` | `circle-check` | Persegi `#424f4f`, stroke `#b2b6b4` |
| **Sedang** | `#97ddbc` | — | `#132322` | `info` | Persegi `#97ddbc`, stroke `#3ddc91` saat terpilih |
| **Tinggi** | `#ffcd48` | — | `#132322` | `triangle-alert` | Persegi `#ffcd48` + halo `#ffcd4822` |

> **Catatan Vendor:** Node vendor berbentuk lingkaran (`#ffffff` / `#d0d3d3`) dan halaman `/vendor/[id]` memakai tag netral (`#0e1a19` + border `#b2b6b4`, teks `#d0d3d3`) — **tanpa skor dan tanpa warna tingkat perhatian**.

### Kontras Terverifikasi (WCAG 2.1 AA+ & APCA)
- **Di atas `#132322` / `#0e1a19`:** `#ffffff` (16,26:1), `#d0d3d3` (10,80:1), `#97ddbc` (10,37:1), `#3ddc91` (9,17:1), `#ffcd48` (10,90:1).
- **Di atas `#edf7f5` / `#ffffff`:** `#132322` (14,89:1 / 16,26:1), `#424f4f` (7,81:1 / 8,53:1).
- **Teks di atas tombol/badge:** `#132322` di atas `#3ddc91` (9,17:1), `#132322` di atas `#ffcd48` (10,90:1), `#132322` di atas `#97ddbc` (10,37:1), `#ffffff` di atas `#424f4f` (8,53:1).

---

## 3. Tokens — Tipografi

Semua font di-*self-host* secara lokal dalam format `.woff2` melalui `next/font/local` (tanpa request ke pihak ketiga saat runtime).

| Peran | Font (`--font-*`) | Berkas Lokal OFL | Bobot | Tracking / Line Height | Pemakaian |
|---|---|---|---|---|---|
| Body & UI | `--font-sans` (`--font-aeonik`) | `Plus Jakarta Sans` (`PlusJakartaSans-latin.woff2`) | `500` (`600–700` untuk tombol/penekanan) | `-0.01em` pada `16px`, LH `1.48–1.50` | Paragraf, tabel, label tombol, nav, input |
| Display & Heading | `--font-display` (`--font-aeonikfono`) | `Archivo` (`Archivo-latin.woff2`) | `700` (`h1–h3`), `800` (display/CTA/merek) | `-0.02em` s.d. `-0.028em` | Display, judul section, angka statistik, merek |
| Mono | `--font-mono` | `IBM Plex Mono` (`IBMPlexMono-600-latin.woff2`) | `600` | tabular | Kode indikator, ID entitas, metrik teknis |

> **Catatan bobot:** body memakai `500` dan judul/display memakai `700–800` untuk kontras yang jelas pada latar gelap `#132322`.

### Skala Ukuran
- `--text-body-sm`: `14px` / `1.45`
- `--text-body`: `16px` / `1.5` (tracking `-0.01em`)
- `--text-body-lg`: `18px` / `1.45`
- `--text-subheading`: `24px` / `1.3` (tracking `-0.02em`)
- `--text-heading-sm`: `32px` / `1.18`
- `--text-heading`: `40px` / `1.14`
- `--text-heading-lg`: `48px` / `1.08`
- `--text-display`: `64px` / `1.04`

---

## 4. Spasi, Radius, Bayangan & Layout

- **Base unit:** `8px` (`--spacing-8` s.d. `--spacing-96`)
- **Kontainer:** `max-width: 1200px`, `--section-gap: 80px`, `--card-padding: 24px` (`48px` untuk kartu konten besar), `--element-gap: 24px`
- **Border Radius:**
  - Tombol & Tab: **`56px`** (pil penuh — wajib)
  - Kartu konten besar (`#edf7f5`): **`60px`** (di mobile `360px`: `28px`)
  - Kartu bersarang & panel konsol: **`20px`**
  - Elemen kecil, kotak disclaimer, input: **`10px`**
- **Bayangan:** `--shadow-md: rgba(0, 0, 0, 0.04) 1px 0px 9px 2px` (maksimal — dilarang memakai drop shadow lebih gelap atau lebih tebal).

---

## 5. Komponen Utama

1. **Announcement Banner (`#3ddc91`):** Strip penuh di paling atas halaman (`padding: 10px 24px`, teks `#132322` `13–14px`), menampilkan tanggal snapshot data Opentender & penegasan *"pola untuk ditanyakan, bukan tuduhan"*.
2. **Navigation Bar (`#132322`):** Tinggi `62px`, border bawah halus. Logo kiri (`RadarPagu`), tautan tengah (`Beranda`, `Peta Graf`, `Peringkat`, `Metodologi`), dan tombol CTA pil `#3ddc91` kanan (`Buat Draf PPID`).
3. **Primary CTA Pill:** Radius `56px`, latar `#3ddc91`, teks `#132322`, padding `14px 28px`, tanpa border.
4. **Ghost CTA Pill:** Radius `56px`, latar transparan, border `1.5px solid #ffffff`, teks `#ffffff`, padding `14px 28px`.
5. **Stat Block:** Angka `#3ddc91` (`48px`, `Archivo` bobot `700–800`), label di bawah `#d0d3d3` (`9px`, uppercase, tracking `0.45px`), tanpa kotak pembungkus.
6. **Light Content Card (`#edf7f5`):** Radius `60px`, padding `48px`, `--shadow-md`. Menampung header section, **Tab Pill Navigation** (`56px`, aktif `#3ddc91` / `#132322`, non-aktif transparan / `#424f4f`), dan panel produk/tabel `#ffffff` atau konsol `#0e1a19`.
7. **Kartu Indikator & Temuan (FR-07):** Kartu `#ffffff` radius `20px` + border `1px solid #d0d3d3` di dalam kartu `#edf7f5`, memuat 3 blok `#edf7f5` radius `10px`: *Apa polanya*, *Kemungkinan penjelasan lain*, dan *Hal yang bisa ditanyakan*.

---

## 6. Do's & Don'ts

### Do
- Jatah `#3ddc91` secara ketat hanya untuk CTA primer, tab aktif, banner atas, sorotan angka statistik, dan ring seleksi aktif.
- Gunakan radius `56px` untuk seluruh tombol/tab pil, `60px` untuk kartu konten besar, dan `20px` untuk kartu bersarang.
- Selalu pasangkan warna tingkat perhatian dengan **ikon + teks**.
- Gunakan `#d0d3d3` atau `#97ddbc` untuk teks sekunder di latar gelap, dan `#424f4f` di latar terang.
- Jaga tampilan tetap utuh dan tanpa scroll horizontal dari `360px` hingga `1920px`.

### Don't
- **Jangan** memakai gradien warna atau bayangan lebih berat dari `--shadow-md`.
- **Jangan** memakai `#3ddc91` pada elemen dekoratif pasif atau badge yang berulang puluhan kali di tabel.
- **Jangan** menaruh dua kartu terang bersebelahan tanpa pita gelap `#132322` di antaranya.
- **Jangan** memakai sudut tombol kotak atau mencampur keluarga font di luar token.
- **Jangan** menambah warna baru di luar 13 token tanpa persetujuan PM.
- **Jangan** memakai kata terlarang (`PRD §13.4` / `hygiene.py`) di teks UI.

---

## 7. Quick Start — CSS & Tailwind v4 (`web/app/globals.css`)

```css
@import "tailwindcss";

@theme {
  /* Colors */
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

  /* Typography */
  --font-sans: var(--font-jakarta), ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-display: var(--font-archivo), var(--font-jakarta), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-ibm-plex-mono), ui-monospace, SFMono-Regular, Menlo, monospace;
  --font-aeonik: var(--font-jakarta), ui-sans-serif, system-ui, sans-serif;
  --font-aeonikfono: var(--font-archivo), var(--font-jakarta), ui-sans-serif, system-ui, sans-serif;

  /* Type Scale */
  --text-body-sm: 14px;
  --leading-body-sm: 1.45;
  --text-body: 16px;
  --leading-body: 1.5;
  --tracking-body: -0.01em;
  --text-body-lg: 18px;
  --leading-body-lg: 1.45;
  --text-subheading: 24px;
  --leading-subheading: 1.3;
  --tracking-subheading: -0.02em;
  --text-heading-sm: 32px;
  --leading-heading-sm: 1.18;
  --text-heading: 40px;
  --leading-heading: 1.14;
  --text-heading-lg: 48px;
  --leading-heading-lg: 1.08;
  --text-display: 64px;
  --leading-display: 1.1;

  /* Spacing */
  --spacing-8: 8px;
  --spacing-16: 16px;
  --spacing-24: 24px;
  --spacing-32: 32px;
  --spacing-40: 40px;
  --spacing-48: 48px;
  --spacing-56: 56px;
  --spacing-64: 64px;
  --spacing-72: 72px;
  --spacing-80: 80px;
  --spacing-96: 96px;

  /* Border Radius */
  --radius-smallelements: 10px;
  --radius-cards: 20px;
  --radius-buttons: 56px;
  --radius-tabs: 56px;
  --radius-largecards: 60px;

  /* Shadows */
  --shadow-md: rgba(0, 0, 0, 0.04) 1px 0px 9px 2px;
}

:root {
  --page-max-width: 1200px;
  --section-gap: 80px;
  --card-padding: 24px;
  --element-gap: 24px;
}
```
