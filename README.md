# Radar Pola Pengadaan

Peta pola pengadaan pemerintah yang bisa dibaca warga. Bukan tuduhan, melainkan bahan untuk bertanya.

- [PRD](docs/PRD.md) · [Style guide](docs/STYLE.md) · [Progres](docs/PROGRESS.md) · [Panduan tim](docs/PANDUAN_TIM.md) · [Panduan kontribusi](CONTRIBUTING.md) · [Aturan AI](AGENTS.md)

## Scaffold web (sekali, T-05)
```bash
npx create-next-app@latest web --ts --tailwind --eslint --app
```
Lalu di `web/`: tambah script `"typecheck": "next typegen && tsc --noEmit"`, set `output: 'export'` dan `images: { unoptimized: true }`, bersihkan halaman bawaan, dan commit `package-lock.json`.

## Sumber data
Opentender.net (ICW/LKPP), format OCDS, lisensi ODbL.

## Deployment & infrastruktur
Aplikasi di-deploy ke **VPS Ubuntu 24.04 pribadi milik PM / pemilik proyek** (lihat [PRD §15](docs/PRD.md#15-deploy-dan-operasi-vps-pribadi-ubuntu-2404)). Baseline saat ini memakai *static export* (`web/out`) + JSON pra-komputasi, dan karena berjalan di VPS sendiri, penambahan **database** / layanan backend tetap dimungkinkan bila dibutuhkan pada pengembangan lanjutan.
