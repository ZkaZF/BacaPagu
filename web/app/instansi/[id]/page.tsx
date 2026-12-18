import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeLevel } from "@/components/BadgeLevel";
import { EntityEmblem } from "@/components/EntityEmblem";
import { GlossaryTerm } from "@/components/GlossaryTerm";
import { PrintHeader } from "@/components/PrintHeader";
import { ShareActions } from "@/components/ShareActions";
import {
  computeAgencyScorePosition,
  formatSkorStat,
} from "@/lib/agencyPosition";
import {
  getAgencies,
  getAgencyDetail,
  getIndikatorConfig,
  getMeta,
  getPenjelasanConfig,
  getPenjelasanUmum,
  getVendorLabelMap,
} from "@/lib/data";
import {
  formatRentangTahun,
  formatSumberPublik,
  formatRupiahPenuh,
  formatRupiahRingkas,
  isSampleDataset,
} from "@/lib/format";
import { INDIKATOR_META, INDIKATOR_ORDER } from "@/lib/indikatorMeta";

export function generateStaticParams() {
  return getAgencies().map((agency) => ({ id: agency.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const agency = getAgencyDetail(id);
  if (!agency) {
    return { title: "Instansi Tidak Ditemukan" };
  }
  return {
    title: agency.nama,
    description: `Ringkasan pola pengadaan, indikator I1-I4, kemungkinan penjelasan lain, dan daftar paket terbesar untuk ${agency.nama}.`,
  };
}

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

  const agencies = getAgencies();
  const scorePosition = computeAgencyScorePosition(
    agency.id,
    agency.skor,
    agencies
  );
  const meta = getMeta();
  const isSample = isSampleDataset(meta.versi_data, meta.sumber);
  const rentangTahun = formatRentangTahun(meta.tahun);
  const vendorLabelMap = getVendorLabelMap();
  const indikatorConfig = getIndikatorConfig();
  const penjelasanConfig = getPenjelasanConfig();
  const penjelasanUmum = getPenjelasanUmum();
  const indikatorKeys = INDIKATOR_ORDER;

  const maxVendorNilai = Math.max(
    ...agency.top_vendor.map((v) => v.nilai),
    1
  );
  const perTahunSorted = [...agency.per_tahun].sort(
    (a, b) => a.tahun - b.tahun
  );
  const maxYearNilai = Math.max(...perTahunSorted.map((y) => y.nilai), 1);

  return (
    <main className="print-sheet mx-auto max-w-[1200px] space-y-8 px-4 pb-16 pt-5 sm:space-y-10 sm:px-6 sm:pt-7">
      <PrintHeader
        judul={`Ringkasan ${agency.nama}`}
        sumber={formatSumberPublik(meta.sumber)}
        versiData={meta.versi_data}
        versiMetodologi={meta.versi_metodologi}
      />

      {/* Ringkasan Instansi & Posisi Relatif */}
      <section id="ringkasan" className="scroll-mt-24 space-y-5">
        <nav aria-label="Breadcrumb" className="no-print print:hidden">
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
                href="/instansi"
                className="inline-flex min-h-[44px] items-center hover:text-pure-black hover:underline"
              >
                Peringkat Instansi
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold text-pure-black">
              {agency.id}
            </li>
          </ol>
        </nav>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-start gap-4">
            <EntityEmblem
              kind="agency"
              id={agency.id}
              name={agency.nama}
              tingkat={agency.tingkat}
              size="lg"
            />
            <div className="min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <BadgeLevel tingkat={agency.tingkat} />
                <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
                  {isSample ? "DATA CONTOH / " : ""}
                  {agency.wilayah ?? meta.cakupan}
                </span>
              </div>
              <h1 className="break-words font-display text-[32px] font-normal leading-[1.16] tracking-[-0.02em] text-pure-black sm:text-[42px]">
                {agency.nama}
              </h1>
            </div>
          </div>

          <div className="no-print flex flex-wrap gap-2 print:hidden">
            <Link
              href={`/permohonan?instansi=${encodeURIComponent(agency.id)}`}
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[2px] bg-pure-black px-5 py-2.5 text-[14px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
            >
              Buat Draf PPID
            </Link>
            <Link
              href={`/graf?node=${encodeURIComponent(agency.id)}`}
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[2px] border border-mist bg-white px-4 py-2.5 text-[14px] font-medium text-pure-black transition-colors hover:border-pure-black"
            >
              Buka di Graf
            </Link>
            <Link
              href={`/bandingkan?a=${encodeURIComponent(agency.id)}`}
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[2px] border border-mist bg-white px-4 py-2.5 text-[14px] font-medium text-pure-black transition-colors hover:border-pure-black"
            >
              Bandingkan
            </Link>
            <Link
              href="/metodologi"
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[2px] border border-mist bg-white px-4 py-2.5 text-[14px] font-medium text-pure-black transition-colors hover:border-pure-black"
            >
              Metodologi
            </Link>
          </div>
        </div>

        <ShareActions />

        <nav
          aria-label="Lompat ke bagian halaman instansi"
          className="no-print grid grid-cols-2 gap-1 rounded-[2px] border border-mist bg-white p-1 sm:flex sm:flex-wrap sm:items-center print:hidden"
        >
          <a
            href="#indikator-temuan"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] px-3 py-2 text-center text-[12.5px] font-medium text-pure-black transition-colors hover:bg-glacier-tint sm:justify-start sm:text-[13px]"
          >
            Indikator I1-I4
          </a>
          <a
            href="#penyedia-teratas"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] px-3 py-2 text-center text-[12.5px] font-medium text-pure-black transition-colors hover:bg-glacier-tint sm:justify-start sm:text-[13px]"
          >
            5 Penyedia Teratas
          </a>
          <a
            href="#tren-tahunan"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] px-3 py-2 text-center text-[12.5px] font-medium text-pure-black transition-colors hover:bg-glacier-tint sm:justify-start sm:text-[13px]"
          >
            Tren Tahunan
          </a>
          <a
            href="#paket-terbesar"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] px-3 py-2 text-center text-[12.5px] font-medium text-pure-black transition-colors hover:bg-glacier-tint sm:justify-start sm:text-[13px]"
          >
            Paket Terbesar
          </a>
        </nav>

        <div
          role="note"
          className="print-avoid-break rounded-[2px] border border-mist border-l-2 border-l-pure-black bg-white px-4 py-3 text-[13.5px] font-normal leading-[1.55] text-graphite"
        >
          <span className="font-semibold text-pure-black">
            Catatan penting:
          </span>{" "}
          Angka di bawah hanya menunjukkan pola statistik yang perlu dicek dan
          layak ditanyakan, bukan tuduhan maupun kesimpulan pelanggaran.
        </div>

        {/* Panel Telemetri Gelap Obsidian */}
        <div className="space-y-4 rounded-[2px] border border-graphite bg-obsidian p-5 text-white">
          <div className="print-avoid-break grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-[2px] border border-graphite bg-[#222222] p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mist">
                SKOR POLA
              </p>
              <p className="mt-1 font-sans text-[28px] font-bold tracking-[-0.02em] tabular-nums text-white">
                {agency.skor !== null ? agency.skor : "Belum cukup"}
                {agency.skor !== null && (
                  <span className="text-[14px] font-medium text-mist">
                    {" "}
                    / 100
                  </span>
                )}
              </p>
              <p className="mt-1 text-[12px] font-normal text-mist">
                Tahun fokus 2023
              </p>
            </div>
            <div className="rounded-[2px] border border-graphite bg-[#222222] p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mist">
                TOTAL NILAI KONTRAK
              </p>
              <p className="mt-1 font-sans text-[22px] font-bold tracking-[-0.015em] tabular-nums text-white">
                {formatRupiahRingkas(agency.total_nilai)}
              </p>
              {rentangTahun && (
                <p className="mt-1 text-[12px] font-normal text-mist">
                  Akumulasi {rentangTahun}
                </p>
              )}
            </div>
            <div className="rounded-[2px] border border-graphite bg-[#222222] p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mist">
                JUMLAH PAKET
              </p>
              <p className="mt-1 font-sans text-[22px] font-bold tracking-[-0.015em] tabular-nums text-white">
                {agency.n_paket.toLocaleString("id-ID")}
              </p>
              {rentangTahun && (
                <p className="mt-1 text-[12px] font-normal text-mist">
                  Akumulasi {rentangTahun}
                </p>
              )}
            </div>
            <div className="rounded-[2px] border border-graphite bg-[#222222] p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mist">
                PENYEDIA TERATAS
              </p>
              <p className="mt-1 font-sans text-[22px] font-bold tracking-[-0.015em] tabular-nums text-white">
                {agency.top_vendor.length} penyedia
              </p>
              {rentangTahun && (
                <p className="mt-1 text-[12px] font-normal text-mist">
                  Akumulasi {rentangTahun}
                </p>
              )}
            </div>
          </div>

          <div className="print-avoid-break rounded-[2px] border border-graphite bg-[#222222] px-4 py-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mist">
                  POSISI DIBANDING {scorePosition.entitasLabel.toUpperCase()}{" "}
                  LAIN
                </p>
                {scorePosition.skor !== null &&
                scorePosition.otherScored > 0 ? (
                  <p className="text-[14px] font-normal leading-[1.55] text-white">
                    Skor{" "}
                    <span className="font-sans font-bold tabular-nums text-glacier-tint">
                      {scorePosition.skor}
                    </span>
                    , lebih tinggi dari{" "}
                    <span className="font-semibold tabular-nums text-white">
                      {scorePosition.lowerCount} dari{" "}
                      {scorePosition.otherScored}
                    </span>{" "}
                    {scorePosition.entitasLabel} lain berskor
                    {scorePosition.equalCount > 0
                      ? ` (${scorePosition.equalCount} sama)`
                      : ""}
                    {scorePosition.median !== null && (
                      <>
                        {" "}
                        | Median cakupan:{" "}
                        <span className="font-semibold tabular-nums text-glacier-tint">
                          {formatSkorStat(scorePosition.median)}
                        </span>
                      </>
                    )}
                  </p>
                ) : scorePosition.skor !== null ? (
                  <p className="text-[14px] font-normal leading-[1.55] text-white">
                    Skor{" "}
                    <span className="font-sans font-bold tabular-nums text-glacier-tint">
                      {scorePosition.skor}
                    </span>{" "}
                    (satu-satunya {scorePosition.entitasLabel} berskor pada
                    cakupan ini).
                  </p>
                ) : (
                  <p className="text-[14px] font-normal leading-[1.55] text-mist">
                    Skor belum dapat dibandingkan karena sampel tahun fokus 2023
                    belum cukup
                    {scorePosition.median !== null &&
                    scorePosition.totalScored > 0 ? (
                      <>
                        {" "}
                        | Median {scorePosition.totalScored}{" "}
                        {scorePosition.entitasLabel} berskor:{" "}
                        <span className="font-semibold tabular-nums text-glacier-tint">
                          {formatSkorStat(scorePosition.median)}
                        </span>
                      </>
                    ) : (
                      "."
                    )}
                  </p>
                )}
              </div>

              {scorePosition.totalScored > 0 && (
                <div className="shrink-0 text-[12.5px] font-medium tabular-nums text-mist sm:text-right">
                  {scorePosition.rank !== null && (
                    <p className="font-semibold text-white">
                      Peringkat #{scorePosition.rank} dari{" "}
                      {scorePosition.totalScored} {scorePosition.entitasLabel}{" "}
                      berskor
                    </p>
                  )}
                  {scorePosition.minScore !== null &&
                    scorePosition.maxScore !== null && (
                      <p>
                        Rentang {scorePosition.minScore}-
                        {scorePosition.maxScore}
                        {scorePosition.unscoredCount > 0
                          ? ` | ${scorePosition.unscoredCount} belum cukup sampel`
                          : ""}
                      </p>
                    )}
                </div>
              )}
            </div>

            {scorePosition.skor !== null &&
              scorePosition.median !== null &&
              scorePosition.otherScored > 0 && (
                <div className="mt-3 space-y-1.5">
                  <div
                    aria-hidden="true"
                    className="print-bar-track relative h-2.5 w-full rounded-[2px] border border-graphite bg-obsidian"
                  >
                    <div
                      className={`print-bar h-full ${
                        agency.tingkat === "tinggi"
                          ? "bg-white"
                          : agency.tingkat === "sedang"
                            ? "bg-signal-blue"
                            : "bg-steel"
                      }`}
                      style={{
                        width:
                          scorePosition.skor === 0
                            ? "0%"
                            : `${Math.max(scorePosition.skor, 2)}%`,
                      }}
                    />
                    <span
                      className="print-median-marker absolute -top-0.5 h-3.5 w-0.5 bg-glacier-tint"
                      style={{
                        left: `${Math.min(Math.max(scorePosition.median, 1), 99)}%`,
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-medium tabular-nums text-mist">
                    <span>0</span>
                    <span>
                      Penanda vertikal: median (
                      {formatSkorStat(scorePosition.median)})
                    </span>
                    <span>100</span>
                  </div>
                </div>
              )}
          </div>
        </div>
      </section>

      {/* Kartu Indikator Terang */}
      <section
        id="indikator-temuan"
        className="scroll-mt-24 rounded-[2px] border border-mist bg-white p-5 text-obsidian sm:p-7"
      >
        <div className="print-keep-with-next space-y-2 border-b border-mist pb-5">
          <h2 className="font-display text-[26px] font-normal leading-[1.2] tracking-[-0.015em] text-pure-black sm:text-[32px]">
            Ringkasan Indikator &amp; Kemungkinan Penjelasan Lain
          </h2>
          <p className="text-[15px] font-normal leading-[1.55] text-iron">
            Setiap indikator (dihitung dari paket tahun fokus 2023) menampilkan
            angka statistik, ambang perhitungan, kemungkinan penjelasan lain yang
            wajar, serta pertanyaan tindak lanjut. Baca rumus lengkap di{" "}
            <Link
              href="/metodologi"
              className="font-semibold text-pure-black underline decoration-ash underline-offset-4 hover:decoration-pure-black"
            >
              halaman Metodologi
            </Link>
            .
          </p>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {indikatorKeys.map((key) => {
            const item = agency.indikator[key];
            const info = INDIKATOR_META[key];
            const cfg = indikatorConfig[key];
            const copy = penjelasanConfig[key];
            const ambangLabel = `lo ${Math.round(cfg.lo * 100)}% - hi ${Math.round(cfg.hi * 100)}%`;
            const polaText = copy?.pola ?? info.pola;
            const mengapaText = copy?.mengapa ?? info.mengapa;
            const penjelasanLainList = copy?.penjelasan_lain ?? [
              info.penjelasanLain,
            ];
            const pertanyaanList = copy?.pertanyaan ?? [info.pertanyaan];
            const isOk = item.status === "ok";
            const scorePct =
              isOk && item.skor !== null ? Math.round(item.skor * 100) : 0;

            return (
              <article
                key={key}
                className="flex flex-col justify-between rounded-[2px] border border-mist bg-white p-5"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-iron">
                        INDIKATOR {info.kode} /{" "}
                        {cfg.aktif
                          ? `n = ${item.n} (min ${cfg.n_min}), ${ambangLabel}`
                          : "Nonaktif pada snapshot ini"}
                      </p>
                      <h3 className="mt-1 font-sans text-[19px] font-bold text-pure-black">
                        {info.judul}
                      </h3>
                      {key === "rasio_hps" && (
                        <p className="text-[13px] font-normal text-iron">
                          <GlossaryTerm
                            term="HPS"
                            label="Apa itu HPS?"
                            align="left"
                          />
                        </p>
                      )}
                    </div>

                    <span
                      className={`shrink-0 rounded-[2px] border px-3 py-1 font-sans text-[13.5px] font-bold tabular-nums ${
                        isOk
                          ? scorePct >= 67
                            ? "print-badge-dark border-pure-black bg-obsidian text-white"
                            : scorePct >= 34
                              ? "border-signal-blue/45 bg-glacier-tint text-obsidian"
                              : "border-mist bg-paper text-graphite"
                          : "border-mist bg-cloud text-iron"
                      }`}
                    >
                      {isOk && item.nilai !== null
                        ? `${Math.round(item.nilai * 100)}%`
                        : !cfg.aktif
                          ? "Nonaktif"
                          : item.status === "sampel_kurang"
                            ? "Sampel kurang"
                            : "Belum tersedia"}
                    </span>
                  </div>

                  {isOk && (
                    <div
                      aria-hidden="true"
                      className="print-bar-track h-2 w-full overflow-hidden rounded-[2px] border border-mist bg-paper"
                    >
                      <div
                        className={`print-bar h-full ${
                          scorePct >= 67
                            ? "bg-pure-black"
                            : scorePct >= 34
                              ? "bg-signal-blue"
                              : "bg-steel"
                        }`}
                        style={{
                          width:
                            scorePct === 0 ? "0%" : `${Math.max(scorePct, 6)}%`,
                        }}
                      />
                    </div>
                  )}

                  {isOk ? (
                    <div className="space-y-3 text-[14px]">
                      <span className="inline-flex w-fit rounded-[2px] border border-signal-blue/40 bg-glacier-tint px-2.5 py-1 text-[12px] font-medium text-obsidian">
                        {penjelasanUmum.label_temuan}
                      </span>
                      <div className="rounded-[2px] border border-mist bg-paper p-3.5">
                        <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-iron">
                          APA POLANYA
                        </p>
                        <p className="mt-1 font-normal leading-[1.55] text-obsidian">
                          {polaText}
                        </p>
                      </div>
                      <div className="rounded-[2px] border border-mist bg-paper p-3.5">
                        <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-iron">
                          MENGAPA DILIHAT
                        </p>
                        <p className="mt-1 font-normal leading-[1.55] text-obsidian">
                          {mengapaText}
                        </p>
                      </div>
                      <div className="rounded-[2px] border border-mist bg-paper p-3.5">
                        <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-iron">
                          KEMUNGKINAN PENJELASAN LAIN
                        </p>
                        {penjelasanLainList.length === 1 ? (
                          <p className="mt-1 font-normal leading-[1.55] text-obsidian">
                            {penjelasanLainList[0]}
                          </p>
                        ) : (
                          <ul className="mt-1 list-disc space-y-1.5 pl-4 font-normal leading-[1.55] text-obsidian">
                            {penjelasanLainList.map((teks, idx) => (
                              <li key={idx}>{teks}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div className="rounded-[2px] border border-mist bg-paper p-3.5">
                        <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-iron">
                          HAL YANG BISA DITANYAKAN
                        </p>
                        {pertanyaanList.length === 1 ? (
                          <p className="mt-1 font-normal leading-[1.55] text-obsidian">
                            {pertanyaanList[0]}
                          </p>
                        ) : (
                          <ul className="mt-1 list-disc space-y-1.5 pl-4 font-normal leading-[1.55] text-obsidian">
                            {pertanyaanList.map((teks, idx) => (
                              <li key={idx}>{teks}</li>
                            ))}
                          </ul>
                        )}
                        <div className="no-print mt-3 pt-1 print:hidden">
                          <Link
                            href={`/permohonan?instansi=${encodeURIComponent(agency.id)}&indikator=${encodeURIComponent(key)}`}
                            aria-label={`Tanyakan indikator ${info.judul} lewat generator draf PPID`}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] bg-pure-black px-4 py-2 text-[13px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
                          >
                            Tanyakan ini
                          </Link>
                        </div>
                      </div>
                    </div>
                  ) : !cfg.aktif ? (
                    <div className="rounded-[2px] border border-mist bg-paper p-4 text-[14px] font-normal leading-[1.58] text-iron">
                      {penjelasanUmum.status_pesan.nonaktif}
                    </div>
                  ) : (
                    <div className="rounded-[2px] border border-mist bg-paper p-4 text-[14px] font-normal leading-[1.58] text-iron">
                      {item.status === "sampel_kurang"
                        ? penjelasanUmum.status_pesan.sampel_kurang
                        : penjelasanUmum.status_pesan.data_tidak_tersedia}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Penyedia Teratas, Tren Tahunan & Paket Terbesar dalam Blok Gelap */}
      <section className="grid items-start gap-6 lg:grid-cols-2">
        <div
          id="penyedia-teratas"
          className="scroll-mt-24 rounded-[2px] border border-graphite bg-obsidian p-6 text-white"
        >
          <div className="print-keep-with-next">
            <h2 className="font-display text-[24px] font-normal tracking-[-0.015em] text-white">
              5 Penyedia Teratas (Deskriptif)
            </h2>
            <p className="mt-1 text-[13.5px] font-normal text-mist">
              Perbandingan nilai kontrak penyedia di instansi ini. Klik nama
              penyedia untuk melihat profil deskriptif tanpa skor.
            </p>
          </div>
          <div className="mt-5 space-y-3">
            {agency.top_vendor.slice(0, 5).map((vendor) => {
              const vendorNama =
                vendorLabelMap.get(vendor.vendor_id) ?? vendor.vendor_id;
              const barPct = Math.max(
                Math.round((vendor.nilai / maxVendorNilai) * 100),
                6
              );

              return (
                <Link
                  key={vendor.vendor_id}
                  href={`/vendor/${vendor.vendor_id}`}
                  aria-label={`Lihat profil penyedia ${vendorNama}`}
                  className="print-avoid-break block rounded-[2px] border border-graphite bg-[#222222] p-4 transition-colors hover:border-ash"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <EntityEmblem
                        kind="vendor"
                        id={vendor.vendor_id}
                        name={vendorNama}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="font-sans text-[15px] font-semibold text-white">
                          {vendorNama}
                        </p>
                        <p className="text-[12.5px] font-normal text-mist">
                          {vendor.n} kontrak | porsi{" "}
                          {Math.round(vendor.porsi * 100)}%
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-sans text-[14.5px] font-bold tabular-nums text-glacier-tint">
                      {formatRupiahRingkas(vendor.nilai)}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="print-bar-track mt-3 h-1.5 w-full overflow-hidden rounded-[2px] border border-graphite bg-obsidian"
                  >
                    <div
                      className="print-bar h-full bg-signal-blue"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div
            id="tren-tahunan"
            className="scroll-mt-24 rounded-[2px] border border-graphite bg-obsidian p-6 text-white"
          >
            <div className="print-keep-with-next">
              <h2 className="font-display text-[24px] font-normal tracking-[-0.015em] text-white">
                Tren Pengadaan per Tahun
              </h2>
              <p className="mt-1 text-[13.5px] font-normal text-mist">
                Ringkasan jumlah paket dan total nilai kontrak per tahun pada
                snapshot aktif{rentangTahun ? ` (${rentangTahun})` : ""}.
              </p>
            </div>
            <p
              role="note"
              className="print-avoid-break mt-3 rounded-[2px] border border-graphite bg-[#222222] px-4 py-3 text-[12.5px] font-normal leading-[1.55] text-mist"
            >
              <span className="font-semibold text-white">
                Catatan kelengkapan sumber:
              </span>{" "}
              Kelengkapan arsip OCDS antartahun tidak seragam (berkas 2019 tanpa
              pagu RUP, dan sebagian pemda memiliki jumlah paket 2023 jauh lebih
              sedikit dibanding 2019-2022). Penurunan angka per tahun pada grafik
              belum tentu menunjukkan penurunan belanja nyata.{" "}
              <Link
                href="/metodologi#sumber-data"
                className="font-semibold text-glacier-tint underline underline-offset-4 hover:text-white"
              >
                Detail di Metodologi
              </Link>
            </p>
            {perTahunSorted.length === 0 ? (
              <p className="mt-4 text-[14px] font-normal text-mist">
                Data ringkasan tahunan belum tersedia.
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {perTahunSorted.map((row) => {
                  const pct = Math.max(
                    Math.round((row.nilai / maxYearNilai) * 100),
                    6
                  );
                  return (
                    <div
                      key={row.tahun}
                      className="print-avoid-break rounded-[2px] border border-graphite bg-[#222222] p-4"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-[14px]">
                        <span className="font-sans font-bold tabular-nums text-white">
                          Tahun {row.tahun}
                        </span>
                        <span className="font-semibold tabular-nums text-glacier-tint">
                          {formatRupiahRingkas(row.nilai)} |{" "}
                          {row.n.toLocaleString("id-ID")} paket
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="print-bar-track mt-2.5 h-1.5 w-full overflow-hidden rounded-[2px] border border-graphite bg-obsidian"
                      >
                        <div
                          className="print-bar h-full bg-glacier-tint"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div
            id="paket-terbesar"
            className="scroll-mt-24 rounded-[2px] border border-graphite bg-obsidian p-6 text-white"
          >
            <div className="print-keep-with-next">
              <h2 className="font-display text-[24px] font-normal tracking-[-0.015em] text-white">
                Paket Terbesar{isSample ? " (Contoh)" : ""}
              </h2>
              <p className="mt-1 text-[13.5px] font-normal text-mist">
                Daftar paket dengan nilai kontrak tertinggi pada instansi ini.
                Pilih paket untuk menyusun draf permohonan ke{" "}
                <GlossaryTerm term="PPID" />.
              </p>
            </div>
            <div className="mt-5 space-y-3">
              {agency.paket_terbesar.slice(0, 10).map((paket, idx) => {
                const vendorNama =
                  vendorLabelMap.get(paket.vendor_id) ?? paket.vendor_id;
                return (
                  <div
                    key={`${paket.tahun}-${paket.vendor_id}-${idx}`}
                    className="print-avoid-break rounded-[2px] border border-graphite bg-[#222222] p-4"
                  >
                    <p className="break-words font-sans text-[15px] font-semibold text-white">
                      {paket.nama}
                    </p>
                    <div className="mt-2 flex flex-col gap-1 text-[13px] font-normal text-mist sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                      <span className="min-w-0">
                        Tahun {paket.tahun} | Penyedia:{" "}
                        <Link
                          href={`/vendor/${paket.vendor_id}`}
                          className="font-semibold text-glacier-tint hover:underline"
                        >
                          {vendorNama}
                        </Link>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-white sm:text-right">
                        {formatRupiahPenuh(paket.nilai)}
                      </span>
                    </div>
                    <Link
                      href={`/permohonan?instansi=${encodeURIComponent(agency.id)}&paket=${encodeURIComponent(`${paket.nama} (${paket.tahun})`)}`}
                      className="no-print mt-3 inline-flex min-h-[44px] items-center rounded-[2px] border border-ash bg-transparent px-4 py-2 text-[12.5px] font-medium text-white transition-colors hover:border-white hover:bg-white hover:text-pure-black print:hidden"
                    >
                      Tanyakan via PPID
                    </Link>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-[12.5px] font-normal text-mist">
              Sumber data terbuka:{" "}
              <a
                href="https://data.open-contracting.org/en/publication/101"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-glacier-tint underline underline-offset-4 hover:text-white"
              >
                Opentender.net (OCDS, lisensi ODbL)
              </a>{" "}
              | Snapshot {meta.versi_data}.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
