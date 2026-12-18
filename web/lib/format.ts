import type { GraphEdge } from "@/lib/types";

export function buildEdgeKey(
  edge: Pick<GraphEdge, "source" | "target">,
  idx: number
): string {
  return `edge-${idx}-${edge.source}-${edge.target}`;
}

export function formatRupiahRingkas(nilai: number): string {
  if (!Number.isFinite(nilai)) return "Rp0";
  const sign = nilai < 0 ? "-" : "";
  const abs = Math.abs(nilai);
  if (abs >= 999_950_000_000) {
    return `${sign}Rp${(abs / 1_000_000_000_000).toFixed(1).replace(".", ",")} T`;
  }
  if (abs >= 999_950_000) {
    return `${sign}Rp${(abs / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp${(abs / 1_000_000).toFixed(1).replace(".", ",")} Jt`;
  }
  return `${sign}Rp${Math.round(abs).toLocaleString("id-ID")}`;
}

export function formatRupiahPenuh(nilai: number): string {
  if (!Number.isFinite(nilai)) return "Rp0";
  const sign = nilai < 0 ? "-" : "";
  return `${sign}Rp${Math.round(Math.abs(nilai)).toLocaleString("id-ID")}`;
}

export function formatPersen(nilai: number): string {
  if (!Number.isFinite(nilai)) return "0%";
  return `${Math.round(nilai * 100)}%`;
}

const SAMPLE_PATTERN = /\b(contoh|fixture|sample|dummy)\b/i;

export function isSampleDataset(versiData: string, sumber?: string): boolean {
  const haystack = `${versiData ?? ""} ${sumber ?? ""}`;
  return SAMPLE_PATTERN.test(haystack);
}

export function formatSumberPublik(sumber: string): string {
  return sumber
    .replace(/\s*\(Fixture\s+T-\d+[^)]*\)/gi, " (bukan data rilis)")
    .replace(/\s+—\s+/g, ", ");
}

/** Format rentang tahun snapshot (mis. "2019–2023" atau "2023"). */
export function formatRentangTahun(tahun: number[]): string | null {
  if (tahun.length === 0) return null;
  const tahunMin = Math.min(...tahun);
  const tahunMax = Math.max(...tahun);
  return tahunMin === tahunMax ? `${tahunMin}` : `${tahunMin}–${tahunMax}`;
}
