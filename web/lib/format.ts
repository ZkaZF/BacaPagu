import type { GraphEdge } from "@/lib/types";

export function buildEdgeKey(
  edge: Pick<GraphEdge, "source" | "target">,
  idx: number
): string {
  return `edge-${idx}-${edge.source}-${edge.target}`;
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

export function formatPersen(nilai: number): string {
  return `${Math.round(nilai * 100)}%`;
}

export function isSampleDataset(versiData: string, sumber?: string): boolean {
  const haystack = `${versiData} ${sumber ?? ""}`.toLowerCase();
  return haystack.includes("contoh") || haystack.includes("fixture");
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
