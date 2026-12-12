import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeLevel } from "@/components/BadgeLevel";
import {
  formatRupiahPenuh,
  formatRupiahRingkas,
  getAgencies,
  getAgencyDetail,
} from "@/lib/data";
import type { IndikatorMap } from "@/lib/types";

export function generateStaticParams() {
  return getAgencies().map((agency) => ({ id: agency.id }));
}

const INDIKATOR_META: Record<
  keyof IndikatorMap,
  {
    kode: string;
    judul: string;
    pola: string;
    penjelasanLain: string;
    pertanyaan: string;
  }
> = {
  konsentrasi: {
    kode: "I1",
    judul: "Konsentrasi Pemenang",
    pola: "Porsi nilai kontrak terbesar yang dimenangkan oleh satu penyedia di instansi ini.",
    penjelasanLain:
      "Pasar penyedia spesifik di daerah terbatas, kontrak lanjutan multi-tahun, atau hanya segelintir penyedia memenuhi kualifikasi teknis.",
    pertanyaan:
      "Berapa jumlah penyedia yang memenuhi kualifikasi pada sektor ini dan bagaimana evaluasi persaingannya?",
  },
  rasio_hps: {
    kode: "I2",
    judul: "Kontrak Mendekati HPS",
    pola: "Proporsi tender dengan nilai kontrak akhir sangat dekat dengan Harga Perkiraan Sendiri (≥ 99%).",
    penjelasanLain:
      "Penyusunan HPS sudah mengacu harga pasar aktual atau standar biaya baku yang sempit ruang penurunannya.",
    pertanyaan:
      "Bagaimana metode survei harga dalam penyusunan HPS serta sebaran harga penawaran para peserta?",
  },
  peserta_tunggal: {
    kode: "I3",
    judul: "Peserta Tunggal",
    pola: "Proporsi paket tender yang hanya diikuti oleh satu penyedia yang memasukkan penawaran.",
    penjelasanLain:
      "Jadwal lelang mepet, spesifikasi khusus berlisensi tunggal, atau minat pasar rendah pada lokasi proyek terpencil.",
    pertanyaan:
      "Apakah spesifikasi teknis sudah membuka ruang kompetisi wajar dan bagaimana evaluasi ulang bila peserta hanya satu?",
  },
  bawah_ambang: {
    kode: "I4",
    judul: "Menumpuk di Bawah Ambang",
    pola: "Porsi paket non-tender bernilai tepat di bawah batas metode pengadaan langsung.",
    penjelasanLain:
      "Kebutuhan rutin memang berskala kecil atau tersebar di beberapa unit kerja yang terpisah secara operasional.",
    pertanyaan:
      "Apakah pengelompokan paket sudah mempertimbangkan efisiensi penggabungan sesuai aturan pengadaan yang berlaku?",
  },
};

