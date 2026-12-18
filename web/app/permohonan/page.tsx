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
    <main className="mx-auto max-w-[1200px] space-y-5 px-4 pb-14 pt-4 sm:space-y-6 sm:px-6 sm:pt-6">
      <section className="space-y-2">
        <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
          TINDAK LANJUT WARGA · UU NO. 14 TAHUN 2008
        </p>
        <h1 className="font-display text-[30px] font-extrabold leading-[1.08] tracking-[-0.03em] text-pure-white sm:text-[38px]">
          Generator Draf Permohonan Informasi Publik
        </h1>
        <p className="max-w-3xl text-[14.5px] font-medium leading-[1.52] text-fog-border">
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
            className="flex min-h-[360px] items-center justify-center rounded-[28px] bg-mint-frost p-8 font-display text-[16px] font-bold text-obsidian-shell lg:rounded-[60px]"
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
