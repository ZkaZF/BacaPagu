import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  BandingkanClient,
  type IndikatorInfo,
} from "@/components/BandingkanClient";
import { PrintHeader } from "@/components/PrintHeader";
import { ShareActions } from "@/components/ShareActions";
import { getCompareData, getIndikatorConfig, getMeta } from "@/lib/data";
import { formatSumberPublik, isSampleDataset } from "@/lib/format";
import { COMPARE_MAX, COMPARE_MIN } from "@/lib/compare";

export const metadata: Metadata = {
  title: "Bandingkan Instansi",
  description:
    "Bandingkan dua sampai tiga instansi secara berdampingan: skor pola, indikator, dan penyedia teratas, lengkap dengan tautan yang bisa dibagikan.",
};

const INDIKATOR_LABEL: Record<
  IndikatorInfo["key"],
  { kode: string; judul: string }
> = {
  konsentrasi: { kode: "I1", judul: "Konsentrasi Pemenang" },
  rasio_hps: { kode: "I2", judul: "Kontrak Mendekati HPS" },
  peserta_tunggal: { kode: "I3", judul: "Peserta Tunggal" },
  bawah_ambang: { kode: "I4", judul: "Menumpuk di Bawah Ambang" },
};

function BandingkanFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-pulse space-y-4 rounded-[2px] border border-mist bg-white p-6"
    >
      <div className="h-5 w-40 rounded-[2px] bg-cloud" />
      <div className="h-11 w-full rounded-[2px] bg-paper" />
      <div className="h-48 w-full rounded-[2px] bg-paper" />
      <span className="sr-only">Memuat perbandingan instansi…</span>
    </div>
  );
}

export default function BandingkanPage() {
  const meta = getMeta();
  const isSample = isSampleDataset(meta.versi_data, meta.sumber);
  const tahunFokus =
    (meta as typeof meta & { tahun_fokus?: number | null }).tahun_fokus ??
    (meta.tahun.length > 0 ? Math.max(...meta.tahun) : 2023);
  const { agencies, vendorLabels } = getCompareData();
  const config = getIndikatorConfig();

  const indikatorInfo: IndikatorInfo[] = (
    Object.keys(INDIKATOR_LABEL) as IndikatorInfo["key"][]
  ).map((key) => {
    const cfg = config[key];
    return {
      key,
      kode: INDIKATOR_LABEL[key].kode,
      judul: INDIKATOR_LABEL[key].judul,
      aktif: cfg.aktif,
      nMin: cfg.n_min,
      ambang: `${Math.round(cfg.lo * 100)}% - ${Math.round(cfg.hi * 100)}%`,
    };
  });

  return (
    <main className="print-sheet mx-auto max-w-[1200px] space-y-6 px-4 pb-16 pt-5 sm:px-6 sm:pt-7">
      <PrintHeader
        judul="Bandingkan Instansi"
        sumber={formatSumberPublik(meta.sumber)}
        versiData={meta.versi_data}
        versiMetodologi={meta.versi_metodologi}
      />

      <section className="space-y-4 border-b border-mist pb-6">
        <nav aria-label="Breadcrumb" className="no-print print:hidden">
          <ol className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-graphite">
            <li>
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center hover:text-pure-black hover:underline"
              >
                Beranda
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href="/instansi"
                className="inline-flex min-h-[44px] items-center hover:text-pure-black hover:underline"
              >
                Peringkat Instansi
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold text-pure-black">
              Bandingkan
            </li>
          </ol>
        </nav>

        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
              BANDINGKAN INSTANSI{isSample ? " / DATA CONTOH" : ""}
            </p>
            <h1 className="font-display text-[32px] font-normal leading-[1.18] tracking-[-0.02em] text-pure-black sm:text-[42px]">
              Bandingkan {COMPARE_MIN}-{COMPARE_MAX} Instansi
            </h1>
            <p className="text-[15px] font-normal leading-[1.55] text-graphite">
              Pilih {COMPARE_MIN} sampai {COMPARE_MAX} instansi untuk
              membandingkan skor pola, tingkat perhatian (Tinggi, Sedang,
              Rendah), dan penyedia teratas secara berdampingan. Tujuannya
              membantu warga melihat konteks antarinstansi, bukan menuduh atau
              membuat peringkat kesalahan.
            </p>
          </div>
          <ShareActions />
        </div>
      </section>

      <Suspense fallback={<BandingkanFallback />}>
        <BandingkanClient
          agencies={agencies}
          vendorLabels={vendorLabels}
          indikatorInfo={indikatorInfo}
          tahunFokus={tahunFokus}
        />
      </Suspense>
    </main>
  );
}
