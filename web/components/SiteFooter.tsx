import Link from "next/link";

interface SiteFooterProps {
  sumber: string;
  versiMetodologi: string;
}

export function SiteFooter({ sumber, versiMetodologi }: SiteFooterProps) {
  return (
    <footer className="mt-auto border-t border-graphite-fill/60 bg-deep-abyss px-4 py-8 text-[14px] text-fog-border sm:px-6 print:hidden">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="font-display text-[16px] font-bold tracking-[-0.02em] text-pure-white">
            BacaPagu
          </p>
          <p className="text-[13px] font-medium text-fog-border">
            Radar Pola Pengadaan · Sumber: {sumber} · Metodologi v
            {versiMetodologi}
          </p>
        </div>

        <nav
          aria-label="Tautan footer"
          className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] font-semibold"
        >
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center text-fog-border transition-colors hover:text-pure-white"
          >
            Beranda
          </Link>
          <Link
            href="/graf"
            className="inline-flex min-h-[44px] items-center text-fog-border transition-colors hover:text-pure-white"
          >
            Peta Graf
          </Link>
          <Link
            href="/instansi"
            className="inline-flex min-h-[44px] items-center text-fog-border transition-colors hover:text-pure-white"
          >
            Peringkat
          </Link>
          <Link
            href="/bandingkan"
            className="inline-flex min-h-[44px] items-center text-fog-border transition-colors hover:text-pure-white"
          >
            Bandingkan
          </Link>
          <Link
            href="/vendor"
            className="inline-flex min-h-[44px] items-center text-fog-border transition-colors hover:text-pure-white"
          >
            Penyedia
          </Link>
          <Link
            href="/metodologi"
            className="inline-flex min-h-[44px] items-center text-fog-border transition-colors hover:text-pure-white"
          >
            Metodologi &amp; Sumber
          </Link>
          <Link
            href="/permohonan"
            className="inline-flex min-h-[44px] items-center text-fog-border transition-colors hover:text-pure-white"
          >
            Draf PPID
          </Link>
        </nav>
      </div>
    </footer>
  );
}
