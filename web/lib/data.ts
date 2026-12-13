import fs from "node:fs";
import path from "node:path";
import type {
  AgencyDetail,
  AgencySummary,
  GraphData,
  MetaData,
  VendorDetail,
  VendorGraphNode,
} from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), "public", "data");

function readJsonFile<T>(relativePath: string): T {
  const fullPath = path.join(DATA_DIR, relativePath);
  const raw = fs.readFileSync(fullPath, "utf-8");
  return JSON.parse(raw) as T;
}

export function getMeta(): MetaData {
  return readJsonFile<MetaData>("meta.json");
}

export function getAgencies(): AgencySummary[] {
  return readJsonFile<AgencySummary[]>("agencies.json");
}

export function getAgencyDetail(id: string): AgencyDetail | null {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "");
  const filePath = path.join(DATA_DIR, "agency", `${safeId}.json`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(filePath, "utf-8")) as AgencyDetail;
}

export function getGraphData(): GraphData {
  return readJsonFile<GraphData>("graph.json");
}

export function getVendorNodes(): VendorGraphNode[] {
  const graph = getGraphData();
  return graph.nodes.filter(
    (node): node is VendorGraphNode => node.type === "vendor"
  );
}

export function getVendorDetail(id: string): VendorDetail {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "");
  return readJsonFile<VendorDetail>(path.join("vendor", `${safeId}.json`));
}

export function getVendorById(id: string) {
  const graph = getGraphData();
  const vendor = graph.nodes.find(
    (node): node is VendorGraphNode => node.type === "vendor" && node.id === id
  );
  if (!vendor) {
    return null;
  }

  const agencyMap = new Map(
    getAgencies().map((agency) => [agency.id, agency])
  );

  const relasi = graph.edges
    .filter((edge) => edge.target === id || edge.source === id)
    .map((edge) => {
      const agencyId = edge.source === id ? edge.target : edge.source;
      const agency = agencyMap.get(agencyId);
      return {
        agencyId,
        agencyNama: agency?.nama ?? agencyId,
        value: edge.value,
        count: edge.count,
        tahun: edge.tahun,
      };
    });

  return {
    vendor,
    relasi,
  };
}

export function formatRupiahRingkas(nilai: number): string {
  if (nilai >= 1_000_000_000_000) {
    return `Rp${(nilai / 1_000_000_000_000).toFixed(1).replace(".", ",")} T`;
  }
  if (nilai >= 1_000_000_000) {
    return `Rp${(nilai / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
  }
  if (nilai >= 1_000_000) {
    return `Rp${(nilai / 1_000_000).toFixed(1).replace(".", ",")} Jt`;
  }
  return `Rp${nilai.toLocaleString("id-ID")}`;
}

export function formatRupiahPenuh(nilai: number): string {
  return `Rp${nilai.toLocaleString("id-ID")}`;
}
