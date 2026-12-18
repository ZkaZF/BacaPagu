"use client";

import Link from "next/link";
import { BadgeLevel } from "@/components/BadgeLevel";
import { EntityEmblem } from "@/components/EntityEmblem";
import { formatPersen, formatRupiahRingkas } from "@/lib/format";
import {
  getScorePctBarClass,
  getTingkatAlasanAwam,
} from "@/lib/tingkatCopy";
import type {
  AgencyQuickDetail,
  AgencySummary,
  GraphData,
  GraphNode,
  IndikatorConfigMap,
  IndikatorMap,
} from "@/lib/types";

interface GraphQuickPanelProps {
  selectedNode: GraphNode | null;
  agencyMap: Map<string, AgencySummary>;
  agencyQuickDetails: Record<string, AgencyQuickDetail>;
  graph: GraphData;
  indikatorConfig: IndikatorConfigMap;
  tahunFokus?: number;
  isSample: boolean;
}

const INDICATOR_ROWS: {
  key: keyof Pick<IndikatorMap, "konsentrasi" | "rasio_hps" | "peserta_tunggal">;
  label: string;
}[] = [
  { key: "konsentrasi", label: "Konsentrasi pemenang" },
  { key: "rasio_hps", label: "Kontrak mendekati HPS" },
  { key: "peserta_tunggal", label: "Peserta tunggal" },
];

