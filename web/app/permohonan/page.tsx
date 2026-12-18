import type { Metadata } from "next";
import { Suspense } from "react";
import { GlossaryTerm } from "@/components/GlossaryTerm";
import { PermohonanForm } from "@/components/PermohonanForm";
import { getAgencies, getIndikatorPromptOptions, getMeta } from "@/lib/data";

export const metadata: Metadata = {
  title: "Generator Draf PPID",
  description:
    "Susun draf surat permohonan informasi publik pengadaan berbasis UU No. 14 Tahun 2008 langsung di browser tanpa menyimpan data pribadi.",
};

export default function PermohonanPage() {
  const meta = getMeta();
  const agencies = getAgencies();
  const indikatorOptions = getIndikatorPromptOptions();
  const tahunFokus =
    (meta as typeof meta & { tahun_fokus?: number | null }).tahun_fokus ?? 2023;

  return (
    <main className="mx-auto max-w-[1200px] space-y-6 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      <section className="space-y-2 border-b border-mist pb-6">
        <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
          TINDAK LANJUT WARGA / UU NO. 14 TAHUN 2008
        </p>
        <h1 className="font-display text-[32px] font-normal leading-[1.18] tracking-[-0.02em] text-pure-black sm:text-[42px]">
          Generator Draf Permohonan Informasi Publik
        </h1>
        <p className="max-w-3xl text-[15px] font-normal leading-[1.55] text-graphite">
          Susun draf surat pertanyaan resmi ke <GlossaryTerm term="PPID" />{" "}
          instansi terkait secara langsung di browser tanpa login dan tanpa
          penyimpanan data.
        </p>
      </section>

      <Suspense
        fallback={
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-[360px] items-center justify-center rounded-[2px] border border-mist bg-white p-8 font-sans text-[15px] font-medium text-pure-black"
          >
            Memuat formulir draf permohonan…
          </div>
        }
      >
        <PermohonanForm
          agencies={agencies}
          indikatorOptions={indikatorOptions}
          tahunFokus={tahunFokus}
        />
      </Suspense>
    </main>
  );
}
