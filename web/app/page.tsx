import Link from "next/link";
import { BadgeLevel } from "@/components/BadgeLevel";
import { EntityEmblem } from "@/components/EntityEmblem";
import {
  getAgencies,
  getGraphData,
  getIndikatorConfig,
  getMeta,
} from "@/lib/data";
import { formatRupiahRingkas, isSampleDataset } from "@/lib/format";
import { getTingkatBarClass, TINGKAT_COPY } from "@/lib/tingkatCopy";
import type { TingkatPerhatian } from "@/lib/types";

export default function HomePage() {
  const meta = getMeta();
  const agencies = getAgencies();
  const graph = getGraphData();
  const indikatorConfig = getIndikatorConfig();
  const isSample = isSampleDataset(meta.versi_data, meta.sumber);

  const tahunMin = meta.tahun.length > 0 ? Math.min(...meta.tahun) : null;
  const tahunMax = meta.tahun.length > 0 ? Math.max(...meta.tahun) : null;
  const tahunFokus =
    (meta as typeof meta & { tahun_fokus?: number | null }).tahun_fokus ??
    tahunMax ??
    2023;

  const sortedAgencies = [...agencies].sort(
    (a, b) => (b.skor ?? -1) - (a.skor ?? -1)
  );
  const topAgency = sortedAgencies[0] ?? null;
  const previewAgencies = sortedAgencies.slice(0, 3);
  const previewVendors = graph.nodes
    .filter((node) => node.type === "vendor")
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);
  const dominantEdgesCount = graph.edges.filter((edge) => edge.dominan).length;

  // Bangun titik kurva area nyata dari 12 instansi berskor teratas (0-100).
  const chartSeries = sortedAgencies
    .filter((item) => item.skor !== null)
    .slice(0, 12);
  const chartWidth = 360;
  const chartHeight = 92;
  const chartPoints = chartSeries.map((item, idx) => {
    const x =
      chartSeries.length > 1
        ? (idx / (chartSeries.length - 1)) * (chartWidth - 16) + 8
        : chartWidth / 2;
    const score = item.skor ?? 0;
    const y = chartHeight - 10 - (score / 100) * (chartHeight - 22);
    return { x, y, nama: item.nama, skor: score };
  });
  const linePath =
    chartPoints.length > 0
      ? chartPoints
          .map(
            (pt, idx) =>
              `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
          )
          .join(" ")
      : "";
  const areaPath =
    chartPoints.length > 0
      ? `${linePath} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)} ${chartHeight - 8} L ${chartPoints[0].x.toFixed(1)} ${chartHeight - 8} Z`
      : "";
  const thresholdHighY = chartHeight - 10 - (67 / 100) * (chartHeight - 22);

  return (
    <main className="flex flex-col">
      {/* Pita Hero terang (#edeff2 Cloud) dengan widget data kanan */}
      <section className="w-full bg-cloud px-4 pb-12 pt-8 sm:px-6 lg:pb-16 lg:pt-12">
        <div className="mx-auto max-w-[1200px]">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
            <div className="flex min-w-0 flex-col justify-between gap-6 lg:col-span-6">
              <div className="space-y-4">
                <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-graphite">
                  SMART GOVERNANCE SDG 16 / {meta.cakupan} / SNAPSHOT{" "}
                  {meta.versi_data}
                </p>

                <h1 className="font-display text-[34px] font-normal leading-[1.28] tracking-[-0.02em] text-pure-black sm:text-[46px] lg:text-[54px]">
                  Peta pola pengadaan pemerintah yang{" "}
                  <span className="rounded-[2px] bg-glacier-tint px-1.5 text-obsidian">
                    bisa dibaca warga
                  </span>
                </h1>
                <p className="max-w-xl text-[16px] font-normal leading-[1.55] text-graphite">
                  Ubah data tender terbuka menjadi peta sederhana: lihat siapa
                  penyedia terbesar di tiap instansi, pola apa yang layak dicek
                  warga lengkap dengan penjelasan wajarnya, lalu buat draf surat
                  pertanyaan PPID.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/graf"
                    className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[2px] bg-pure-black px-6 py-3 text-[15px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
                  >
                    Jelajahi Peta Graf
                  </Link>
                  <Link
                    href="/instansi"
                    className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[2px] border border-pure-black bg-white px-6 py-3 text-[15px] font-medium text-pure-black transition-colors hover:bg-paper"
                  >
                    Lihat Peringkat Instansi
                  </Link>
                  <Link
                    href="/metodologi"
                    className="inline-flex min-h-[44px] items-center justify-center px-2 py-2 text-[14px] font-medium text-pure-black underline decoration-ash underline-offset-4 transition-colors hover:decoration-pure-black"
                  >
                    Pelajari Metodologi
                  </Link>
                </div>
              </div>

              <div
                role="note"
                className="rounded-[2px] border border-mist border-l-2 border-l-pure-black bg-white px-4 py-3 text-[13.5px] font-normal leading-[1.55] text-graphite"
              >
                <span className="font-semibold text-pure-black">
                  Catatan penting:
                </span>{" "}
                Temuan hanya menunjukkan pola yang perlu dicek dan layak
                ditanyakan, bukan tuduhan. Kemungkinan penjelasan lain yang
                wajar selalu perlu diperiksa.
                {isSample
                  ? " Tampilan ini masih memakai data contoh hingga snapshot data nyata terintegrasi."
                  : ""}
              </div>
            </div>

            <aside
              aria-label="Pratinjau konsol jaringan"
              className="flex min-w-0 flex-col gap-4 rounded-[2px] border border-mist bg-white p-4 shadow-[var(--shadow-sm-2)] sm:p-5 lg:col-span-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mist pb-3">
                <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
                  PRATINJAU KONSOL{isSample ? " (CONTOH DATA)" : ""}
                </p>
                <span className="text-[12px] font-medium tabular-nums text-graphite">
                  {graph.nodes.length} node, {dominantEdgesCount} relasi dominan
                </span>
              </div>

              {chartPoints.length > 0 && (
                <div className="rounded-[2px] border border-mist bg-paper p-3.5">
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <span className="text-[11.5px] font-medium uppercase tracking-[0.05em] text-iron">
                      Sebaran Skor 12 Instansi Teratas (Fokus {tahunFokus})
                    </span>
                    <span className="font-sans text-[12px] font-semibold tabular-nums text-pure-black">
                      Puncak {chartPoints[0].skor}/100
                    </span>
                  </div>
                  <svg
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    className="h-24 w-full overflow-visible"
                    role="img"
                    aria-label="Grafik garis sebaran skor 12 instansi teratas dari snapshot aktif"
                  >
                    <line
                      x1="8"
                      y1={thresholdHighY.toFixed(1)}
                      x2={chartWidth - 8}
                      y2={thresholdHighY.toFixed(1)}
                      stroke="#bfbfbf"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                    />
                    <path d={areaPath} fill="#e2e7fc" />
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#4a6cf7"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                    {chartPoints.slice(0, 5).map((pt) => (
                      <circle
                        key={pt.nama}
                        cx={pt.x}
                        cy={pt.y}
                        r="2.8"
                        fill="#ffffff"
                        stroke="#4a6cf7"
                        strokeWidth="1.5"
                      />
                    ))}
                  </svg>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="min-w-0 space-y-1.5">
                  <p className="text-[11.5px] font-medium uppercase tracking-[0.05em] text-iron">
                    Instansi (Persegi)
                  </p>
                  <div className="space-y-1.5">
                    {previewAgencies.map((agency) => (
                      <Link
                        key={agency.id}
                        href={`/graf?node=${encodeURIComponent(agency.id)}`}
                        className="flex min-h-[44px] items-center gap-2.5 rounded-[2px] border border-mist bg-paper p-2 transition-colors hover:border-pure-black hover:bg-white"
                      >
                        <EntityEmblem
                          kind="agency"
                          id={agency.id}
                          name={agency.nama}
                          tingkat={agency.tingkat}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-semibold leading-[1.25] text-pure-black">
                            {agency.nama}
                          </p>
                          <p className="text-[12px] font-medium tabular-nums text-iron">
                            Skor {agency.skor ?? "N/A"} |{" "}
                            {formatRupiahRingkas(agency.total_nilai)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="min-w-0 space-y-1.5">
                  <p className="text-[11.5px] font-medium uppercase tracking-[0.05em] text-iron">
                    Penyedia (Lingkaran)
                  </p>
                  <div className="space-y-1.5">
                    {previewVendors.map((vendor) => (
                      <Link
                        key={vendor.id}
                        href={`/vendor/${encodeURIComponent(vendor.id)}`}
                        className="flex min-h-[44px] items-center gap-2.5 rounded-[2px] border border-mist bg-paper p-2 transition-colors hover:border-pure-black hover:bg-white"
                      >
                        <EntityEmblem
                          kind="vendor"
                          id={vendor.id}
                          name={vendor.label}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-semibold leading-[1.25] text-pure-black">
                            {vendor.label}
                          </p>
                          <p className="text-[12px] font-medium tabular-nums text-iron">
                            {formatRupiahRingkas(vendor.value)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              {topAgency && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-mist bg-paper px-3 py-2 text-[12.5px]">
                  <span className="font-normal text-graphite">
                    Sorotan tertinggi:{" "}
                    <strong className="font-semibold text-pure-black">
                      {topAgency.nama}
                    </strong>
                  </span>
                  <Link
                    href={`/graf?node=${encodeURIComponent(topAgency.id)}`}
                    className="inline-flex min-h-[44px] items-center font-semibold text-pure-black underline decoration-ash underline-offset-4 hover:decoration-pure-black"
                  >
                    Fokus di graf
                  </Link>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 border-t border-mist pt-3">
                <Link
                  href="/metodologi#indikator"
                  className="flex min-h-[44px] flex-col items-center justify-center rounded-[2px] border border-mist bg-paper px-2 py-1.5 text-center leading-[1.2] transition-colors hover:border-pure-black"
                >
                  <span className="text-[12px] font-semibold text-pure-black">
                    I1 Konsentrasi
                  </span>
                  <span className="text-[11.5px] font-medium text-iron">
                    Aktif
                  </span>
                </Link>
                <Link
                  href="/metodologi#indikator"
                  className="flex min-h-[44px] flex-col items-center justify-center rounded-[2px] border border-mist bg-paper px-2 py-1.5 text-center leading-[1.2] transition-colors hover:border-pure-black"
                >
                  <span className="text-[12px] font-semibold text-pure-black">
                    I2 Rasio HPS
                  </span>
                  <span className="text-[11.5px] font-medium text-iron">
                    Aktif
                  </span>
                </Link>
                <Link
                  href="/metodologi#indikator"
                  className={`flex min-h-[44px] flex-col items-center justify-center rounded-[2px] border px-2 py-1.5 text-center leading-[1.2] transition-colors ${
                    indikatorConfig.peserta_tunggal.aktif
                      ? "border-mist bg-paper hover:border-pure-black"
                      : "border-mist bg-cloud hover:border-pure-black"
                  }`}
                >
                  <span
                    className={`text-[12px] font-semibold ${
                      indikatorConfig.peserta_tunggal.aktif
                        ? "text-pure-black"
                        : "text-graphite"
                    }`}
                  >
                    I3 Peserta
                  </span>
                  <span className="text-[11.5px] font-medium text-iron">
                    {indikatorConfig.peserta_tunggal.aktif
                      ? "Aktif"
                      : "Nonaktif"}
                  </span>
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Pita Gelap Obsidian (#1a1a1a): Telemetri Snapshot */}
      <section
        aria-label="Ringkasan statistik snapshot"
        className="w-full border-y border-graphite bg-obsidian px-4 py-12 text-white sm:px-6 lg:py-14"
      >
        <div className="mx-auto max-w-[1200px] space-y-8">
          <div className="grid grid-cols-2 border border-graphite md:grid-cols-4 md:divide-x md:divide-graphite">
            <div className="min-w-0 space-y-1.5 border-b border-r border-graphite p-3.5 sm:p-5 md:border-b-0 md:border-r-0">
              <p className="font-sans text-[22px] font-bold leading-[1.15] tracking-[-0.02em] tabular-nums text-white sm:text-[32px] lg:text-[38px]">
                {meta.n_paket.toLocaleString("id-ID")}
              </p>
              <p className="text-[11.5px] font-medium uppercase tracking-[0.05em] text-mist sm:text-[12px] sm:tracking-[0.06em]">
                {isSample ? "PAKET CONTOH" : "PAKET TERCATAT"}
              </p>
            </div>
            <div className="min-w-0 space-y-1.5 border-b border-graphite p-3.5 sm:p-5 md:border-b-0">
              <p className="whitespace-nowrap font-sans text-[22px] font-bold leading-[1.15] tracking-[-0.02em] tabular-nums text-white sm:text-[32px] lg:text-[38px]">
                {formatRupiahRingkas(meta.total_nilai)}
              </p>
              <p className="text-[11.5px] font-medium uppercase tracking-[0.05em] text-mist sm:text-[12px] sm:tracking-[0.06em]">
                TOTAL NILAI KONTRAK
              </p>
            </div>
            <div className="min-w-0 space-y-1.5 border-r border-graphite p-3.5 sm:p-5 md:border-r-0">
              <p className="font-sans text-[22px] font-bold leading-[1.15] tracking-[-0.02em] tabular-nums text-white sm:text-[32px] lg:text-[38px]">
                {meta.n_instansi.toLocaleString("id-ID")}
              </p>
              <p className="text-[11.5px] font-medium uppercase tracking-[0.05em] text-mist sm:text-[12px] sm:tracking-[0.06em]">
                {isSample ? "INSTANSI CONTOH" : "INSTANSI PUBLIK"}
              </p>
            </div>
            <div className="min-w-0 space-y-1.5 p-3.5 sm:p-5">
              <p className="font-sans text-[22px] font-bold leading-[1.15] tracking-[-0.02em] tabular-nums text-white sm:text-[32px] lg:text-[38px]">
                {tahunMin === null ? (
                  "Belum tersedia"
                ) : tahunMin === tahunMax ? (
                  tahunMin
                ) : (
                  <span className="inline-flex items-baseline whitespace-nowrap">
                    <span>{tahunMin}</span>
                    <span className="mx-0.5 sm:mx-1">-</span>
                    <span>{tahunMax}</span>
                  </span>
                )}
              </p>
              <p className="text-[11.5px] font-medium uppercase tracking-[0.05em] text-mist sm:text-[12px] sm:tracking-[0.06em]">
                RENTANG TAHUN
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-graphite pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-2xl text-[15px] font-normal leading-[1.55] text-mist">
              Skor dan indikator I1-I2 dihitung dari{" "}
              <strong className="font-semibold text-white">
                tahun fokus {tahunFokus}
              </strong>{" "}
              (kelengkapan pagu RUP paling utuh), sementara peta jaringan dan
              daftar penyedia merangkum periode {tahunMin ?? 2019}-
              {tahunMax ?? tahunFokus}.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/bandingkan"
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[2px] bg-white px-5 py-2.5 text-[14px] font-medium text-pure-black transition-colors hover:bg-glacier-tint"
              >
                Bandingkan Instansi
              </Link>
              <Link
                href="/vendor"
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[2px] border border-ash bg-transparent px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:border-white"
              >
                Telusuri Penyedia
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Pita Terang (#f7f8fa Paper): Kartu Instansi Teratas */}
      <section className="w-full border-b border-mist bg-paper px-4 py-14 sm:px-6 lg:py-16">
        <div className="mx-auto max-w-[1200px]">
          <div className="flex flex-col gap-4 border-b border-mist pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-[28px] font-normal leading-[1.2] tracking-[-0.015em] text-pure-black sm:text-[32px]">
                Instansi pada Snapshot Aktif
              </h2>
              <p className="text-[15.5px] font-normal leading-[1.55] text-iron">
                Tiga instansi teratas menurut skor pola tahun fokus{" "}
                {tahunFokus} dari {agencies.length} instansi pada cakupan{" "}
                {meta.cakupan}. Pilih instansi untuk membaca kartu indikator,
                kemungkinan penjelasan lain, atau membuka posisinya di peta
                graf.
              </p>
            </div>
            <Link
              href="/instansi"
              className="inline-flex min-h-[44px] w-fit items-center justify-center whitespace-nowrap rounded-[2px] bg-pure-black px-5 py-2.5 text-[14px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
            >
              Semua Peringkat ({agencies.length})
            </Link>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {previewAgencies.map((agency) => {
              const skor = agency.skor ?? 0;
              const barColor = getTingkatBarClass(agency.tingkat);

              return (
                <article
                  key={agency.id}
                  className="flex h-full flex-col justify-between gap-5 rounded-[2px] border border-mist bg-white p-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <EntityEmblem
                        kind="agency"
                        id={agency.id}
                        name={agency.nama}
                        tingkat={agency.tingkat}
                        size="md"
                      />
                      <BadgeLevel tingkat={agency.tingkat} />
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-sans text-[18px] font-bold leading-[1.28] text-pure-black">
                        <Link
                          href={`/instansi/${agency.id}`}
                          className="hover:underline"
                        >
                          {agency.nama}
                        </Link>
                      </h3>
                      <p className="text-[13px] font-medium text-iron">
                        {agency.wilayah ? `${agency.wilayah} | ` : ""}
                        {agency.n_paket.toLocaleString("id-ID")} paket |{" "}
                        {formatRupiahRingkas(agency.total_nilai)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-mist pt-4">
                    <div className="flex items-baseline justify-between text-[13.5px]">
                      <span className="font-medium text-iron">
                        {isSample ? "Skor pola contoh" : "Skor pola"}
                      </span>
                      <span className="font-sans text-[16px] font-bold tabular-nums text-pure-black">
                        {agency.skor !== null
                          ? `${agency.skor} / 100`
                          : "Belum cukup"}
                      </span>
                    </div>
                    {agency.skor !== null && (
                      <div
                        aria-hidden="true"
                        className="h-2 w-full overflow-hidden rounded-[2px] border border-mist bg-paper"
                      >
                        <div
                          className={`h-full ${barColor}`}
                          style={{
                            width: `${Math.min(Math.max(skor, 6), 100)}%`,
                          }}
                        />
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <Link
                        href={`/instansi/${agency.id}`}
                        className="inline-flex min-h-[44px] items-center rounded-[2px] bg-pure-black px-4 py-2 text-[13.5px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
                      >
                        Buka Temuan
                      </Link>
                      <Link
                        href={`/graf?node=${encodeURIComponent(agency.id)}`}
                        className="inline-flex min-h-[44px] items-center rounded-[2px] border border-mist bg-white px-4 py-2 text-[13.5px] font-medium text-pure-black transition-colors hover:border-pure-black"
                      >
                        Lihat di Graf
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pita Penutup Gelap (#1a1a1a): Ajakan Tindak Lanjut PPID */}
      <section className="w-full bg-obsidian px-4 py-14 text-white sm:px-6">
        <div className="mx-auto max-w-[1200px] space-y-10">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-[28px] font-normal leading-[1.28] tracking-[-0.015em] text-white sm:text-[34px]">
                Siapkan pertanyaan resmi{" "}
                <span className="rounded-[2px] bg-glacier-tint px-1.5 text-obsidian">
                  berbasis fakta terbuka
                </span>
              </h2>
              <p className="text-[15.5px] font-normal leading-[1.55] text-mist">
                Susun draf permohonan informasi publik sesuai UU No. 14 Tahun
                2008 langsung di browser tanpa login atau penyimpanan data
                pribadi.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/permohonan"
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[2px] bg-white px-6 py-3 text-[15px] font-medium text-pure-black transition-colors hover:bg-glacier-tint"
              >
                Buat Draf PPID
              </Link>
              <Link
                href="/metodologi"
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[2px] border border-ash bg-transparent px-6 py-3 text-[15px] font-medium text-white transition-colors hover:border-white"
              >
                Pelajari Metodologi
              </Link>
            </div>
          </div>

          <div className="rounded-[2px] border border-graphite bg-[#222222] p-5 sm:p-6">
            <div className="flex flex-col gap-2 border-b border-graphite pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-glacier-tint">
                  PANDUAN CEPAT UNTUK WARGA
                </p>
                <h3 className="font-sans text-[19px] font-bold tracking-[-0.01em] text-white sm:text-[21px]">
                  Arti Tingkat Perhatian
                </h3>
              </div>
              <Link
                href="/metodologi#ringkas-warga"
                className="inline-flex min-h-[44px] w-fit items-center text-[13px] font-medium text-glacier-tint underline decoration-graphite underline-offset-4 hover:text-white"
              >
                Baca cara hitung lengkap
              </Link>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {(["tinggi", "sedang", "rendah"] as TingkatPerhatian[]).map(
                (level) => {
                  const info = TINGKAT_COPY[level];
                  return (
                    <div
                      key={level}
                      className="space-y-2 rounded-[2px] border border-graphite bg-obsidian p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <BadgeLevel tingkat={level} />
                        <span className="text-[12px] font-medium text-mist">
                          {info.warnaLabel}
                        </span>
                      </div>
                      <p className="text-[13.5px] font-semibold text-white">
                        {info.ringkas}
                      </p>
                      <p className="text-[13px] font-normal leading-[1.55] text-mist">
                        {info.alasanAwam}
                      </p>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
