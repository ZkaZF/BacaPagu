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
