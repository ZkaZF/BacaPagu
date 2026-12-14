import Link from "next/link";
import { BadgeLevel } from "@/components/BadgeLevel";
import { HomeInteractiveSection } from "@/components/HomeInteractiveSection";
import {
  formatRupiahRingkas,
  getAgencies,
  getAgencyQuickDetails,
  getGraphData,
  getMeta,
} from "@/lib/data";

const ALUR_LANGKAH = [
  {
    nomor: "01",
    label: "TEMUKAN",
    judul: "Sorot hubungan dominan pada graf",
    deskripsi:
      "Klik persegi instansi berwarna kuning sinyal atau mint untuk melihat pola pengadaan tanpa mengubah tata letak jaringan.",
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

export default function HomePage() {
  const meta = getMeta();
  const agencies = getAgencies();
  const agencyQuickDetails = getAgencyQuickDetails();
  const graph = getGraphData();

  const rentangTahun =
    meta.tahun.length > 0
      ? `${Math.min(...meta.tahun)}–${Math.max(...meta.tahun)}`
      : "—";

  return (
    <main className="mx-auto max-w-[1200px] space-y-14 px-4 pb-20 pt-6 sm:space-y-20 sm:px-6 lg:pt-4">
      {/* Hero Band (Dark Structural Band — disclaimer visible above the fold on desktop) */}
      <section className="flex flex-col justify-center space-y-6 lg:min-h-[calc(100svh-128px)] lg:py-8">
        <div className="space-y-3.5">
          <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-mint-whisper sm:text-[13px]">
            SMART GOVERNANCE · SDG 16 · {meta.cakupan} · SNAPSHOT{" "}
            {meta.versi_data}
          </p>
          <h1 className="max-w-4xl text-[36px] font-medium leading-[1.1] tracking-[-0.02em] text-pure-white sm:text-[52px] md:text-[64px]">
            Peta pola pengadaan pemerintah yang bisa dibaca warga
          </h1>
          <p className="max-w-3xl text-[16px] leading-[1.55] text-fog-border sm:text-[18px]">
            Mengubah tabel tender terbuka menjadi peta jaringan instansi dan
            penyedia lengkap dengan kemungkinan penjelasan lain serta langkah
            bertanya yang terukur.
          </p>
        </div>

        {/* Primary & Secondary CTAs */}
        <div className="flex flex-wrap items-center gap-3.5">
          <a
            href="#konsol-graf"
            className="inline-flex items-center justify-center rounded-[56px] bg-neon-pulse px-7 py-3.5 text-[15px] font-medium text-obsidian-shell transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            Jelajahi Graf
          </a>
          <Link
            href="/instansi"
            className="inline-flex items-center justify-center rounded-[56px] border-[1.5px] border-pure-white px-7 py-3.5 text-[15px] font-medium text-pure-white transition-colors hover:bg-deep-abyss focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            Lihat Peringkat
          </Link>
          <Link
            href="/metodologi"
            className="inline-flex items-center justify-center rounded-[56px] px-4 py-3 text-[14px] font-medium text-fog-border underline decoration-graphite-fill underline-offset-4 transition-colors hover:text-pure-white hover:decoration-pure-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            Pelajari Metodologi
          </Link>
        </div>

        {/* Disclaimer visible without scrolling on desktop (FR-01) */}
        <div
          role="note"
          className="rounded-[10px] border border-graphite-fill bg-deep-abyss px-5 py-3.5 text-[14px] leading-[1.55] text-fog-border"
        >
          <span className="font-medium text-pure-white">Catatan penting:</span>{" "}
          Temuan hanya menunjukkan pola yang perlu dicek dan layak ditanyakan,
          bukan tuduhan. Kemungkinan penjelasan lain yang wajar selalu perlu
          diperiksa. Tampilan ini masih memakai data contoh hingga snapshot data
          nyata terintegrasi.
        </div>

        {/* Stat Blocks from meta.json */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-graphite-fill py-5 sm:py-6 md:grid-cols-4">
          <div className="space-y-1">
            <p className="text-[32px] font-medium leading-[1.12] tracking-[-0.02em] tabular-nums text-neon-pulse sm:text-[48px]">
              {meta.n_paket.toLocaleString("id-ID")}
            </p>
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-fog-border">
              PAKET CONTOH
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[32px] font-medium leading-[1.12] tracking-[-0.02em] tabular-nums text-neon-pulse sm:text-[48px]">
              {formatRupiahRingkas(meta.total_nilai)}
            </p>
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-fog-border">
              TOTAL NILAI KONTRAK
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[32px] font-medium leading-[1.12] tracking-[-0.02em] tabular-nums text-neon-pulse sm:text-[48px]">
              {meta.n_instansi.toLocaleString("id-ID")}
            </p>
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-fog-border">
              INSTANSI CONTOH
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[32px] font-medium leading-[1.12] tracking-[-0.02em] tabular-nums text-neon-pulse sm:text-[48px]">
              {rentangTahun}
            </p>
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-fog-border">
              RENTANG TAHUN
            </p>
          </div>
        </div>
      </section>

      {/* Light Content Card (#edf7f5 Mint Frost — Interactive Cytoscape Graph & Console) */}
      <HomeInteractiveSection
        agencies={agencies}
        agencyQuickDetails={agencyQuickDetails}
        graph={graph}
      />

      {/* Dark Band: 3-Step Reading Flow (Screen 1) */}
      <section className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-mint-whisper">
            ALUR MEMBACA RADARPAGU
          </p>
          <h2 className="text-[26px] font-medium leading-[1.2] text-pure-white sm:text-[36px]">
            Dari pola statistik menjadi pertanyaan publik yang terarah
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {ALUR_LANGKAH.map((step) => (
            <div
              key={step.nomor}
              className="flex flex-col justify-between gap-4 rounded-[20px] border border-graphite-fill bg-deep-abyss p-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-mint-whisper">
                    {step.nomor} · {step.label}
                  </span>
                </div>
                <h3 className="text-[20px] font-medium leading-[1.3] text-pure-white">
                  {step.judul}
                </h3>
                <p className="text-[14px] leading-[1.55] text-fog-border">
                  {step.deskripsi}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Legend / Cara Membaca Tingkat Perhatian */}
        <div className="rounded-[20px] border border-graphite-fill bg-deep-abyss p-6 sm:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-2">
              <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-mint-whisper">
                PANDUAN RINGKAS TINGKAT PERHATIAN
              </p>
              <h3 className="text-[22px] font-medium leading-[1.25] text-pure-white sm:text-[24px]">
                Skor hanya untuk instansi, penyedia ditampilkan deskriptif
              </h3>
              <p className="text-[14px] leading-[1.55] text-fog-border">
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
