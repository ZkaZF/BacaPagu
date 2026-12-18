"use client";

import Link from "next/link";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ reset }: ErrorPageProps) {
  return (
    <main className="mx-auto flex max-w-[1200px] flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
      <div className="max-w-lg space-y-5 rounded-[2px] border border-mist bg-white p-8 text-obsidian shadow-[var(--shadow-sm-2)] sm:p-10">
        <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
          TERJADI GANGGUAN TAMPILAN
        </p>
        <h1 className="font-display text-[30px] font-normal leading-[1.2] tracking-[-0.02em] text-pure-black sm:text-[36px]">
          Halaman tidak dapat dimuat saat ini
        </h1>
        <p className="text-[15px] font-normal leading-[1.55] text-iron">
          Terjadi kendala saat menyiapkan tampilan data. Coba muat ulang halaman
          atau kembali ke beranda.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] bg-pure-black px-6 py-3 text-[14px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
          >
            Coba lagi
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] border border-mist bg-white px-6 py-3 text-[14px] font-medium text-pure-black transition-colors hover:border-pure-black"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
