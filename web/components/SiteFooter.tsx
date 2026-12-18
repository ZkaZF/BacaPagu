import Link from "next/link";

interface SiteFooterProps {
  sumber: string;
  versiMetodologi: string;
}

export function SiteFooter({ sumber, versiMetodologi }: SiteFooterProps) {
  return (
    <footer className="mt-auto border-t border-graphite bg-obsidian px-4 py-12 text-[14px] text-mist sm:px-6 print:hidden">
      <div className="mx-auto grid max-w-[1200px] gap-8 sm:grid-cols-2 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-5">
          <p className="font-sans text-[18px] font-bold tracking-[-0.02em] text-white">
            radarpagu
          </p>
          <p className="font-display text-[20px] font-normal leading-[1.3] text-white">
            Radar Pola Pengadaan Publik
          </p>
          <p className="max-w-md text-[14px] font-normal leading-[1.55] text-mist">
            Menyajikan pola statistik pengadaan pemerintah secara terbuka
            sebagai bahan pertanyaan warga yang terukur, bukan tuduhan.
          </p>
          <p className="pt-1 text-[13px] font-medium text-mist">
            Sumber: {sumber} | Metodologi v{versiMetodologi}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6 sm:col-span-1 lg:col-span-7">
          <div className="space-y-2">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-white">
              Eksplorasi Data
            </p>
            <nav aria-label="Tautan eksplorasi data" className="flex flex-col">
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center text-[14px] text-mist transition-colors hover:text-white hover:underline"
              >
                Beranda
              </Link>
              <Link
                href="/graf"
                className="inline-flex min-h-[44px] items-center text-[14px] text-mist transition-colors hover:text-white hover:underline"
              >
                Peta Graf Jaringan
              </Link>
              <Link
                href="/instansi"
                className="inline-flex min-h-[44px] items-center text-[14px] text-mist transition-colors hover:text-white hover:underline"
              >
                Peringkat Instansi
              </Link>
              <Link
                href="/bandingkan"
                className="inline-flex min-h-[44px] items-center text-[14px] text-mist transition-colors hover:text-white hover:underline"
              >
                Bandingkan Instansi
              </Link>
              <Link
                href="/vendor"
                className="inline-flex min-h-[44px] items-center text-[14px] text-mist transition-colors hover:text-white hover:underline"
              >
                Daftar Penyedia
              </Link>
            </nav>
          </div>

          <div className="space-y-2">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-white">
              Riset &amp; Tindak Lanjut
            </p>
            <nav aria-label="Tautan riset dan tindak lanjut" className="flex flex-col">
              <Link
                href="/metodologi"
                className="inline-flex min-h-[44px] items-center text-[14px] text-mist transition-colors hover:text-white hover:underline"
              >
                Metodologi &amp; Sumber
              </Link>
              <Link
                href="/metodologi#simulasi-peneliti"
                className="inline-flex min-h-[44px] items-center text-[14px] text-mist transition-colors hover:text-white hover:underline"
              >
                Simulasi Peneliti
              </Link>
              <Link
                href="/metodologi#glosarium"
                className="inline-flex min-h-[44px] items-center text-[14px] text-mist transition-colors hover:text-white hover:underline"
              >
                Glosarium Istilah
              </Link>
              <Link
                href="/permohonan"
                className="inline-flex min-h-[44px] items-center text-[14px] text-mist transition-colors hover:text-white hover:underline"
              >
                Generator Draf PPID
              </Link>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
