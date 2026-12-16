"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { BadgeLevel } from "@/components/BadgeLevel";
import { EntityEmblem } from "@/components/EntityEmblem";
import { GraphErrorBoundary } from "@/components/GraphErrorBoundary";
import { GraphQuickPanel } from "@/components/GraphQuickPanel";
import { buildEdgeKey, formatRupiahRingkas } from "@/lib/format";
import type {
  AgencyQuickDetail,
  AgencySummary,
  GraphData,
  GraphNode,
  IndikatorConfigMap,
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
        className="flex h-[480px] w-full flex-col justify-between overflow-hidden rounded-[20px] bg-charcoal p-5 text-fog-border sm:h-[540px]"
      >
        <div className="flex items-center justify-between border-b border-graphite-fill/40 pb-3">
          <div className="h-3.5 w-44 animate-pulse rounded-[10px] bg-deep-abyss" />
          <div className="h-8 w-28 animate-pulse rounded-[56px] bg-deep-abyss" />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="font-display text-[15px] font-bold text-pure-white">
            Memuat peta jaringan interaktif…
          </p>
          <p className="text-[13px] font-medium text-fog-border">
            Menyiapkan koordinat preset dan logo node instansi serta penyedia.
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
  availableYears: number[];
  indikatorConfig: IndikatorConfigMap;
  isSample: boolean;
}

type ViewMode = "auto" | "graf" | "daftar";
type FilterTingkat = "semua" | TingkatPerhatian;

const FILTER_OPTIONS: { value: FilterTingkat; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "tinggi", label: "Tinggi" },
  { value: "sedang", label: "Sedang" },
  { value: "rendah", label: "Rendah" },
];

const MIN_VALUE_OPTIONS = [
  { value: 0, label: "Semua nilai" },
  { value: 10_000_000_000, label: "≥ Rp10 M" },
  { value: 25_000_000_000, label: "≥ Rp25 M" },
  { value: 50_000_000_000, label: "≥ Rp50 M" },
] as const;

const ONBOARDING_STORAGE_KEY = "radarpagu_onboarding_dismissed_v1";
const onboardingListeners = new Set<() => void>();

function subscribeOnboarding(callback: () => void) {
  onboardingListeners.add(callback);
  return () => {
    onboardingListeners.delete(callback);
  };
}

function getOnboardingVisibleSnapshot(): boolean {
  try {
    return window.sessionStorage.getItem(ONBOARDING_STORAGE_KEY) !== "1";
  } catch {
    return false;
  }
}

function getOnboardingServerSnapshot(): boolean {
  return false;
}

function parseFilterTingkat(raw: string | null): FilterTingkat {
  if (raw === "tinggi" || raw === "sedang" || raw === "rendah") return raw;
  return "semua";
}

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