export default async function InstansiDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const agency = getAgencyDetail(id);

  if (!agency) {
    notFound();
  }

  const indikatorKeys = Object.keys(INDIKATOR_META) as (keyof IndikatorMap)[];

  return (
    <main className="mx-auto max-w-[1200px] space-y-12 px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <section className="space-y-6">
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-fog-border">
          <Link href="/" className="hover:text-pure-white hover:underline">
            Beranda
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href="/instansi"
            className="hover:text-pure-white hover:underline"
          >
            Peringkat Instansi
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-pure-white">{agency.id}</span>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <BadgeLevel tingkat={agency.tingkat} />
              <span className="text-[12px] uppercase tracking-[0.06em] text-mint-whisper">
                DATA CONTOH · {agency.wilayah ?? "Contoh Wilayah"}
              </span>
            </div>
            <h1 className="text-[36px] font-bold leading-[1.12] tracking-[-0.02em] text-pure-white sm:text-[48px]">
              {agency.nama}
            </h1>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/permohonan"
              className="inline-flex items-center justify-center rounded-[56px] bg-neon-pulse px-6 py-3 text-[14px] font-medium text-obsidian-shell transition-opacity hover:opacity-90"
            >
              Buat Draf Permohonan Informasi
            </Link>
            <Link
              href="/metodologi"
              className="inline-flex items-center justify-center rounded-[56px] border-[1.5px] border-pure-white px-6 py-3 text-[14px] font-medium text-pure-white transition-colors hover:bg-deep-abyss"
            >
              Lihat Metodologi
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-[20px] border border-graphite-fill bg-deep-abyss p-6 md:grid-cols-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-fog-border">
              SKOR POLA
            </p>
            <p className="mt-1 text-[32px] font-medium text-neon-pulse">
              {agency.skor !== null ? agency.skor : "—"}
              <span className="text-[15px] text-fog-border"> / 100</span>
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-fog-border">
              TOTAL NILAI KONTRAK
            </p>
            <p className="mt-1 text-[24px] font-medium text-pure-white">
              {formatRupiahRingkas(agency.total_nilai)}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-fog-border">
              JUMLAH PAKET
            </p>
            <p className="mt-1 text-[24px] font-medium text-pure-white">
              {agency.n_paket.toLocaleString("id-ID")}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-fog-border">
              PENYEDIA TERATAS
            </p>
            <p className="mt-1 text-[24px] font-medium text-pure-white">
              {agency.top_vendor.length} penyedia
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-[28px] bg-mint-frost p-6 text-obsidian-shell shadow-[var(--shadow-md)] sm:rounded-[60px] sm:p-12">
        <div className="space-y-2 border-b border-fog-border pb-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-graphite-fill">
            POLA YANG PERLU DICEK · INDIKATOR I1–I4
          </p>
          <h2 className="text-[26px] font-bold text-obsidian-shell sm:text-[36px]">
            Ringkasan Indikator &amp; Kemungkinan Penjelasan Lain
          </h2>
          <p className="text-justify text-[15px] leading-[1.6] text-graphite-fill">
            Setiap indikator menampilkan angka statistik beserta kemungkinan
            penjelasan lain yang wajar. Baca rumus lengkap di{" "}
            <Link
              href="/metodologi"
              className="font-semibold text-obsidian-shell underline"
            >
              halaman Metodologi
            </Link>
            .
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {indikatorKeys.map((key) => {
            const item = agency.indikator[key];
            const info = INDIKATOR_META[key];
            const isOk = item.status === "ok";

            return (
              <article
                key={key}
                className="flex flex-col justify-between rounded-[20px] border border-fog-border bg-pure-white p-6"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-graphite-fill">
                        INDIKATOR {info.kode} · n = {item.n}
                      </p>
                      <h3 className="mt-1 text-[21px] font-bold text-obsidian-shell">
                        {info.judul}
                      </h3>
                    </div>

                    <span className="rounded-[56px] border border-stone-border bg-mint-frost px-3.5 py-1 text-[13px] font-medium text-obsidian-shell">
                      {isOk && item.nilai !== null
                        ? `${Math.round(item.nilai * 100)}%`
                        : item.status === "sampel_kurang"
                          ? "Sampel kurang"
                          : "Belum tersedia"}
                    </span>
                  </div>

                  {isOk ? (
                    <div className="space-y-3 text-[15px]">
                      <div className="rounded-[10px] bg-mint-frost p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-graphite-fill">
                          APA POLANYA
                        </p>
                        <p className="mt-1 text-justify leading-[1.6] text-obsidian-shell">
                          {info.pola}
                        </p>
                      </div>
                      <div className="rounded-[10px] bg-mint-frost p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-graphite-fill">
                          KEMUNGKINAN PENJELASAN LAIN
                        </p>
                        <p className="mt-1 text-justify leading-[1.6] text-obsidian-shell">
                          {info.penjelasanLain}
                        </p>
                      </div>
                      <div className="rounded-[10px] bg-mint-frost p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-graphite-fill">
                          HAL YANG BISA DITANYAKAN
                        </p>
                        <p className="mt-1 text-justify leading-[1.6] text-obsidian-shell">
                          {info.pertanyaan}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-[10px] border border-fog-border bg-mint-frost p-4 text-justify text-[15px] leading-[1.6] text-graphite-fill">
                      Data belum cukup untuk menilai indikator ini (status:{" "}
                      <code className="text-obsidian-shell">{item.status}</code>
                      ). Indikator tidak dimasukkan ke perhitungan skor instansi.
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[20px] border border-graphite-fill bg-deep-abyss p-6">
          <h2 className="text-[20px] font-medium text-pure-white">
            Penyedia Teratas (Deskriptif)
          </h2>
          <p className="mt-1 text-[13px] text-fog-border">
            Klik nama penyedia untuk melihat profil deskriptif tanpa skor.
          </p>
          <div className="mt-5 space-y-3">
            {agency.top_vendor.map((vendor) => (
              <Link
                key={vendor.vendor_id}
                href={`/vendor/${vendor.vendor_id}`}
                className="flex items-center justify-between gap-4 rounded-[10px] border border-graphite-fill bg-charcoal p-4 transition-colors hover:border-mint-whisper"
              >
                <div>
                  <p className="font-medium text-pure-white">
                    {vendor.vendor_id}
                  </p>
                  <p className="text-[13px] text-fog-border">
                    {vendor.n} kontrak · porsi {Math.round(vendor.porsi * 100)}%
                  </p>
                </div>
                <span className="font-medium text-mint-whisper">
                  {formatRupiahRingkas(vendor.nilai)} →
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-[20px] border border-graphite-fill bg-deep-abyss p-6">
          <h2 className="text-[20px] font-medium text-pure-white">
            Paket Terbesar (Contoh)
          </h2>
          <p className="mt-1 text-[13px] text-fog-border">
            Daftar paket dengan nilai kontrak tertinggi pada data contoh.
          </p>
          <div className="mt-5 space-y-3">
            {agency.paket_terbesar.map((paket) => (
              <div
                key={`${paket.nama}-${paket.tahun}`}
                className="rounded-[10px] border border-graphite-fill bg-charcoal p-4"
              >
                <p className="font-medium text-pure-white">{paket.nama}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-fog-border">
                  <span>
                    Tahun {paket.tahun} · Penyedia:{" "}
                    <Link
                      href={`/vendor/${paket.vendor_id}`}
                      className="text-mint-whisper hover:underline"
                    >
                      {paket.vendor_id}
                    </Link>
                  </span>
                  <span className="font-medium text-pure-white">
                    {formatRupiahPenuh(paket.nilai)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
