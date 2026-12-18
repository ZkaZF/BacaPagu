"use client";

import Link from "next/link";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ reset }: ErrorPageProps) {
  return (
    <main className="mx-auto flex max-w-[1200px] flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
      <div className="max-w-lg space-y-5 rounded-[28px] bg-mint-frost p-8 text-obsidian-shell shadow-[var(--shadow-md)] sm:p-12 lg:rounded-[60px]">
        <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-graphite-fill">
          TERJADI GANGGUAN TAMPILAN
        </p>
        <h1 className="font-display text-[28px] font-extrabold leading-[1.12] tracking-[-0.03em] text-obsidian-shell sm:text-[36px]">
          Halaman tidak dapat dimuat saat ini
        </h1>
        <p className="text-[14.5px] font-medium leading-[1.6] text-graphite-fill">
          Terjadi kendala saat menyiapkan tampilan data. Coba muat ulang halaman
          atau kembali ke beranda.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[56px] bg-neon-pulse px-7 py-3 text-[14px] font-bold text-obsidian-shell transition-opacity hover:opacity-90"
          >
            Coba lagi
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[56px] bg-obsidian-shell px-6 py-3 text-[14px] font-bold text-pure-white transition-opacity hover:opacity-90"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
