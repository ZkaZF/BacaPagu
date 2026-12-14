"use client";

import Link from "next/link";
import { BadgeLevel } from "@/components/BadgeLevel";
import { formatPersen, formatRupiahRingkas } from "@/lib/format";
import type {
  AgencyQuickDetail,
  AgencySummary,
  GraphData,
  GraphNode,
  IndikatorMap,
} from "@/lib/types";

interface GraphQuickPanelProps {
  selectedNode: GraphNode | null;
  agencyMap: Map<string, AgencySummary>;
  agencyQuickDetails: Record<string, AgencyQuickDetail>;
  graph: GraphData;
}

const INDICATOR_ROWS: {
  key: keyof Pick<IndikatorMap, "konsentrasi" | "rasio_hps" | "peserta_tunggal">;
  label: string;
}[] = [
  { key: "konsentrasi", label: "I1 Konsentrasi pemenang" },
  { key: "rasio_hps", label: "I2 Kontrak mendekati HPS" },
  { key: "peserta_tunggal", label: "I3 Peserta tunggal" },
];

export function GraphQuickPanel({
  selectedNode,
  agencyMap,
  agencyQuickDetails,
  graph,
}: GraphQuickPanelProps) {
  if (!selectedNode) {
    return (
      <aside
        aria-label="Panel ringkasan node"
        className="flex h-full flex-col justify-between rounded-[20px] border border-graphite-fill bg-deep-abyss p-6 text-pure-white"
      >
        <div className="space-y-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-mint-whisper">
            PANEL RINGKASAN · CONTOH DATA
          </p>
          <h3 className="text-[20px] font-medium leading-[1.3] text-pure-white">
            Pilih instansi atau penyedia pada peta graf
          </h3>
          <p className="text-[14px] leading-[1.55] text-fog-border">
            Klik persegi untuk melihat ringkasan skor pola dan indikator
            instansi, atau klik lingkaran untuk melihat profil penyedia secara
            deskriptif tanpa skor.
          </p>
        </div>

        <div className="mt-6 rounded-[10px] border border-graphite-fill bg-charcoal p-4 text-[13px] text-fog-border">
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

    return (
      <aside
        aria-label="Ringkasan instansi terpilih"
        className="flex h-full flex-col justify-between gap-5 rounded-[20px] border border-graphite-fill bg-deep-abyss p-5 text-pure-white sm:p-6"
      >
        <div className="space-y-5">
          <div className="space-y-2.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-mint-whisper">
              INSTANSI TERPILIH · DATA CONTOH
            </p>
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <h3 className="text-[20px] font-medium leading-[1.25] text-pure-white">
                {agency?.nama ?? selectedNode.label}
              </h3>
              <BadgeLevel tingkat={agency?.tingkat ?? selectedNode.tingkat} />
            </div>
            <p className="text-[13px] text-fog-border">
              {agency?.wilayah ?? "Contoh Wilayah"} · ID {selectedNode.id}
            </p>
          </div>

          {/* Quick KPI Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-[10px] border border-graphite-fill bg-charcoal p-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-fog-border">
                Skor Pola
              </p>
              <p className="mt-1 text-[16px] font-medium tabular-nums text-pure-white">
                {skor !== null ? `${skor} / 100` : "—"}
              </p>
            </div>
            <div className="rounded-[10px] border border-graphite-fill bg-charcoal p-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-fog-border">
                Paket
              </p>
              <p className="mt-1 text-[16px] font-medium tabular-nums text-pure-white">
                {(agency?.n_paket ?? 0).toLocaleString("id-ID")}
              </p>
            </div>
            <div className="rounded-[10px] border border-graphite-fill bg-charcoal p-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-fog-border">
                Nilai
              </p>
              <p className="mt-1 text-[15px] font-medium tabular-nums text-pure-white">
                {formatRupiahRingkas(agency?.total_nilai ?? selectedNode.value)}
              </p>
            </div>
          </div>

          {/* Indicator Bars */}
          {detail && (
            <div className="space-y-3 border-t border-graphite-fill pt-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-fog-border">
                Ringkasan Indikator (I1–I3)
              </p>
              <div className="space-y-3">
                {INDICATOR_ROWS.map((row) => {
                  const item = detail.indikator[row.key];
                  const isOk = item.status === "ok" && item.nilai !== null;
                  const pct = isOk ? Math.round((item.skor ?? 0) * 100) : 0;

                  return (
                    <div key={row.key} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="text-fog-border">{row.label}</span>
                        <span className="font-medium tabular-nums text-pure-white">
                          {isOk && item.nilai !== null
                            ? formatPersen(item.nilai)
                            : "Data belum cukup"}
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="h-1.5 w-full overflow-hidden rounded-[56px] bg-charcoal"
                      >
                        {isOk && (
                          <div
                            className={`h-full rounded-[56px] ${
                              pct >= 67
                                ? "bg-signal-yellow"
                                : pct >= 34
                                  ? "bg-mint-whisper"
                                  : "bg-stone-border"
                            }`}
                            style={{ width: `${Math.max(pct, 6)}%` }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Top Vendor Box (Descriptive Only) */}
          {detail?.topVendor && (
            <div className="rounded-[10px] border border-graphite-fill bg-charcoal p-3.5">
              <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-fog-border">
                Penyedia Teratas (Deskriptif)
              </p>
              <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                <Link
                  href={`/vendor/${detail.topVendor.vendorId}`}
                  className="text-[14px] font-medium text-mint-whisper hover:underline"
                >
                  {detail.topVendor.vendorNama}
                </Link>
                <span className="text-[12px] text-fog-border">
                  {formatRupiahRingkas(detail.topVendor.nilai)} (
                  {formatPersen(detail.topVendor.porsi)})
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-2.5 border-t border-graphite-fill pt-4">
          <Link
            href={`/instansi/${selectedNode.id}`}
            className="inline-flex w-full items-center justify-center rounded-[56px] bg-neon-pulse px-5 py-3 text-[14px] font-medium text-obsidian-shell transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            Lihat Detail &amp; Kartu Temuan →
          </Link>
          <Link
            href="/metodologi"
            className="block text-center text-[13px] text-fog-border underline decoration-graphite-fill underline-offset-4 transition-colors hover:text-pure-white hover:decoration-pure-white"
          >
            Mengapa skor ini muncul? Baca Metodologi
          </Link>
        </div>
      </aside>
    );
  }

  // Vendor node selected — STRICTLY DESCRIPTIVE, NO SCORE OR NEGATIVE LABEL
  const relatedEdges = graph.edges.filter(
    (edge) => edge.target === selectedNode.id || edge.source === selectedNode.id
  );
  const totalContracts = relatedEdges.reduce((acc, edge) => acc + edge.count, 0);

  return (
    <aside
      aria-label="Ringkasan penyedia terpilih"
      className="flex h-full flex-col justify-between gap-5 rounded-[20px] border border-graphite-fill bg-deep-abyss p-5 text-pure-white sm:p-6"
    >
      <div className="space-y-5">
        <div className="space-y-2.5">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fog-border">
            PENYEDIA TERPILIH · DESKRIPTIF
          </p>
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <h3 className="text-[20px] font-medium leading-[1.25] text-pure-white">
              {selectedNode.label}
            </h3>
            <span className="inline-flex items-center rounded-[56px] border border-stone-border bg-charcoal px-3 py-1 text-[12px] font-medium text-fog-border">
              Tanpa skor
            </span>
          </div>
          <p className="text-[13px] text-fog-border">
            ID {selectedNode.id} · Data contoh
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-[10px] border border-graphite-fill bg-charcoal p-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-fog-border">
              Nilai Kontrak
            </p>
            <p className="mt-1 text-[15px] font-medium tabular-nums text-pure-white">
              {formatRupiahRingkas(selectedNode.value)}
            </p>
          </div>
          <div className="rounded-[10px] border border-graphite-fill bg-charcoal p-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-fog-border">
              Instansi
            </p>
            <p className="mt-1 text-[16px] font-medium tabular-nums text-pure-white">
              {relatedEdges.length}
            </p>
          </div>
          <div className="rounded-[10px] border border-graphite-fill bg-charcoal p-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-fog-border">
              Kontrak
            </p>
            <p className="mt-1 text-[16px] font-medium tabular-nums text-pure-white">
              {totalContracts}
            </p>
          </div>
        </div>

        <div className="space-y-2.5 border-t border-graphite-fill pt-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-fog-border">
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
                  className="flex items-center justify-between gap-2 rounded-[10px] border border-graphite-fill bg-charcoal px-3.5 py-2.5 text-[13px]"
                >
                  <Link
                    href={`/instansi/${agencyId}`}
                    className="font-medium text-pure-white hover:text-neon-pulse hover:underline"
                  >
                    {agency?.nama ?? agencyId}
                  </Link>
                  <span className="shrink-0 text-[12px] text-fog-border">
                    {formatRupiahRingkas(edge.value)} · {edge.count} paket
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="rounded-[10px] border border-graphite-fill bg-charcoal p-3.5 text-[12px] leading-[1.5] text-fog-border">
          Hanya instansi publik yang diberi skor pola. Penyedia ditampilkan
          secara deskriptif berdasarkan data kontrak terbuka.
        </p>
      </div>

      <div className="space-y-2.5 border-t border-graphite-fill pt-4">
        <Link
          href={`/vendor/${selectedNode.id}`}
          className="inline-flex w-full items-center justify-center rounded-[56px] bg-neon-pulse px-5 py-3 text-[14px] font-medium text-obsidian-shell transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
        >
          Lihat Profil Penyedia →
        </Link>
      </div>
    </aside>
  );
}
