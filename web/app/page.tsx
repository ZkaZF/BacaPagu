import Link from "next/link";
import { BadgeLevel } from "@/components/BadgeLevel";
import { HomeInteractiveSection } from "@/components/HomeInteractiveSection";
import {
  formatRupiahRingkas,
  getAgencies,
  getGraphData,
  getMeta,
} from "@/lib/data";

export default function HomePage() {
  const meta = getMeta();
  const agencies = getAgencies();
  const graph = getGraphData();

  const rentangTahun =
    meta.tahun.length > 0
      ? `${Math.min(...meta.tahun)}–${Math.max(...meta.tahun)}`
      : "—";

  return (
    <main className="mx-auto max-w-[1200px] space-y-14 px-4 pb-20 pt-6 sm:space-y-20 sm:px-6 lg:pt-0">
      {/* Hero Band (Dark Structural Band — full first viewport on desktop) */}
      <section className="flex flex-col justify-center space-y-5 sm:space-y-6 lg:min-h-[calc(100svh-72px)] lg:py-10">
        <div className="space-y-3">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-mint-whisper sm:text-[13px]">
            RADAR POLA PENGADAAN · {meta.cakupan}
          </p>
          <h1 className="text-[38px] font-bold leading-[1.08] tracking-[-0.025em] text-pure-white sm:text-[52px] md:text-[64px]">
            Peta pola pengadaan pemerintah yang bisa dibaca warga
          </h1>
          <p className="text-justify text-[17px] font-medium leading-[1.6] text-fog-border sm:text-[19px]">
            Mengubah data tender terbuka menjadi peta jaringan instansi dan
            penyedia lengkap dengan kemungkinan penjelasan lain serta hal yang
            bisa ditanyakan secara terukur oleh masyarakat.
          </p>
        </div>

        <div
          role="note"
          className="rounded-[10px] border border-graphite-fill bg-deep-abyss px-5 py-3.5 text-justify text-[14px] leading-[1.6] text-fog-border sm:text-[15px]"
        >
          <span className="font-semibold text-pure-white">
            Catatan penting:
          </span>{" "}
          Temuan hanya menunjukkan pola yang perlu dicek dan layak ditanyakan.
          Kemungkinan penjelasan lain yang wajar selalu perlu diperiksa. Data
          pada tahap ini masih berupa data contoh (fixture).
        </div>

        {/* Stat Blocks */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-graphite-fill py-5 sm:py-6 md:grid-cols-4">
          <div className="space-y-1">
            <p className="text-[34px] font-bold leading-[1.1] tracking-[-0.02em] text-neon-pulse sm:text-[48px]">
              {meta.n_paket.toLocaleString("id-ID")}
            </p>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-fog-border">
              PAKET CONTOH
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[34px] font-bold leading-[1.1] tracking-[-0.02em] text-neon-pulse sm:text-[48px]">
              {formatRupiahRingkas(meta.total_nilai)}
            </p>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-fog-border">
              TOTAL NILAI KONTRAK
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[34px] font-bold leading-[1.1] tracking-[-0.02em] text-neon-pulse sm:text-[48px]">
              {meta.n_instansi}
            </p>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-fog-border">
              INSTANSI CONTOH
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[34px] font-bold leading-[1.1] tracking-[-0.02em] text-neon-pulse sm:text-[48px]">
              {rentangTahun}
            </p>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-fog-border">
              RENTANG TAHUN
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <Link
            href="/instansi"
            className="inline-flex items-center justify-center rounded-[56px] bg-neon-pulse px-7 py-3.5 text-[15px] font-semibold text-obsidian-shell transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            Lihat Peringkat Instansi
          </Link>
          <Link
            href="/metodologi"
            className="inline-flex items-center justify-center rounded-[56px] border-[1.5px] border-pure-white px-7 py-3.5 text-[15px] font-semibold text-pure-white transition-colors hover:bg-deep-abyss focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            Pelajari Metodologi
          </Link>
        </div>
      </section>

      {/* Light Content Card (#edf7f5 Mint Frost — Alternating Rhythm) */}
      <HomeInteractiveSection agencies={agencies} graph={graph} />

      {/* Dark Band: Legend / Cara Membaca Tingkat */}
      <section className="rounded-[20px] border border-graphite-fill bg-deep-abyss p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-mint-whisper">
              PANDUAN RINGKAS TINGKAT PERHATIAN
            </p>
            <h2 className="text-[24px] font-bold leading-[1.25] text-pure-white sm:text-[28px]">
              Skor hanya untuk instansi, penyedia ditampilkan deskriptif
            </h2>
            <p className="text-justify text-[15px] leading-[1.6] text-fog-border">
              Setiap tingkat perhatian selalu memakai kombinasi warna, ikon, dan
              teks agar mudah dibaca semua pengguna.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <BadgeLevel tingkat="rendah" />
            <BadgeLevel tingkat="sedang" />
            <BadgeLevel tingkat="tinggi" />
          </div>
        </div>
      </section>
    </main>
  );
}
