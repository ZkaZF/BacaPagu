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
