import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Halaman Tidak Ditemukan",
};

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-[1200px] flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
      <div className="max-w-lg space-y-5 rounded-[2px] border border-mist bg-white p-8 text-obsidian shadow-[var(--shadow-sm-2)] sm:p-10">
        <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
          HALAMAN TIDAK DITEMUKAN / 404
        </p>
        <h1 className="font-display text-[30px] font-normal leading-[1.2] tracking-[-0.02em] text-pure-black sm:text-[36px]">
          Data atau halaman yang Anda cari tidak tersedia
        </h1>
        <p className="text-[15px] font-normal leading-[1.55] text-iron">
          Periksa kembali tautan yang dibuka, atau kembali ke beranda untuk
          menjelajahi daftar instansi dan peta pola pengadaan.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] bg-pure-black px-6 py-3 text-[15px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
