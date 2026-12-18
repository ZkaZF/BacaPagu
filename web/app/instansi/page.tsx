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
    <main className="mx-auto max-w-[1200px] space-y-6 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      <section className="flex flex-col gap-4 border-b border-mist pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
            PERINGKAT INSTANSI{isSample ? " / DATA CONTOH" : ""}
          </p>
          <h1 className="font-display text-[32px] font-normal leading-[1.18] tracking-[-0.02em] text-pure-black sm:text-[42px]">
            Daftar Peringkat Pola Instansi
          </h1>
          <p className="text-[15px] font-normal leading-[1.55] text-graphite">
            Urutkan instansi berdasarkan skor pola, total nilai kontrak, atau
            jumlah paket. Skor hanya diberikan kepada instansi pemerintah untuk
            menandai pola yang perlu dicek, bukan tuduhan. Baca dasar
            perhitungan di{" "}
            <Link
              href="/metodologi"
              className="font-semibold text-pure-black underline decoration-ash underline-offset-4 hover:decoration-pure-black"
            >
              halaman Metodologi
            </Link>
            .
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/bandingkan"
            className="inline-flex min-h-[44px] w-fit items-center justify-center whitespace-nowrap rounded-[2px] border border-mist bg-white px-4 py-2 text-[14px] font-medium text-pure-black transition-colors hover:border-pure-black"
          >
            Bandingkan Instansi
          </Link>
          <Link
            href="/graf"
            className="inline-flex min-h-[44px] w-fit items-center justify-center whitespace-nowrap rounded-[2px] bg-pure-black px-5 py-2 text-[14px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
          >
            Buka Peta Graf
          </Link>
        </div>
      </section>

      <AgencyRankingClient agencies={agencies} isSample={isSample} />
    </main>
  );
}
