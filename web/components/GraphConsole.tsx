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
import { copyTextToClipboard } from "@/lib/clipboard";
import { formatRupiahRingkas } from "@/lib/format";
import {
  filterGraphData,
  sortAgenciesByScore,
  type FilterTingkat,
} from "@/lib/graphFilter";
import { getTingkatBarClass } from "@/lib/tingkatCopy";
import type {
  AgencyGraphNode,
  AgencyQuickDetail,
  AgencySummary,
  GraphData,
  GraphNode,
  IndikatorConfigMap,
} from "@/lib/types";

const NetworkGraphCanvas = dynamic(
  () => import("@/components/NetworkGraphCanvas"),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        aria-live="polite"
        className="flex h-[480px] w-full flex-col justify-between overflow-hidden rounded-[2px] border border-mist bg-obsidian p-5 text-mist sm:h-[540px]"
      >
        <div className="flex items-center justify-between border-b border-graphite pb-3">
          <div className="h-3.5 w-44 animate-pulse rounded-[2px] bg-graphite" />
          <div className="h-8 w-28 animate-pulse rounded-[2px] bg-graphite" />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="font-sans text-[15px] font-bold text-white">
            Memuat peta jaringan interaktif…
          </p>
          <p className="text-[13px] font-normal text-mist">
            Menyiapkan koordinat preset dan logo node instansi serta penyedia.
          </p>
        </div>
        <div className="h-4 w-64 animate-pulse rounded-[2px] bg-graphite" />
      </div>
    ),
  }
);

export interface GraphConsoleProps {
  agencies: AgencySummary[];
  agencyQuickDetails: Record<string, AgencyQuickDetail>;
  graph: GraphData;
  availableYears: number[];
  tahunFokus?: number;
  indikatorConfig: IndikatorConfigMap;
  isSample: boolean;
}

type ViewMode = "auto" | "graf" | "daftar";
type GraphScopeMode = "instansi" | "semua";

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

const ONBOARDING_STEPS = [
  {
    nomor: "1",
    judul: "Pilih node instansi",
    deskripsi:
      "Klik persegi berlogo instansi berwarna putih atau biru muda di peta graf, atau gunakan pemilih node keyboard di bawah kanvas.",
  },
  {
    nomor: "2",
    judul: "Periksa penjelasan lain",
    deskripsi:
      "Buka panel ringkas atau detail instansi untuk melihat angka indikator, ambang, serta kemungkinan penjelasan wajar.",
  },
  {
    nomor: "3",
    judul: "Susun draf PPID",
    deskripsi:
      "Tindak lanjuti pola yang perlu dicek dengan membuat draf surat permohonan informasi publik langsung di browser.",
  },
] as const;

const ONBOARDING_STORAGE_KEY = "bacapagu_onboarding_dismissed_v1";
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

function getTipeLabel(tipe?: string): string {
  if (tipe === "provinsi") return "Pemerintah Provinsi";
  if (tipe === "kota") return "Pemerintah Kota";
  if (tipe === "kabupaten") return "Pemerintah Kabupaten";
  return "Instansi Publik";
}

