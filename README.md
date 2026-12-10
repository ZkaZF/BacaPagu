# Radar Pola Pengadaan

Peta pola pengadaan pemerintah yang bisa dibaca warga. Bukan tuduhan, melainkan bahan untuk bertanya.

- [PRD](docs/PRD.md) · [Progres](docs/PROGRESS.md) · [Panduan kontribusi](CONTRIBUTING.md) · [Aturan AI](AGENTS.md)

## Scaffold web (sekali, T-05)
```bash
npx create-next-app@latest web --ts --tailwind --eslint --app
```
Lalu di `web/`: tambah script `"typecheck": "next typegen && tsc --noEmit"`, set `output: 'export'` dan `images: { unoptimized: true }`, bersihkan halaman bawaan, dan commit `package-lock.json`.

## Sumber data
Opentender.net (ICW/LKPP), format OCDS, lisensi ODbL.
