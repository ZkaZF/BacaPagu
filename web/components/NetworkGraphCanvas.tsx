"use client";

import cytoscape, {
  type Core,
  type Css,
  type EdgeCollection,
  type ElementDefinition,
  type EventObject,
} from "cytoscape";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildAgencyNodeLogoUri,
  buildVendorNodeLogoUri,
} from "@/lib/entityEmblems";
import { formatRupiahRingkas } from "@/lib/format";
import type {
  AgencySummary,
  GraphData,
  GraphEdge,
  GraphNode,
  TingkatPerhatian,
} from "@/lib/types";

type ExtendedEdgeStyle = Omit<Css.Edge, "curve-style" | "taxi-direction"> & {
  "curve-style"?: Css.Edge["curve-style"] | "round-taxi";
  "taxi-direction"?: Css.Edge["taxi-direction"] | string;
  "taxi-radius"?: number;
};

export interface NetworkGraphCanvasProps {
  graph: GraphData;
  agencies: AgencySummary[];
  visibleNodeIds: Set<string>;
  visibleEdgeKeys: Set<string>;
  selectedNodeId: string | null;
  focusNonce: number;
  isSample: boolean;
  onSelectNode: (nodeId: string) => void;
  onResetFilter?: () => void;
}

interface TooltipState {
  x: number;
  y: number;
  kind: "agency" | "vendor" | "edge";
  title: string;
  subtitle: string;
  meta: string;
  badge?: string;
}

function scaleValue(
  value: number,
  minVal: number,
  maxVal: number,
  minSize: number,
  maxSize: number
): number {
  if (maxVal <= minVal) return Math.round((minSize + maxSize) / 2);
  const safeVal = Math.max(value, 1);
  const safeMin = Math.max(minVal, 1);
  const safeMax = Math.max(maxVal, safeMin + 1);
  const ratio =
    (Math.log10(safeVal) - Math.log10(safeMin)) /
    (Math.log10(safeMax) - Math.log10(safeMin));
  const clamped = Math.min(Math.max(ratio, 0), 1);
  return Math.round((minSize + clamped * (maxSize - minSize)) * 10) / 10;
}