export function GraphConsole({
  agencies,
  agencyQuickDetails,
  graph,
  availableYears,
  tahunFokus = 2023,
  indikatorConfig,
  isSample,
}: GraphConsoleProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const defaultSelectedId = useMemo(() => {
    const sorted = sortAgenciesByScore(agencies);
    return sorted[0]?.id ?? graph.nodes[0]?.id ?? null;
  }, [agencies, graph.nodes]);

  const yearsList = useMemo(() => {
    const set = new Set<number>(availableYears);
    for (const edge of graph.edges) {
      for (const y of edge.tahun) set.add(y);
    }
    return [...set].sort((a, b) => b - a);
  }, [availableYears, graph.edges]);

  const urlTingkatParam = searchParams.get("tingkat");
  const urlTahunParam = searchParams.get("tahun");
  const urlMinParam = searchParams.get("min");
  const urlNodeParam = searchParams.get("node");
  const urlModeParam = searchParams.get("mode");

  const filterTingkat = parseFilterTingkat(urlTingkatParam);
  const graphScope: GraphScopeMode =
    urlModeParam === "semua" ? "semua" : "instansi";
  const parsedTahun = Number(urlTahunParam ?? "0");
  const selectedYear =
    Number.isFinite(parsedTahun) && yearsList.includes(parsedTahun)
      ? parsedTahun
      : 0;
  const parsedMin = Number(urlMinParam ?? "0");
  const minValue =
    Number.isFinite(parsedMin) && parsedMin > 0 ? parsedMin : 0;
  const selectedNodeId = urlNodeParam ?? defaultSelectedId;

  const [viewMode, setViewMode] = useState<ViewMode>(
    urlNodeParam ? "graf" : "auto"
  );
  const [isDesktop, setIsDesktop] = useState(false);
  const [hasHydratedMedia, setHasHydratedMedia] = useState(false);
  const [graphEverMounted, setGraphEverMounted] = useState(
    Boolean(urlNodeParam)
  );
  const [prevUrlNode, setPrevUrlNode] = useState<string | null>(urlNodeParam);
  const [focusNonce, setFocusNonce] = useState<number>(urlNodeParam ? 1 : 0);

  const [searchText, setSearchText] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const [shareStatus, setShareStatus] = useState<"idle" | "copied" | "error">(
    "idle"
  );
  const [shareError, setShareError] = useState<string | null>(null);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const showOnboarding = useSyncExternalStore(
    subscribeOnboarding,
    getOnboardingVisibleSnapshot,
    getOnboardingServerSnapshot
  );

  if (urlNodeParam !== prevUrlNode) {
    setPrevUrlNode(urlNodeParam);
    if (urlNodeParam) {
      setFocusNonce((n) => n + 1);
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
      mode?: GraphScopeMode;
    }) => {
      const params = new URLSearchParams();
      if (next.mode === "semua") params.set("mode", "semua");
      if (next.tingkat !== "semua") params.set("tingkat", next.tingkat);
      if (next.tahun > 0) params.set("tahun", String(next.tahun));
      if (next.min > 0) params.set("min", String(next.min));
      if (next.node) params.set("node", next.node);
      const qs = params.toString();
      const hash = typeof window !== "undefined" ? window.location.hash : "";
      const nextUrl = qs ? `${pathname}?${qs}${hash}` : `${pathname}${hash}`;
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

  const sortedAllAgencies = useMemo(
    () => sortAgenciesByScore(agencies),
    [agencies]
  );

  const activeFocusAgencyId = useMemo(() => {
    if (graphScope !== "instansi") return null;
    if (selectedNodeId) {
      const node = nodeMap.get(selectedNodeId);
      if (node?.type === "agency") return node.id;
      if (node?.type === "vendor") {
        const edge = graph.edges.find(
          (e) => e.source === node.id || e.target === node.id
        );
        if (edge) {
          const otherId = edge.source === node.id ? edge.target : edge.source;
          if (nodeMap.get(otherId)?.type === "agency") return otherId;
        }
      }
    }
    return defaultSelectedId;
  }, [defaultSelectedId, graph.edges, graphScope, nodeMap, selectedNodeId]);

  const { filteredAgencies, visibleNodeIds, visibleEdgeKeys } = useMemo(
    () =>
      filterGraphData(agencies, graph, {
        filterTingkat,
        selectedYear,
        minValue,
        focusAgencyId: activeFocusAgencyId,
      }),
    [
      activeFocusAgencyId,
      agencies,
      filterTingkat,
      graph,
      minValue,
      selectedYear,
    ]
  );

  const effectiveSelectedNodeId = useMemo(() => {
    if (selectedNodeId && visibleNodeIds.has(selectedNodeId)) {
      return selectedNodeId;
    }
    if (activeFocusAgencyId && visibleNodeIds.has(activeFocusAgencyId)) {
      return activeFocusAgencyId;
    }
    return filteredAgencies[0]?.id ?? null;
  }, [activeFocusAgencyId, filteredAgencies, selectedNodeId, visibleNodeIds]);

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
      .filter((node) => node.label.toLowerCase().includes(q))
      .slice(0, 10);
  }, [graph.nodes, searchText]);

  const visibleAgencyNodes = useMemo(
    () =>
      graph.nodes
        .filter(
          (node): node is AgencyGraphNode =>
            node.type === "agency" && visibleNodeIds.has(node.id)
        )
        .sort((a, b) => {
          const skorA = agencyMap.get(a.id)?.skor ?? -1;
          const skorB = agencyMap.get(b.id)?.skor ?? -1;
          return skorB - skorA || a.label.localeCompare(b.label, "id");
        }),
    [agencyMap, graph.nodes, visibleNodeIds]
  );

  const visibleVendorNodes = useMemo(
    () =>
      graph.nodes
        .filter(
          (node) => node.type === "vendor" && visibleNodeIds.has(node.id)
        )
        .sort(
          (a, b) => b.value - a.value || a.label.localeCompare(b.label, "id")
        ),
    [graph.nodes, visibleNodeIds]
  );

  const allVisibleNodesCount =
    visibleAgencyNodes.length + visibleVendorNodes.length;

  const hasActiveFilter =
    filterTingkat !== "semua" || selectedYear > 0 || minValue > 0;

  const handleScopeChange = (nextScope: GraphScopeMode) => {
    setFocusNonce((n) => n + 1);
    syncUrlParams({
      mode: nextScope,
      tingkat: filterTingkat,
      tahun:
        nextScope === "semua" && selectedYear === 0
          ? tahunFokus
          : selectedYear,
      min: minValue,
      node:
        nextScope === "instansi"
          ? (activeFocusAgencyId ?? defaultSelectedId)
          : urlNodeParam,
    });
  };

  const handleFilterTingkatChange = (next: FilterTingkat) => {
    syncUrlParams({
      mode: graphScope,
      tingkat: next,
      tahun: selectedYear,
      min: minValue,
      node: urlNodeParam,
    });
  };

  const handleYearChange = (nextYear: number) => {
    syncUrlParams({
      mode: graphScope,
      tingkat: filterTingkat,
      tahun: nextYear,
      min: minValue,
      node: urlNodeParam,
    });
  };

  const handleMinValueChange = (nextMin: number) => {
    syncUrlParams({
      mode: graphScope,
      tingkat: filterTingkat,
      tahun: selectedYear,
      min: nextMin,
      node: urlNodeParam,
    });
  };

  const handleSelectNode = (nodeId: string, focusOnCanvas = false) => {
    if (focusOnCanvas) {
      setFocusNonce((n) => n + 1);
    }
    syncUrlParams({
      mode: graphScope,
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
    setGraphEverMounted(true);
    setViewMode("graf");
    scrollConsoleIntoView();
    const keepCurrentFilters = visibleNodeIds.has(node.id);
    setFocusNonce((n) => n + 1);
    syncUrlParams({
      mode: graphScope,
      tingkat: keepCurrentFilters ? filterTingkat : "semua",
      tahun: keepCurrentFilters ? selectedYear : 0,
      min: keepCurrentFilters ? minValue : 0,
      node: node.id,
    });
  };

  const handleResetFilter = () => {
    setFocusNonce((n) => n + 1);
    syncUrlParams({
      mode: graphScope,
      tingkat: "semua",
      tahun: 0,
      min: 0,
      node: graphScope === "instansi" ? defaultSelectedId : null,
    });
  };

  const handleCopyShareLink = async () => {
    const result = await copyTextToClipboard(window.location.href);
    if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    if (result.ok) {
      setShareStatus("copied");
      setShareError(null);
      shareTimerRef.current = setTimeout(() => setShareStatus("idle"), 2500);
    } else {
      setShareStatus("error");
      setShareError(
        result.error ??
          "Gagal menyalin tautan otomatis. Silakan salin alamat dari bilah browser."
      );
    }
  };

  const handleDismissOnboarding = () => {
    try {
      window.sessionStorage.setItem(ONBOARDING_STORAGE_KEY, "1");
    } catch {
      // Abaikan jika sessionStorage dibatasi.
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
        <div className="flex flex-col gap-3 rounded-[2px] border border-graphite bg-obsidian p-5 text-white md:hidden">
          <div className="space-y-1">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-glacier-tint">
              TAMPILAN RINGKAS MOBILE
            </p>
            <p className="text-[14px] font-normal leading-[1.5] text-mist">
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
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[2px] bg-white px-5 py-3 text-[14px] font-medium text-pure-black transition-colors hover:bg-glacier-tint"
          >
            Lihat graf interaktif ({graph.nodes.length} node)
          </button>
        </div>
      )}

      {filteredAgencies.length === 0 ? (
        <div className="rounded-[2px] border border-mist bg-paper p-8 text-center">
          <p className="font-sans text-[17px] font-bold text-pure-black">
            Tidak ada data untuk filter ini
          </p>
          <p className="mt-1 text-[14px] font-normal text-iron">
            Coba atur ulang filter untuk melihat seluruh instansi
            {isSample ? " pada data contoh" : ""}.
          </p>
          <button
            type="button"
            onClick={handleResetFilter}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[2px] bg-pure-black px-5 py-2.5 text-[14px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAgencies.map((agency) => {
            const skor = agency.skor ?? 0;

            return (
              <article
                key={agency.id}
                className="flex h-full flex-col justify-between gap-4 rounded-[2px] border border-mist bg-white p-5"
              >
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5">
                      <EntityEmblem
                        kind="agency"
                        id={agency.id}
                        name={agency.nama}
                        tingkat={agency.tingkat}
                        size="md"
                      />
                      <span className="whitespace-nowrap text-[12px] font-medium text-iron">
                        {getTipeLabel(agency.tipe)}
                      </span>
                    </div>
                    <BadgeLevel tingkat={agency.tingkat} />
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-sans text-[18px] font-bold leading-[1.25] text-pure-black">
                      <Link
                        href={`/instansi/${agency.id}`}
                        className="hover:underline"
                      >
                        {agency.nama}
                      </Link>
                    </h3>
                    {agency.wilayah && (
                      <p className="text-[12.5px] font-medium text-iron">
                        {agency.wilayah}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 rounded-[2px] border border-mist bg-paper p-3">
                    <div className="space-y-0.5">
                      <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-iron">
                        Total Nilai
                      </p>
                      <p className="font-sans text-[15.5px] font-bold tabular-nums text-pure-black">
                        {formatRupiahRingkas(agency.total_nilai)}
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-iron">
                        Jumlah Paket
                      </p>
                      <p className="font-sans text-[15.5px] font-bold tabular-nums text-pure-black">
                        {agency.n_paket.toLocaleString("id-ID")} paket
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 border-t border-mist pt-3.5">
                    <div className="flex items-baseline justify-between text-[13.5px]">
                      <span className="font-medium text-iron">
                        {isSample ? "Skor pola contoh" : "Skor pola"}
                      </span>
                      <span className="font-sans text-[15.5px] font-bold tabular-nums text-pure-black">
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
                          className={`h-full rounded-[2px] ${getTingkatBarClass(agency.tingkat)}`}
                          style={{
                            width:
                              skor === 0
                                ? "0%"
                                : `${Math.min(Math.max(skor, 2), 100)}%`,
                          }}
                        />
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px]">
                      <Link
                        href={`/instansi/${agency.id}`}
                        aria-label={`Lihat detail ${agency.nama}`}
                        className="inline-flex min-h-[44px] items-center rounded-[2px] bg-pure-black px-4 py-2 font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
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
                        className="inline-flex min-h-[44px] items-center rounded-[2px] border border-mist bg-white px-4 py-2 text-[13px] font-medium text-pure-black transition-colors hover:border-pure-black"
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
  const activeStep = ONBOARDING_STEPS[onboardingStep] ?? ONBOARDING_STEPS[0];

  return (
    <section
      ref={sectionRef}
      id="konsol-graf"
      className="scroll-mt-20 rounded-[2px] border border-mist bg-white p-3.5 text-obsidian sm:p-4 lg:p-4"
    >
      <div className="flex flex-col gap-2.5 border-b border-mist pb-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 className="font-display text-[24px] font-normal leading-[1.2] tracking-[-0.015em] text-pure-black sm:text-[28px]">
            Konsol Eksplorasi Jaringan
          </h2>
          <span className="text-[13px] font-medium text-iron">
            {isSample ? "Data contoh | " : ""}
            {filteredAgencies.length}/{agencies.length} instansi
            {shareStatus === "copied" ? " | Tautan disalin" : ""}
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Mode tampilan konsol jaringan"
          className="inline-flex w-fit max-w-full shrink-0 items-center gap-1 rounded-[2px] border border-mist bg-paper p-0.5"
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
            className={`min-h-[44px] rounded-[2px] px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
              activeVisualTab === "graf"
                ? "bg-pure-black text-white"
                : "bg-transparent text-graphite hover:bg-white hover:text-pure-black"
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
            className={`min-h-[44px] rounded-[2px] px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
              activeVisualTab === "daftar"
                ? "bg-pure-black text-white"
                : "bg-transparent text-graphite hover:bg-white hover:text-pure-black"
            }`}
          >
            Daftar ({agencies.length})
          </button>
        </div>
      </div>

      {showOnboarding && (
        <div
          role="region"
          aria-label="Panduan singkat 3 langkah eksplorasi graf"
          className="mt-2.5 rounded-[2px] border border-mist bg-paper p-3.5 sm:p-4"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron">
                PANDUAN CEPAT / LANGKAH {activeStep.nomor} DARI{" "}
                {ONBOARDING_STEPS.length}
              </p>
              <p className="font-sans text-[15px] font-bold text-pure-black">
                {activeStep.judul}
              </p>
              <p className="text-[13px] font-normal leading-[1.5] text-graphite">
                {activeStep.deskripsi}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0 sm:flex-nowrap">
              <div
                role="group"
                aria-label="Pilih langkah panduan"
                className="inline-flex items-center gap-0.5 rounded-[2px] border border-mist bg-white p-0.5"
              >
                {ONBOARDING_STEPS.map((step, idx) => (
                  <button
                    key={step.nomor}
                    type="button"
                    aria-pressed={idx === onboardingStep}
                    onClick={() => setOnboardingStep(idx)}
                    className={`min-h-[44px] min-w-[44px] rounded-[2px] px-3 text-[12px] font-medium transition-colors ${
                      idx === onboardingStep
                        ? "bg-pure-black text-white"
                        : "text-graphite hover:bg-paper hover:text-pure-black"
                    }`}
                  >
                    {step.nomor}
                  </button>
                ))}
              </div>
              {onboardingStep < ONBOARDING_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setOnboardingStep((prev) => prev + 1)}
                  className="inline-flex min-h-[44px] items-center rounded-[2px] bg-pure-black px-4 py-2 text-[12.5px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
                >
                  Lanjut
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDismissOnboarding}
                  className="inline-flex min-h-[44px] items-center rounded-[2px] bg-pure-black px-4 py-2 text-[12.5px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
                >
                  Selesai
                </button>
              )}
              <button
                type="button"
                onClick={handleDismissOnboarding}
                className="inline-flex min-h-[44px] items-center rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[12.5px] font-medium text-pure-black transition-colors hover:border-pure-black"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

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
            className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black placeholder:text-slate focus:border-pure-black"
          />

          {searchOpen && searchText.trim().length >= 2 && (
            <div
              id="saran-node-graf"
              role="listbox"
              aria-label="Saran pencarian instansi dan penyedia"
              className="scroll-rail absolute left-0 right-0 top-full z-40 mt-1 max-h-64 overflow-y-auto rounded-[2px] border border-pure-black bg-white p-1 shadow-[var(--shadow-sm-2)]"
            >
              {searchSuggestions.length === 0 ? (
                <p className="px-3 py-2.5 text-[13px] font-normal text-iron">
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
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-[2px] px-3 py-2 text-left text-[13.5px] transition-colors ${
                      idx === activeSuggestionIdx
                        ? "bg-glacier-tint text-pure-black"
                        : "text-obsidian hover:bg-paper"
                    }`}
                  >
                    <span className="font-semibold">{node.label}</span>
                    <span className="shrink-0 text-[12px] font-medium text-iron">
                      {node.type === "agency" ? "Instansi" : "Penyedia"} (
                      {formatRupiahRingkas(node.value)})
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
            className="grid w-full grid-cols-4 gap-0.5 rounded-[2px] border border-mist bg-paper p-0.5 sm:inline-flex sm:w-fit"
          >
            {FILTER_OPTIONS.map((option) => {
              const selected = filterTingkat === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleFilterTingkatChange(option.value)}
                  className={`min-h-[44px] rounded-[2px] px-2 py-1.5 text-center text-[12.5px] font-medium transition-colors sm:px-3 sm:text-[13px] ${
                    selected
                      ? "bg-pure-black text-white"
                      : "bg-transparent text-graphite hover:bg-white hover:text-pure-black"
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
              className="min-h-[44px] appearance-none rounded-[2px] border border-mist bg-white py-2 pl-3.5 pr-9 text-[13px] font-medium text-pure-black focus:border-pure-black"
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
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-pure-black"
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
              className="min-h-[44px] appearance-none rounded-[2px] border border-mist bg-white py-2 pl-3.5 pr-9 text-[13px] font-medium text-pure-black focus:border-pure-black"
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
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-pure-black"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilter}
              className="min-h-[44px] rounded-[2px] bg-pure-black px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-obsidian"
            >
              Reset
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[13px] font-medium text-pure-black transition-colors hover:border-pure-black"
          >
            {shareStatus === "copied" ? "Tersalin" : "Salin Tautan"}
          </button>

          <Link
            href="/instansi"
            className="inline-flex min-h-[44px] items-center px-2 text-[13px] font-medium text-pure-black underline decoration-ash underline-offset-4 transition-colors hover:decoration-pure-black"
          >
            Tabel Peringkat
          </Link>
        </div>
      </div>

      {shareStatus === "error" && shareError && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2 rounded-[2px] border border-mist border-l-2 border-l-pure-black bg-paper px-3.5 py-2 text-[12.5px] font-medium text-obsidian"
        >
          {shareError}
        </p>
      )}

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
          <div className="flex flex-col gap-2.5 rounded-[2px] border border-mist bg-paper p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron">
                Tampilan Graf
              </span>
              <div
                role="group"
                aria-label="Mode tampilan graf"
                className="inline-flex flex-wrap items-center gap-0.5 rounded-[2px] border border-mist bg-white p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={graphScope === "instansi"}
                  onClick={() => handleScopeChange("instansi")}
                  className={`min-h-[44px] rounded-[2px] px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                    graphScope === "instansi"
                      ? "bg-pure-black text-white"
                      : "text-graphite hover:bg-paper hover:text-pure-black"
                  }`}
                >
                  Per Instansi (Ringkas)
                </button>
                <button
                  type="button"
                  aria-pressed={graphScope === "semua"}
                  onClick={() => handleScopeChange("semua")}
                  className={`min-h-[44px] rounded-[2px] px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                    graphScope === "semua"
                      ? "bg-pure-black text-white"
                      : "text-graphite hover:bg-paper hover:text-pure-black"
                  }`}
                >
                  Semua Instansi (Per Tahun)
                </button>
              </div>
            </div>

            {graphScope === "instansi" ? (
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="pilih-instansi-graf"
                  className="text-[12px] font-medium text-iron"
                >
                  Pilih instansi:
                </label>
                <select
                  id="pilih-instansi-graf"
                  value={activeFocusAgencyId ?? ""}
                  onChange={(e) => {
                    if (e.target.value) handleSelectNode(e.target.value, true);
                  }}
                  className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[13px] font-medium text-pure-black focus:border-pure-black sm:w-72"
                >
                  {sortedAllAgencies.map((ag) => (
                    <option key={ag.id} value={ag.id}>
                      {ag.nama} ({ag.skor !== null ? `Skor ${ag.skor}` : "Belum cukup"})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <p className="text-[12.5px] font-normal text-graphite">
                Menampilkan seluruh instansi sekaligus; gunakan filter tahun di
                bawah agar jaringan tetap mudah dibaca.
              </p>
            )}
          </div>

          <p className="text-[12px] font-normal leading-[1.45] text-iron">
            {graphScope === "instansi"
              ? `Mode Per Instansi menampilkan 1 pemda terpilih beserta penyedia yang terhubung${selectedYear > 0 ? ` pada tahun ${selectedYear}` : " di semua tahun"} agar hubungan lebih mudah dibaca. Pilih "Semua Instansi (Per Tahun)" di atas untuk melihat jaringan seluruh daerah.`
              : selectedYear > 0
                ? `Menampilkan seluruh instansi dan penyedia yang aktif pada tahun ${selectedYear}; skor instansi tetap dihitung dari tahun fokus ${tahunFokus}.`
                : `Menampilkan seluruh jaringan instansi dan penyedia; pilih satu tahun di filter agar peta lebih ringkas. Skor instansi dihitung dari tahun fokus ${tahunFokus}.`}
          </p>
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
                    tahunFokus={tahunFokus}
                    isSample={isSample}
                  />
                </div>
              </div>

              {allVisibleNodesCount > 0 && (
                <div className="space-y-2 rounded-[2px] border border-mist bg-paper p-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <label
                      htmlFor="pilih-node-keyboard"
                      className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron"
                    >
                      Pilih node via keyboard ({allVisibleNodesCount} tampil)
                    </label>
                    <select
                      id="pilih-node-keyboard"
                      value={effectiveSelectedNodeId ?? ""}
                      onChange={(e) => {
                        if (e.target.value) {
                          handleSelectNode(e.target.value, true);
                        }
                      }}
                      className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[13px] font-medium text-pure-black focus:border-pure-black sm:w-80"
                    >
                      <optgroup
                        label={`Instansi (${visibleAgencyNodes.length})`}
                      >
                        {visibleAgencyNodes.map((node) => (
                          <option key={node.id} value={node.id}>
                            {node.label}
                          </option>
                        ))}
                      </optgroup>
                      {visibleVendorNodes.length > 0 && (
                        <optgroup
                          label={`Penyedia (${visibleVendorNodes.length})`}
                        >
                          {visibleVendorNodes.map((node) => (
                            <option key={node.id} value={node.id}>
                              {node.label}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>

                  {visibleAgencyNodes.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => scrollQuickStrip(-1)}
                        aria-label="Geser daftar cepat instansi ke kiri"
                        className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border border-mist bg-white text-pure-black transition-colors hover:border-pure-black sm:inline-flex"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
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
                        aria-label="Daftar cepat seluruh instansi di graf"
                        className="no-scrollbar flex flex-1 snap-x snap-mandatory items-center gap-1.5 overflow-x-auto py-0.5"
                      >
                        {visibleAgencyNodes.map((node) => {
                          const isSelected =
                            node.id === effectiveSelectedNodeId;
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
                              className={`inline-flex min-h-[44px] shrink-0 snap-center items-center gap-2 rounded-[2px] border px-3 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors ${
                                isSelected
                                  ? "border-pure-black bg-pure-black text-white"
                                  : "border-mist bg-white text-obsidian hover:border-pure-black"
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`inline-block h-2.5 w-2.5 shrink-0 rounded-[2px] ${
                                  node.tingkat === "tinggi"
                                    ? isSelected
                                      ? "border border-signal-blue bg-white"
                                      : "bg-pure-black"
                                    : node.tingkat === "sedang"
                                      ? "border border-signal-blue bg-glacier-tint"
                                      : "bg-steel"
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
                        aria-label="Geser daftar cepat instansi ke kanan"
                        className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border border-mist bg-white text-pure-black transition-colors hover:border-pure-black sm:inline-flex"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4"
                        >
                          <path d="m9 18 6-6-6-6" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div
              role="status"
              aria-live="polite"
              className="flex h-[480px] w-full items-center justify-center rounded-[2px] border border-mist bg-paper p-6 text-center text-[14px] font-medium text-iron"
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
