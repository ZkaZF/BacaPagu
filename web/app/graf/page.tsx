import type { Metadata } from "next";
import { Suspense } from "react";
import { BadgeLevel } from "@/components/BadgeLevel";
import { HomeInteractiveSection } from "@/components/HomeInteractiveSection";
import {
  getAgencies,
  getAgencyQuickDetails,
  getGraphData,
  getIndikatorConfig,
  getMeta,
} from "@/lib/data";
import { isSampleDataset } from "@/lib/format";

export const metadata: Metadata = {
  title: "Peta Graf Jaringan",
  description:
    "Eksplorasi peta jaringan interaktif instansi dan penyedia pengadaan pemerintah, lengkap dengan filter, pencarian cepat, dan ringkasan indikator.",
};

const ALUR_LANGKAH = [
  {
    nomor: "01",
    label: "TEMUKAN",
    judul: "Sorot hubungan dominan pada graf",
    deskripsi:
      "Klik persegi berlogo instansi berwarna kuning sinyal atau mint untuk membaca pola pengadaan tanpa mengubah tata letak jaringan.",
  },
  {
    nomor: "02",
    label: "PAHAMI",
    judul: "Cek kemungkinan penjelasan lain",
    deskripsi:
      "Setiap indikator dilengkapi ambang transparan, kemungkinan penjelasan wajar, serta daftar hal yang bisa ditanyakan.",
  },
  {
    nomor: "03",
    label: "TINDAK LANJUT",
    judul: "Susun draf permohonan PPID",
    deskripsi:
      "Buat draf surat permintaan informasi publik berbasis UU No. 14 Tahun 2008 langsung di browser tanpa menyimpan data.",
  },
] as const;

export default function GrafPage() {
  const meta = getMeta();
  const agencies = getAgencies();
  const agencyQuickDetails = getAgencyQuickDetails();
  const graph = getGraphData();
  const indikatorConfig = getIndikatorConfig();
  const isSample = isSampleDataset(meta.versi_data, meta.sumber);

  return (
    <main className="mx-auto max-w-[1200px] space-y-12 px-4 pb-16 pt-3 sm:space-y-14 sm:px-6 sm:pt-4">
      <h1 className="sr-only">
        Peta Graf Jaringan Instansi dan Penyedia Pengadaan
      </h1>

      <Suspense
        fallback={
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-[480px] items-center justify-center rounded-[28px] bg-mint-frost p-8 font-display text-[16px] font-bold text-obsidian-shell lg:rounded-[60px]"
          >
            Memuat konsol eksplorasi jaringan…
          </div>
        }
      >
        <HomeInteractiveSection
          agencies={agencies}
          agencyQuickDetails={agencyQuickDetails}
          graph={graph}
          availableYears={meta.tahun}
          indikatorConfig={indikatorConfig}
          isSample={isSample}
        />
      </Suspense>

      <section className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-[26px] font-extrabold leading-[1.12] tracking-[-0.03em] text-pure-white sm:text-[36px]">
            Dari pola statistik menjadi pertanyaan publik yang terarah
          </h2>
          <p className="text-[15px] font-medium leading-[1.55] text-fog-border">
            Ikuti tiga langkah ini agar pembacaan jaringan tetap proporsional
            dan berfokus pada fakta pengadaan terbuka.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {ALUR_LANGKAH.map((step) => (
            <div
              key={step.nomor}
              className="flex flex-col justify-between gap-4 rounded-[20px] bg-deep-abyss p-6"
            >
              <div className="space-y-3">
                <span className="inline-block text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
                  {step.nomor} · {step.label}
                </span>
                <h3 className="font-display text-[20px] font-bold leading-[1.22] tracking-[-0.02em] text-pure-white">
                  {step.judul}
                </h3>
                <p className="text-[14px] font-medium leading-[1.55] text-fog-border">
                  {step.deskripsi}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-[20px] bg-deep-abyss p-6 sm:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-2">
              <h3 className="font-display text-[22px] font-bold leading-[1.2] tracking-[-0.02em] text-pure-white sm:text-[24px]">
                Skor hanya untuk instansi, penyedia ditampilkan deskriptif
              </h3>
              <p className="text-[14px] font-medium leading-[1.55] text-fog-border">
                Setiap tingkat perhatian selalu memakai kombinasi warna, ikon,
                dan teks agar mudah dibaca semua pengguna.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <BadgeLevel tingkat="rendah" />
              <BadgeLevel tingkat="sedang" />
              <BadgeLevel tingkat="tinggi" />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
