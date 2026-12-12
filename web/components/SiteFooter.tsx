import Link from "next/link";

interface SiteFooterProps {
  sumber: string;
  versiMetodologi: string;
}

export function SiteFooter({ sumber, versiMetodologi }: SiteFooterProps) {
  return (
    <footer className="mt-auto border-t border-graphite-fill bg-deep-abyss px-4 py-8 text-[14px] text-fog-border sm:px-6">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="font-medium text-pure-white">Radar Pola Pengadaan</p>
          <p className="text-[13px] text-fog-border">
            Sumber: {sumber} · Metodologi v{versiMetodologi}
          </p>
        </div>

        <nav
          aria-label="Tautan footer"
          className="flex flex-wrap gap-4 text-[13px]"
        >
          <Link
            href="/"
            className="text-fog-border transition-colors hover:text-pure-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            Beranda
          </Link>
          <Link
            href="/instansi"
            className="text-fog-border transition-colors hover:text-pure-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            Peringkat
          </Link>
          <Link
            href="/metodologi"
            className="text-fog-border transition-colors hover:text-pure-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            Metodologi &amp; Sumber
          </Link>
          <Link
            href="/permohonan"
            className="text-fog-border transition-colors hover:text-pure-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            Draf PPID
          </Link>
        </nav>
      </div>
    </footer>
  );
}
