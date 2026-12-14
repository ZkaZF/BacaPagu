"use client";

import cytoscape, {
  type Core,
  type Css,
  type ElementDefinition,
  type EventObject,
} from "cytoscape";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  filterTingkat: "semua" | TingkatPerhatian;
  selectedNodeId: string | null;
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

interface NodeMotionState {
  anchorX: number;
  anchorY: number;
  phase: number;
  radiusX: number;
  radiusY: number;
  speedX: number;
  speedY: number;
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
  // Force a clear elbow bend even when nodes sit nearly on the same axis
  if (Math.abs(dy) < 42) {
    return index % 2 === 0 ? "upward" : "downward";
  }
  if (Math.abs(dx) < 42) {
    return index % 2 === 0 ? "rightward" : "leftward";
  }
  return "auto";
}

export default function NetworkGraphCanvas({
  graph,
  agencies,
  filterTingkat,
  selectedNodeId,
  onSelectNode,
  onResetFilter,
}: NetworkGraphCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cyRef = useRef<Core | null>(null);
  const onSelectNodeRef = useRef(onSelectNode);
  const motionMapRef = useRef<Map<string, NodeMotionState>>(new Map());
  const hoveredNodeIdRef = useRef<string | null>(null);
  const grabbedNodeIdRef = useRef<string | null>(null);
  const isAnimatedRef = useRef<boolean>(true);

  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [isAnimated, setIsAnimated] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    onSelectNodeRef.current = onSelectNode;
  }, [onSelectNode]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = (event: MediaQueryListEvent) => {
      setIsAnimated(!event.matches);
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

  const visibleCounts = useMemo(() => {
    if (filterTingkat === "semua") {
      return {
        nodes: graph.nodes.length,
        edges: graph.edges.length,
      };
    }

    const visibleAgencyIds = new Set(
      graph.nodes
        .filter(
          (node): node is Extract<GraphNode, { type: "agency" }> =>
            node.type === "agency" && node.tingkat === filterTingkat
        )
        .map((node) => node.id)
    );

    const visibleEdges = graph.edges.filter(
      (edge) =>
        visibleAgencyIds.has(edge.source) || visibleAgencyIds.has(edge.target)
    );

    const visibleVendorIds = new Set<string>();
    for (const edge of visibleEdges) {
      if (!visibleAgencyIds.has(edge.source)) visibleVendorIds.add(edge.source);
      if (!visibleAgencyIds.has(edge.target)) visibleVendorIds.add(edge.target);
    }

    return {
      nodes: visibleAgencyIds.size + visibleVendorIds.size,
      edges: visibleEdges.length,
    };
  }, [filterTingkat, graph.edges, graph.nodes]);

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
          ? scaleValue(node.value, minAgency, maxAgency, 38, 60)
          : scaleValue(node.value, minVendor, maxVendor, 24, 38);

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
          id: `edge-${idx}-${edge.source}-${edge.target}`,
          source: edge.source,
          target: edge.target,
          value: edge.value,
          count: edge.count,
          dominan: edge.dominan ? "true" : "false",
          tahun: edge.tahun,
          width: scaleValue(edge.value, minEdge, maxEdge, 2.2, 5.0),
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
      const padX = 132;
      const padY = 16;
      const clampedX = Math.min(
        Math.max(rawX, padX),
        Math.max(padX, width - padX)
      );
      const clampedY = Math.min(
        Math.max(rawY - 14, padY),
        Math.max(padY, height - 110)
      );
      return { x: clampedX, y: clampedY };
    },
    []
  );

  // Initialize deterministic node motion anchors from preset (x, y)
  const resetMotionAnchors = useCallback(() => {
    const map = new Map<string, NodeMotionState>();
    graph.nodes.forEach((node, index) => {
      const isAgency = node.type === "agency";
      map.set(node.id, {
        anchorX: node.x,
        anchorY: node.y,
        phase: index * 1.37,
        radiusX: isAgency ? 7.5 : 10,
        radiusY: isAgency ? 6 : 8.5,
        speedX: 0.72 + (index % 4) * 0.14,
        speedY: 0.56 + (index % 3) * 0.15,
      });
    });
    motionMapRef.current = map;
  }, [graph.nodes]);

  // Initialize Cytoscape instance with preset layout, rounded elbow edges & live flow
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    resetMotionAnchors();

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
      opacity: 0.82,
      "overlay-opacity": 0,
    };

    const cy = cytoscape({
      container,
      elements,
      layout: {
        name: "preset",
        fit: true,
        padding: 54,
      },
      minZoom: 0.35,
      maxZoom: 2.6,
      wheelSensitivity: 0.2,
      boxSelectionEnabled: false,
      selectionType: "single",
      style: [
        {
          selector: "node",
          style: {
            label: "data(label)",
            color: "#ffffff",
            "font-size": 11,
            "font-weight": 500,
            "text-valign": "bottom",
            "text-halign": "center",
            "text-margin-y": 8,
            "text-background-color": "#070f0f",
            "text-background-opacity": 0.88,
            "text-background-padding": "3px",
            "text-background-shape": "roundrectangle",
            "text-max-width": "136px",
            "text-wrap": "ellipsis",
            width: "data(size)",
            height: "data(size)",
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
          },
        },
        {
          selector: 'node[nodeType = "vendor"]',
          style: {
            shape: "ellipse",
            "background-color": "#ffffff",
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
    setZoomPercent(Math.round(cy.zoom() * 100));

    cy.on("tap", "node", (evt: EventObject) => {
      const targetId = evt.target.id();
      onSelectNodeRef.current(targetId);
    });

    cy.on("grab", "node", (evt: EventObject) => {
      grabbedNodeIdRef.current = evt.target.id();
      setTooltip(null);
    });

    cy.on("free", "node", (evt: EventObject) => {
      const target = evt.target;
      const id = target.id();
      const pos = target.position();
      const motion = motionMapRef.current.get(id);
      if (motion) {
        motion.anchorX = pos.x;
        motion.anchorY = pos.y;
      }
      if (grabbedNodeIdRef.current === id) {
        grabbedNodeIdRef.current = null;
      }
    });

    cy.on("mouseover", "node", (evt: EventObject) => {
      const target = evt.target;
      const id = target.id();
      hoveredNodeIdRef.current = id;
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
      hoveredNodeIdRef.current = null;
      container.style.cursor = "grab";
      setTooltip(null);
    };

    cy.on("mouseout", "node, edge", hideTooltip);
    cy.on("pan drag", hideTooltip);
    cy.on("zoom", () => {
      setTooltip(null);
      setZoomPercent(Math.round(cy.zoom() * 100));
    });

    // Smooth ~30fps animation loop: flowing elbow dashes + gentle ambient node drift
    let rafId = 0;
    let lastTick = 0;
    let elapsedSec = 0;
    let dashOffsetNormal = 0;
    let dashOffsetDominant = 0;
    const allowNodeDrift = graph.nodes.length <= 160;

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
      if (deltaMs < 32) return; // cap at ~30fps for low CPU even on large graphs
      lastTick = now;

      const dt = Math.min(deltaMs, 100) / 1000;
      elapsedSec += dt;
      dashOffsetNormal = (dashOffsetNormal - dt * 16 + 1500) % 15;
      dashOffsetDominant = (dashOffsetDominant - dt * 24 + 1800) % 18;

      cy.batch(() => {
        const visibleNormalEdges = cy.edges(
          '[dominan = "false"]:not(.is-hidden)'
        );
        const visibleDominantEdges = cy.edges(
          '[dominan = "true"]:not(.is-hidden)'
        );
        visibleNormalEdges.style("line-dash-offset", dashOffsetNormal);
        visibleDominantEdges.style("line-dash-offset", dashOffsetDominant);

        if (allowNodeDrift) {
          cy.nodes(":not(.is-hidden)").forEach((ele) => {
            const id = ele.id();
            if (
              id === grabbedNodeIdRef.current ||
              id === hoveredNodeIdRef.current
            ) {
              return;
            }
            const motion = motionMapRef.current.get(id);
            if (!motion) return;

            const nextX =
              motion.anchorX +
              Math.sin(elapsedSec * motion.speedX + motion.phase) *
                motion.radiusX;
            const nextY =
              motion.anchorY +
              Math.cos(elapsedSec * motion.speedY + motion.phase * 1.25) *
                motion.radiusY;
            ele.position({ x: nextX, y: nextY });
          });
        }
      });
    };

    rafId = window.requestAnimationFrame(animateFrame);

    let lastWidth = container.clientWidth;
    const resizeObserver = new ResizeObserver(() => {
      const nextWidth = container.clientWidth;
      if (nextWidth <= 0) return;
      cy.resize();
      if (lastWidth === 0 && nextWidth > 0) {
        const visible = cy.elements(":not(.is-hidden)");
        cy.fit(visible.nonempty() ? visible : cy.elements(), 54);
        setZoomPercent(Math.round(cy.zoom() * 100));
      }
      lastWidth = nextWidth;
    });
    resizeObserver.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      cy.destroy();
      cyRef.current = null;
    };
  }, [
    agencyMap,
    computeClampedPosition,
    elements,
    graph.nodes.length,
    nodeMap,
    resetMotionAnchors,
  ]);

  // Show/hide elements based on filterTingkat WITHOUT recalculating layout
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.batch(() => {
      if (filterTingkat === "semua") {
        cy.elements().removeClass("is-hidden");
        return;
      }

      const matchingAgencies = cy
        .nodes('[nodeType = "agency"]')
        .filter((node) => node.data("tingkat") === filterTingkat);
      const connectedEdges = matchingAgencies.connectedEdges();
      const connectedVendors = connectedEdges.connectedNodes(
        '[nodeType = "vendor"]'
      );

      cy.elements().addClass("is-hidden");
      matchingAgencies.removeClass("is-hidden");
      connectedEdges.removeClass("is-hidden");
      connectedVendors.removeClass("is-hidden");
    });
  }, [filterTingkat]);

  // Highlight selected node & connected edges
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

  const handleZoomIn = () => {
    const cy = cyRef.current;
    if (!cy) return;
    const nextZoom = Math.min(cy.zoom() * 1.25, cy.maxZoom());
    cy.zoom({
      level: nextZoom,
      renderedPosition: {
        x: cy.width() / 2,
        y: cy.height() / 2,
      },
    });
  };

  const handleZoomOut = () => {
    const cy = cyRef.current;
    if (!cy) return;
    const nextZoom = Math.max(cy.zoom() / 1.25, cy.minZoom());
    cy.zoom({
      level: nextZoom,
      renderedPosition: {
        x: cy.width() / 2,
        y: cy.height() / 2,
      },
    });
  };

  const handleResetView = () => {
    const cy = cyRef.current;
    if (!cy) return;

    resetMotionAnchors();

    // Restore preset coordinates in case user dragged nodes, then fit visible graph
    cy.batch(() => {
      for (const node of graph.nodes) {
        const el = cy.getElementById(node.id);
        if (el.nonempty()) {
          el.position({ x: node.x, y: node.y });
        }
      }
    });

    const visible = cy.elements(":not(.is-hidden)");
    cy.fit(visible.nonempty() ? visible : cy.elements(), 54);
    setZoomPercent(Math.round(cy.zoom() * 100));
  };

  return (
    <div className="relative flex flex-col overflow-hidden rounded-[20px] border border-graphite-fill bg-charcoal">
      {/* Top Meta & Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-graphite-fill bg-deep-abyss px-4 py-3 text-[12px] text-fog-border">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium uppercase tracking-[0.06em] text-mint-whisper">
            Kanvas Graf Preset
          </span>
          <span aria-hidden="true" className="text-graphite-fill">
            ·
          </span>
          <span>
            {visibleCounts.nodes} node · {visibleCounts.edges} relasi
          </span>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Kontrol kanvas graf"
        >
          <button
            type="button"
            onClick={() => setIsAnimated((prev) => !prev)}
            aria-pressed={isAnimated}
            title={isAnimated ? "Jeda animasi graf" : "Putar animasi graf"}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[56px] border px-3 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse ${
              isAnimated
                ? "border-mint-whisper bg-charcoal text-mint-whisper hover:border-neon-pulse"
                : "border-graphite-fill bg-charcoal text-fog-border hover:border-stone-border hover:text-pure-white"
            }`}
          >
            {isAnimated ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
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
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
              >
                <polygon points="6 3 20 12 6 21 6 3" />
              </svg>
            )}
            <span>{isAnimated ? "Jeda" : "Putar"}</span>
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Perkecil graf"
            title="Perkecil"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[56px] border border-graphite-fill bg-charcoal text-pure-white transition-colors hover:border-stone-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <line x1="5" x2="19" y1="12" y2="12" />
            </svg>
          </button>
          <span
            aria-live="polite"
            className="min-w-[44px] text-center text-[12px] tabular-nums text-fog-border"
          >
            {zoomPercent}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Perbesar graf"
            title="Perbesar"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[56px] border border-graphite-fill bg-charcoal text-pure-white transition-colors hover:border-stone-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <line x1="12" x2="12" y1="5" y2="19" />
              <line x1="5" x2="19" y1="12" y2="12" />
            </svg>
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="ml-0.5 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[56px] border border-stone-border bg-charcoal px-3 text-[12px] font-medium text-pure-white transition-colors hover:border-neon-pulse hover:text-neon-pulse focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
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

      {/* Cytoscape Canvas Stage */}
      <div className="relative h-[400px] w-full sm:h-[460px]">
        <div
          ref={containerRef}
          aria-label="Peta jaringan interaktif instansi dan penyedia"
          role="img"
          className="h-full w-full cursor-grab active:cursor-grabbing"
        />

        {/* Empty filter overlay */}
        {visibleCounts.nodes === 0 && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-charcoal/90 p-6 text-center">
            <p className="text-[16px] font-medium text-pure-white">
              Tidak ada data untuk filter ini
            </p>
            <p className="mt-1 max-w-sm text-[13px] text-fog-border">
              Tidak ditemukan instansi dengan tingkat perhatian terpilih pada
              dataset contoh ini.
            </p>
            {onResetFilter && (
              <button
                type="button"
                onClick={onResetFilter}
                className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-[56px] bg-neon-pulse px-5 py-2.5 text-[13px] font-medium text-obsidian-shell transition-opacity hover:opacity-90"
              >
                Reset filter
              </button>
            )}
          </div>
        )}

        {/* Hover Tooltip */}
        {tooltip && (
          <div
            role="tooltip"
            style={{
              left: `${tooltip.x}px`,
              top: `${tooltip.y}px`,
              transform: "translate(-50%, -100%)",
            }}
            className="pointer-events-none absolute z-30 w-60 rounded-[10px] border border-stone-border bg-deep-abyss px-3.5 py-2.5 text-left shadow-[var(--shadow-md)]"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[13px] font-medium leading-[1.35] text-pure-white">
                {tooltip.title}
              </p>
            </div>
            <p className="mt-1 text-[12px] text-mint-whisper">
              {tooltip.subtitle}
            </p>
            <p className="mt-0.5 text-[11px] text-fog-border">{tooltip.meta}</p>
            {tooltip.badge && (
              <span className="mt-1.5 inline-flex rounded-[56px] bg-signal-yellow px-2.5 py-0.5 text-[11px] font-medium text-obsidian-shell">
                {tooltip.badge}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Legend Strip */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-graphite-fill bg-deep-abyss px-4 py-3 text-[12px] text-fog-border">
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-[3px] bg-signal-yellow"
          />
          <span>Persegi kuning: Instansi Tinggi</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-[3px] bg-mint-whisper"
          />
          <span>Persegi mint: Instansi Sedang</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-[3px] border border-stone-border bg-graphite-fill"
          />
          <span>Persegi gelap: Instansi Rendah</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-full border border-fog-border bg-pure-white"
          />
          <span>Lingkaran: Penyedia (tanpa skor)</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-0.5 w-5 border-t-2 border-dashed border-signal-yellow"
          />
          <span>Garis siku kuning: Hubungan dominan</span>
        </span>
      </div>
    </div>
  );
}
