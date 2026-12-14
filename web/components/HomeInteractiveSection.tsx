"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BadgeLevel } from "@/components/BadgeLevel";
import { GraphQuickPanel } from "@/components/GraphQuickPanel";
import { formatRupiahRingkas } from "@/lib/format";
import type {
  AgencyQuickDetail,
  AgencySummary,
  GraphData,
  TingkatPerhatian,
} from "@/lib/types";

const NetworkGraphCanvas = dynamic(
  () => import("@/components/NetworkGraphCanvas"),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        aria-live="polite"
        className="flex h-[510px] w-full flex-col justify-between overflow-hidden rounded-[20px] border border-graphite-fill bg-charcoal p-5 text-fog-border sm:h-[570px]"
      >
        <div className="flex items-center justify-between border-b border-graphite-fill pb-3">
          <div className="h-3.5 w-44 animate-pulse rounded-[10px] bg-deep-abyss" />
          <div className="h-7 w-28 animate-pulse rounded-[56px] bg-deep-abyss" />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-[14px] font-medium text-pure-white">
            Memuat peta jaringan interaktif…
          </p>
          <p className="text-[12px] text-fog-border">
            Menyiapkan koordinat preset node instansi dan penyedia.
          </p>
        </div>
        <div className="h-4 w-64 animate-pulse rounded-[10px] bg-deep-abyss" />
      </div>
    ),
  }
);

interface HomeInteractiveSectionProps {
  agencies: AgencySummary[];
  agencyQuickDetails: Record<string, AgencyQuickDetail>;
  graph: GraphData;
}

type ViewMode = "auto" | "graf" | "daftar";
type FilterTingkat = "semua" | TingkatPerhatian;

function getMeterColorClass(tingkat: TingkatPerhatian | null): string {
  if (tingkat === "tinggi") return "bg-signal-yellow";
  if (tingkat === "sedang") return "bg-mint-whisper";
  return "bg-graphite-fill";
}

function getTipeLabel(tipe?: string): string {
  if (tipe === "provinsi") return "Pemerintah Provinsi";
  if (tipe === "kota") return "Pemerintah Kota";
  return "Instansi Publik";
}

const FILTER_OPTIONS: { value: FilterTingkat; label: string }[] = [
  { value: "semua", label: "Semua tingkat" },
  { value: "tinggi", label: "Tinggi" },
  { value: "sedang", label: "Sedang" },
  { value: "rendah", label: "Rendah" },
];