export function HomeInteractiveSection({
  agencies,
  agencyQuickDetails,
  graph,
  availableYears,
  indikatorConfig,
  isSample,
}: HomeInteractiveSectionProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const defaultSelectedId = useMemo(() => {
    const sorted = [...agencies].sort((a, b) => (b.skor ?? -1) - (a.skor ?? -1));
    return sorted[0]?.id ?? graph.nodes[0]?.id ?? null;
  }, [agencies, graph.nodes]);

  const yearsList = useMemo(() => {
    const set = new Set<number>(availableYears);
    for (const edge of graph.edges) {
      for (const y of edge.tahun) set.add(y);
    }
    return [...set].sort((a, b) => b - a);
  }, [availableYears, graph.edges]);

  const initialTingkat = parseFilterTingkat(searchParams.get("tingkat"));
  const initialTahunRaw = Number(searchParams.get("tahun") ?? "0");
  const initialTahun =
    Number.isFinite(initialTahunRaw) && yearsList.includes(initialTahunRaw)
      ? initialTahunRaw
      : 0;
  const initialMinRaw = Number(searchParams.get("min") ?? "0");
  const initialMinValue =
    Number.isFinite(initialMinRaw) && initialMinRaw > 0 ? initialMinRaw : 0;
  const initialNodeParam = searchParams.get("node");

  const [viewMode, setViewMode] = useState<ViewMode>(
    initialNodeParam ? "graf" : "auto"
  );
  const [isDesktop, setIsDesktop] = useState(false);
  const [hasHydratedMedia, setHasHydratedMedia] = useState(false);
  const [graphEverMounted, setGraphEverMounted] = useState(
    Boolean(initialNodeParam)
  );
  const [filterTingkat, setFilterTingkat] =
    useState<FilterTingkat>(initialTingkat);
  const [selectedYear, setSelectedYear] = useState<number>(initialTahun);
  const [minValue, setMinValue] = useState<number>(initialMinValue);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    initialNodeParam ?? defaultSelectedId
  );
  const [focusNonce, setFocusNonce] = useState<number>(
    initialNodeParam ? 1 : 0
  );

  const [searchText, setSearchText] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const [shareCopied, setShareCopied] = useState(false);
  const showOnboarding = useSyncExternalStore(
    subscribeOnboarding,
    getOnboardingVisibleSnapshot,
    getOnboardingServerSnapshot
  );

  const urlKey = searchParams.toString();
  const [syncedUrlKey, setSyncedUrlKey] = useState(urlKey);
  if (urlKey !== syncedUrlKey) {
    setSyncedUrlKey(urlKey);
    const nextTahunRaw = Number(searchParams.get("tahun") ?? "0");
    const nextMinRaw = Number(searchParams.get("min") ?? "0");
    const nextNodeId = searchParams.get("node") ?? defaultSelectedId;
    setFilterTingkat(parseFilterTingkat(searchParams.get("tingkat")));
    setSelectedYear(
      Number.isFinite(nextTahunRaw) && yearsList.includes(nextTahunRaw)
        ? nextTahunRaw
        : 0
    );
    setMinValue(Number.isFinite(nextMinRaw) && nextMinRaw > 0 ? nextMinRaw : 0);
    if (nextNodeId !== selectedNodeId) {
      setSelectedNodeId(nextNodeId);
      if (searchParams.get("node")) {
        setFocusNonce((n) => n + 1);
      }
    }
  }

  const sectionRef = useRef<HTMLElement | null>(null);
  const quickStripRef = useRef<HTMLDivElement | null>(null);
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const tabGrafRef = useRef<HTMLButtonElement | null>(null);
  const tabDaftarRef = useRef<HTMLButtonElement | null>(null);
  const shareTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const update = () => {
      setIsDesktop(media.matches);
      setHasHydratedMedia(true);
      if (media.matches) setGraphEverMounted(true);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    };
  }, []);

  const scrollConsoleIntoView = useCallback(() => {
    if (!sectionRef.current) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    sectionRef.current.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });
  }, []);

  const syncUrlParams = useCallback(
    (next: {
      tingkat: FilterTingkat;
      tahun: number;
      min: number;
      node: string | null;
    }) => {
      const params = new URLSearchParams();
      if (next.tingkat !== "semua") params.set("tingkat", next.tingkat);
      if (next.tahun > 0) params.set("tahun", String(next.tahun));
      if (next.min > 0) params.set("min", String(next.min));
      if (next.node) params.set("node", next.node);
      const qs = params.toString();
      const hash = typeof window !== "undefined" ? window.location.hash : "";
      const nextUrl = qs ? `${pathname}?${qs}${hash}` : `${pathname}${hash}`;
      setSyncedUrlKey(qs);
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", nextUrl);
      }
    },
    [pathname]
  );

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

  const agencyYearsMap = useMemo(() => {
    const map = new Map<string, Set<number>>();
    for (const edge of graph.edges) {
      for (const endpoint of [edge.source, edge.target]) {
        const node = nodeMap.get(endpoint);
        if (node?.type === "agency") {
          let years = map.get(endpoint);
          if (!years) {
            years = new Set<number>();
            map.set(endpoint, years);
          }
          for (const y of edge.tahun) years.add(y);
        }
      }
    }
    return map;
  }, [graph.edges, nodeMap]);

  const filteredAgencies = useMemo(() => {
    const base = agencies.filter((agency) => {
      if (filterTingkat !== "semua" && agency.tingkat !== filterTingkat) {
        return false;
      }
      if (minValue > 0 && agency.total_nilai < minValue) {
        return false;
      }
      if (selectedYear > 0) {
        const years = agencyYearsMap.get(agency.id);
        if (years && !years.has(selectedYear)) {
          return false;
        }
      }
      return true;
    });
    return [...base].sort((a, b) => (b.skor ?? -1) - (a.skor ?? -1));
  }, [agencies, agencyYearsMap, filterTingkat, minValue, selectedYear]);

  const { visibleNodeIds, visibleEdgeKeys } = useMemo(() => {
    const allowedAgencyIds = new Set(filteredAgencies.map((a) => a.id));
    const nodeIds = new Set<string>();
    const edgeKeys = new Set<string>();

    for (const node of graph.nodes) {
      if (node.type === "agency" && allowedAgencyIds.has(node.id)) {
        nodeIds.add(node.id);
      }
    }

    graph.edges.forEach((edge, idx) => {
      const yearMatch =
        selectedYear === 0 || edge.tahun.includes(selectedYear);
      if (!yearMatch) return;
      const sourceIn = allowedAgencyIds.has(edge.source);
      const targetIn = allowedAgencyIds.has(edge.target);
      if (sourceIn || targetIn) {
        edgeKeys.add(buildEdgeKey(edge, idx));
        nodeIds.add(edge.source);
        nodeIds.add(edge.target);
      }
    });

    if (selectedYear > 0) {
      const connectedInYear = new Set<string>();
      graph.edges.forEach((edge, idx) => {
        if (edgeKeys.has(buildEdgeKey(edge, idx))) {
          connectedInYear.add(edge.source);
          connectedInYear.add(edge.target);
        }
      });
      for (const id of [...nodeIds]) {
        if (!connectedInYear.has(id)) {
          nodeIds.delete(id);
        }
      }
    }

    return { visibleNodeIds: nodeIds, visibleEdgeKeys: edgeKeys };
  }, [filteredAgencies, graph.edges, graph.nodes, selectedYear]);

  const effectiveSelectedNodeId = useMemo(() => {
    if (selectedNodeId && visibleNodeIds.has(selectedNodeId)) {
      return selectedNodeId;
    }
    return filteredAgencies[0]?.id ?? null;
  }, [filteredAgencies, selectedNodeId, visibleNodeIds]);

  const selectedNode = effectiveSelectedNodeId
    ? (nodeMap.get(effectiveSelectedNodeId) ?? null)
    : null;

  useEffect(() => {
    if (!effectiveSelectedNodeId) return;
    const chipEl = chipRefs.current.get(effectiveSelectedNodeId);
    if (!chipEl) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    chipEl.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [effectiveSelectedNodeId]);

  const searchSuggestions = useMemo<GraphNode[]>(() => {
    const q = searchText.trim().toLowerCase();
    if (q.length < 2) return [];
    return graph.nodes
      .filter(
        (node) =>
          node.label.toLowerCase().includes(q) ||
          node.id.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [graph.nodes, searchText]);

  const keyboardSelectableNodes = useMemo(
    () => graph.nodes.filter((node) => visibleNodeIds.has(node.id)).slice(0, 16),
    [graph.nodes, visibleNodeIds]
  );

  const hasActiveFilter =
    filterTingkat !== "semua" || selectedYear > 0 || minValue > 0;

  const handleFilterTingkatChange = (next: FilterTingkat) => {
    setFilterTingkat(next);
    syncUrlParams({
      tingkat: next,
      tahun: selectedYear,
      min: minValue,
      node: effectiveSelectedNodeId,
    });
  };

  const handleYearChange = (nextYear: number) => {
    setSelectedYear(nextYear);
    syncUrlParams({
      tingkat: filterTingkat,
      tahun: nextYear,
      min: minValue,
      node: effectiveSelectedNodeId,
    });
  };

  const handleMinValueChange = (nextMin: number) => {
    setMinValue(nextMin);
    syncUrlParams({
      tingkat: filterTingkat,
      tahun: selectedYear,
      min: nextMin,
      node: effectiveSelectedNodeId,
    });
  };

  const handleSelectNode = (nodeId: string, focusOnCanvas = false) => {
    setSelectedNodeId(nodeId);
    if (focusOnCanvas) {
      setFocusNonce((n) => n + 1);
    }
    syncUrlParams({
      tingkat: filterTingkat,
      tahun: selectedYear,
      min: minValue,
      node: nodeId,
    });
  };

  const handlePickSearchNode = (node: GraphNode) => {
    setSearchText(node.label);
    setSearchOpen(false);
    setActiveSuggestionIdx(-1);
    if (!visibleNodeIds.has(node.id)) {
      setFilterTingkat("semua");
      setSelectedYear(0);
      setMinValue(0);
    }
    setGraphEverMounted(true);
    setViewMode("graf");
    setSelectedNodeId(node.id);
    setFocusNonce((n) => n + 1);
    scrollConsoleIntoView();
    syncUrlParams({
      tingkat: visibleNodeIds.has(node.id) ? filterTingkat : "semua",
      tahun: visibleNodeIds.has(node.id) ? selectedYear : 0,
      min: visibleNodeIds.has(node.id) ? minValue : 0,
      node: node.id,
    });
  };

  const handleResetFilter = () => {
    setFilterTingkat("semua");
    setSelectedYear(0);
    setMinValue(0);
    syncUrlParams({
      tingkat: "semua",
      tahun: 0,
      min: 0,
      node: defaultSelectedId,
    });
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareCopied(true);
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
      shareTimerRef.current = setTimeout(() => setShareCopied(false), 2500);
    } catch {
      setShareCopied(false);
    }
  };

  const handleDismissOnboarding = () => {
    try {
      window.sessionStorage.setItem(ONBOARDING_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
    for (const listener of onboardingListeners) {
      listener();
    }
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      if (activeVisualTab === "graf") {
        setViewMode("daftar");
        tabDaftarRef.current?.focus();
      } else {
        setGraphEverMounted(true);
        setViewMode("graf");
        tabGrafRef.current?.focus();
      }
    }
  };

  const openGraphTab = () => {
    setGraphEverMounted(true);
    setViewMode("graf");
  };

  const scrollQuickStrip = (direction: -1 | 1) => {
    if (!quickStripRef.current) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    quickStripRef.current.scrollBy({
      left: direction * 220,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  const renderAgencyList = (showMobileGraphCta: boolean) => (
    <div className="space-y-5">
      {showMobileGraphCta && (
        <div className="flex flex-col gap-3 rounded-[20px] bg-deep-abyss p-5 text-pure-white md:hidden">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
              TAMPILAN RINGKAS MOBILE
            </p>
            <p className="text-[13.5px] font-medium leading-[1.5] text-fog-border">
              Daftar instansi tampil lebih dulu agar nyaman dibaca di layar
              kecil. Ketuk tombol di bawah untuk membuka peta jaringan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              openGraphTab();
              scrollConsoleIntoView();
            }}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[56px] bg-neon-pulse px-5 py-3 text-[14px] font-bold text-obsidian-shell transition-opacity hover:opacity-90"
          >
            Lihat graf interaktif ({graph.nodes.length} node)
          </button>
        </div>
      )}

      {filteredAgencies.length === 0 ? (
        <div className="rounded-[20px] bg-pure-white p-8 text-center">
          <p className="font-display text-[17px] font-bold text-obsidian-shell">
            Tidak ada data untuk filter ini
          </p>
          <p className="mt-1 text-[14px] font-medium text-graphite-fill">
            Coba atur ulang filter untuk melihat seluruh instansi
            {isSample ? " pada data contoh" : ""}.
          </p>
          <button
            type="button"
            onClick={handleResetFilter}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[56px] bg-neon-pulse px-6 py-2.5 text-[14px] font-bold text-obsidian-shell transition-opacity hover:opacity-90"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredAgencies.map((agency) => {
            const skor = agency.skor ?? 0;

            return (
              <article
                key={agency.id}
                className="flex h-full flex-col justify-between gap-5 rounded-[20px] bg-pure-white p-5 sm:p-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <EntityEmblem
                        kind="agency"
                        id={agency.id}
                        name={agency.nama}
                        tingkat={agency.tingkat}
                        size="md"
                      />
                      <span className="text-[12px] font-bold text-graphite-fill">
                        {getTipeLabel(agency.tipe)}
                      </span>
                    </div>
                    <BadgeLevel tingkat={agency.tingkat} />
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-display text-[20px] font-extrabold leading-[1.2] tracking-[-0.02em] text-obsidian-shell">
                      <Link
                        href={`/instansi/${agency.id}`}
                        className="hover:underline"
                      >
                        {agency.nama}
                      </Link>
                    </h3>
                    <p className="text-[13px] font-semibold text-graphite-fill">
                      {agency.wilayah ? `${agency.wilayah} · ` : ""}ID{" "}
                      {agency.id}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 rounded-[14px] bg-mint-frost p-3.5">
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-graphite-fill">
                        Total Nilai
                      </p>
                      <p className="font-display text-[16px] font-extrabold tabular-nums text-obsidian-shell">
                        {formatRupiahRingkas(agency.total_nilai)}
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-graphite-fill">
                        Jumlah Paket
                      </p>
                      <p className="font-display text-[16px] font-extrabold tabular-nums text-obsidian-shell">
                        {agency.n_paket.toLocaleString("id-ID")} paket
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 border-t border-fog-border pt-4">
                    <div className="flex items-baseline justify-between text-[14px]">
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
                          className={`h-full rounded-[56px] ${getMeterColorClass(agency.tingkat)}`}
                          style={{
                            width: `${Math.min(Math.max(skor, 6), 100)}%`,
                          }}
                        />
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px]">
                      <Link
                        href={`/instansi/${agency.id}`}
                        aria-label={`Lihat detail ${agency.nama}`}
                        className="inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-4 py-2 font-bold text-pure-white transition-opacity hover:opacity-90"
                      >
                        Lihat Detail
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          openGraphTab();
                          handleSelectNode(agency.id, true);
                          scrollConsoleIntoView();
                        }}
                        className="inline-flex min-h-[44px] items-center rounded-[56px] bg-mint-frost px-4 py-2 text-[13px] font-bold text-obsidian-shell transition-colors hover:bg-mint-whisper"
                      >
                        Fokus di Graf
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

  const showGraphPanel =
    viewMode === "graf" || (viewMode === "auto" && isDesktop);
  const showListPanel =
    viewMode === "daftar" || (viewMode === "auto" && !isDesktop);

  return (
    <section
      ref={sectionRef}
      id="konsol-graf"
      className="scroll-mt-20 rounded-[28px] bg-mint-frost p-3.5 text-obsidian-shell shadow-[var(--shadow-md)] sm:p-4 lg:rounded-[60px] lg:p-6"
    >
      <div className="flex flex-col gap-2 border-b border-fog-border pb-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h2 className="font-display text-[20px] font-extrabold leading-[1.12] tracking-[-0.03em] text-obsidian-shell sm:text-[22px]">
            Konsol Eksplorasi Jaringan
          </h2>
          <span className="text-[12px] font-bold text-graphite-fill">
            {isSample ? "Data contoh · " : ""}
            {filteredAgencies.length}/{agencies.length} instansi
            {shareCopied ? " · Tautan disalin" : ""}
          </span>
          {showOnboarding && (
            <button
              type="button"
              onClick={handleDismissOnboarding}
              title="Klik untuk menutup panduan singkat"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[56px] bg-pure-white px-3 py-1 text-[11px] font-bold text-obsidian-shell transition-colors hover:bg-obsidian-shell hover:text-pure-white"
            >
              <span>Tip: Klik logo · Cek penjelasan · Draf PPID</span>
              <span aria-hidden="true" className="text-[13px] leading-none">
                ×
              </span>
            </button>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Mode tampilan konsol jaringan"
          className="inline-flex w-fit max-w-full shrink-0 items-center gap-1 rounded-[56px] bg-pure-white p-0.5"
        >
          <button
            ref={tabGrafRef}
            id="tab-graf"
            type="button"
            role="tab"
            aria-selected={activeVisualTab === "graf"}
            aria-controls="panel-graf"
            tabIndex={activeVisualTab === "graf" ? 0 : -1}
            onClick={openGraphTab}
            onKeyDown={handleTabKeyDown}
            className={`min-h-[44px] rounded-[56px] px-3.5 py-1.5 text-[12.5px] font-bold tracking-[-0.01em] transition-colors ${
              activeVisualTab === "graf"
                ? "bg-neon-pulse text-obsidian-shell"
                : "bg-transparent text-graphite-fill hover:bg-mint-frost hover:text-obsidian-shell"
            }`}
          >
            Peta Graf ({graph.nodes.length})
          </button>
          <button
            ref={tabDaftarRef}
            id="tab-daftar"
            type="button"
            role="tab"
            aria-selected={activeVisualTab === "daftar"}
            aria-controls="panel-daftar"
            tabIndex={activeVisualTab === "daftar" ? 0 : -1}
            onClick={() => setViewMode("daftar")}
            onKeyDown={handleTabKeyDown}
            className={`min-h-[44px] rounded-[56px] px-3.5 py-1.5 text-[12.5px] font-bold tracking-[-0.01em] transition-colors ${
              activeVisualTab === "daftar"
                ? "bg-neon-pulse text-obsidian-shell"
                : "bg-transparent text-graphite-fill hover:bg-mint-frost hover:text-obsidian-shell"
            }`}
          >
            Daftar ({agencies.length})
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex flex-col gap-2 xl:flex-row xl:items-center">
        <div className="relative min-w-[220px] flex-1">
          <label htmlFor="cari-node-graf" className="sr-only">
            Cari instansi atau penyedia
          </label>
          <input
            id="cari-node-graf"
            type="search"
            role="combobox"
            aria-expanded={searchOpen && searchSuggestions.length > 0}
            aria-controls="saran-node-graf"
            aria-autocomplete="list"
            aria-activedescendant={
              searchOpen && activeSuggestionIdx >= 0
                ? `saran-node-opt-${activeSuggestionIdx}`
                : undefined
            }
            value={searchText}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
            onChange={(e) => {
              setSearchText(e.target.value);
              setSearchOpen(true);
              setActiveSuggestionIdx(-1);
            }}
            onKeyDown={(e) => {
              if (!searchSuggestions.length) return;
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveSuggestionIdx((prev) =>
                  prev < searchSuggestions.length - 1 ? prev + 1 : 0
                );
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveSuggestionIdx((prev) =>
                  prev > 0 ? prev - 1 : searchSuggestions.length - 1
                );
              } else if (e.key === "Enter" && activeSuggestionIdx >= 0) {
                e.preventDefault();
                handlePickSearchNode(searchSuggestions[activeSuggestionIdx]);
              } else if (e.key === "Escape") {
                setSearchOpen(false);
              }
            }}
            placeholder="Cari instansi atau penyedia..."
            className="min-h-[44px] w-full rounded-[56px] bg-pure-white px-4 py-2 text-[14px] font-semibold text-obsidian-shell placeholder:font-medium placeholder:text-graphite-fill"
          />

          {searchOpen && searchText.trim().length >= 2 && (
            <div
              id="saran-node-graf"
              role="listbox"
              aria-label="Saran pencarian instansi dan penyedia"
              className="scroll-rail absolute left-0 right-0 top-full z-40 mt-1.5 max-h-64 overflow-y-auto rounded-[16px] bg-pure-white p-1.5 shadow-[var(--shadow-md)]"
            >
              {searchSuggestions.length === 0 ? (
                <p className="px-3.5 py-2.5 text-[13px] font-medium text-graphite-fill">
                  Tidak ada instansi atau penyedia yang cocok.
                </p>
              ) : (
                searchSuggestions.map((node, idx) => (
                  <button
                    key={node.id}
                    type="button"
                    role="option"
                    id={`saran-node-opt-${idx}`}
                    aria-selected={idx === activeSuggestionIdx}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handlePickSearchNode(node);
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-[12px] px-3.5 py-2 text-left text-[13.5px] transition-colors ${
                      idx === activeSuggestionIdx
                        ? "bg-obsidian-shell text-pure-white"
                        : "text-obsidian-shell hover:bg-mint-frost"
                    }`}
                  >
                    <span className="font-bold">{node.label}</span>
                    <span
                      className={`shrink-0 text-[11.5px] font-semibold ${
                        idx === activeSuggestionIdx
                          ? "text-mint-whisper"
                          : "text-graphite-fill"
                      }`}
                    >
                      {node.type === "agency" ? "Instansi" : "Penyedia"} ·{" "}
                      {formatRupiahRingkas(node.value)}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter tingkat perhatian"
            className="inline-flex flex-wrap items-center gap-1 rounded-[56px] bg-pure-white p-1"
          >
            {FILTER_OPTIONS.map((option) => {
              const selected = filterTingkat === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleFilterTingkatChange(option.value)}
                  className={`min-h-[44px] rounded-[56px] px-3.5 py-1.5 text-[12.5px] font-bold transition-colors ${
                    selected
                      ? "bg-obsidian-shell text-pure-white"
                      : "bg-transparent text-graphite-fill hover:bg-mint-frost hover:text-obsidian-shell"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="relative inline-flex items-center">
            <select
              id="filter-tahun-graf"
              aria-label="Filter tahun"
              value={selectedYear}
              onChange={(e) => handleYearChange(Number(e.target.value))}
              className="min-h-[44px] appearance-none rounded-[56px] bg-pure-white py-2 pl-4 pr-9 text-[13px] font-bold text-obsidian-shell"
            >
              <option value={0}>Semua tahun</option>
              {yearsList.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute right-3.5 h-3.5 w-3.5 text-obsidian-shell"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>

          <div className="relative inline-flex items-center">
            <select
              id="filter-nilai-graf"
              aria-label="Filter nilai minimum"
              value={minValue}
              onChange={(e) => handleMinValueChange(Number(e.target.value))}
              className="min-h-[44px] appearance-none rounded-[56px] bg-pure-white py-2 pl-4 pr-9 text-[13px] font-bold text-obsidian-shell"
            >
              {MIN_VALUE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute right-3.5 h-3.5 w-3.5 text-obsidian-shell"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilter}
              className="min-h-[44px] rounded-[56px] bg-obsidian-shell px-4 py-2 text-[12.5px] font-bold text-pure-white transition-opacity hover:opacity-90"
            >
              Reset
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[56px] bg-pure-white px-4 py-2 text-[12.5px] font-bold text-obsidian-shell transition-colors hover:bg-obsidian-shell hover:text-pure-white"
          >
            {shareCopied ? "Tersalin" : "Salin Tautan"}
          </button>

          <Link
            href="/instansi"
            className="inline-flex min-h-[44px] items-center px-2 text-[13px] font-bold text-obsidian-shell underline decoration-graphite-fill underline-offset-4 transition-colors hover:decoration-obsidian-shell"
          >
            Tabel Peringkat
          </Link>
        </div>
      </div>

      <span aria-live="polite" className="sr-only">
        Menampilkan {filteredAgencies.length} dari {agencies.length} instansi
      </span>

      <div className="mt-2.5">
        <div
          id="panel-graf"
          role="tabpanel"
          aria-labelledby="tab-graf"
          hidden={!showGraphPanel}
          className="space-y-2.5"
        >
          {graphEverMounted ? (
            <>
              <div className="grid gap-3 lg:grid-cols-12 lg:items-stretch">
                <div className="lg:col-span-7 xl:col-span-8">
                  <GraphErrorBoundary
                    onFallbackToList={() => setViewMode("daftar")}
                  >
                    <NetworkGraphCanvas
                      graph={graph}
                      agencies={agencies}
                      visibleNodeIds={visibleNodeIds}
                      visibleEdgeKeys={visibleEdgeKeys}
                      selectedNodeId={effectiveSelectedNodeId}
                      focusNonce={focusNonce}
                      isSample={isSample}
                      onSelectNode={(id) => handleSelectNode(id, true)}
                      onResetFilter={handleResetFilter}
                    />
                  </GraphErrorBoundary>
                </div>
                <div className="lg:col-span-5 xl:col-span-4">
                  <GraphQuickPanel
                    selectedNode={selectedNode}
                    indikatorConfig={indikatorConfig}
                    agencyMap={agencyMap}
                    agencyQuickDetails={agencyQuickDetails}
                    graph={graph}
                    isSample={isSample}
                  />
                </div>
              </div>

              {keyboardSelectableNodes.length > 0 && (
                <div className="flex items-center gap-2 rounded-[16px] bg-pure-white px-3 py-1.5">
                  <span className="shrink-0 pl-1 text-[11px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                    Pilih cepat
                  </span>

                  <button
                    type="button"
                    onClick={() => scrollQuickStrip(-1)}
                    aria-label="Geser daftar cepat ke kiri"
                    className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[56px] bg-mint-frost text-obsidian-shell transition-colors hover:bg-obsidian-shell hover:text-pure-white sm:inline-flex"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                    >
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </button>

                  <div
                    ref={quickStripRef}
                    role="group"
                    aria-label="Daftar cepat node graf"
                    className="no-scrollbar flex flex-1 snap-x snap-mandatory items-center gap-1.5 overflow-x-auto py-0.5"
                  >
                    {keyboardSelectableNodes.map((node) => {
                      const isSelected = node.id === effectiveSelectedNodeId;
                      return (
                        <button
                          key={node.id}
                          ref={(el) => {
                            if (el) {
                              chipRefs.current.set(node.id, el);
                            } else {
                              chipRefs.current.delete(node.id);
                            }
                          }}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => handleSelectNode(node.id, true)}
                          className={`inline-flex min-h-[44px] shrink-0 snap-center items-center gap-2 rounded-[56px] px-3.5 py-1.5 text-[12px] font-bold whitespace-nowrap transition-colors ${
                            isSelected
                              ? "bg-obsidian-shell text-pure-white"
                              : "bg-mint-frost text-obsidian-shell hover:bg-mint-whisper"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`inline-block h-2.5 w-2.5 shrink-0 ${
                              node.type === "vendor"
                                ? isSelected
                                  ? "rounded-full bg-pure-white"
                                  : "rounded-full bg-obsidian-shell"
                                : node.tingkat === "tinggi"
                                  ? "rounded-[3px] bg-signal-yellow"
                                  : node.tingkat === "sedang"
                                    ? "rounded-[3px] bg-mint-whisper"
                                    : "rounded-[3px] bg-graphite-fill"
                            }`}
                          />
                          <span>{node.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => scrollQuickStrip(1)}
                    aria-label="Geser daftar cepat ke kanan"
                    className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[56px] bg-mint-frost text-obsidian-shell transition-colors hover:bg-obsidian-shell hover:text-pure-white sm:inline-flex"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                    >
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </button>
                </div>
              )}
            </>
          ) : (
            <div
              role="status"
              aria-live="polite"
              className="flex h-[480px] w-full items-center justify-center rounded-[20px] bg-deep-abyss p-6 text-center text-[14px] font-semibold text-fog-border"
            >
              {hasHydratedMedia
                ? "Pilih tab Peta Graf untuk memuat kanvas jaringan."
                : "Menyiapkan tampilan konsol jaringan…"}
            </div>
          )}
        </div>

        <div
          id="panel-daftar"
          role="tabpanel"
          aria-labelledby="tab-daftar"
          hidden={!showListPanel}
        >
          {renderAgencyList(viewMode === "auto")}
        </div>
      </div>
    </section>
  );
}
