import Link from "next/link";
import { AgencyRankingClient } from "@/components/AgencyRankingClient";
import { getAgencies } from "@/lib/data";

export default function InstansiPage() {
  const agencies = getAgencies();

  return (
    <main className="mx-auto max-w-[1200px] space-y-10 px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <section className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-3">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-mint-whisper">
            PERINGKAT INSTANSI · DATA CONTOH
          </p>
          <h1 className="text-[36px] font-bold leading-[1.12] tracking-[-0.02em] text-pure-white sm:text-[48px]">
            Daftar Peringkat Pola Instansi
          </h1>
          <p className="text-justify text-[16px] leading-[1.65] text-fog-border">
            Urutkan instansi berdasarkan skor pola, total nilai kontrak, atau
            jumlah paket. Skor hanya diberikan kepada instansi pemerintah untuk
            membantu memprioritaskan hal yang perlu ditanyakan.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex w-fit items-center justify-center rounded-[56px] border-[1.5px] border-pure-white px-6 py-3 text-[14px] font-medium text-pure-white transition-colors hover:bg-deep-abyss"
        >
          ← Lihat Beranda &amp; Graf
        </Link>
      </section>

      <AgencyRankingClient agencies={agencies} />
    </main>
  );
}
