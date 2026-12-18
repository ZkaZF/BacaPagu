import { buildEdgeKey } from "@/lib/format";
import type {
  AgencySummary,
  GraphData,
  TingkatPerhatian,
} from "@/lib/types";

export type FilterTingkat = "semua" | TingkatPerhatian;

export interface GraphFilterOptions {
  filterTingkat: FilterTingkat;
  selectedYear: number;
  minValue: number;
  /** Bila diisi, kanvas graf hanya menampilkan 1 instansi ini beserta penyedia terhubungnya. */
  focusAgencyId?: string | null;
}

export interface FilteredGraphResult {
  filteredAgencies: AgencySummary[];
  visibleNodeIds: Set<string>;
  visibleEdgeKeys: Set<string>;
}

/** Urutkan instansi menurut skor menurun; skor null selalu berada di akhir. */
export function sortAgenciesByScore(agencies: AgencySummary[]): AgencySummary[] {
  return [...agencies].sort((a, b) => {
    if (a.skor === null && b.skor === null) {
      return b.total_nilai - a.total_nilai || a.nama.localeCompare(b.nama, "id");
    }
    if (a.skor === null) return 1;
    if (b.skor === null) return -1;
    if (a.skor !== b.skor) return b.skor - a.skor;
    return b.total_nilai - a.total_nilai || a.nama.localeCompare(b.nama, "id");
  });
}

/**
 * Terapkan filter tingkat perhatian, tahun, dan nilai minimum secara konsisten
 * antara daftar instansi dan kanvas graf. Instansi tanpa edge pada tahun terpilih
 * tidak lolos filter tahun.
 */
export function filterGraphData(
  agencies: AgencySummary[],
  graph: GraphData,
  options: GraphFilterOptions
): FilteredGraphResult {
  const { filterTingkat, selectedYear, minValue, focusAgencyId = null } = options;
  const nodeMap = new Map(graph.nodes.map((node) => [node.id, node]));

  // Kumpulkan tahun edge aktif per instansi.
  const agencyEdgeYears = new Map<string, Set<number>>();
  for (const edge of graph.edges) {
    for (const endpoint of [edge.source, edge.target]) {
      const node = nodeMap.get(endpoint);
      if (node?.type === "agency") {
        let years = agencyEdgeYears.get(endpoint);
        if (!years) {
          years = new Set<number>();
          agencyEdgeYears.set(endpoint, years);
        }
        for (const y of edge.tahun) years.add(y);
      }
    }
  }

  const candidateAgencies = agencies.filter((agency) => {
    if (filterTingkat !== "semua" && agency.tingkat !== filterTingkat) {
      return false;
    }
    if (minValue > 0 && agency.total_nilai < minValue) {
      return false;
    }
    if (selectedYear > 0) {
      const years = agencyEdgeYears.get(agency.id);
      if (!years || !years.has(selectedYear)) {
        return false;
      }
    }
    return true;
  });

  const allowedAgencyIds = new Set(candidateAgencies.map((a) => a.id));
  const visibleNodeIds = new Set<string>();
  const visibleEdgeKeys = new Set<string>();
  const agenciesWithVisibleEdge = new Set<string>();

  for (const node of graph.nodes) {
    if (node.type === "agency" && allowedAgencyIds.has(node.id)) {
      visibleNodeIds.add(node.id);
    }
  }

  graph.edges.forEach((edge, idx) => {
    const yearMatch = selectedYear === 0 || edge.tahun.includes(selectedYear);
    if (!yearMatch) return;

    const srcNode = nodeMap.get(edge.source);
    const dstNode = nodeMap.get(edge.target);
    const agencyEndpoint =
      srcNode?.type === "agency"
        ? edge.source
        : dstNode?.type === "agency"
          ? edge.target
          : null;

    if (!agencyEndpoint || !allowedAgencyIds.has(agencyEndpoint)) {
      return;
    }

    visibleEdgeKeys.add(buildEdgeKey(edge, idx));
    visibleNodeIds.add(edge.source);
    visibleNodeIds.add(edge.target);
    agenciesWithVisibleEdge.add(agencyEndpoint);
  });

  if (selectedYear > 0) {
    for (const id of [...visibleNodeIds]) {
      const node = nodeMap.get(id);
      if (node?.type === "agency" && !agenciesWithVisibleEdge.has(id)) {
        visibleNodeIds.delete(id);
      }
    }
  }

  const finalAgencies =
    selectedYear > 0
      ? candidateAgencies.filter((agency) =>
          agenciesWithVisibleEdge.has(agency.id)
        )
      : candidateAgencies;

  const sortedAgencies = sortAgenciesByScore(finalAgencies);

  if (focusAgencyId) {
    const focusedNodeIds = new Set<string>();
    const focusedEdgeKeys = new Set<string>();
    const focusedAgencyExists = nodeMap.get(focusAgencyId)?.type === "agency";
    if (focusedAgencyExists) {
      focusedNodeIds.add(focusAgencyId);
      graph.edges.forEach((edge, idx) => {
        const yearMatch =
          selectedYear === 0 || edge.tahun.includes(selectedYear);
        if (!yearMatch) return;
        if (edge.source === focusAgencyId || edge.target === focusAgencyId) {
          focusedEdgeKeys.add(buildEdgeKey(edge, idx));
          focusedNodeIds.add(edge.source);
          focusedNodeIds.add(edge.target);
        }
      });
    }
    return {
      filteredAgencies: sortedAgencies,
      visibleNodeIds: focusedNodeIds,
      visibleEdgeKeys: focusedEdgeKeys,
    };
  }

  return {
    filteredAgencies: sortedAgencies,
    visibleNodeIds,
    visibleEdgeKeys,
  };
}
