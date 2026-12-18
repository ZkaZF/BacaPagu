import type { Metadata } from "next";
import Link from "next/link";
import { AgencyRankingClient } from "@/components/AgencyRankingClient";
import { getAgencies, getMeta } from "@/lib/data";
import { isSampleDataset } from "@/lib/format";

export const metadata: Metadata = {
  title: "Peringkat Pola Instansi",
  description:
    "Daftar peringkat pola pengadaan instansi pemerintah yang dapat disaring dan diurutkan menurut skor, nilai kontrak, dan jumlah paket.",
};

export default function InstansiPage() {
  const meta = getMeta();
  const agencies = getAgencies();
  const isSample = isSampleDataset(meta.versi_data, meta.sumber);

  return (
    <main className="mx-auto max-w-[1200px] space-y-5 px-4 pb-14 pt-4 sm:space-y-6 sm:px-6 sm:pt-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
            PERINGKAT INSTANSI{isSample ? " · DATA CONTOH" : ""}
          </p>
          <h1 className="font-display text-[30px] font-extrabold leading-[1.08] tracking-[-0.03em] text-pure-white sm:text-[38px]">
            Daftar Peringkat Pola Instansi
          </h1>
          <p className="text-[14.5px] font-medium leading-[1.52] text-fog-border">
            Urutkan instansi berdasarkan skor pola, total nilai kontrak, atau
            jumlah paket. Skor hanya diberikan kepada instansi pemerintah untuk
            menandai pola yang perlu dicek, bukan tuduhan. Baca dasar
            perhitungan di{" "}
            <Link
              href="/metodologi"
              className="font-bold text-pure-white underline decoration-graphite-fill underline-offset-4 hover:decoration-pure-white"
            >
              halaman Metodologi
            </Link>
            .
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/bandingkan"
            className="inline-flex min-h-[44px] w-fit items-center justify-center whitespace-nowrap rounded-[56px] bg-deep-abyss px-5 py-2.5 text-[13.5px] font-bold text-pure-white transition-colors hover:bg-graphite-fill"
          >
            Bandingkan Instansi
          </Link>
          <Link
            href="/graf"
            className="inline-flex min-h-[44px] w-fit items-center justify-center whitespace-nowrap rounded-[56px] bg-deep-abyss px-5 py-2.5 text-[13.5px] font-bold text-pure-white transition-colors hover:bg-graphite-fill"
          >
            Buka Peta Graf
          </Link>
        </div>
      </section>

      <AgencyRankingClient agencies={agencies} isSample={isSample} />
    </main>
  );
}