function truncateLabel(text: string, maxLen = 28): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1)}…`;
}

function formatTingkatLabel(tingkat: TingkatPerhatian | null): string {
  if (tingkat === "tinggi") return "Tinggi";
  if (tingkat === "sedang") return "Sedang";
  if (tingkat === "rendah") return "Rendah";
  return "Belum cukup";
}

function resolveTaxiDirection(
  source: GraphNode | undefined,
  target: GraphNode | undefined,
  index: number
): string {
  if (!source || !target) return "auto";
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  if (Math.abs(dy) < 42) {
    return index % 2 === 0 ? "upward" : "downward";
  }
  if (Math.abs(dx) < 42) {
    return index % 2 === 0 ? "rightward" : "leftward";
  }
  return "auto";
}

export function buildEdgeKey(edge: GraphEdge, idx: number): string {
  return `edge-${idx}-${edge.source}-${edge.target}`;
}

export default function NetworkGraphCanvas({
  graph,
  agencies,
  visibleNodeIds,
  visibleEdgeKeys,
  selectedNodeId,
  focusNonce,
  isSample,
  onSelectNode,
  onResetFilter,
}: NetworkGraphCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cyRef = useRef<Core | null>(null);
  const onSelectNodeRef = useRef(onSelectNode);
  const isAnimatedRef = useRef<boolean>(false);
  const normalEdgesRef = useRef<EdgeCollection | null>(null);
  const dominantEdgesRef = useRef<EdgeCollection | null>(null);

  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [isAnimated, setIsAnimated] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    if (graph.edges.length > 400) return false;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    onSelectNodeRef.current = onSelectNode;
  }, [onSelectNode]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) setIsAnimated(false);
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    isAnimatedRef.current = isAnimated;
  }, [isAnimated]);

  const agencyMap = useMemo(
    () => new Map(agencies.map((agency) => [agency.id, agency])),
    [agencies]
  );

  const nodeMap = useMemo(
    () => new Map(graph.nodes.map((node) => [node.id, node])),
    [graph.nodes]
  );

  const elements = useMemo<ElementDefinition[]>(() => {
    const agencyValues = graph.nodes
      .filter((n) => n.type === "agency")
      .map((n) => n.value);
    const vendorValues = graph.nodes
      .filter((n) => n.type === "vendor")
      .map((n) => n.value);
    const edgeValues = graph.edges.map((e) => e.value);

    const minAgency = agencyValues.length ? Math.min(...agencyValues) : 1;
    const maxAgency = agencyValues.length ? Math.max(...agencyValues) : 1;
    const minVendor = vendorValues.length ? Math.min(...vendorValues) : 1;
    const maxVendor = vendorValues.length ? Math.max(...vendorValues) : 1;
    const minEdge = edgeValues.length ? Math.min(...edgeValues) : 1;
    const maxEdge = edgeValues.length ? Math.max(...edgeValues) : 1;

    const nodeElements: ElementDefinition[] = graph.nodes.map((node) => {
      const size =
        node.type === "agency"
          ? scaleValue(node.value, minAgency, maxAgency, 56, 72)
          : scaleValue(node.value, minVendor, maxVendor, 44, 56);

      const logoUri =
        node.type === "agency"
          ? buildAgencyNodeLogoUri(node.label, node.tingkat)
          : buildVendorNodeLogoUri(node.id, node.label);

      return {
        group: "nodes",
        data: {
          id: node.id,
          nodeType: node.type,
          label: truncateLabel(node.label),
          fullLabel: node.label,
          value: node.value,
          tingkat:
            node.type === "agency" ? (node.tingkat ?? "unknown") : "vendor",
          size,
          logoUri,
        },
        position: { x: node.x, y: node.y },
      };
    });

    const edgeElements: ElementDefinition[] = graph.edges.map((edge, idx) => {
      const sourceNode = nodeMap.get(edge.source);
      const targetNode = nodeMap.get(edge.target);

      return {
        group: "edges",
        data: {
          id: buildEdgeKey(edge, idx),
          source: edge.source,
          target: edge.target,
          value: edge.value,
          count: edge.count,
          dominan: edge.dominan ? "true" : "false",
          tahun: edge.tahun,
          width: scaleValue(edge.value, minEdge, maxEdge, 2.4, 5.2),
          taxiDir: resolveTaxiDirection(sourceNode, targetNode, idx),
        },
      };
    });

    return [...nodeElements, ...edgeElements];
  }, [graph.edges, graph.nodes, nodeMap]);

  const computeClampedPosition = useCallback(
    (rawX: number, rawY: number): { x: number; y: number } => {
      const container = containerRef.current;
      if (!container) return { x: rawX, y: rawY };
      const width = container.clientWidth;
      const height = container.clientHeight;
      const padX = Math.min(136, Math.floor(width / 2) - 12);
      const padY = 92;
      const clampedX = Math.min(
        Math.max(rawX, padX),
        Math.max(padX, width - padX)
      );
      const clampedY = Math.min(
        Math.max(rawY - 18, padY),
        Math.max(padY, height - 24)
      );
      return { x: clampedX, y: clampedY };
    },
    []
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const baseEdgeStyle: ExtendedEdgeStyle = {
      width: "data(width)",
      "line-color": "#828786",
      "curve-style": "round-taxi",
      "taxi-direction": "data(taxiDir)",
      "taxi-turn": "50%",
      "taxi-turn-min-distance": 36,
      "taxi-radius": 18,
      "line-style": "dashed",
      "line-dash-pattern": [9, 6],
      "line-dash-offset": 0,
      "target-arrow-shape": "triangle",
      "target-arrow-color": "#828786",
      "arrow-scale": 0.9,
      opacity: 0.84,
      "overlay-opacity": 0,
    };

    const cy = cytoscape({
      container,
      elements,
      layout: {
        name: "preset",
        fit: true,
        padding: 52,
      },
      userZoomingEnabled: false,
      minZoom: 0.25,
      maxZoom: 3.0,
      boxSelectionEnabled: false,
      selectionType: "single",
      style: [
        {
          selector: "node",
          style: {
            label: "data(label)",
            color: "#ffffff",
            "font-size": 12,
            "font-weight": 700,
            "text-valign": "bottom",
            "text-halign": "center",
            "text-margin-y": 10,
            "text-background-color": "#070f0f",
            "text-background-opacity": 0.92,
            "text-background-padding": "4px",
            "text-background-shape": "roundrectangle",
            "text-max-width": "148px",
            "text-wrap": "ellipsis",
            width: "data(size)",
            height: "data(size)",
            "background-image": "data(logoUri)",
            "background-fit": "contain",
            "background-clip": "node",
            "overlay-opacity": 0,
            "transition-property": "border-color, border-width, opacity",
            "transition-duration": 140,
          },
        },
        {
          selector: 'node[nodeType = "agency"]',
          style: {
            shape: "round-rectangle",
            "background-color": "#424f4f",
            "background-width": "84%",
            "background-height": "84%",
            "border-color": "#b2b6b4",
            "border-width": 2,
          },
        },
        {
          selector: 'node[nodeType = "agency"][tingkat = "sedang"]',
          style: {
            "background-color": "#97ddbc",
            "border-color": "#97ddbc",
            "border-width": 2,
          },
        },
        {
          selector: 'node[nodeType = "agency"][tingkat = "tinggi"]',
          style: {
            "background-color": "#ffcd48",
            "border-color": "#ffcd48",
            "border-width": 2,
            "underlay-color": "#ffcd48",
            "underlay-opacity": 0.16,
            "underlay-padding": 9,
          },
        },
        {
          selector: 'node[nodeType = "vendor"]',
          style: {
            shape: "ellipse",
            "background-color": "#ffffff",
            "background-width": "94%",
            "background-height": "94%",
            "border-color": "#d0d3d3",
            "border-width": 2,
          },
        },
        {
          selector: "node.is-selected",
          style: {
            "border-color": "#3ddc91",
            "border-width": 4,
            "z-index": 30,
          },
        },
        {
          selector: "edge",
          style: baseEdgeStyle as Css.Edge,
        },
        {
          selector: 'edge[dominan = "true"]',
          style: {
            "line-color": "#ffcd48",
            "target-arrow-color": "#ffcd48",
            "line-dash-pattern": [12, 6],
            opacity: 0.96,
            "z-index": 15,
          },
        },
        {
          selector: 'edge.is-connected[dominan = "false"]',
          style: {
            "line-color": "#97ddbc",
            "target-arrow-color": "#97ddbc",
            opacity: 1,
            "z-index": 20,
          },
        },
        {
          selector: 'edge.is-connected[dominan = "true"]',
          style: {
            opacity: 1,
            "z-index": 22,
          },
        },
        {
          selector: ".is-hidden",
          style: {
            display: "none",
          },
        },
      ],
    });

    cyRef.current = cy;
    normalEdgesRef.current = cy.edges('[dominan = "false"]');
    dominantEdgesRef.current = cy.edges('[dominan = "true"]');

    cy.on("tap", "node", (evt: EventObject) => {
      const targetId = evt.target.id();
      onSelectNodeRef.current(targetId);
    });

    cy.on("grab", "node", () => {
      setTooltip(null);
    });

    cy.on("mouseover", "node", (evt: EventObject) => {
      const target = evt.target;
      const id = target.id();
      const node = nodeMap.get(id);
      if (!node) return;

      container.style.cursor = "pointer";
      const pos = target.renderedPosition();
      const { x, y } = computeClampedPosition(pos.x, pos.y);

      if (node.type === "agency") {
        const agency = agencyMap.get(node.id);
        const skorText =
          agency && agency.skor !== null
            ? `Skor ${agency.skor}/100`
            : "Skor belum cukup";
        setTooltip({
          x,
          y,
          kind: "agency",
          title: node.label,
          subtitle: `Instansi · ${formatTingkatLabel(node.tingkat)} (${skorText})`,
          meta: `${formatRupiahRingkas(node.value)} · Klik untuk ringkasan`,
        });
      } else {
        setTooltip({
          x,
          y,
          kind: "vendor",
          title: node.label,
          subtitle: "Penyedia (deskriptif · tanpa skor)",
          meta: `${formatRupiahRingkas(node.value)} · Klik untuk ringkasan`,
        });
      }
    });

    cy.on("mouseover", "edge", (evt: EventObject) => {
      const edgeTarget = evt.target;
      const sourceId = edgeTarget.data("source") as string;
      const targetId = edgeTarget.data("target") as string;
      const value = edgeTarget.data("value") as number;
      const count = edgeTarget.data("count") as number;
      const dominan = edgeTarget.data("dominan") === "true";
      const tahun = (edgeTarget.data("tahun") as GraphEdge["tahun"]) ?? [];

      const sourceLabel = nodeMap.get(sourceId)?.label ?? sourceId;
      const targetLabel = nodeMap.get(targetId)?.label ?? targetId;
      const mid = edgeTarget.renderedMidpoint();
      const { x, y } = computeClampedPosition(mid.x, mid.y);

      container.style.cursor = "pointer";
      setTooltip({
        x,
        y,
        kind: "edge",
        title: `${truncateLabel(sourceLabel, 24)} → ${truncateLabel(targetLabel, 24)}`,
        subtitle: `${formatRupiahRingkas(value)} · ${count} kontrak`,
        meta:
          tahun.length > 0 ? `Tahun: ${tahun.join(", ")}` : "Relasi kontrak",
        badge: dominan ? "Hubungan dominan" : undefined,
      });
    });

    const hideTooltip = () => {
      container.style.cursor = "grab";
      setTooltip(null);
    };

    cy.on("mouseout", "node, edge", hideTooltip);
    cy.on("pan drag", hideTooltip);

    let rafId = 0;
    let lastTick = 0;
    let dashOffsetNormal = 0;
    let dashOffsetDominant = 0;

    const animateFrame = (now: number) => {
      rafId = window.requestAnimationFrame(animateFrame);
      if (!isAnimatedRef.current || document.hidden) {
        lastTick = now;
        return;
      }
      if (lastTick === 0) {
        lastTick = now;
        return;
      }
      const deltaMs = now - lastTick;
      if (deltaMs < 32) return;
      lastTick = now;

      const dt = Math.min(deltaMs, 100) / 1000;
      dashOffsetNormal = (dashOffsetNormal - dt * 16 + 1500) % 15;
      dashOffsetDominant = (dashOffsetDominant - dt * 24 + 1800) % 18;

      cy.batch(() => {
        normalEdgesRef.current
          ?.not(".is-hidden")
          .style("line-dash-offset", dashOffsetNormal);
        dominantEdgesRef.current
          ?.not(".is-hidden")
          .style("line-dash-offset", dashOffsetDominant);
      });
    };

    rafId = window.requestAnimationFrame(animateFrame);

    let lastWidth = container.clientWidth;
    let lastHeight = container.clientHeight;
    const resizeObserver = new ResizeObserver(() => {
      const nextWidth = container.clientWidth;
      const nextHeight = container.clientHeight;
      if (nextWidth <= 0 || nextHeight <= 0) return;
      if (nextWidth !== lastWidth || nextHeight !== lastHeight) {
        cy.resize();
        const visible = cy.elements().not(".is-hidden");
        cy.fit(visible.nonempty() ? visible : cy.elements(), 52);
        lastWidth = nextWidth;
        lastHeight = nextHeight;
      }
    });
    resizeObserver.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      normalEdgesRef.current = null;
      dominantEdgesRef.current = null;
      cy.destroy();
      cyRef.current = null;
    };
  }, [agencyMap, computeClampedPosition, elements, nodeMap]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.batch(() => {
      cy.nodes().forEach((node) => {
        if (visibleNodeIds.has(node.id())) {
          node.removeClass("is-hidden");
        } else {
          node.addClass("is-hidden");
        }
      });
      cy.edges().forEach((edge) => {
        if (visibleEdgeKeys.has(edge.id())) {
          edge.removeClass("is-hidden");
        } else {
          edge.addClass("is-hidden");
        }
      });
    });

    const visible = cy.elements().not(".is-hidden");
    if (visible.nonempty()) {
      cy.fit(visible, 52);
    }
  }, [visibleEdgeKeys, visibleNodeIds]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.batch(() => {
      cy.nodes().removeClass("is-selected");
      cy.edges().removeClass("is-connected");
      if (!selectedNodeId) return;

      const selected = cy.getElementById(selectedNodeId);
      if (selected.nonempty()) {
        selected.addClass("is-selected");
        selected.connectedEdges().addClass("is-connected");
      }
    });
  }, [selectedNodeId]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy || !selectedNodeId || focusNonce === 0) return;
    const el = cy.getElementById(selectedNodeId);
    if (el.nonempty() && !el.hasClass("is-hidden")) {
      cy.batch(() => {
        if (cy.zoom() < 1.05) {
          cy.zoom(1.15);
        }
        cy.center(el);
      });
    }
  }, [focusNonce, selectedNodeId]);

  const handleZoomStep = (factor: number) => {
    const cy = cyRef.current;
    if (!cy) return;
    const nextZoom = Math.min(Math.max(cy.zoom() * factor, 0.25), 3.0);
    cy.zoom({
      level: nextZoom,
      renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
    });
  };

  const handleResetView = () => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.batch(() => {
      for (const node of graph.nodes) {
        const el = cy.getElementById(node.id);
        if (el.nonempty()) {
          el.position({ x: node.x, y: node.y });
        }
      }
    });

    const visible = cy.elements().not(".is-hidden");
    cy.fit(visible.nonempty() ? visible : cy.elements(), 52);
  };

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[20px] bg-charcoal">
      {/* Borderless dark canvas toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-deep-abyss px-4 py-2 text-[12px] text-fog-border">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
            Kanvas Graf Preset
          </span>
          <span aria-hidden="true" className="text-graphite-fill">
            ·
          </span>
          <span className="font-semibold tabular-nums text-fog-border">
            {visibleNodeIds.size} node · {visibleEdgeKeys.size} relasi
          </span>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5 rounded-[56px] bg-charcoal p-1"
          role="group"
          aria-label="Kontrol kanvas graf"
        >
          <button
            type="button"
            onClick={() => setIsAnimated((prev) => !prev)}
            aria-pressed={isAnimated}
            title={isAnimated ? "Jeda animasi garis" : "Putar animasi garis"}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[56px] px-3.5 text-[12px] font-bold transition-colors ${
              isAnimated
                ? "bg-neon-pulse text-obsidian-shell hover:opacity-90"
                : "bg-obsidian-shell text-fog-border hover:bg-graphite-fill hover:text-pure-white"
            }`}
          >
            {isAnimated ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
              >
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
              >
                <polygon points="6 3 20 12 6 21 6 3" />
              </svg>
            )}
            <span>{isAnimated ? "Jeda" : "Aliran"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleZoomStep(1.25)}
            aria-label="Perbesar peta graf"
            title="Perbesar peta graf"
            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[56px] bg-obsidian-shell px-3 text-[13px] font-bold text-pure-white transition-colors hover:bg-graphite-fill"
          >
            +
          </button>

          <button
            type="button"
            onClick={() => handleZoomStep(0.8)}
            aria-label="Perkecil peta graf"
            title="Perkecil peta graf"
            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[56px] bg-obsidian-shell px-3 text-[13px] font-bold text-pure-white transition-colors hover:bg-graphite-fill"
          >
            −
          </button>

          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[56px] bg-obsidian-shell px-3.5 text-[12px] font-bold text-pure-white transition-colors hover:bg-graphite-fill"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Explicit inline + CSS height adapts to 100% laptop viewport so entire console + Pilih Cepat fit */}
      <div
        className="graph-stage relative w-full"
        style={{
          height: "clamp(235px, calc(100dvh - 445px), 400px)",
          minHeight: "235px",
        }}
      >
        <div
          ref={containerRef}
          aria-label="Peta jaringan interaktif instansi dan penyedia"
          role="img"
          style={{ width: "100%", height: "100%", minHeight: "235px" }}
          className="h-full w-full cursor-grab active:cursor-grabbing"
        />

        {visibleNodeIds.size === 0 && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-charcoal/95 p-6 text-center">
            <p className="font-display text-[18px] font-bold text-pure-white">
              Tidak ada data untuk filter ini
            </p>
            <p className="mt-1.5 max-w-sm text-[13.5px] font-medium text-fog-border">
              Tidak ditemukan instansi yang cocok dengan kombinasi filter
              {isSample ? " pada dataset contoh ini" : " saat ini"}.
            </p>
            {onResetFilter && (
              <button
                type="button"
                onClick={onResetFilter}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[56px] bg-neon-pulse px-6 py-2.5 text-[13.5px] font-bold text-obsidian-shell transition-opacity hover:opacity-90"
              >
                Reset filter
              </button>
            )}
          </div>
        )}

        {tooltip && (
          <div
            role="tooltip"
            style={{
              left: `${tooltip.x}px`,
              top: `${tooltip.y}px`,
              transform: "translate(-50%, -100%)",
            }}
            className="pointer-events-none absolute z-30 w-64 max-w-[calc(100%-1.5rem)] rounded-[14px] bg-deep-abyss px-4 py-3 text-left shadow-[var(--shadow-md)]"
          >
            <p className="font-display text-[13.5px] font-bold leading-[1.3] text-pure-white">
              {tooltip.title}
            </p>
            <p className="mt-1 text-[12px] font-semibold text-mint-whisper">
              {tooltip.subtitle}
            </p>
            <p className="mt-0.5 text-[11.5px] font-medium text-fog-border">
              {tooltip.meta}
            </p>
            {tooltip.badge && (
              <span className="mt-2 inline-flex rounded-[56px] bg-signal-yellow px-2.5 py-0.5 text-[11px] font-bold text-obsidian-shell">
                {tooltip.badge}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Compact single-row legend explaining emblems, shapes, and dominant lines */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 bg-deep-abyss px-4 py-2 text-[11px] font-semibold text-fog-border">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-[3px] bg-signal-yellow"
          />
          <span>Instansi Tinggi</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-[3px] bg-mint-whisper"
          />
          <span>Instansi Sedang</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-[3px] bg-graphite-fill"
          />
          <span>Instansi Rendah</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-full bg-pure-white"
          />
          <span>Penyedia (tanpa skor)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-0.5 w-4 border-t-2 border-dashed border-signal-yellow"
          />
          <span>Relasi dominan</span>
        </span>
      </div>
    </div>
  );
}
