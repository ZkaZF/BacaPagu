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
    <main className="print-sheet mx-auto max-w-[1200px] space-y-10 px-4 pb-20 pt-4 sm:space-y-12 sm:px-6 sm:pt-6">
      <PrintHeader
        judul={`Ringkasan ${agency.nama}`}
        sumber={formatSumberPublik(meta.sumber)}
        versiData={meta.versi_data}
        versiMetodologi={meta.versi_metodologi}
      />
      <section
        id="ringkasan"
        className="flex scroll-mt-24 flex-col justify-center space-y-5 lg:min-h-[calc(100dvh-118px)]"
      >
        <nav aria-label="Breadcrumb" className="no-print print:hidden">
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
                href="/instansi"
                className="inline-flex min-h-[44px] items-center hover:text-pure-white hover:underline"
              >
                Peringkat Instansi
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-bold text-pure-white">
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
                <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
                  {isSample ? "DATA CONTOH · " : ""}
                  {agency.wilayah ?? meta.cakupan}
                </span>
              </div>
              <h1 className="break-words font-display text-[32px] font-extrabold leading-[1.08] tracking-[-0.03em] text-pure-white sm:text-[44px]">
                {agency.nama}
              </h1>
            </div>
          </div>

          <div className="no-print flex flex-wrap gap-2.5 print:hidden">
            <Link
              href={`/permohonan?instansi=${encodeURIComponent(agency.id)}`}
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[56px] bg-neon-pulse px-6 py-3 text-[14px] font-bold text-obsidian-shell transition-opacity hover:opacity-90"
            >
              Buat Draf PPID
            </Link>
            <Link
              href={`/graf?node=${encodeURIComponent(agency.id)}`}
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[56px] bg-deep-abyss px-6 py-3 text-[14px] font-bold text-pure-white transition-colors hover:bg-graphite-fill"
            >
              Buka di Graf
            </Link>
            <Link
              href={`/bandingkan?a=${encodeURIComponent(agency.id)}`}
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[56px] bg-deep-abyss px-6 py-3 text-[14px] font-bold text-pure-white transition-colors hover:bg-graphite-fill"
            >
              Bandingkan
            </Link>
            <Link
              href="/metodologi"
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[56px] bg-deep-abyss px-5 py-3 text-[14px] font-bold text-mint-whisper transition-colors hover:bg-graphite-fill hover:text-pure-white"
            >
              Metodologi
            </Link>
          </div>
        </div>

        <ShareActions />

        <nav
          aria-label="Lompat ke bagian halaman instansi"
          className="no-print scroll-rail flex items-center gap-1.5 overflow-x-auto rounded-[56px] bg-deep-abyss p-1.5"
        >
          <a
            href="#indikator-temuan"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-[56px] bg-obsidian-shell px-4 py-2 text-[12.5px] font-bold text-pure-white transition-colors hover:bg-neon-pulse hover:text-obsidian-shell"
          >
            Indikator I1–I4
          </a>
          <a
            href="#penyedia-teratas"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-[56px] bg-obsidian-shell px-4 py-2 text-[12.5px] font-bold text-pure-white transition-colors hover:bg-neon-pulse hover:text-obsidian-shell"
          >
            5 Penyedia Teratas
          </a>
          <a
            href="#tren-tahunan"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-[56px] bg-obsidian-shell px-4 py-2 text-[12.5px] font-bold text-pure-white transition-colors hover:bg-neon-pulse hover:text-obsidian-shell"
          >
            Tren Tahunan
          </a>
          <a
            href="#paket-terbesar"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-[56px] bg-obsidian-shell px-4 py-2 text-[12.5px] font-bold text-pure-white transition-colors hover:bg-neon-pulse hover:text-obsidian-shell"
          >
            Paket Terbesar
          </a>
        </nav>

        <div
          role="note"
          className="rounded-[14px] bg-deep-abyss px-5 py-4 text-[14px] font-medium leading-[1.55] text-fog-border"
        >
          <span className="font-bold text-pure-white">Catatan penting:</span>{" "}
          Angka di bawah hanya menunjukkan pola statistik yang perlu dicek dan
          layak ditanyakan, bukan tuduhan maupun kesimpulan pelanggaran.
        </div>

        <div className="space-y-4 rounded-[20px] bg-deep-abyss p-6">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-[14px] bg-charcoal p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-fog-border">
                SKOR POLA
              </p>
              <p className="mt-1 font-display text-[30px] font-extrabold tracking-[-0.03em] tabular-nums text-neon-pulse">
                {agency.skor !== null ? agency.skor : "Belum cukup"}
                {agency.skor !== null && (
                  <span className="text-[14px] font-bold text-fog-border">
                    {" "}
                    / 100
                  </span>
                )}
              </p>
              <p className="mt-1 text-[11.5px] font-semibold text-fog-border">
                Tahun fokus 2023
              </p>
            </div>
            <div className="rounded-[14px] bg-charcoal p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-fog-border">
                TOTAL NILAI KONTRAK
              </p>
              <p className="mt-1 font-display text-[24px] font-extrabold tracking-[-0.02em] tabular-nums text-pure-white">
                {formatRupiahRingkas(agency.total_nilai)}
              </p>
              {rentangTahun && (
                <p className="mt-1 text-[11.5px] font-semibold text-fog-border">
                  Akumulasi {rentangTahun}
                </p>
              )}
            </div>
            <div className="rounded-[14px] bg-charcoal p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-fog-border">
                JUMLAH PAKET
              </p>
              <p className="mt-1 font-display text-[24px] font-extrabold tracking-[-0.02em] tabular-nums text-pure-white">
                {agency.n_paket.toLocaleString("id-ID")}
              </p>
              {rentangTahun && (
                <p className="mt-1 text-[11.5px] font-semibold text-fog-border">
                  Akumulasi {rentangTahun}
                </p>
              )}
            </div>
            <div className="rounded-[14px] bg-charcoal p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-fog-border">
                PENYEDIA TERATAS
              </p>
              <p className="mt-1 font-display text-[24px] font-extrabold tracking-[-0.02em] tabular-nums text-pure-white">
                {agency.top_vendor.length} penyedia
              </p>
              {rentangTahun && (
                <p className="mt-1 text-[11.5px] font-semibold text-fog-border">
                  Akumulasi {rentangTahun}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-[14px] bg-charcoal px-4 py-3.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-fog-border">
                  POSISI DIBANDING {scorePosition.entitasLabel.toUpperCase()}{" "}
                  LAIN
                </p>
                {scorePosition.skor !== null &&
                scorePosition.otherScored > 0 ? (
                  <p className="text-[14px] font-medium leading-[1.5] text-pure-white">
                    Skor{" "}
                    <span className="font-display font-extrabold tabular-nums text-neon-pulse">
                      {scorePosition.skor}
                    </span>
                    , lebih tinggi dari{" "}
                    <span className="font-bold tabular-nums text-pure-white">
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
                        · Median cakupan:{" "}
                        <span className="font-bold tabular-nums text-mint-whisper">
                          {formatSkorStat(scorePosition.median)}
                        </span>
                      </>
                    )}
                  </p>
                ) : scorePosition.skor !== null ? (
                  <p className="text-[14px] font-medium leading-[1.5] text-pure-white">
                    Skor{" "}
                    <span className="font-display font-extrabold tabular-nums text-neon-pulse">
                      {scorePosition.skor}
                    </span>{" "}
                    (satu-satunya {scorePosition.entitasLabel} berskor pada
                    cakupan ini).
                  </p>
                ) : (
                  <p className="text-[14px] font-medium leading-[1.5] text-fog-border">
                    Skor belum dapat dibandingkan karena sampel tahun fokus 2023
                    belum cukup
                    {scorePosition.median !== null &&
                    scorePosition.totalScored > 0 ? (
                      <>
                        {" "}
                        · Median {scorePosition.totalScored}{" "}
                        {scorePosition.entitasLabel} berskor:{" "}
                        <span className="font-bold tabular-nums text-mint-whisper">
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
                <div className="shrink-0 text-[12px] font-semibold tabular-nums text-fog-border sm:text-right">
                  {scorePosition.rank !== null && (
                    <p className="font-bold text-pure-white">
                      Peringkat #{scorePosition.rank} dari{" "}
                      {scorePosition.totalScored} {scorePosition.entitasLabel}{" "}
                      berskor
                    </p>
                  )}
                  {scorePosition.minScore !== null &&
                    scorePosition.maxScore !== null && (
                      <p>
                        Rentang {scorePosition.minScore}–
                        {scorePosition.maxScore}
                        {scorePosition.unscoredCount > 0
                          ? ` · ${scorePosition.unscoredCount} belum cukup sampel`
                          : ""}
                      </p>
                    )}
                </div>
              )}
            </div>

            {scorePosition.skor !== null &&
              scorePosition.median !== null &&
              scorePosition.otherScored > 0 && (
                <div className="mt-3 space-y-1">
                  <div
                    aria-hidden="true"
                    className="relative h-2 w-full rounded-[56px] bg-deep-abyss"
                  >
                    <div
                      className={`print-bar h-full rounded-[56px] ${
                        agency.tingkat === "tinggi"
                          ? "bg-signal-yellow"
                          : agency.tingkat === "sedang"
                            ? "bg-mint-whisper"
                            : "bg-fog-border"
                      }`}
                      style={{
                        width:
                          scorePosition.skor === 0
                            ? "0%"
                            : `${Math.max(scorePosition.skor, 2)}%`,
                      }}
                    />
                    <span
                      className="absolute -top-0.5 h-3 w-0.5 rounded-full bg-pure-white"
                      style={{
                        left: `${Math.min(Math.max(scorePosition.median, 1), 99)}%`,
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold tabular-nums text-fog-border">
                    <span>0</span>
                    <span>
                      Garis putih: median (
                      {formatSkorStat(scorePosition.median)})
                    </span>
                    <span>100</span>
                  </div>
                </div>
              )}
          </div>
        </div>
      </section>

      <section
        id="indikator-temuan"
        className="scroll-mt-28 rounded-[28px] bg-mint-frost p-6 text-obsidian-shell shadow-[var(--shadow-md)] sm:p-10 lg:rounded-[60px]"
      >
        <div className="space-y-2 border-b border-fog-border pb-6">
          <h2 className="font-display text-[26px] font-extrabold leading-[1.12] tracking-[-0.03em] text-obsidian-shell sm:text-[34px]">
            Ringkasan Indikator &amp; Kemungkinan Penjelasan Lain
          </h2>
          <p className="text-[15px] font-medium leading-[1.58] text-graphite-fill">
            Setiap indikator (dihitung dari paket tahun fokus 2023) menampilkan
            angka statistik, ambang perhitungan, kemungkinan penjelasan lain yang
            wajar, serta pertanyaan tindak lanjut. Baca rumus lengkap di{" "}
            <Link
              href="/metodologi"
              className="font-bold text-obsidian-shell underline decoration-graphite-fill underline-offset-4 hover:decoration-obsidian-shell"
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
            const cfg = indikatorConfig[key];
            const copy = penjelasanConfig[key];
            const ambangLabel = `lo ${Math.round(cfg.lo * 100)}% – hi ${Math.round(cfg.hi * 100)}%`;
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
                className="flex flex-col justify-between rounded-[20px] border border-fog-border bg-pure-white p-6"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                        INDIKATOR {info.kode} ·{" "}
                        {cfg.aktif
                          ? `n = ${item.n} (min ${cfg.n_min}) · ${ambangLabel}`
                          : "Nonaktif pada snapshot ini"}
                      </p>
                      <h3 className="mt-1 font-display text-[21px] font-extrabold tracking-[-0.02em] text-obsidian-shell">
                        {info.judul}
                      </h3>
                      {key === "rasio_hps" && (
                        <p className="text-[13px] font-medium text-graphite-fill">
                          <GlossaryTerm
                            term="HPS"
                            label="Apa itu HPS?"
                            align="left"
                          />
                        </p>
                      )}
                    </div>

                    <span
                      className={`shrink-0 rounded-[56px] px-3.5 py-1.5 font-display text-[13.5px] font-extrabold tabular-nums ${
                        isOk
                          ? scorePct >= 67
                            ? "bg-signal-yellow text-obsidian-shell"
                            : scorePct >= 34
                              ? "bg-mint-whisper text-obsidian-shell"
                              : "bg-graphite-fill text-pure-white"
                          : "bg-fog-border text-obsidian-shell"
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
                    <div className="space-y-1">
                      <div
                        aria-hidden="true"
                        className="h-2 w-full overflow-hidden rounded-[56px] bg-mint-frost"
                      >
                        <div
                          className={`h-full rounded-[56px] ${
                            scorePct >= 67
                              ? "bg-signal-yellow"
                              : scorePct >= 34
                                ? "bg-mint-whisper"
                                : "bg-graphite-fill"
                          }`}
                          style={{ width: `${Math.max(scorePct, 6)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {isOk ? (
                    <div className="space-y-3 text-[14.5px]">
                      <span className="inline-flex w-fit rounded-[56px] bg-mint-frost px-3 py-1 text-[12px] font-bold text-obsidian-shell">
                        {penjelasanUmum.label_temuan}
                      </span>
                      <div className="rounded-[10px] bg-mint-frost p-4">
                        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                          APA POLANYA
                        </p>
                        <p className="mt-1 font-medium leading-[1.58] text-obsidian-shell">
                          {polaText}
                        </p>
                      </div>
                      <div className="rounded-[10px] bg-mint-frost p-4">
                        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                          MENGAPA DILIHAT
                        </p>
                        <p className="mt-1 font-medium leading-[1.58] text-obsidian-shell">
                          {mengapaText}
                        </p>
                      </div>
                      <div className="rounded-[10px] bg-mint-frost p-4">
                        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                          KEMUNGKINAN PENJELASAN LAIN
                        </p>
                        {penjelasanLainList.length === 1 ? (
                          <p className="mt-1 font-medium leading-[1.58] text-obsidian-shell">
                            {penjelasanLainList[0]}
                          </p>
                        ) : (
                          <ul className="mt-1 list-disc space-y-1.5 pl-4 font-medium leading-[1.58] text-obsidian-shell">
                            {penjelasanLainList.map((teks, idx) => (
                              <li key={idx}>{teks}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div className="rounded-[10px] bg-mint-frost p-4">
                        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                          HAL YANG BISA DITANYAKAN
                        </p>
                        {pertanyaanList.length === 1 ? (
                          <p className="mt-1 font-medium leading-[1.58] text-obsidian-shell">
                            {pertanyaanList[0]}
                          </p>
                        ) : (
                          <ul className="mt-1 list-disc space-y-1.5 pl-4 font-medium leading-[1.58] text-obsidian-shell">
                            {pertanyaanList.map((teks, idx) => (
                              <li key={idx}>{teks}</li>
                            ))}
                          </ul>
                        )}
                        <div className="no-print mt-3 pt-1 print:hidden">
                          <Link
                            href={`/permohonan?instansi=${encodeURIComponent(agency.id)}&indikator=${encodeURIComponent(key)}`}
                            aria-label={`Tanyakan indikator ${info.judul} lewat generator draf PPID`}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-[56px] bg-obsidian-shell px-4 py-2 text-[12.5px] font-bold text-pure-white transition-colors hover:bg-graphite-fill"
                          >
                            Tanyakan ini
                          </Link>
                        </div>
                      </div>
                    </div>
                  ) : !cfg.aktif ? (
                    <div className="rounded-[10px] bg-mint-frost p-4 text-[14.5px] font-medium leading-[1.6] text-graphite-fill">
                      {penjelasanUmum.status_pesan.nonaktif}
                    </div>
                  ) : (
                    <div className="rounded-[10px] bg-mint-frost p-4 text-[14.5px] font-medium leading-[1.6] text-graphite-fill">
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

      <section className="grid items-start gap-6 lg:grid-cols-2">
        <div
          id="penyedia-teratas"
          className="scroll-mt-28 rounded-[20px] bg-deep-abyss p-6"
        >
          <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-pure-white">
            5 Penyedia Teratas (Deskriptif)
          </h2>
          <p className="mt-1 text-[13.5px] font-medium text-fog-border">
            Perbandingan nilai kontrak penyedia di instansi ini. Klik nama
            penyedia untuk melihat profil deskriptif tanpa skor.
          </p>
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
                  className="block rounded-[14px] bg-charcoal p-4 transition-colors hover:bg-obsidian-shell"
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
                        <p className="font-display text-[15.5px] font-bold text-pure-white">
                          {vendorNama}
                        </p>
                        <p className="text-[12.5px] font-semibold text-fog-border">
                          {vendor.n} kontrak · porsi{" "}
                          {Math.round(vendor.porsi * 100)}%
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-display text-[15px] font-extrabold tabular-nums text-mint-whisper">
                      {formatRupiahRingkas(vendor.nilai)}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="mt-3 h-2 w-full overflow-hidden rounded-[56px] bg-deep-abyss"
                  >
                    <div
                      className="h-full rounded-[56px] bg-mint-whisper"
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
            className="scroll-mt-28 rounded-[20px] bg-deep-abyss p-6"
          >
            <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-pure-white">
              Tren Pengadaan per Tahun
            </h2>
            <p className="mt-1 text-[13.5px] font-medium text-fog-border">
              Ringkasan jumlah paket dan total nilai kontrak per tahun pada
              snapshot aktif{rentangTahun ? ` (${rentangTahun})` : ""}.
            </p>
            <p
              role="note"
              className="mt-3 rounded-[12px] bg-charcoal px-4 py-3 text-[12.5px] font-medium leading-[1.55] text-fog-border"
            >
              <span className="font-bold text-pure-white">
                Catatan kelengkapan sumber:
              </span>{" "}
              Kelengkapan arsip OCDS antartahun tidak seragam (berkas 2019 tanpa
              pagu RUP, dan sebagian pemda memiliki jumlah paket 2023 jauh lebih
              sedikit dibanding 2019–2022). Penurunan angka per tahun pada grafik
              belum tentu menunjukkan penurunan belanja nyata.{" "}
              <Link
                href="/metodologi#sumber-data"
                className="font-bold text-mint-whisper underline underline-offset-4 hover:text-pure-white"
              >
                Detail di Metodologi
              </Link>
            </p>
            {perTahunSorted.length === 0 ? (
              <p className="mt-4 text-[14px] font-medium text-fog-border">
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
                      className="rounded-[14px] bg-charcoal p-4"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-[14px]">
                        <span className="font-display font-extrabold tabular-nums text-pure-white">
                          Tahun {row.tahun}
                        </span>
                        <span className="font-bold tabular-nums text-mint-whisper">
                          {formatRupiahRingkas(row.nilai)} ·{" "}
                          {row.n.toLocaleString("id-ID")} paket
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="mt-2.5 h-2 w-full overflow-hidden rounded-[56px] bg-deep-abyss"
                      >
                        <div
                          className="h-full rounded-[56px] bg-mint-whisper"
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
            className="scroll-mt-28 rounded-[20px] bg-deep-abyss p-6"
          >
            <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-pure-white">
              Paket Terbesar{isSample ? " (Contoh)" : ""}
            </h2>
            <p className="mt-1 text-[13.5px] font-medium text-fog-border">
              Daftar paket dengan nilai kontrak tertinggi pada instansi ini.
              Pilih paket untuk menyusun draf permohonan ke{" "}
              <GlossaryTerm term="PPID" />.
            </p>
            <div className="mt-5 space-y-3">
              {agency.paket_terbesar.slice(0, 10).map((paket, idx) => {
                const vendorNama =
                  vendorLabelMap.get(paket.vendor_id) ?? paket.vendor_id;
                return (
                  <div
                    key={`${paket.tahun}-${paket.vendor_id}-${idx}`}
                    className="rounded-[14px] bg-charcoal p-4"
                  >
                    <p className="break-words font-display text-[15px] font-bold text-pure-white">
                      {paket.nama}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px] font-semibold text-fog-border">
                      <span>
                        Tahun {paket.tahun} · Penyedia:{" "}
                        <Link
                          href={`/vendor/${paket.vendor_id}`}
                          className="font-bold text-mint-whisper hover:underline"
                        >
                          {vendorNama}
                        </Link>
                      </span>
                      <span className="font-bold tabular-nums text-pure-white">
                        {formatRupiahPenuh(paket.nilai)}
                      </span>
                    </div>
                    <Link
                      href={`/permohonan?instansi=${encodeURIComponent(agency.id)}&paket=${encodeURIComponent(`${paket.nama} (${paket.tahun})`)}`}
                      className="no-print mt-2 inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-4 py-2 text-[12.5px] font-bold text-pure-white transition-colors hover:bg-graphite-fill print:hidden"
                    >
                      Tanyakan via PPID
                    </Link>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-[12.5px] font-medium text-fog-border">
              Sumber data terbuka:{" "}
              <a
                href="https://data.open-contracting.org/en/publication/101"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-mint-whisper underline underline-offset-4 hover:text-pure-white"
              >
                Opentender.net (OCDS, lisensi ODbL)
              </a>{" "}
              · Snapshot {meta.versi_data}.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