export function HomeInteractiveSection({
  agencies,
  agencyQuickDetails,
  graph,
}: HomeInteractiveSectionProps) {
  const defaultSelectedId = useMemo(() => {
    const sorted = [...agencies].sort((a, b) => (b.skor ?? -1) - (a.skor ?? -1));
    return sorted[0]?.id ?? graph.nodes[0]?.id ?? null;
  }, [agencies, graph.nodes]);

  const [viewMode, setViewMode] = useState<ViewMode>("auto");
  const [isDesktop, setIsDesktop] = useState(false);
  const [filterTingkat, setFilterTingkat] = useState<FilterTingkat>("semua");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    defaultSelectedId
  );

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const activeVisualTab: "graf" | "daftar" =
    viewMode === "auto" ? (isDesktop ? "graf" : "daftar") : viewMode;

  const agencyMap = useMemo(
    () => new Map(agencies.map((agency) => [agency.id, agency])),
    [agencies]
  );

  const nodeMap = useMemo(
    () => new Map(graph.nodes.map((node) => [node.id, node])),
    [graph.nodes]
  );

  const filteredAgencies = useMemo(() => {
    const base =
      filterTingkat === "semua"
        ? agencies
        : agencies.filter((agency) => agency.tingkat === filterTingkat);
    return [...base].sort((a, b) => (b.skor ?? -1) - (a.skor ?? -1));
  }, [agencies, filterTingkat]);

  const visibleNodeIds = useMemo(() => {
    if (filterTingkat === "semua") {
      return new Set(graph.nodes.map((node) => node.id));
    }

    const visibleAgencies = new Set(
      graph.nodes
        .filter((node) => node.type === "agency" && node.tingkat === filterTingkat)
        .map((node) => node.id)
    );
    const ids = new Set<string>(visibleAgencies);
    for (const edge of graph.edges) {
      if (visibleAgencies.has(edge.source) || visibleAgencies.has(edge.target)) {
        ids.add(edge.source);
        ids.add(edge.target);
      }
    }
    return ids;
  }, [filterTingkat, graph.edges, graph.nodes]);

  const effectiveSelectedNodeId = useMemo(() => {
    if (selectedNodeId && visibleNodeIds.has(selectedNodeId)) {
      return selectedNodeId;
    }
    return filteredAgencies[0]?.id ?? null;
  }, [filteredAgencies, selectedNodeId, visibleNodeIds]);

  const selectedNode = effectiveSelectedNodeId
    ? (nodeMap.get(effectiveSelectedNodeId) ?? null)
    : null;

  const keyboardSelectableNodes = useMemo(
    () => graph.nodes.filter((node) => visibleNodeIds.has(node.id)).slice(0, 12),
    [graph.nodes, visibleNodeIds]
  );

  const handleResetFilter = () => setFilterTingkat("semua");

  const renderGraphWorkspace = () => (
    <div className="space-y-4">
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 xl:col-span-8">
          <NetworkGraphCanvas
            graph={graph}
            agencies={agencies}
            filterTingkat={filterTingkat}
            selectedNodeId={effectiveSelectedNodeId}
            onSelectNode={(id) => setSelectedNodeId(id)}
            onResetFilter={handleResetFilter}
          />
        </div>
        <div className="lg:col-span-5 xl:col-span-4">
          <GraphQuickPanel
            selectedNode={selectedNode}
            agencyMap={agencyMap}
            agencyQuickDetails={agencyQuickDetails}
            graph={graph}
          />
        </div>
      </div>

      {/* Keyboard-accessible node selector strip (FR-15) */}
      {keyboardSelectableNodes.length > 0 && (
        <div className="rounded-[20px] border border-fog-border bg-pure-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-graphite-fill">
              Pilih Node via Keyboard (Contoh)
            </p>
            <span className="text-[12px] text-graphite-fill">
              Persegi = Instansi · Lingkaran = Penyedia
            </span>
          </div>
          <div
            role="group"
            aria-label="Daftar cepat node graf"
            className="mt-3 flex flex-wrap gap-2"
          >
            {keyboardSelectableNodes.map((node) => {
              const isSelected = node.id === effectiveSelectedNodeId;
              return (
                <button
                  key={node.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedNodeId(node.id)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-[56px] px-3.5 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell ${
                    isSelected
                      ? "bg-obsidian-shell text-pure-white"
                      : "border border-stone-border bg-mint-frost text-obsidian-shell hover:border-obsidian-shell"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-2.5 w-2.5 shrink-0 ${
                      node.type === "vendor"
                        ? "rounded-full border border-graphite-fill bg-pure-white"
                        : node.tingkat === "tinggi"
                          ? "rounded-[2px] bg-signal-yellow"
                          : node.tingkat === "sedang"
                            ? "rounded-[2px] bg-mint-whisper"
                            : "rounded-[2px] bg-graphite-fill"
                    }`}
                  />
                  <span>{node.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  const renderAgencyList = (showMobileGraphCta: boolean) => (
    <div className="space-y-5">
      {showMobileGraphCta && (
        <div className="flex flex-col gap-3 rounded-[20px] border border-graphite-fill bg-deep-abyss p-4 text-pure-white md:hidden">
          <div className="space-y-1">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mint-whisper">
              TAMPILAN RINGKAS MOBILE
            </p>
            <p className="text-[13px] leading-[1.5] text-fog-border">
              Daftar instansi tampil lebih dulu agar mudah dibaca di layar
              kecil. Ketuk tombol di bawah untuk membuka peta jaringan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setViewMode("graf")}
            className="inline-flex w-full cursor-pointer items-center justify-center rounded-[56px] bg-neon-pulse px-5 py-3 text-[14px] font-medium text-obsidian-shell transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            Lihat graf interaktif ({graph.nodes.length} node)
          </button>
        </div>
      )}

      {filteredAgencies.length === 0 ? (
        <div className="rounded-[20px] border border-fog-border bg-pure-white p-8 text-center">
          <p className="text-[16px] font-medium text-obsidian-shell">
            Tidak ada data untuk filter ini
          </p>
          <p className="mt-1 text-[14px] text-graphite-fill">
            Coba tampilkan semua tingkat perhatian untuk melihat seluruh
            instansi contoh.
          </p>
          <button
            type="button"
            onClick={handleResetFilter}
            className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-[56px] bg-neon-pulse px-5 py-2.5 text-[14px] font-medium text-obsidian-shell transition-opacity hover:opacity-90"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {filteredAgencies.map((agency) => {
            const skor = agency.skor ?? 0;

            return (
              <article
                key={agency.id}
                className="flex h-full flex-col justify-between rounded-[20px] border border-fog-border bg-pure-white p-5 transition-colors hover:border-obsidian-shell sm:p-6"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[12px] font-medium text-graphite-fill">
                      {getTipeLabel(agency.tipe)}
                    </span>
                    <BadgeLevel tingkat={agency.tingkat} />
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-[20px] font-medium leading-[1.25] tracking-[-0.01em] text-obsidian-shell">
                      <Link
                        href={`/instansi/${agency.id}`}
                        className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell"
                      >
                        {agency.nama}
                      </Link>
                    </h3>
                    <p className="text-[13px] text-graphite-fill">
                      {agency.wilayah ?? "Contoh Wilayah"} · ID {agency.id}
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="grid grid-cols-2 gap-3 rounded-[10px] bg-mint-frost p-3.5">
                    <div className="space-y-0.5">
                      <p className="text-[11px] uppercase tracking-[0.04em] text-graphite-fill">
                        Total Nilai
                      </p>
                      <p className="text-[15px] font-medium text-obsidian-shell">
                        {formatRupiahRingkas(agency.total_nilai)}
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[11px] uppercase tracking-[0.04em] text-graphite-fill">
                        Jumlah Paket
                      </p>
                      <p className="text-[15px] font-medium text-obsidian-shell">
                        {agency.n_paket.toLocaleString("id-ID")} paket
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-fog-border pt-4">
                    <div className="flex items-baseline justify-between text-[14px]">
                      <span className="text-graphite-fill">
                        Skor pola contoh
                      </span>
                      <span className="font-medium tabular-nums text-obsidian-shell">
                        {agency.skor !== null ? `${agency.skor} / 100` : "—"}
                      </span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="h-2 w-full overflow-hidden rounded-[56px] bg-mint-frost"
                    >
                      <div
                        className={`h-full rounded-[56px] ${getMeterColorClass(agency.tingkat)}`}
                        style={{
                          width: `${Math.min(Math.max(skor, 0), 100)}%`,
                        }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[13px]">
                      <Link
                        href={`/instansi/${agency.id}`}
                        className="font-medium text-obsidian-shell underline decoration-stone-border underline-offset-4 hover:decoration-obsidian-shell"
                      >
                        Lihat detail →
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedNodeId(agency.id);
                          setViewMode("graf");
                        }}
                        className="cursor-pointer rounded-[56px] border border-stone-border px-3 py-1 text-[12px] font-medium text-graphite-fill transition-colors hover:border-obsidian-shell hover:text-obsidian-shell"
                      >
                        Fokus di graf
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <section
      id="konsol-graf"
      className="scroll-mt-6 rounded-[28px] bg-mint-frost p-5 text-obsidian-shell shadow-[var(--shadow-md)] sm:rounded-[60px] sm:p-10 lg:p-12"
    >
      {/* Console Header + View Tab Switch */}
      <div className="flex flex-col gap-6 border-b border-fog-border pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-graphite-fill">
            KONSOL EKSPLORASI JARINGAN · DATA CONTOH
          </p>
          <h2 className="text-[26px] font-medium leading-[1.2] tracking-[-0.015em] text-obsidian-shell sm:text-[36px]">
            Saring instansi, telusuri relasi penyedia, dan periksa pola
          </h2>
          <p className="text-[15px] leading-[1.55] text-graphite-fill sm:text-[16px]">
            Filter hanya menyembunyikan atau menampilkan node tanpa menghitung
            ulang tata letak. Klik persegi instansi atau lingkaran penyedia
            untuk melihat ringkasan di panel samping.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Mode tampilan konsol jaringan"
          className="inline-flex w-fit items-center gap-1 rounded-[56px] border border-fog-border bg-pure-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeVisualTab === "graf"}
            onClick={() => setViewMode("graf")}
            className={`cursor-pointer rounded-[56px] px-5 py-2 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell ${
              activeVisualTab === "graf"
                ? "bg-neon-pulse text-obsidian-shell"
                : "text-graphite-fill hover:text-obsidian-shell"
            }`}
          >
            Peta Graf ({graph.nodes.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeVisualTab === "daftar"}
            onClick={() => setViewMode("daftar")}
            className={`cursor-pointer rounded-[56px] px-5 py-2 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell ${
              activeVisualTab === "daftar"
                ? "bg-neon-pulse text-obsidian-shell"
                : "text-graphite-fill hover:text-obsidian-shell"
            }`}
          >
            Daftar Instansi ({agencies.length})
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter tingkat perhatian"
          className="flex flex-wrap items-center gap-2"
        >
          {FILTER_OPTIONS.map((option) => {
            const selected = filterTingkat === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setFilterTingkat(option.value)}
                className={`cursor-pointer rounded-[56px] px-4 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell ${
                  selected
                    ? "bg-obsidian-shell text-pure-white"
                    : "border border-stone-border bg-pure-white text-graphite-fill hover:border-obsidian-shell hover:text-obsidian-shell"
                }`}
              >
                {option.label}
              </button>
            );
          })}
          {filterTingkat !== "semua" && (
            <button
              type="button"
              onClick={handleResetFilter}
              className="cursor-pointer rounded-[56px] px-3 py-1.5 text-[13px] font-medium text-graphite-fill underline decoration-stone-border underline-offset-4 hover:text-obsidian-shell"
            >
              Reset
            </button>
          )}
        </div>

        <Link
          href="/instansi"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-obsidian-shell underline decoration-stone-border underline-offset-4 transition-colors hover:decoration-obsidian-shell"
        >
          <span>Buka tabel peringkat lengkap</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>

      {/* Main Content Area: responsive auto mode (mobile = list + Lihat graf, desktop = Cytoscape split view) */}
      <div className="mt-6">
        {viewMode === "graf" ? (
          renderGraphWorkspace()
        ) : viewMode === "daftar" ? (
          renderAgencyList(false)
        ) : (
          <>
            <div className="md:hidden">{renderAgencyList(true)}</div>
            <div className="hidden md:block">
              {isDesktop ? (
                renderGraphWorkspace()
              ) : (
                <div className="h-[510px] w-full animate-pulse rounded-[20px] border border-graphite-fill bg-deep-abyss" />
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