export function GraphQuickPanel({
  selectedNode,
  agencyMap,
  agencyQuickDetails,
  graph,
  indikatorConfig,
  tahunFokus = 2023,
  isSample,
}: GraphQuickPanelProps) {
  if (!selectedNode) {
    return (
      <aside
        aria-label="Panel ringkasan node"
        className="flex flex-col justify-between gap-5 rounded-[2px] border border-mist bg-white p-5 text-obsidian lg:sticky lg:top-[84px] lg:self-start"
      >
        <div className="space-y-2.5">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
            PANEL RINGKASAN{isSample ? " (CONTOH DATA)" : ""}
          </p>
          <h3 className="font-sans text-[18px] font-bold leading-[1.3] text-pure-black">
            Pilih instansi atau penyedia pada peta graf
          </h3>
          <p className="text-[14px] font-normal leading-[1.55] text-iron">
            Klik persegi berlogo instansi untuk membaca skor pola dan indikator,
            atau klik lingkaran perusahaan untuk melihat profil penyedia secara
            deskriptif tanpa skor.
          </p>
        </div>

        <div className="rounded-[2px] border border-mist bg-paper p-3.5 text-[13px] font-normal leading-[1.5] text-graphite">
          Temuan hanya menampilkan pola statistik yang layak ditanyakan, bukan
          tuduhan.
        </div>
      </aside>
    );
  }

  if (selectedNode.type === "agency") {
    const agency = agencyMap.get(selectedNode.id);
    const detail = agencyQuickDetails[selectedNode.id];
    const skor = agency?.skor ?? null;
    const displayName = agency?.nama ?? selectedNode.label;
    const tingkat = agency?.tingkat ?? selectedNode.tingkat;

    return (
      <aside
        aria-label="Ringkasan instansi terpilih"
        className="flex h-full flex-col justify-between gap-2.5 rounded-[2px] border border-mist bg-white p-3.5 text-obsidian"
      >
        <div className="space-y-2.5">
          <div className="space-y-1.5 border-b border-mist pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron">
                INSTANSI TERPILIH{isSample ? " (CONTOH)" : ""}
              </p>
              <BadgeLevel tingkat={tingkat} />
            </div>

            <div className="flex items-center gap-2.5">
              <EntityEmblem
                kind="agency"
                id={selectedNode.id}
                name={displayName}
                tingkat={tingkat}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <h3 className="font-sans text-[15.5px] font-bold leading-[1.25] text-pure-black">
                  {displayName}
                </h3>
                {agency?.wilayah && (
                  <p className="text-[12px] font-medium text-iron">
                    {agency.wilayah}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-[2px] border border-mist bg-paper px-3 py-2 text-[12px] font-normal leading-[1.48] text-graphite">
            <span className="font-semibold text-pure-black">
              Arti tanda ini:{" "}
            </span>
            {getTingkatAlasanAwam(tingkat)}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-[2px] border border-mist bg-paper px-2 py-1.5">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-iron">
                Skor ({tahunFokus})
              </p>
              <p className="whitespace-nowrap font-sans text-[14px] font-bold tabular-nums text-pure-black">
                {skor !== null ? `${skor}/100` : "N/A"}
              </p>
            </div>
            <div className="rounded-[2px] border border-mist bg-paper px-2 py-1.5">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-iron">
                Paket
              </p>
              <p className="whitespace-nowrap font-sans text-[14px] font-bold tabular-nums text-pure-black">
                {(agency?.n_paket ?? 0).toLocaleString("id-ID")}
              </p>
            </div>
            <div className="rounded-[2px] border border-mist bg-paper px-2 py-1.5">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-iron">
                Nilai
              </p>
              <p className="whitespace-nowrap font-sans text-[14px] font-bold tabular-nums text-pure-black">
                {formatRupiahRingkas(agency?.total_nilai ?? selectedNode.value)}
              </p>
            </div>
          </div>

          {detail && (
            <div className="space-y-1.5 rounded-[2px] border border-mist bg-paper p-2.5">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron">
                Ringkasan Indikator ({tahunFokus})
              </p>
              <div className="space-y-1.5">
                {INDICATOR_ROWS.map((row) => {
                  const item = detail.indikator[row.key];
                  const isActive = indikatorConfig[row.key].aktif;
                  const isOk = item.status === "ok" && item.nilai !== null;
                  const pct = isOk ? Math.round((item.skor ?? 0) * 100) : 0;

                  return (
                    <div key={row.key} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="font-medium text-graphite">
                          {row.label}
                        </span>
                        <span className="font-semibold tabular-nums text-pure-black">
                          {!isActive
                            ? "Nonaktif"
                            : isOk && item.nilai !== null
                              ? formatPersen(item.nilai)
                              : item.status === "sampel_kurang"
                                ? "Belum cukup"
                                : "Belum tersedia"}
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="h-1.5 w-full overflow-hidden rounded-[2px] border border-mist bg-white"
                      >
                        {isOk && (
                          <div
                            className={`h-full rounded-[2px] ${getScorePctBarClass(pct)}`}
                            style={{
                              width:
                                pct === 0
                                  ? "0%"
                                  : `${Math.min(Math.max(pct, 2), 100)}%`,
                            }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {detail?.topVendor && (
            <div className="rounded-[2px] border border-mist bg-paper px-2.5 py-2">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.05em] text-iron">
                Penyedia Teratas (Deskriptif)
              </p>
              <div className="mt-1.5 flex items-center gap-2.5">
                <EntityEmblem
                  kind="vendor"
                  id={detail.topVendor.vendorId}
                  name={detail.topVendor.vendorNama}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/vendor/${detail.topVendor.vendorId}`}
                    className="block truncate text-[12.5px] font-semibold text-pure-black hover:underline"
                  >
                    {detail.topVendor.vendorNama}
                  </Link>
                  <p className="text-[12px] font-medium tabular-nums text-iron">
                    {formatRupiahRingkas(detail.topVendor.nilai)} (
                    {formatPersen(detail.topVendor.porsi)})
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-0.5 border-t border-mist pt-2.5">
          <Link
            href={`/instansi/${selectedNode.id}`}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[2px] bg-pure-black px-4 py-2 text-[13.5px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
          >
            Buka Detail &amp; Kartu Temuan
          </Link>
          <Link
            href="/metodologi"
            className="inline-flex min-h-[44px] w-full items-center justify-center text-center text-[12px] font-medium text-graphite underline decoration-ash underline-offset-4 transition-colors hover:text-pure-black hover:decoration-pure-black"
          >
            Mengapa skor ini muncul? Baca Metodologi
          </Link>
        </div>
      </aside>
    );
  }

  // Vendor nodes stay descriptive only; never show scores or attention levels.
  const relatedEdges = graph.edges.filter(
    (edge) => edge.target === selectedNode.id || edge.source === selectedNode.id
  );
  const totalContracts = relatedEdges.reduce((acc, edge) => acc + edge.count, 0);

  return (
    <aside
      aria-label="Ringkasan penyedia terpilih"
      className="scroll-rail flex h-full flex-col justify-between gap-3 rounded-[2px] border border-mist bg-white p-4 text-obsidian lg:max-h-[calc(100dvh-180px)] lg:overflow-y-auto"
    >
      <div className="space-y-4">
        <div className="space-y-2.5 border-b border-mist pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron">
              PENYEDIA TERPILIH (DESKRIPTIF)
            </p>
            <span className="inline-flex items-center rounded-[2px] border border-mist bg-paper px-2.5 py-1 text-[11.5px] font-medium text-graphite">
              Tanpa skor
            </span>
          </div>

          <div className="flex items-start gap-3">
            <EntityEmblem
              kind="vendor"
              id={selectedNode.id}
              name={selectedNode.label}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <h3 className="font-sans text-[17px] font-bold leading-[1.25] text-pure-black">
                {selectedNode.label}
              </h3>
              {isSample && (
                <p className="mt-0.5 text-[12px] font-medium text-iron">
                  Data contoh
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-[2px] border border-mist bg-paper px-3 py-2">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-iron">
              Nilai
            </p>
            <p className="mt-0.5 whitespace-nowrap font-sans text-[14.5px] font-bold tabular-nums text-pure-black">
              {formatRupiahRingkas(selectedNode.value)}
            </p>
          </div>
          <div className="rounded-[2px] border border-mist bg-paper px-3 py-2">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-iron">
              Instansi
            </p>
            <p className="mt-0.5 whitespace-nowrap font-sans text-[14.5px] font-bold tabular-nums text-pure-black">
              {relatedEdges.length}
            </p>
          </div>
          <div className="rounded-[2px] border border-mist bg-paper px-3 py-2">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-iron">
              Kontrak
            </p>
            <p className="mt-0.5 whitespace-nowrap font-sans text-[14.5px] font-bold tabular-nums text-pure-black">
              {totalContracts}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron">
            Instansi Pemberi Kerja
          </p>
          <ul className="space-y-2">
            {relatedEdges.map((edge) => {
              const agencyId =
                edge.source === selectedNode.id ? edge.target : edge.source;
              const agency = agencyMap.get(agencyId);
              return (
                <li
                  key={`${edge.source}-${edge.target}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-mist bg-paper px-3 py-2 text-[13px]"
                >
                  <Link
                    href={`/instansi/${agencyId}`}
                    className="min-w-0 font-semibold text-pure-black hover:underline"
                  >
                    {agency?.nama ?? agencyId}
                  </Link>
                  <span className="shrink-0 text-[12px] font-medium tabular-nums text-iron">
                    {formatRupiahRingkas(edge.value)} ({edge.count} paket)
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="rounded-[2px] border border-mist bg-paper p-3 text-[12.5px] font-normal leading-[1.5] text-graphite">
          Hanya instansi publik yang diberi skor pola. Penyedia ditampilkan
          secara deskriptif berdasarkan data kontrak terbuka.
        </p>
      </div>

      <div className="border-t border-mist pt-3">
        <Link
          href={`/vendor/${selectedNode.id}`}
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[2px] bg-pure-black px-5 py-2.5 text-[14px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
        >
          Lihat Profil Penyedia
        </Link>
      </div>
    </aside>
  );
}
