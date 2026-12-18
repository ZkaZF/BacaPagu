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
  GraphNode,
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

interface StructuredLayoutResult {
  positions: Map<string, { x: number; y: number }>;
  vendorDegree: Map<string, number>;
}

/** Arrange agency hubs in a staggered grid with exclusive vendors on radial rings and shared vendors at agency centroids. */
function computeStructuredPositions(
  nodes: GraphNode[],
  edges: GraphEdge[]
): StructuredLayoutResult {
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const agencies = nodes.filter((n) => n.type === "agency");
  const vendors = nodes.filter((n) => n.type === "vendor");

  const agencyVendors = new Map<string, string[]>();
  const vendorAgencies = new Map<string, string[]>();
  const vendorDegree = new Map<string, number>();

  for (const edge of edges) {
    const src = nodeById.get(edge.source);
    const dst = nodeById.get(edge.target);
    if (!src || !dst) continue;
    if (src.type === "agency" && dst.type === "vendor") {
      const av = agencyVendors.get(src.id) ?? [];
      if (!av.includes(dst.id)) av.push(dst.id);
      agencyVendors.set(src.id, av);
      const va = vendorAgencies.get(dst.id) ?? [];
      if (!va.includes(src.id)) va.push(src.id);
      vendorAgencies.set(dst.id, va);
    } else if (src.type === "vendor" && dst.type === "agency") {
      const av = agencyVendors.get(dst.id) ?? [];
      if (!av.includes(src.id)) av.push(src.id);
      agencyVendors.set(dst.id, av);
      const va = vendorAgencies.get(src.id) ?? [];
      if (!va.includes(dst.id)) va.push(dst.id);
      vendorAgencies.set(src.id, va);
    }
  }

  for (const v of vendors) {
    vendorDegree.set(v.id, vendorAgencies.get(v.id)?.length ?? 0);
  }

  const pos = new Map<string, { x: number; y: number }>();
  const sortedByY = [...agencies].sort((a, b) => a.y - b.y || a.x - b.x);
  const cols = Math.max(2, Math.ceil(Math.sqrt(Math.max(agencies.length, 1) * 1.55)));
  const rows = Math.max(1, Math.ceil(agencies.length / cols));
  const cellX = 380;
  const cellY = 340;

  for (let r = 0; r < rows; r++) {
    const band = sortedByY
      .slice(r * cols, (r + 1) * cols)
      .sort((a, b) => a.x - b.x);
    const offsetX = r % 2 === 1 ? cellX * 0.35 : 0;
    band.forEach((ag, c) => {
      pos.set(ag.id, { x: c * cellX + offsetX, y: r * cellY });
    });
  }

  for (const ag of agencies) {
    const center = pos.get(ag.id) ?? { x: 0, y: 0 };
    const exclusive = (agencyVendors.get(ag.id) ?? [])
      .filter((vid) => (vendorDegree.get(vid) ?? 0) === 1)
      .sort((a, b) => (nodeById.get(b)?.value ?? 0) - (nodeById.get(a)?.value ?? 0));

    const rings = [exclusive.slice(0, 10), exclusive.slice(10, 26), exclusive.slice(26)];
    rings.forEach((ring, ringIdx) => {
      if (ring.length === 0) return;
      const radius = 88 + ringIdx * 38;
      const startAngle = -Math.PI / 2 + ringIdx * 0.3;
      ring.forEach((vid, idx) => {
        const angle = startAngle + (2 * Math.PI * idx) / ring.length;
        pos.set(vid, {
          x: center.x + Math.cos(angle) * radius,
          y: center.y + Math.sin(angle) * radius,
        });
      });
    });
  }

  let sharedIdx = 0;
  let orphanIdx = 0;
  for (const v of vendors) {
    const connected = vendorAgencies.get(v.id) ?? [];
    if (connected.length >= 2) {
      let cx = 0;
      let cy = 0;
      for (const aid of connected) {
        const ap = pos.get(aid) ?? { x: 0, y: 0 };
        cx += ap.x;
        cy += ap.y;
      }
      cx /= connected.length;
      cy /= connected.length;
      const angle = sharedIdx * 2.39996;
      sharedIdx++;
      pos.set(v.id, {
        x: cx + Math.cos(angle) * 28,
        y: cy + Math.sin(angle) * 28,
      });
    } else if (connected.length === 0) {
      pos.set(v.id, {
        x: orphanIdx * 60,
        y: rows * cellY + 120,
      });
      orphanIdx++;
    }
  }

  const radiusById = new Map<string, number>();
  for (const n of nodes) {
    if (n.type === "agency") {
      radiusById.set(n.id, 32);
    } else if ((vendorDegree.get(n.id) ?? 0) >= 2) {
      radiusById.set(n.id, 17);
    } else {
      radiusById.set(n.id, 13);
    }
  }

  const ids = nodes.map((n) => n.id);
  for (let pass = 0; pass < 18; pass++) {
    for (let i = 0; i < ids.length; i++) {
      const id1 = ids[i];
      const p1 = pos.get(id1);
      if (!p1) continue;
      const isAgency1 = nodeById.get(id1)?.type === "agency";
      const r1 = radiusById.get(id1) ?? 14;

      for (let j = i + 1; j < ids.length; j++) {
        const id2 = ids[j];
        const p2 = pos.get(id2);
        if (!p2) continue;
        const isAgency2 = nodeById.get(id2)?.type === "agency";
        if (isAgency1 && isAgency2) continue;

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const minDist = r1 + (radiusById.get(id2) ?? 14) + 6;
        if (dist >= minDist) continue;

        const push = (minDist - dist) * 0.55;
        const ux = dx / dist;
        const uy = dy / dist;
        if (!isAgency1 && !isAgency2) {
          p1.x -= ux * push;
          p1.y -= uy * push;
          p2.x += ux * push;
          p2.y += uy * push;
        } else if (isAgency1) {
          p2.x += ux * push * 1.8;
          p2.y += uy * push * 1.8;
        } else {
          p1.x -= ux * push * 1.8;
          p1.y -= uy * push * 1.8;
        }
      }
    }
  }

  return { positions: pos, vendorDegree };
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

  const structuredLayout = useMemo(
    () => computeStructuredPositions(graph.nodes, graph.edges),
    [graph.edges, graph.nodes]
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
      const degree = structuredLayout.vendorDegree.get(node.id) ?? 0;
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

      const computedPos = structuredLayout.positions.get(node.id) ?? {
        x: node.x,
        y: node.y,
      };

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
        position: { x: computedPos.x, y: computedPos.y },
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
  }, [graph.edges, graph.nodes, structuredLayout]);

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

    if (
      prevVisibleKeyRef.current !== null &&
      prevVisibleKeyRef.current !== nextVisibleKey
    ) {
      const visible = cy.elements().not(".is-hidden");
      if (visible.nonempty()) {
        cy.stop();
        cy.fit(visible, 36);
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
        const computedPos = structuredLayout.positions.get(node.id) ?? {
          x: node.x,
          y: node.y,
        };
        if (el.nonempty()) {
          el.position(computedPos);
        }
      }
    });

    setFocusNeighborsOnly(false);
    const visible = cy.elements().not(".is-hidden");
    cy.fit(visible.nonempty() ? visible : cy.elements(), 36);
  }, [graph.nodes, structuredLayout]);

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
        className="graph-stage relative w-full"
        style={{
          height: "clamp(270px, calc(100dvh - 440px), 420px)",
          minHeight: "270px",
        }}
      >
        <div
          ref={containerRef}
          aria-label="Peta jaringan interaktif instansi dan penyedia"
          role="img"
          style={{ width: "100%", height: "100%", minHeight: "270px" }}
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
              <span className="mt-1.5 inline-flex rounded-[2px] border border-signal-blue/45 bg-glacier-tint px-2 py-0.5 text-[11px] font-medium text-obsidian">
                {tooltip.badge}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-mist bg-white px-3.5 py-2 text-[11.5px] font-medium text-graphite">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-[2px] border border-signal-blue bg-white"
          />
          <span>Instansi Tinggi</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-[2px] border border-signal-blue bg-glacier-tint"
          />
          <span>Instansi Sedang</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 rounded-[2px] border border-mist bg-iron"
          />
          <span>Instansi Rendah</span>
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
