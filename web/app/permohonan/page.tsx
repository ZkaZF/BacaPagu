import { PermohonanForm } from "@/components/PermohonanForm";
import { getAgencies } from "@/lib/data";

export default function PermohonanPage() {
  const agencies = getAgencies();

  return (
    <main className="mx-auto max-w-[1200px] space-y-10 px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <section className="space-y-4">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-mint-whisper">
          TINDAK LANJUT WARGA · UU NO. 14 TAHUN 2008
        </p>
        <h1 className="text-[36px] font-bold leading-[1.12] tracking-[-0.02em] text-pure-white sm:text-[48px]">
          Generator Draf Permohonan Informasi Publik
        </h1>
        <p className="text-justify text-[16px] leading-[1.65] text-fog-border">
          Susun draf surat pertanyaan resmi ke PPID instansi terkait secara
          langsung di browser tanpa login dan tanpa penyimpanan data.
        </p>
      </section>

      <PermohonanForm agencies={agencies} />
    </main>
  );
}
