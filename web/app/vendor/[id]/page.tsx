import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatRupiahPenuh,
  formatRupiahRingkas,
  getVendorById,
  getVendorDetail,
  getVendorNodes,
} from "@/lib/data";

export function generateStaticParams() {
  return getVendorNodes().map((vendor) => ({ id: vendor.id }));
}

export default async function VendorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = getVendorById(id);

  if (!data) {
    notFound();
  }

  const { vendor, relasi } = data;
  const detail = getVendorDetail(vendor.id);
  const namaInstansi = new Map(relasi.map((r) => [r.agencyId, r.agencyNama]));
  const totalKontrak = relasi.reduce((acc, item) => acc + item.count, 0);

  return (
    <main className="mx-auto max-w-[1200px] space-y-10 px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <section className="space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-fog-border">
          <Link href="/" className="hover:text-pure-white hover:underline">
            Beranda
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-pure-white">Profil Penyedia ({vendor.id})</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center rounded-[56px] border border-stone-border bg-deep-abyss px-4 py-1.5 text-[12px] font-medium text-fog-border">
            Profil Deskriptif Penyedia · Tanpa Skor
          </span>
        </div>

        <h1 className="text-[36px] font-bold leading-[1.12] tracking-[-0.02em] text-pure-white sm:text-[48px]">
          {vendor.label}
        </h1>

        <p className="text-justify text-[16px] leading-[1.65] text-fog-border">
          Halaman ini hanya menyajikan ringkasan deskriptif kontrak penyedia
          dari data pengadaan terbuka. Sesuai prinsip produk, penyedia tidak
          diberi skor maupun label negatif.
        </p>

        <div className="grid grid-cols-1 gap-4 rounded-[20px] border border-graphite-fill bg-deep-abyss p-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-fog-border">
              TOTAL NILAI KONTRAK
            </p>
            <p className="mt-1 text-[28px] font-medium text-pure-white">
              {formatRupiahRingkas(vendor.value)}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-fog-border">
              JUMLAH KONTRAK TERCATAT
            </p>
            <p className="mt-1 text-[28px] font-medium text-pure-white">
              {totalKontrak} kontrak
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-fog-border">
              INSTANSI PEMBERI KERJA
            </p>
            <p className="mt-1 text-[28px] font-medium text-pure-white">
              {relasi.length} instansi
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.06em] text-fog-border">
              RATA-RATA KONTRAK / HPS
            </p>
            <p className="mt-1 text-[28px] font-medium text-pure-white">
              {(detail.rasio_rata_rata * 100).toLocaleString("id-ID", {
                maximumFractionDigits: 1,
              })}
              %
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-[28px] bg-mint-frost p-6 text-obsidian-shell shadow-[var(--shadow-md)] sm:rounded-[60px] sm:p-12">
        <div className="space-y-2 border-b border-fog-border pb-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-graphite-fill">
            RINGKASAN RELASI KONTRAK
          </p>
          <h2 className="text-[24px] font-medium text-obsidian-shell sm:text-[32px]">
            Instansi Pemberi Kerja
          </h2>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {relasi.map((item) => (
            <Link
              key={item.agencyId}
              href={`/instansi/${item.agencyId}`}
              className="flex flex-col justify-between gap-4 rounded-[20px] border border-fog-border bg-pure-white p-6 transition-colors hover:border-obsidian-shell"
            >
              <div>
                <p className="text-[12px] text-graphite-fill">
                  Tahun {item.tahun.join(", ")}
                </p>
                <h3 className="mt-1 text-[18px] font-medium text-obsidian-shell">
                  {item.agencyNama}
                </h3>
              </div>
              <div className="flex items-center justify-between border-t border-fog-border pt-4 text-[14px]">
                <span className="text-graphite-fill">
                  {item.count} kontrak · {formatRupiahPenuh(item.value)}
                </span>
                <span className="font-medium text-obsidian-shell">→</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-[20px] border border-graphite-fill bg-deep-abyss p-6">
        <h2 className="text-[20px] font-medium text-pure-white">Paket Terbesar</h2>
        <ul className="mt-5 space-y-3">
          {detail.paket_terbesar.map((paket, i) => (
            <li
              key={i}
              className="rounded-[10px] border border-graphite-fill bg-charcoal p-4"
            >
              <p className="font-medium text-pure-white">{paket.nama}</p>
              <p className="mt-2 text-[13px] text-fog-border">
                {namaInstansi.get(paket.agency_id) ?? paket.agency_id} · Tahun{" "}
                {paket.tahun} · {formatRupiahPenuh(paket.nilai)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
