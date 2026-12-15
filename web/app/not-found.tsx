import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Halaman Tidak Ditemukan",
};

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-[1200px] flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
      <div className="max-w-lg space-y-5 rounded-[28px] bg-mint-frost p-8 text-obsidian-shell shadow-[var(--shadow-md)] sm:rounded-[48px] sm:p-12">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-graphite-fill">
          HALAMAN TIDAK DITEMUKAN · 404
        </p>
        <h1 className="font-display text-[28px] font-extrabold leading-[1.12] tracking-[-0.03em] text-obsidian-shell sm:text-[36px]">
          Data atau halaman yang Anda cari tidak tersedia
        </h1>
        <p className="text-[14.5px] font-medium leading-[1.6] text-graphite-fill">
          Periksa kembali tautan yang dibuka, atau kembali ke beranda untuk
          menjelajahi daftar instansi dan peta pola pengadaan.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[56px] bg-neon-pulse px-7 py-3.5 text-[14px] font-bold text-obsidian-shell transition-opacity hover:opacity-90"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
