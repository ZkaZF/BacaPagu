"use client";

import cytoscape, {
  type Core,
  type Css,
  type EdgeCollection,
  type ElementDefinition,
  type EventObject,
  type NodeSingular,
} from "cytoscape";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildAgencyNodeLogoUri,
  buildVendorNodeLogoUri,
} from "@/lib/entityEmblems";
import { buildEdgeKey, formatRupiahRingkas } from "@/lib/format";
import type {
  AgencySummary,
  GraphData,
  GraphEdge,
  TingkatPerhatian,
} from "@/lib/types";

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
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cyRef = useRef<Core | null>(null);
  const onSelectNodeRef = useRef(onSelectNode);
  const normalEdgesRef = useRef<EdgeCollection | null>(null);
  const dominantEdgesRef = useRef<EdgeCollection | null>(null);
  const isZoomedLabelsRef = useRef<boolean>(false);
  const prevVisibleKeyRef = useRef<string | null>(null);
  const isPointerInsideRef = useRef<boolean>(false);

  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [focusNeighborsOnly, setFocusNeighborsOnly] = useState<boolean>(false);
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

  const agencyMap = useMemo(
    () => new Map(agencies.map((agency) => [agency.id, agency])),
    [agencies]
  );

  const nodeMap = useMemo(
    () => new Map(graph.nodes.map((node) => [node.id, node])),
    [graph.nodes]
  );

  const vendorDegree = useMemo(() => {
    const degree = new Map<string, Set<string>>();
    for (const edge of graph.edges) {
      const src = nodeMap.get(edge.source);
      const dst = nodeMap.get(edge.target);
      if (!src || !dst) continue;
      if (src.type === "vendor" && dst.type === "agency") {
        const set = degree.get(src.id) ?? new Set<string>();
        set.add(dst.id);
        degree.set(src.id, set);
      } else if (dst.type === "vendor" && src.type === "agency") {
        const set = degree.get(dst.id) ?? new Set<string>();
        set.add(src.id);
        degree.set(dst.id, set);
      }
    }
    return new Map(
      [...degree.entries()].map(([id, agenciesSet]) => [id, agenciesSet.size])
    );
  }, [graph.edges, nodeMap]);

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
      const degree = vendorDegree.get(node.id) ?? 0;
      const size =
        node.type === "agency"
          ? scaleValue(node.value, minAgency, maxAgency, 46, 62)
          : degree >= 2
            ? scaleValue(node.value, minVendor, maxVendor, 24, 32)
            : scaleValue(node.value, minVendor, maxVendor, 16, 22);

      const canvasLabel =
        node.type === "agency"
          ? truncateLabel(node.label.replace(/^Pemda\s+/i, ""), 22)
          : truncateLabel(node.label, 22);

      const logoUri =
        node.type === "agency"
          ? buildAgencyNodeLogoUri(node.label, node.tingkat)
          : buildVendorNodeLogoUri(node.id, node.label);

      return {
        group: "nodes",
        data: {
          id: node.id,
          nodeType: node.type,
          label: canvasLabel,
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

    const edgeElements: ElementDefinition[] = graph.edges.map((edge, idx) => ({
      group: "edges",
      data: {
        id: buildEdgeKey(edge, idx),
        source: edge.source,
        target: edge.target,
        value: edge.value,
        count: edge.count,
        dominan: edge.dominan ? "true" : "false",
        tahun: edge.tahun,
        width: scaleValue(edge.value, minEdge, maxEdge, 1.2, 3.0),
      },
    }));

    return [...nodeElements, ...edgeElements];
  }, [graph.edges, graph.nodes, vendorDegree]);

  const focusOnElement = useCallback((cy: Core, el: NodeSingular) => {
    const targetZoom = Math.max(cy.zoom(), 1.05);
    cy.stop();
    cy.batch(() => {
      cy.zoom(targetZoom);
      cy.center(el);
    });
  }, []);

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

    const baseEdgeStyle: Css.Edge = {
      width: "data(width)",
      "line-color": "#808080",
      "curve-style": "bezier",
      "control-point-step-size": 20,
      "line-style": "solid",
      "line-dash-offset": 0,
      "target-arrow-shape": "none",
      opacity: 0.34,
      "overlay-opacity": 0,
    };

    const cy = cytoscape({
      container,
      elements,
      layout: {
        name: "preset",
        fit: true,
        padding: 36,
      },
      userZoomingEnabled: true,
      minZoom: 0.15,
      maxZoom: 3.0,
      boxSelectionEnabled: false,
      selectionType: "single",
      style: [
        {
          selector: "node",
          style: {
            label: "data(label)",
            color: "#ffffff",
            "font-size": 11,
            "font-weight": 600,
            "text-valign": "bottom",
            "text-halign": "center",
            "text-margin-y": 8,
            "text-background-color": "#1a1a1a",
            "text-background-opacity": 0.94,
            "text-background-padding": "4px",
            "text-background-shape": "rectangle",
            "text-max-width": "136px",
            "text-wrap": "ellipsis",
            "text-opacity": 0,
            width: "data(size)",
            height: "data(size)",
            "background-image": "data(logoUri)",
            "background-fit": "contain",
            "background-clip": "node",
            "overlay-opacity": 0,
            "transition-property": "border-color, border-width, opacity, text-opacity",
            "transition-duration": 140,
          },
        },
        {
          selector: 'node[nodeType = "agency"]',
          style: {
            shape: "round-rectangle",
            "background-color": "#5a5a5a",
            "background-width": "84%",
            "background-height": "84%",
            "border-color": "#dedfe1",
            "border-width": 2,
            "z-index": 12,
          },
        },
        {
          selector: 'node[nodeType = "agency"][tingkat = "sedang"]',
          style: {
            "background-color": "#e2e7fc",
            "border-color": "#4a6cf7",
            "border-width": 2.5,
            "z-index": 15,
          },
        },
        {
          selector: 'node[nodeType = "agency"][tingkat = "tinggi"]',
          style: {
            "background-color": "#ffffff",
            "border-color": "#4a6cf7",
            "border-width": 3,
            "underlay-color": "#e2e7fc",
            "underlay-opacity": 0.34,
            "underlay-padding": 12,
            "z-index": 18,
          },
        },
        {
          selector: 'node[nodeType = "vendor"]',
          style: {
            shape: "ellipse",
            "background-color": "#2b2e35",
            "background-width": "94%",
            "background-height": "94%",
            "border-color": "#808080",
            "border-width": 1.5,
            "font-size": 10,
            "text-margin-y": 6,
            "z-index": 8,
          },
        },
        {
          selector:
            'node[nodeType = "agency"][tingkat = "tinggi"], node.is-selected, node.is-hovered, node.is-zoomed',
          style: {
            "text-opacity": 1,
          },
        },
        {
          selector: "node.is-selected",
          style: {
            "border-color": "#4a6cf7",
            "border-width": 4,
            "underlay-color": "#e2e7fc",
            "underlay-opacity": 0.28,
            "underlay-padding": 10,
            "z-index": 30,
          },
        },
        {
          selector: "node.is-neighbor",
          style: {
            "border-color": "#e2e7fc",
            "border-width": 2.5,
            "z-index": 24,
          },
        },
        {
          selector: "edge",
          style: baseEdgeStyle,
        },
        {
          selector: 'edge[dominan = "true"]',
          style: {
            "line-color": "#4a6cf7",
            "line-style": "dashed",
            "line-dash-pattern": [10, 5],
            width: 3.2,
            "target-arrow-shape": "triangle",
            "target-arrow-color": "#4a6cf7",
            "arrow-scale": 0.85,
            opacity: 0.94,
            "z-index": 15,
          },
        },
        {
          selector: 'edge.is-connected[dominan = "false"]',
          style: {
            "line-color": "#e2e7fc",
            "line-style": "dashed",
            "line-dash-pattern": [8, 5],
            width: 2.6,
            "target-arrow-shape": "triangle",
            "target-arrow-color": "#e2e7fc",
            "arrow-scale": 0.85,
            opacity: 1,
            "z-index": 20,
          },
        },
        {
          selector: 'edge.is-connected[dominan = "true"]',
          style: {
            opacity: 1,
            width: 3.6,
            "z-index": 22,
          },
        },
        {
          selector: ".is-dimmed",
          style: {
            opacity: 0.12,
            "text-opacity": 0,
            "z-index": 1,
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
      target.addClass("is-hovered");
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

    cy.on("mouseout", "node", (evt: EventObject) => {
      evt.target.removeClass("is-hovered");
      hideTooltip();
    });
    cy.on("mouseout", "edge", hideTooltip);
    cy.on("pan drag", hideTooltip);

    isZoomedLabelsRef.current = cy.zoom() >= 0.85;
    if (isZoomedLabelsRef.current) {
      cy.nodes().addClass("is-zoomed");
    }
    cy.on("zoom", () => {
      const zoomed = cy.zoom() >= 0.85;
      if (zoomed !== isZoomedLabelsRef.current) {
        isZoomedLabelsRef.current = zoomed;
        const allNodes = cy.nodes();
        if (zoomed) allNodes.addClass("is-zoomed");
        else allNodes.removeClass("is-zoomed");
      }
    });

    const handleWheel = (event: WheelEvent) => {
      if (event.deltaY === 0) return;
      event.preventDefault();
      event.stopPropagation();
      setTooltip(null);
      const factor = event.deltaY < 0 ? 1.14 : 1 / 1.14;
      const nextZoom = Math.min(Math.max(cy.zoom() * factor, 0.15), 3.0);
      const rect = container.getBoundingClientRect();
      cy.zoom({
        level: nextZoom,
        renderedPosition: {
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        },
      });
    };
    container.addEventListener("wheel", handleWheel, {
      passive: false,
      capture: true,
    });

    let lastWidth = container.clientWidth;
    let lastHeight = container.clientHeight;
    const resizeObserver = new ResizeObserver(() => {
      const nextWidth = container.clientWidth;
      const nextHeight = container.clientHeight;
      if (nextWidth <= 0 || nextHeight <= 0) return;
      if (nextWidth !== lastWidth || nextHeight !== lastHeight) {
        cy.resize();
        const visible = cy.elements().not(".is-hidden");
        if (visible.nonempty()) {
          cy.fit(visible, 28);
        }
        lastWidth = nextWidth;
        lastHeight = nextHeight;
      }
    });
    resizeObserver.observe(container);

    return () => {
      container.removeEventListener("wheel", handleWheel, { capture: true });
      resizeObserver.disconnect();
      prevVisibleKeyRef.current = null;
      normalEdgesRef.current = null;
      dominantEdgesRef.current = null;
      cy.destroy();
      cyRef.current = null;
    };
  }, [agencyMap, computeClampedPosition, elements, nodeMap]);

  useEffect(() => {
    if (!isAnimated) return;

    let rafId = 0;
    let lastTick = 0;
    let dashOffsetNormal = 0;
    let dashOffsetDominant = 0;

    const animateFrame = (now: number) => {
      rafId = window.requestAnimationFrame(animateFrame);
      const cy = cyRef.current;
      if (!cy || document.hidden || lastTick === 0) {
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
    return () => window.cancelAnimationFrame(rafId);
  }, [isAnimated]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    const nextVisibleKey = `${visibleNodeIds.size}:${visibleEdgeKeys.size}:${[...visibleNodeIds].join(",")}`;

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

    if (prevVisibleKeyRef.current !== nextVisibleKey) {
      const visible = cy.elements().not(".is-hidden");
      if (visible.nonempty()) {
        cy.stop();
        cy.fit(visible, 28);
      }
    }
    prevVisibleKeyRef.current = nextVisibleKey;
  }, [visibleEdgeKeys, visibleNodeIds]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.batch(() => {
      cy.nodes().removeClass("is-selected is-neighbor is-dimmed");
      cy.edges().removeClass("is-connected is-dimmed");
      if (!selectedNodeId) return;

      const selected = cy.getElementById(selectedNodeId);
      if (selected.nonempty()) {
        selected.addClass("is-selected");
        selected.connectedEdges().addClass("is-connected");
        selected.neighborhood("node").addClass("is-neighbor");
        if (focusNeighborsOnly) {
          cy.elements()
            .difference(selected.closedNeighborhood())
            .addClass("is-dimmed");
        }
      }
    });

    if (focusNeighborsOnly && selectedNodeId) {
      const selected = cy.getElementById(selectedNodeId);
      if (selected.nonempty() && !selected.hasClass("is-hidden")) {
        focusOnElement(cy, selected);
      }
    }
  }, [focusNeighborsOnly, focusOnElement, selectedNodeId]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy || !selectedNodeId || focusNonce === 0) return;
    const el = cy.getElementById(selectedNodeId);
    if (el.nonempty() && !el.hasClass("is-hidden")) {
      focusOnElement(cy, el);
    }
  }, [focusNonce, focusOnElement, selectedNodeId]);

  const handleZoomStep = useCallback((factor: number) => {
    const cy = cyRef.current;
    if (!cy) return;
    const nextZoom = Math.min(Math.max(cy.zoom() * factor, 0.15), 3.0);
    cy.zoom({
      level: nextZoom,
      renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
    });
  }, []);

  const handleResetView = useCallback(() => {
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

    setFocusNeighborsOnly(false);
    const visible = cy.elements().not(".is-hidden");
    cy.fit(visible.nonempty() ? visible : cy.elements(), 36);
  }, [graph.nodes]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      if (
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.tagName === "SELECT" ||
          activeEl.isContentEditable)
      ) {
        return;
      }

      const insideStage =
        isPointerInsideRef.current ||
        Boolean(stageRef.current?.contains(activeEl));
      if (!insideStage) return;

      if (
        event.key === "+" ||
        event.key === "=" ||
        event.code === "NumpadAdd"
      ) {
        event.preventDefault();
        handleZoomStep(1.2);
      } else if (
        event.key === "-" ||
        event.key === "_" ||
        event.code === "NumpadSubtract"
      ) {
        event.preventDefault();
        handleZoomStep(1 / 1.2);
      } else if (event.key === "0" || event.code === "Numpad0") {
        event.preventDefault();
        handleResetView();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleResetView, handleZoomStep]);

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[2px] border border-mist bg-obsidian">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mist bg-white px-3.5 py-2 text-[12px] text-obsidian">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-sans text-[12px] font-bold uppercase tracking-[0.06em] text-pure-black">
            Peta Jaringan
          </span>
          <span aria-hidden="true" className="text-ash">
            |
          </span>
          <span className="font-medium tabular-nums text-iron">
            {visibleNodeIds.size} node, {visibleEdgeKeys.size} relasi
          </span>
        </div>

        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="Kontrol peta jaringan"
        >
          <button
            type="button"
            onClick={() => setFocusNeighborsOnly((prev) => !prev)}
            aria-pressed={focusNeighborsOnly}
            title="Sorot hanya instansi dan penyedia yang terhubung dengan node terpilih"
            className={`inline-flex min-h-[44px] items-center rounded-[2px] border px-3 text-[12px] font-medium transition-colors ${
              focusNeighborsOnly
                ? "border-pure-black bg-pure-black text-white hover:bg-obsidian"
                : "border-mist bg-white text-pure-black hover:border-pure-black"
            }`}
          >
            Fokus Relasi
          </button>

          <button
            type="button"
            onClick={() => setIsAnimated((prev) => !prev)}
            aria-pressed={isAnimated}
            title={isAnimated ? "Jeda animasi garis" : "Putar animasi garis"}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[2px] border px-3 text-[12px] font-medium transition-colors ${
              isAnimated
                ? "border-pure-black bg-pure-black text-white hover:bg-obsidian"
                : "border-mist bg-white text-pure-black hover:border-pure-black"
            }`}
          >
            {isAnimated ? (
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
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
            ) : (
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
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-mist bg-white px-3 text-[14px] font-medium text-pure-black transition-colors hover:border-pure-black"
          >
            +
          </button>

          <button
            type="button"
            onClick={() => handleZoomStep(0.8)}
            aria-label="Perkecil peta graf"
            title="Perkecil peta graf"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-mist bg-white px-3 text-[14px] font-medium text-pure-black transition-colors hover:border-pure-black"
          >
            -
          </button>

          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[2px] border border-mist bg-white px-3 text-[12px] font-medium text-pure-black transition-colors hover:border-pure-black"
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

      <div
        ref={stageRef}
        tabIndex={0}
        aria-label="Area peta jaringan, gunakan scroll mouse atau tombol plus dan minus untuk zoom"
        onPointerEnter={() => {
          isPointerInsideRef.current = true;
        }}
        onPointerLeave={() => {
          isPointerInsideRef.current = false;
        }}
        className="relative h-[340px] min-h-[340px] w-full lg:h-auto lg:min-h-[380px] lg:flex-1"
      >
        <div
          ref={containerRef}
          aria-label="Peta jaringan interaktif instansi dan penyedia"
          role="img"
          style={{ width: "100%", height: "100%", minHeight: "340px" }}
          className="h-full w-full cursor-grab active:cursor-grabbing"
        />

        {visibleNodeIds.size === 0 && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-obsidian/95 p-6 text-center">
            <p className="font-sans text-[17px] font-bold text-white">
              Tidak ada data untuk filter ini
            </p>
            <p className="mt-1.5 max-w-sm text-[14px] font-normal text-mist">
              Tidak ditemukan instansi yang cocok dengan kombinasi filter
              {isSample ? " pada dataset contoh ini" : " saat ini"}.
            </p>
            {onResetFilter && (
              <button
                type="button"
                onClick={onResetFilter}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[2px] bg-white px-5 py-2.5 text-[14px] font-medium text-pure-black transition-colors hover:bg-glacier-tint"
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
            className="pointer-events-none absolute z-30 w-64 max-w-[calc(100%-1.5rem)] rounded-[2px] border border-pure-black bg-white px-3.5 py-2.5 text-left text-obsidian shadow-[var(--shadow-sm-2)]"
          >
            <p className="font-sans text-[13px] font-bold leading-[1.3] text-pure-black">
              {tooltip.title}
            </p>
            <p className="mt-1 text-[12px] font-medium text-graphite">
              {tooltip.subtitle}
            </p>
            <p className="mt-0.5 text-[11.5px] font-normal text-iron">
              {tooltip.meta}
            </p>
            {tooltip.badge && (
              <span className="mt-1.5 inline-flex rounded-[2px] border border-signal-blue/45 bg-glacier-tint px-2 py-0.5 text-[11.5px] font-medium text-obsidian">
                {tooltip.badge}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-mist bg-white px-3.5 py-2 text-[12px] font-medium text-graphite">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-[2px] border border-signal-blue bg-white"
          />
          <span>Perhatian Tinggi</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-[2px] border border-signal-blue bg-glacier-tint"
          />
          <span>Perhatian Sedang</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-[2px] border border-mist bg-iron"
          />
          <span>Perhatian Rendah</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-full border border-steel bg-[#2b2e35]"
          />
          <span>Penyedia (tanpa skor)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-0.5 w-4 border-t-2 border-dashed border-signal-blue"
          />
          <span>Relasi dominan</span>
        </span>
      </div>
    </div>
  );
}
