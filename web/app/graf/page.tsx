import type { Metadata } from "next";
import { Suspense } from "react";
import { BadgeLevel } from "@/components/BadgeLevel";
import { GraphConsole } from "@/components/GraphConsole";
import {
  getAgencies,
  getAgencyQuickDetails,
  getGraphData,
  getIndikatorConfig,
  getMeta,
} from "@/lib/data";
import { isSampleDataset } from "@/lib/format";
import { TINGKAT_COPY } from "@/lib/tingkatCopy";
import type { TingkatPerhatian } from "@/lib/types";

export const metadata: Metadata = {
  title: "Peta Graf Jaringan",
  description:
    "Eksplorasi peta jaringan interaktif instansi dan penyedia pengadaan pemerintah, lengkap dengan filter, pencarian cepat, dan ringkasan indikator.",
};

const ALUR_LANGKAH = [
  {
    nomor: "01",
    label: "TEMUKAN",
    judul: "Pilih satu instansi atau lihat seluruh tahun",
    deskripsi:
      "Secara bawaan peta menampilkan 1 instansi beserta penyedianya agar mudah dibaca. Anda tetap bisa beralih ke mode Semua Instansi per tahun. Tingkat perhatian ditandai melalui perbedaan visual, ikon, dan label teks.",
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
  const tahunFokus =
    meta.tahun_fokus ??
    (meta.tahun.length > 0 ? Math.max(...meta.tahun) : 2023);

  return (
    <main className="flex flex-col">
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-8 pt-3 sm:px-6 sm:pt-4">
        <h1 className="sr-only">
          Peta Graf Jaringan Instansi dan Penyedia Pengadaan
        </h1>

        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              className="flex min-h-[480px] items-center justify-center rounded-[2px] border border-mist bg-white p-8 font-sans text-[15px] font-medium text-pure-black"
            >
              Memuat konsol eksplorasi jaringan…
            </div>
          }
        >
          <GraphConsole
            agencies={agencies}
            agencyQuickDetails={agencyQuickDetails}
            graph={graph}
            availableYears={meta.tahun}
            tahunFokus={tahunFokus}
            indikatorConfig={indikatorConfig}
            isSample={isSample}
          />
        </Suspense>
      </div>

      <section className="w-full border-t border-graphite bg-obsidian px-4 py-12 text-white sm:px-6 lg:py-14">
        <div className="mx-auto max-w-[1200px] space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-[28px] font-normal leading-[1.2] tracking-[-0.015em] text-white sm:text-[34px]">
              Dari pola statistik menjadi pertanyaan publik yang terarah
            </h2>
            <p className="text-[15px] font-normal leading-[1.55] text-mist">
              Ikuti tiga langkah ini agar pembacaan jaringan tetap proporsional
              dan berfokus pada fakta pengadaan terbuka.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {ALUR_LANGKAH.map((step) => (
              <div
                key={step.nomor}
                className="flex flex-col justify-between gap-3 rounded-[2px] border border-graphite bg-[#222222] p-5"
              >
                <div className="space-y-2.5">
                  <span className="inline-block text-[11.5px] font-medium uppercase tracking-[0.06em] text-glacier-tint">
                    {step.nomor} / {step.label}
                  </span>
                  <h3 className="font-sans text-[18px] font-bold leading-[1.28] text-white">
                    {step.judul}
                  </h3>
                  <p className="text-[14px] font-normal leading-[1.55] text-mist">
                    {step.deskripsi}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-5 rounded-[2px] border border-graphite bg-[#222222] p-5 sm:p-6">
            <div className="max-w-2xl space-y-1.5">
              <h3 className="font-sans text-[20px] font-bold leading-[1.25] text-white">
                Skor hanya untuk instansi, penyedia ditampilkan deskriptif
              </h3>
              <p className="text-[14px] font-normal leading-[1.55] text-mist">
                Setiap tingkat perhatian selalu memakai kombinasi warna kontras,
                ikon, dan alasan sederhana agar warga langsung paham kenapa
                sebuah pola ditandai.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {(["tinggi", "sedang", "rendah"] as TingkatPerhatian[]).map(
                (level) => {
                  const info = TINGKAT_COPY[level];
                  return (
                    <div
                      key={level}
                      className="space-y-2 rounded-[2px] border border-graphite bg-obsidian p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <BadgeLevel tingkat={level} />
                        <span className="text-[12px] font-medium text-mist">
                          {info.ringkas}
                        </span>
                      </div>
                      <p className="text-[13px] font-normal leading-[1.55] text-mist">
                        {info.alasanAwam}
                      </p>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
