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
    <main className="mx-auto max-w-[1200px] space-y-8 px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
      <section className="flex flex-col justify-center space-y-4 lg:min-h-[calc(100dvh-118px)]">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-fog-border">
            <li>
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center hover:text-pure-white hover:underline"
              >
                Beranda
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href="/vendor"
                className="inline-flex min-h-[44px] items-center hover:text-pure-white hover:underline"
              >
                Daftar Penyedia
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-bold text-pure-white">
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
              <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-fog-border">
                PROFIL DESKRIPTIF PENYEDIA · TANPA SKOR
                {isSample ? " · DATA CONTOH" : ""}
              </p>
              <h1 className="break-words font-display text-[32px] font-extrabold leading-[1.08] tracking-[-0.03em] text-pure-white sm:text-[44px]">
                {vendor.label}
              </h1>
            </div>
          </div>

          {inGraph && (
            <Link
              href={`/graf?node=${encodeURIComponent(vendor.id)}`}
              className="inline-flex min-h-[44px] w-fit items-center justify-center whitespace-nowrap rounded-[56px] bg-deep-abyss px-6 py-3 text-[14px] font-bold text-pure-white transition-colors hover:bg-graphite-fill"
            >
              Fokus di Peta Graf
            </Link>
          )}
        </div>

        <p className="max-w-3xl text-[16px] font-medium leading-[1.58] text-fog-border">
          Halaman ini hanya menyajikan ringkasan deskriptif kontrak penyedia
          dari data pengadaan terbuka. Sesuai prinsip produk, penyedia tidak
          diberi skor maupun label negatif. Pelajari dasar penilaian instansi di{" "}
          <Link
            href="/metodologi"
            className="font-bold text-pure-white underline decoration-graphite-fill underline-offset-4 hover:decoration-pure-white"
          >
            halaman Metodologi
          </Link>
          .
        </p>

        <div
          className={`grid grid-cols-1 gap-4 rounded-[20px] bg-deep-abyss p-6 sm:grid-cols-2 ${
            hasRasio ? "lg:grid-cols-4" : "lg:grid-cols-3"
          }`}
        >
          <div className="rounded-[14px] bg-charcoal p-4">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-fog-border">
              TOTAL NILAI KONTRAK{isSample ? " (CONTOH)" : ""}
            </p>
            <p className="mt-1 font-display text-[26px] font-extrabold tracking-[-0.025em] tabular-nums text-pure-white">
              {formatRupiahRingkas(detail?.total_nilai ?? vendor.value)}
            </p>
          </div>
          <div className="rounded-[14px] bg-charcoal p-4">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-fog-border">
              JUMLAH KONTRAK TERCATAT
            </p>
            <p className="mt-1 font-display text-[26px] font-extrabold tracking-[-0.025em] tabular-nums text-pure-white">
              {totalKontrak.toLocaleString("id-ID")} kontrak
            </p>
          </div>
          <div className="rounded-[14px] bg-charcoal p-4">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-fog-border">
              INSTANSI PEMBERI KERJA
            </p>
            <p className="mt-1 font-display text-[26px] font-extrabold tracking-[-0.025em] tabular-nums text-pure-white">
              {relasi.length} instansi
            </p>
          </div>
          {hasRasio && detail && detail.rasio_rata_rata !== null && (
            <div className="rounded-[14px] bg-charcoal p-4">
              <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-fog-border">
                RATA-RATA KONTRAK / HPS
              </p>
              <p className="mt-1 font-display text-[26px] font-extrabold tracking-[-0.025em] tabular-nums text-pure-white">
                {(detail.rasio_rata_rata * 100).toLocaleString("id-ID", {
                  maximumFractionDigits: 1,
                })}
                %
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-[28px] bg-mint-frost p-6 text-obsidian-shell shadow-[var(--shadow-md)] sm:p-10 lg:rounded-[60px]">
        <div className="space-y-1.5 border-b border-fog-border pb-6">
          <h2 className="font-display text-[24px] font-extrabold tracking-[-0.025em] text-obsidian-shell sm:text-[32px]">
            Instansi Pemberi Kerja
          </h2>
          <p className="text-[14.5px] font-medium text-graphite-fill">
            Daftar instansi pemerintah yang tercatat berkontrak dengan penyedia
            ini pada snapshot aktif.
          </p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {relasi.map((item) => (
            <Link
              key={item.agencyId}
              href={`/instansi/${item.agencyId}`}
              aria-label={`Lihat detail instansi ${item.agencyNama}`}
              className="flex flex-col justify-between gap-4 rounded-[20px] bg-pure-white p-6 transition-colors hover:bg-mint-whisper/30"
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
                    <p className="text-[12px] font-bold text-graphite-fill">
                      Tahun {item.tahun.join(", ")}
                    </p>
                  )}
                  <h3 className="mt-0.5 font-display text-[18px] font-extrabold text-obsidian-shell">
                    {item.agencyNama}
                  </h3>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-fog-border pt-4 text-[14px]">
                <span className="font-bold tabular-nums text-graphite-fill">
                  {item.count} kontrak · {formatRupiahPenuh(item.value)}
                </span>
                <span className="font-bold text-obsidian-shell">
                  Lihat Instansi
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {detail && detail.paket_terbesar.length > 0 && (
        <section className="rounded-[20px] bg-deep-abyss p-6 sm:p-8">
          <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-pure-white">
            Paket Terbesar
          </h2>
          <p className="mt-1 text-[13.5px] font-medium text-fog-border">
            Daftar paket dengan nilai kontrak tertinggi yang dikerjakan penyedia
            ini secara deskriptif.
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
                  className="rounded-[14px] bg-charcoal p-4"
                >
                  <p className="break-words font-display text-[15.5px] font-bold text-pure-white">
                    {paket.nama}
                  </p>
                  <p className="mt-2 text-[13px] font-semibold text-fog-border">
                    {namaInstansiMap.get(paket.agency_id) ?? paket.agency_id} ·
                    Tahun {paket.tahun} · {formatRupiahPenuh(paket.nilai)}
                  </p>
                  {(idTender || urlSumber) && (
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      {idTender && (
                        <span className="font-mono text-[12px] font-semibold text-fog-border">
                          ID Tender: {idTender}
                        </span>
                      )}
                      {urlSumber && (
                        <a
                          href={urlSumber}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center rounded-[56px] border border-graphite-fill px-4 py-1.5 text-[12.5px] font-bold text-mint-whisper transition-colors hover:border-mint-whisper hover:text-pure-white"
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
        </section>
      )}
    </main>
  );
}
