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
        className="flex flex-col justify-between gap-5 rounded-[20px] bg-deep-abyss p-6 text-pure-white lg:sticky lg:top-[84px] lg:self-start"
      >
        <div className="space-y-3">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
            PANEL RINGKASAN{isSample ? " · CONTOH DATA" : ""}
          </p>
          <h3 className="font-display text-[20px] font-bold leading-[1.2] tracking-[-0.02em] text-pure-white">
            Pilih instansi atau penyedia pada peta graf
          </h3>
          <p className="text-[14px] font-medium leading-[1.55] text-fog-border">
            Klik persegi berlogo instansi untuk melihat skor pola dan indikator,
            atau klik lingkaran berlogo perusahaan untuk melihat profil penyedia
            secara deskriptif tanpa skor.
          </p>
        </div>

        <div className="rounded-[12px] bg-charcoal p-4 text-[13px] font-medium text-fog-border">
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
        className="scroll-rail flex h-full flex-col justify-between gap-2 rounded-[20px] bg-deep-abyss p-3.5 text-pure-white lg:overflow-y-auto"
      >
        <div className="space-y-2">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
                INSTANSI TERPILIH{isSample ? " · CONTOH" : ""}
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
                <h3 className="font-display text-[15.5px] font-extrabold leading-[1.15] tracking-[-0.02em] text-pure-white">
                  {displayName}
                </h3>
                {agency?.wilayah && (
                  <p className="text-[12px] font-semibold text-fog-border">
                    {agency.wilayah}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-[10px] bg-charcoal px-3 py-2 text-[12px] font-medium leading-[1.48] text-fog-border">
            <span className="font-bold text-pure-white">Arti tanda ini: </span>
            {getTingkatAlasanAwam(tingkat)}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <div className="rounded-[10px] bg-charcoal px-2.5 py-1.5">
              <p className="text-[12px] font-bold uppercase tracking-[0.04em] text-fog-border">
                Skor ({tahunFokus})
              </p>
              <p className="whitespace-nowrap font-display text-[13.5px] font-extrabold tabular-nums text-pure-white">
                {skor !== null ? `${skor}/100` : "N/A"}
              </p>
            </div>
            <div className="rounded-[10px] bg-charcoal px-2.5 py-1.5">
              <p className="text-[12px] font-bold uppercase tracking-[0.04em] text-fog-border">
                Paket
              </p>
              <p className="whitespace-nowrap font-display text-[13.5px] font-extrabold tabular-nums text-pure-white">
                {(agency?.n_paket ?? 0).toLocaleString("id-ID")}
              </p>
            </div>
            <div className="rounded-[10px] bg-charcoal px-2.5 py-1.5">
              <p className="text-[12px] font-bold uppercase tracking-[0.04em] text-fog-border">
                Nilai
              </p>
              <p className="whitespace-nowrap font-display text-[13.5px] font-extrabold tabular-nums text-pure-white">
                {formatRupiahRingkas(agency?.total_nilai ?? selectedNode.value)}
              </p>
            </div>
          </div>

          {detail && (
            <div className="space-y-1.5 rounded-[12px] bg-charcoal p-2.5">
              <p className="text-[12px] font-bold uppercase tracking-[0.05em] text-mint-whisper">
                Ringkasan Indikator ({tahunFokus})
              </p>
              <div className="space-y-1.5">
                {INDICATOR_ROWS.map((row) => {
                  const item = detail.indikator[row.key];
                  const isActive = indikatorConfig[row.key].aktif;
                  const isOk = item.status === "ok" && item.nilai !== null;
                  const pct = isOk ? Math.round((item.skor ?? 0) * 100) : 0;

                  return (
                    <div key={row.key} className="space-y-0.5">
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="font-semibold text-fog-border">
                          {row.label}
                        </span>
                        <span className="font-bold tabular-nums text-pure-white">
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
                        className="h-1.5 w-full overflow-hidden rounded-[56px] bg-deep-abyss"
                      >
                        {isOk && (
                          <div
                            className={`h-full rounded-[56px] ${getScorePctBarClass(pct)}`}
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
            <div className="rounded-[12px] bg-charcoal px-2.5 py-2">
              <p className="text-[12px] font-bold uppercase tracking-[0.05em] text-fog-border">
                Penyedia Teratas (Deskriptif)
              </p>
              <div className="mt-1 flex items-center gap-2">
                <EntityEmblem
                  kind="vendor"
                  id={detail.topVendor.vendorId}
                  name={detail.topVendor.vendorNama}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/vendor/${detail.topVendor.vendorId}`}
                    className="block truncate text-[12px] font-bold text-mint-whisper hover:underline"
                  >
                    {detail.topVendor.vendorNama}
                  </Link>
                  <p className="text-[12px] font-semibold tabular-nums text-fog-border">
                    {formatRupiahRingkas(detail.topVendor.nilai)} (
                    {formatPersen(detail.topVendor.porsi)})
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1 border-t border-graphite-fill/60 pt-2">
          <Link
            href={`/instansi/${selectedNode.id}`}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[56px] bg-neon-pulse px-4 py-1.5 text-[12.5px] font-bold tracking-[-0.01em] text-obsidian-shell transition-opacity hover:opacity-90"
          >
            Buka Detail &amp; Kartu Temuan
          </Link>
          <Link
            href="/metodologi"
            className="inline-flex min-h-[44px] w-full items-center justify-center text-center text-[12px] font-semibold text-fog-border underline decoration-graphite-fill underline-offset-4 transition-colors hover:text-pure-white hover:decoration-pure-white"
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
      className="scroll-rail flex h-full flex-col justify-between gap-3 rounded-[20px] bg-deep-abyss p-4 text-pure-white lg:max-h-[calc(100dvh-180px)] lg:overflow-y-auto"
    >
      <div className="space-y-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-fog-border">
              PENYEDIA TERPILIH · DESKRIPTIF
            </p>
            <span className="inline-flex items-center rounded-[56px] bg-charcoal px-3 py-1 text-[12px] font-bold text-fog-border">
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
              <h3 className="font-display text-[18px] font-extrabold leading-[1.2] tracking-[-0.02em] text-pure-white">
                {selectedNode.label}
              </h3>
              {isSample && (
                <p className="mt-0.5 text-[12px] font-semibold text-fog-border">
                  Data contoh
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-[12px] bg-charcoal px-3 py-2.5">
            <p className="text-[12px] font-bold uppercase tracking-[0.04em] text-fog-border">
              Nilai
            </p>
            <p className="mt-0.5 whitespace-nowrap font-display text-[15px] font-extrabold tabular-nums text-pure-white">
              {formatRupiahRingkas(selectedNode.value)}
            </p>
          </div>
          <div className="rounded-[12px] bg-charcoal px-3 py-2.5">
            <p className="text-[12px] font-bold uppercase tracking-[0.04em] text-fog-border">
              Instansi
            </p>
            <p className="mt-0.5 whitespace-nowrap font-display text-[15px] font-extrabold tabular-nums text-pure-white">
              {relatedEdges.length}
            </p>
          </div>
          <div className="rounded-[12px] bg-charcoal px-3 py-2.5">
            <p className="text-[12px] font-bold uppercase tracking-[0.04em] text-fog-border">
              Kontrak
            </p>
            <p className="mt-0.5 whitespace-nowrap font-display text-[15px] font-extrabold tabular-nums text-pure-white">
              {totalContracts}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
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
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-charcoal px-3.5 py-2.5 text-[13px]"
                >
                  <Link
                    href={`/instansi/${agencyId}`}
                    className="min-w-0 font-bold text-pure-white hover:text-mint-whisper hover:underline"
                  >
                    {agency?.nama ?? agencyId}
                  </Link>
                  <span className="shrink-0 text-[12px] font-semibold tabular-nums text-fog-border">
                    {formatRupiahRingkas(edge.value)} · {edge.count} paket
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="rounded-[12px] bg-charcoal p-3.5 text-[12.5px] font-medium leading-[1.55] text-fog-border">
          Hanya instansi publik yang diberi skor pola. Penyedia ditampilkan
          secara deskriptif berdasarkan data kontrak terbuka.
        </p>
      </div>

      <div className="border-t border-graphite-fill/60 pt-4">
        <Link
          href={`/vendor/${selectedNode.id}`}
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[56px] bg-neon-pulse px-5 py-2.5 text-[13.5px] font-bold text-obsidian-shell transition-opacity hover:opacity-90"
        >
          Lihat Profil Penyedia
        </Link>
      </div>
    </aside>
  );
}
