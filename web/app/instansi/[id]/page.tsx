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
import {
  getScorePctBarClass,
  getTingkatAlasanAwam,
} from "@/lib/tingkatCopy";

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
  const tahunFokus =
    (meta as typeof meta & { tahun_fokus?: number | null }).tahun_fokus ??
    (meta.tahun.length > 0 ? Math.max(...meta.tahun) : 2023);
  const vendorLabelMap = getVendorLabelMap();
  const indikatorConfig = getIndikatorConfig();
  const penjelasanConfig = getPenjelasanConfig();
  const penjelasanUmum = getPenjelasanUmum();
  const indikatorKeys = INDIKATOR_ORDER;
  const activeIndikatorKeys = indikatorKeys.filter(
    (key) => indikatorConfig[key].aktif
  );
  const inactiveIndikatorKeys = indikatorKeys.filter(
    (key) => !indikatorConfig[key].aktif
  );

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
              {agency.nama}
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
              Lihat Graf Instansi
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

        <div className="no-print flex flex-col gap-3 border-y border-mist py-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <nav
            aria-label="Lompat ke bagian halaman instansi"
            className="grid grid-cols-2 gap-1 rounded-[2px] border border-mist bg-white p-1 sm:flex sm:flex-wrap sm:items-center"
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
          <ShareActions />
        </div>

        <div
          role="note"
          className="print-avoid-break rounded-[2px] border border-mist border-l-2 border-l-pure-black bg-white px-4 py-3 text-[13.5px] font-normal leading-[1.55] text-graphite"
        >
          <p>
            <span className="font-semibold text-pure-black">
              Mengapa instansi ini bertanda{" "}
              {agency.tingkat === "tinggi"
                ? "Tinggi"
                : agency.tingkat === "sedang"
                  ? "Sedang"
                  : agency.tingkat === "rendah"
                    ? "Rendah"
                    : "Data belum cukup"}
              ?
            </span>{" "}
            {getTingkatAlasanAwam(agency.tingkat)}
          </p>
          <p className="mt-1 text-[13px] text-iron">
            Catatan: Tanda ini hanya menunjukkan pola statistik yang perlu dicek
            dan layak ditanyakan, bukan tuduhan pelanggaran.{" "}
            <Link
              href="/metodologi"
              className="font-semibold text-pure-black underline decoration-ash underline-offset-4 hover:decoration-pure-black"
            >
              Pelajari cara hitungnya di Metodologi
            </Link>
            .
          </p>
        </div>

        {/* Panel Telemetri Gelap Obsidian */}
        <div className="space-y-4 rounded-[2px] border border-graphite bg-obsidian p-5 text-white">
          <div className="print-avoid-break grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-[2px] border border-graphite bg-[#222222] p-4">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-mist">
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
                Tahun fokus {tahunFokus}
              </p>
            </div>
            <div className="rounded-[2px] border border-graphite bg-[#222222] p-4">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-mist">
                TOTAL NILAI KONTRAK
              </p>
              <p className="mt-1 whitespace-nowrap font-sans text-[17.5px] font-bold tracking-[-0.015em] tabular-nums text-white sm:text-[22px]">
                {formatRupiahRingkas(agency.total_nilai)}
              </p>
              {rentangTahun && (
                <p className="mt-1 text-[12px] font-normal text-mist">
                  Akumulasi {rentangTahun}
                </p>
              )}
            </div>
            <div className="rounded-[2px] border border-graphite bg-[#222222] p-4">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-mist">
                JUMLAH PAKET
              </p>
              <p className="mt-1 whitespace-nowrap font-sans text-[17.5px] font-bold tracking-[-0.015em] tabular-nums text-white sm:text-[22px]">
                {agency.n_paket.toLocaleString("id-ID")}
              </p>
              {rentangTahun && (
                <p className="mt-1 text-[12px] font-normal text-mist">
                  Akumulasi {rentangTahun}
                </p>
              )}
            </div>
            <div className="rounded-[2px] border border-graphite bg-[#222222] p-4">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-mist">
                PENYEDIA TERATAS
              </p>
              <p className="mt-1 whitespace-nowrap font-sans text-[17.5px] font-bold tracking-[-0.015em] tabular-nums text-white sm:text-[22px]">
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
                <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-mist">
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
                    Skor belum dapat dibandingkan karena sampel tahun fokus{" "}
                    {tahunFokus} belum cukup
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
                      className={`print-bar h-full rounded-[2px] ${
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
                            : `${Math.min(Math.max(scorePosition.skor, 2), 100)}%`,
                      }}
                    />
                    <span
                      className="print-median-marker absolute -top-0.5 h-3.5 w-0.5 bg-glacier-tint"
                      style={{
                        left: `${Math.min(Math.max(scorePosition.median, 1), 99)}%`,
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-medium tabular-nums text-mist">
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
        className="scroll-mt-24 rounded-[2px] border border-mist bg-white p-5 text-obsidian sm:p-7 print:p-4"
      >
        <div className="print-keep-with-next space-y-2 border-b border-mist pb-5 print:pb-3">
          <h2 className="font-display text-[26px] font-normal leading-[1.2] tracking-[-0.015em] text-pure-black sm:text-[32px]">
            Ringkasan Indikator &amp; Kemungkinan Penjelasan Lain
          </h2>
          <p className="text-[15px] font-normal leading-[1.55] text-iron">
            Setiap indikator (dihitung dari paket tahun fokus {tahunFokus})
            menampilkan angka statistik, ambang perhitungan, kemungkinan
            penjelasan lain yang wajar, serta pertanyaan tindak lanjut. Baca
            rumus lengkap di{" "}
            <Link
              href="/metodologi"
              className="font-semibold text-pure-black underline decoration-ash underline-offset-4 hover:decoration-pure-black"
            >
              halaman Metodologi
            </Link>
            .
          </p>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2 print:mt-3 print:block print:space-y-4">
          {activeIndikatorKeys.map((key) => {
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
                className="flex flex-col justify-between rounded-[2px] border border-mist bg-white p-5 print:block print:p-3.5"
              >
                <div className="space-y-4 print:space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron">
                        INDIKATOR {info.kode} / n = {item.n} (min {cfg.n_min}),{" "}
                        {ambangLabel}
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
                        className={`print-bar h-full rounded-[2px] ${getScorePctBarClass(scorePct)}`}
                        style={{
                          width:
                            scorePct === 0
                              ? "0%"
                              : `${Math.min(Math.max(scorePct, 2), 100)}%`,
                        }}
                      />
                    </div>
                  )}

                  {isOk ? (
                    <div className="space-y-3 text-[14px] print:space-y-2 print:text-[13px]">
                      <span className="inline-flex w-fit rounded-[2px] border border-signal-blue/40 bg-glacier-tint px-2.5 py-1 text-[12px] font-medium text-obsidian">
                        {penjelasanUmum.label_temuan}
                      </span>
                      <div className="print-avoid-break rounded-[2px] border border-mist bg-paper p-3.5 print:p-2.5">
                        <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron">
                          APA POLANYA
                        </p>
                        <p className="mt-1 font-normal leading-[1.55] text-obsidian print:leading-[1.45]">
                          {polaText}
                        </p>
                      </div>
                      <div className="print-avoid-break rounded-[2px] border border-mist bg-paper p-3.5 print:p-2.5">
                        <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron">
                          MENGAPA DILIHAT
                        </p>
                        <p className="mt-1 font-normal leading-[1.55] text-obsidian print:leading-[1.45]">
                          {mengapaText}
                        </p>
                      </div>
                      <div className="print-avoid-break rounded-[2px] border border-mist bg-paper p-3.5 print:p-2.5">
                        <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron">
                          KEMUNGKINAN PENJELASAN LAIN
                        </p>
                        {penjelasanLainList.length === 1 ? (
                          <p className="mt-1 font-normal leading-[1.55] text-obsidian print:leading-[1.45]">
                            {penjelasanLainList[0]}
                          </p>
                        ) : (
                          <ul className="mt-1 list-disc space-y-1.5 pl-4 font-normal leading-[1.55] text-obsidian print:space-y-1 print:leading-[1.42]">
                            {penjelasanLainList.map((teks, idx) => (
                              <li key={idx}>{teks}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div className="print-avoid-break rounded-[2px] border border-mist bg-paper p-3.5 print:p-2.5">
                        <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron">
                          HAL YANG BISA DITANYAKAN
                        </p>
                        {pertanyaanList.length === 1 ? (
                          <p className="mt-1 font-normal leading-[1.55] text-obsidian print:leading-[1.45]">
                            {pertanyaanList[0]}
                          </p>
                        ) : (
                          <ul className="mt-1 list-disc space-y-1.5 pl-4 font-normal leading-[1.55] text-obsidian print:space-y-1 print:leading-[1.42]">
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

        {inactiveIndikatorKeys.length > 0 && (
          <div className="print-avoid-break mt-5 rounded-[2px] border border-mist bg-paper p-4 text-[13.5px] print:mt-3 print:p-3">
            <p className="font-sans text-[14px] font-bold text-pure-black">
              Indikator belum diaktifkan pada snapshot ini:{" "}
              {inactiveIndikatorKeys
                .map((k) => `${INDIKATOR_META[k].kode} (${INDIKATOR_META[k].judul})`)
                .join(" | ")}
            </p>
            <p className="mt-1 font-normal leading-[1.55] text-graphite">
              {penjelasanUmum.status_pesan.nonaktif}
            </p>
          </div>
        )}
      </section>

      {/* Penyedia Teratas, Tren Tahunan & Paket Terbesar dalam Blok Gelap */}
      <section className="space-y-6">
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div
            id="penyedia-teratas"
            className="print-avoid-break scroll-mt-24 rounded-[2px] border border-graphite bg-obsidian p-6 text-white"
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

          <div
            id="tren-tahunan"
            className="print-avoid-break scroll-mt-24 rounded-[2px] border border-graphite bg-obsidian p-6 text-white"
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
              Kelengkapan arsip OCDS antartahun tidak seragam (berkas awal tanpa
              pagu RUP, dan sebagian pemda memiliki jumlah paket tahun fokus{" "}
              {tahunFokus} jauh lebih sedikit dibanding tahun sebelumnya).
              Penurunan angka per tahun pada grafik belum tentu menunjukkan
              penurunan belanja nyata.{" "}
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
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[14px]">
                        <span className="whitespace-nowrap font-sans font-bold tabular-nums text-white">
                          Tahun {row.tahun}
                        </span>
                        <span className="whitespace-nowrap font-semibold tabular-nums text-glacier-tint">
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
              Daftar 10 paket dengan nilai kontrak tertinggi pada instansi ini.
              Pilih paket untuk menyusun draf permohonan ke{" "}
              <GlossaryTerm term="PPID" />.
            </p>
          </div>
          <div className="mt-5 grid gap-3.5 md:grid-cols-2">
            {agency.paket_terbesar.slice(0, 10).map((paketRaw, idx) => {
              const paket = paketRaw as typeof paketRaw & {
                id_tender?: string | null;
                url_sumber?: string | null;
              };
              const vendorNama =
                vendorLabelMap.get(paket.vendor_id) ?? paket.vendor_id;
              const idTender = paket.id_tender?.trim() || null;
              const urlSumber =
                paket.url_sumber &&
                /^https?:\/\//i.test(paket.url_sumber.trim())
                  ? paket.url_sumber.trim()
                  : null;
              const ppidParams = new URLSearchParams({
                instansi: agency.id,
                paket: `${paket.nama} (${paket.tahun})`,
              });
              if (idTender) {
                ppidParams.set("tender", idTender);
              }
              return (
                <div
                  key={`${paket.tahun}-${paket.vendor_id}-${idx}`}
                  className="print-avoid-break flex flex-col justify-between rounded-[2px] border border-graphite bg-[#222222] p-4"
                >
                  <div>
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
                    {idTender && (
                      <p className="mt-1.5 font-mono text-[12px] font-medium text-mist">
                        ID Tender: {idTender}
                      </p>
                    )}
                  </div>
                  <div className="no-print mt-3 flex flex-wrap items-center gap-2 print:hidden">
                    <Link
                      href={`/permohonan?${ppidParams.toString()}`}
                      className="inline-flex min-h-[44px] items-center rounded-[2px] border border-ash bg-transparent px-4 py-2 text-[12.5px] font-medium text-white transition-colors hover:border-white hover:bg-white hover:text-pure-black"
                    >
                      Tanyakan via PPID
                    </Link>
                    {urlSumber && (
                      <a
                        href={urlSumber}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center rounded-[2px] border border-ash px-4 py-2 text-[12.5px] font-medium text-white transition-colors hover:border-glacier-tint hover:text-glacier-tint"
                      >
                        Sumber tender
                      </a>
                    )}
                  </div>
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
      </section>
    </main>
  );
}
