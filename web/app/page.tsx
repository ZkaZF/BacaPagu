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

  return (
    <main className="mx-auto max-w-[1200px] space-y-12 px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
      <div className="flex flex-col justify-center space-y-6 lg:min-h-[calc(100dvh-118px)] lg:space-y-7">
        <section className="space-y-3">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
            SMART GOVERNANCE · SDG 16 · {meta.cakupan} · SNAPSHOT{" "}
            {meta.versi_data}
          </p>

          <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-8">
            <div className="flex flex-col justify-between gap-4 lg:col-span-7">
              <div className="space-y-3">
                <h1 className="font-display text-[34px] font-extrabold leading-[1.05] tracking-[-0.03em] text-pure-white sm:text-[46px] lg:text-[52px]">
                  Peta pola pengadaan pemerintah yang bisa dibaca warga
                </h1>
                <p className="max-w-2xl text-[15.5px] font-medium leading-[1.5] text-fog-border sm:text-[16.5px]">
                  Ubah data tender terbuka menjadi peta sederhana: lihat siapa
                  penyedia terbesar di tiap instansi, pola apa yang layak dicek
                  warga lengkap dengan penjelasan wajarnya, lalu buat draf surat
                  pertanyaan PPID.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/graf"
                    className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[56px] bg-neon-pulse px-6 py-2.5 text-[14.5px] font-bold tracking-[-0.015em] text-obsidian-shell transition-opacity hover:opacity-90"
                  >
                    Jelajahi Peta Graf
                  </Link>
                  <Link
                    href="/instansi"
                    className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[56px] bg-deep-abyss px-6 py-2.5 text-[14.5px] font-bold tracking-[-0.015em] text-pure-white transition-colors hover:bg-graphite-fill"
                  >
                    Lihat Peringkat Instansi
                  </Link>
                  <Link
                    href="/metodologi"
                    className="inline-flex min-h-[44px] items-center justify-center px-3 py-2 text-[14px] font-bold text-mint-whisper underline decoration-graphite-fill underline-offset-4 transition-colors hover:text-pure-white hover:decoration-pure-white"
                  >
                    Pelajari Metodologi
                  </Link>
                </div>
              </div>

              <div
                role="note"
                className="rounded-[14px] bg-deep-abyss px-5 py-3.5 text-[13px] font-medium leading-[1.52] text-fog-border"
              >
                <span className="font-bold text-pure-white">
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
              className="flex h-full flex-col justify-between gap-3.5 rounded-[24px] bg-deep-abyss p-5 lg:col-span-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
                  PRATINJAU KONSOL{isSample ? " · CONTOH DATA" : ""}
                </p>
                <span className="text-[12px] font-semibold tabular-nums text-fog-border">
                  {graph.nodes.length} node · {dominantEdgesCount} relasi
                  dominan
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-2.5 rounded-[16px] bg-charcoal p-3.5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[12px] font-bold uppercase tracking-[0.05em] text-fog-border">
                    <span>Instansi (Persegi)</span>
                    <span>Penyedia (Lingkaran)</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-2">
                      {previewAgencies.map((agency) => (
                        <Link
                          key={agency.id}
                          href={`/graf?node=${encodeURIComponent(agency.id)}`}
                          className="flex min-h-[46px] items-center gap-2 rounded-[12px] bg-deep-abyss p-2 transition-colors hover:bg-obsidian-shell"
                        >
                          <EntityEmblem
                            kind="agency"
                            id={agency.id}
                            name={agency.nama}
                            tingkat={agency.tingkat}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-bold leading-[1.2] text-pure-white">
                              {agency.nama}
                            </p>
                            <p className="text-[12px] font-semibold tabular-nums text-fog-border">
                              Skor {agency.skor ?? "N/A"} ·{" "}
                              {formatRupiahRingkas(agency.total_nilai)}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>

                    <div className="space-y-2">
                      {previewVendors.map((vendor) => (
                        <Link
                          key={vendor.id}
                          href={`/vendor/${encodeURIComponent(vendor.id)}`}
                          className="flex min-h-[46px] items-center gap-2 rounded-[12px] bg-deep-abyss p-2 transition-colors hover:bg-obsidian-shell"
                        >
                          <EntityEmblem
                            kind="vendor"
                            id={vendor.id}
                            name={vendor.label}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-bold leading-[1.2] text-pure-white">
                              {vendor.label}
                            </p>
                            <p className="text-[12px] font-semibold tabular-nums text-fog-border">
                              {formatRupiahRingkas(vendor.value)}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                {topAgency && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-obsidian-shell px-3 py-2 text-[12px]">
                    <span className="font-semibold text-fog-border">
                      Sorotan tertinggi:{" "}
                      <strong className="font-bold text-pure-white">
                        {topAgency.nama}
                      </strong>
                    </span>
                    <Link
                      href={`/graf?node=${encodeURIComponent(topAgency.id)}`}
                      className="inline-flex min-h-[44px] items-center font-bold text-neon-pulse hover:underline"
                    >
                      Fokus di graf
                    </Link>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <Link
                  href="/metodologi#indikator"
                  className="flex min-h-[44px] items-center justify-center rounded-[12px] bg-mint-whisper px-2 py-1.5 text-center text-[12px] font-bold leading-[1.2] text-obsidian-shell transition-opacity hover:opacity-90"
                >
                  Konsentrasi
                </Link>
                <Link
                  href="/metodologi#indikator"
                  className="flex min-h-[44px] items-center justify-center rounded-[12px] bg-mint-whisper px-2 py-1.5 text-center text-[12px] font-bold leading-[1.2] text-obsidian-shell transition-opacity hover:opacity-90"
                >
                  Rasio HPS
                </Link>
                <Link
                  href="/metodologi#indikator"
                  className={`flex min-h-[44px] items-center justify-center rounded-[12px] px-2 py-1.5 text-center text-[12px] font-bold leading-[1.2] transition-opacity hover:opacity-90 ${
                    indikatorConfig.peserta_tunggal.aktif
                      ? "bg-signal-yellow text-obsidian-shell"
                      : "bg-charcoal text-fog-border"
                  }`}
                >
                  {indikatorConfig.peserta_tunggal.aktif
                    ? "Peserta Tunggal"
                    : "I3 Nonaktif"}
                </Link>
              </div>
            </aside>
          </div>
        </section>

        <section
          aria-label="Ringkasan statistik snapshot"
          className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-graphite-fill/70 py-5 md:grid-cols-4"
        >
          <div className="space-y-1">
            <p className="font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.025em] tabular-nums text-neon-pulse sm:text-[42px]">
              {meta.n_paket.toLocaleString("id-ID")}
            </p>
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-fog-border">
              {isSample ? "PAKET CONTOH" : "PAKET TERCATAT"}
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.025em] tabular-nums text-neon-pulse sm:text-[42px]">
              {formatRupiahRingkas(meta.total_nilai)}
            </p>
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-fog-border">
              TOTAL NILAI KONTRAK
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.025em] tabular-nums text-neon-pulse sm:text-[42px]">
              {meta.n_instansi.toLocaleString("id-ID")}
            </p>
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-fog-border">
              {isSample ? "INSTANSI CONTOH" : "INSTANSI PUBLIK"}
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.025em] tabular-nums text-neon-pulse sm:text-[42px]">
              {tahunMin === null ? (
                "Belum tersedia"
              ) : tahunMin === tahunMax ? (
                tahunMin
              ) : (
                <span className="inline-flex items-baseline whitespace-nowrap">
                  <span>{tahunMin}</span>
                  <span className="mx-1.5">–</span>
                  <span>{tahunMax}</span>
                </span>
              )}
            </p>
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-fog-border">
              RENTANG TAHUN
            </p>
          </div>
        </section>
      </div>

      <section className="rounded-[28px] bg-mint-frost p-6 text-obsidian-shell shadow-[var(--shadow-md)] sm:p-10 lg:rounded-[60px]">
        <div className="flex flex-col gap-4 border-b border-fog-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-[26px] font-extrabold leading-[1.12] tracking-[-0.03em] text-obsidian-shell sm:text-[34px]">
              Instansi dengan Skor Pola Tertinggi
            </h2>
            <p className="text-[15px] font-medium leading-[1.55] text-graphite-fill">
              Tiga instansi teratas menurut skor pola tahun fokus {tahunFokus}{" "}
              dari {agencies.length} instansi pada cakupan {meta.cakupan}. Pilih
              instansi untuk membaca kartu indikator, kemungkinan penjelasan
              lain, atau membuka posisinya di peta graf.
            </p>
          </div>
          <Link
            href="/instansi"
            className="inline-flex min-h-[44px] w-fit items-center justify-center whitespace-nowrap rounded-[56px] bg-obsidian-shell px-6 py-2.5 text-[14px] font-bold text-pure-white transition-opacity hover:opacity-90"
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
                className="flex h-full flex-col justify-between gap-5 rounded-[20px] bg-pure-white p-5 sm:p-6"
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
                    <h3 className="font-display text-[19px] font-bold leading-[1.22] tracking-[-0.02em] text-obsidian-shell">
                      <Link
                        href={`/instansi/${agency.id}`}
                        className="hover:underline"
                      >
                        {agency.nama}
                      </Link>
                    </h3>
                    <p className="text-[13px] font-semibold text-graphite-fill">
                      {agency.wilayah ? `${agency.wilayah} · ` : ""}
                      {agency.n_paket.toLocaleString("id-ID")} paket ·{" "}
                      {formatRupiahRingkas(agency.total_nilai)}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 border-t border-fog-border pt-4">
                  <div className="flex items-baseline justify-between text-[13.5px]">
                    <span className="font-semibold text-graphite-fill">
                      {isSample ? "Skor pola contoh" : "Skor pola"}
                    </span>
                    <span className="font-display text-[16px] font-extrabold tabular-nums text-obsidian-shell">
                      {agency.skor !== null
                        ? `${agency.skor} / 100`
                        : "Belum cukup"}
                    </span>
                  </div>
                  {agency.skor !== null && (
                    <div
                      aria-hidden="true"
                      className="h-2.5 w-full overflow-hidden rounded-[56px] bg-mint-frost"
                    >
                      <div
                        className={`h-full rounded-[56px] ${barColor}`}
                        style={{
                          width:
                            skor === 0
                              ? "0%"
                              : `${Math.min(Math.max(skor, 2), 100)}%`,
                        }}
                      />
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <Link
                      href={`/instansi/${agency.id}`}
                      className="inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-4 py-2 text-[13px] font-bold text-pure-white transition-opacity hover:opacity-90"
                    >
                      Buka Temuan
                    </Link>
                    <Link
                      href={`/graf?node=${encodeURIComponent(agency.id)}`}
                      className="inline-flex min-h-[44px] items-center rounded-[56px] bg-mint-frost px-4 py-2 text-[13px] font-bold text-obsidian-shell transition-colors hover:bg-mint-whisper"
                    >
                      Lihat di Graf
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-8 rounded-[20px] bg-pure-white p-5 sm:p-6">
          <div className="flex flex-col gap-2 border-b border-fog-border pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                PANDUAN CEPAT UNTUK WARGA
              </p>
              <h3 className="font-display text-[19px] font-extrabold tracking-[-0.02em] text-obsidian-shell sm:text-[21px]">
                Arti Warna Tingkat Perhatian
              </h3>
            </div>
            <Link
              href="/metodologi#ringkas-warga"
              className="inline-flex min-h-[44px] w-fit items-center text-[13px] font-bold text-obsidian-shell underline decoration-graphite-fill underline-offset-4 hover:decoration-obsidian-shell"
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
                    className="space-y-2 rounded-[16px] bg-mint-frost p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <BadgeLevel tingkat={level} />
                      <span className="text-[12px] font-bold text-graphite-fill">
                        {info.warnaLabel}
                      </span>
                    </div>
                    <p className="text-[13.5px] font-bold text-obsidian-shell">
                      {info.ringkas}
                    </p>
                    <p className="text-[13px] font-medium leading-[1.52] text-graphite-fill">
                      {info.alasanAwam}
                    </p>
                  </div>
                );
              }
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
