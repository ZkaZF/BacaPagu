import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EntityEmblem } from "@/components/EntityEmblem";
import { getAllVendorIds, getMeta, getVendorById } from "@/lib/data";
import {
  formatRupiahPenuh,
  formatRupiahRingkas,
  isSampleDataset,
} from "@/lib/format";

export function generateStaticParams() {
  return getAllVendorIds().map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const data = getVendorById(id);
  if (!data) {
    return { title: "Penyedia Tidak Ditemukan" };
  }
  return {
    title: `${data.vendor.label} (Profil Deskriptif)`,
    description: `Ringkasan deskriptif kontrak pengadaan terbuka untuk ${data.vendor.label} tanpa skor maupun label negatif.`,
  };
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

  const meta = getMeta();
  const isSample = isSampleDataset(meta.versi_data, meta.sumber);
  const { vendor, relasi, detail, inGraph } = data;
  const totalKontrak =
    detail?.n_kontrak ?? relasi.reduce((acc, item) => acc + item.count, 0);
  const namaInstansiMap = new Map(
    relasi.map((item) => [item.agencyId, item.agencyNama])
  );
  const hasRasio =
    detail !== null &&
    detail.rasio_rata_rata !== null &&
    Number.isFinite(detail.rasio_rata_rata);

  return (
    <main className="flex flex-col">
      {/* Pita Header & KPI Gelap/Terang */}
      <section className="w-full bg-cloud px-4 pb-10 pt-5 sm:px-6 sm:pt-7">
        <div className="mx-auto max-w-[1200px] space-y-5">
          <nav aria-label="Breadcrumb">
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
                  href="/vendor"
                  className="inline-flex min-h-[44px] items-center hover:text-pure-black hover:underline"
                >
                  Daftar Penyedia
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-semibold text-pure-black">
                {vendor.label}
              </li>
            </ol>
          </nav>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-start gap-4">
              <EntityEmblem
                kind="vendor"
                id={vendor.id}
                name={vendor.label}
                size="lg"
              />
              <div className="min-w-0 space-y-2">
                <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
                  PROFIL DESKRIPTIF PENYEDIA / TANPA SKOR
                  {isSample ? " / DATA CONTOH" : ""}
                </p>
                <h1 className="break-words font-display text-[32px] font-normal leading-[1.18] tracking-[-0.02em] text-pure-black sm:text-[42px]">
                  {vendor.label}
                </h1>
              </div>
            </div>

            {inGraph && (
              <Link
                href={`/graf?node=${encodeURIComponent(vendor.id)}`}
                className="inline-flex min-h-[44px] w-fit items-center justify-center whitespace-nowrap rounded-[2px] bg-pure-black px-5 py-2.5 text-[14px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
              >
                Fokus di Peta Graf
              </Link>
            )}
          </div>

          <p className="max-w-3xl text-[15.5px] font-normal leading-[1.55] text-graphite">
            Halaman ini hanya menyajikan ringkasan deskriptif kontrak penyedia
            dari data pengadaan terbuka. Sesuai prinsip produk, penyedia tidak
            diberi skor maupun label negatif. Pelajari dasar penilaian instansi
            di{" "}
            <Link
              href="/metodologi"
              className="font-semibold text-pure-black underline decoration-ash underline-offset-4 hover:decoration-pure-black"
            >
              halaman Metodologi
            </Link>
            .
          </p>

          <div
            className={`grid grid-cols-1 gap-3 rounded-[2px] border border-graphite bg-obsidian p-5 text-white sm:grid-cols-2 ${
              hasRasio ? "lg:grid-cols-4" : "lg:grid-cols-3"
            }`}
          >
            <div className="rounded-[2px] border border-graphite bg-[#222222] p-4">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-mist">
                TOTAL NILAI KONTRAK{isSample ? " (CONTOH)" : ""}
              </p>
              <p className="mt-1 font-sans text-[24px] font-bold tracking-[-0.015em] tabular-nums text-white">
                {formatRupiahRingkas(detail?.total_nilai ?? vendor.value)}
              </p>
            </div>
            <div className="rounded-[2px] border border-graphite bg-[#222222] p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mist">
                JUMLAH KONTRAK TERCATAT
              </p>
              <p className="mt-1 font-sans text-[24px] font-bold tracking-[-0.015em] tabular-nums text-white">
                {totalKontrak.toLocaleString("id-ID")} kontrak
              </p>
            </div>
            <div className="rounded-[2px] border border-graphite bg-[#222222] p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mist">
                INSTANSI PEMBERI KERJA
              </p>
              <p className="mt-1 font-sans text-[24px] font-bold tracking-[-0.015em] tabular-nums text-white">
                {relasi.length} instansi
              </p>
            </div>
            {hasRasio && detail && detail.rasio_rata_rata !== null && (
              <div className="rounded-[2px] border border-graphite bg-[#222222] p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mist">
                  RATA-RATA KONTRAK / HPS
                </p>
                <p className="mt-1 font-sans text-[24px] font-bold tracking-[-0.015em] tabular-nums text-white">
                  {(detail.rasio_rata_rata * 100).toLocaleString("id-ID", {
                    maximumFractionDigits: 1,
                  })}
                  %
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Pita Terang: Instansi Pemberi Kerja */}
      <section className="w-full border-y border-mist bg-paper px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-[1200px]">
          <div className="space-y-1.5 border-b border-mist pb-5">
            <h2 className="font-display text-[26px] font-normal tracking-[-0.015em] text-pure-black sm:text-[32px]">
              Instansi Pemberi Kerja
            </h2>
            <p className="text-[14.5px] font-normal text-iron">
              Daftar instansi pemerintah yang tercatat berkontrak dengan
              penyedia ini pada snapshot aktif.
            </p>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {relasi.map((item) => (
              <Link
                key={item.agencyId}
                href={`/instansi/${item.agencyId}`}
                aria-label={`Lihat detail instansi ${item.agencyNama}`}
                className="flex flex-col justify-between gap-4 rounded-[2px] border border-mist bg-white p-5 transition-colors hover:border-pure-black"
              >
                <div className="flex items-start gap-3">
                  <EntityEmblem
                    kind="agency"
                    id={item.agencyId}
                    name={item.agencyNama}
                    size="sm"
                  />
                  <div className="min-w-0">
                    {item.tahun.length > 0 && (
                      <p className="text-[12px] font-medium text-iron">
                        Tahun {item.tahun.join(", ")}
                      </p>
                    )}
                    <h3 className="mt-0.5 font-sans text-[17px] font-bold text-pure-black">
                      {item.agencyNama}
                    </h3>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-mist pt-3.5 text-[13.5px]">
                  <span className="font-medium tabular-nums text-iron">
                    {item.count} kontrak | {formatRupiahPenuh(item.value)}
                  </span>
                  <span className="shrink-0 font-semibold text-pure-black">
                    Lihat Instansi
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {detail && detail.paket_terbesar.length > 0 && (
        <section className="w-full bg-obsidian px-4 py-12 text-white sm:px-6">
          <div className="mx-auto max-w-[1200px]">
            <h2 className="font-display text-[26px] font-normal tracking-[-0.015em] text-white sm:text-[30px]">
              Paket Terbesar
            </h2>
            <p className="mt-1 text-[14px] font-normal text-mist">
              Daftar paket dengan nilai kontrak tertinggi yang dikerjakan
              penyedia ini secara deskriptif.
            </p>
            <ul className="mt-5 space-y-3">
              {detail.paket_terbesar.map((paketRaw, idx) => {
                const paket = paketRaw as typeof paketRaw & {
                  id_tender?: string | null;
                  url_sumber?: string | null;
                };
                const idTender = paket.id_tender?.trim() || null;
                const urlSumber =
                  paket.url_sumber &&
                  /^https?:\/\//i.test(paket.url_sumber.trim())
                    ? paket.url_sumber.trim()
                    : null;
                return (
                  <li
                    key={`${paket.tahun}-${paket.agency_id}-${idx}`}
                    className="rounded-[2px] border border-graphite bg-[#222222] p-4"
                  >
                    <p className="break-words font-sans text-[15.5px] font-semibold text-white">
                      {paket.nama}
                    </p>
                    <div className="mt-2 flex flex-col gap-1 text-[13px] font-normal text-mist sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                      <span className="min-w-0">
                        {namaInstansiMap.get(paket.agency_id) ?? paket.agency_id}{" "}
                        | Tahun {paket.tahun}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-white sm:text-right">
                        {formatRupiahPenuh(paket.nilai)}
                      </span>
                    </div>
                    {(idTender || urlSumber) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-3">
                        {idTender && (
                          <span className="font-mono text-[12px] font-medium text-mist">
                            ID Tender: {idTender}
                          </span>
                        )}
                        {urlSumber && (
                          <a
                            href={urlSumber}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] items-center rounded-[2px] border border-ash px-3.5 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:border-glacier-tint hover:text-glacier-tint"
                          >
                            Sumber tender
                          </a>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}
