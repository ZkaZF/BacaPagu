import type { AgencyDetail, AgencySummary } from "@/lib/types";

/** Batas jumlah instansi yang dibandingkan (FR-16). */
export const COMPARE_MIN = 2;
export const COMPARE_MAX = 3;
export const COMPARE_PARAMS = ["a", "b", "c"] as const;

/** Data ringkas satu instansi untuk halaman bandingkan (dari agency/{id}.json). */
export type CompareAgency = Pick<
  AgencyDetail,
  | "id"
  | "nama"
  | "tipe"
  | "wilayah"
  | "n_paket"
  | "total_nilai"
  | "skor"
  | "tingkat"
  | "indikator"
  | "top_vendor"
>;

export interface CompareData {
  agencies: CompareAgency[];
  /** Nama penyedia untuk vendor_id yang tampil di daftar teratas. */
  vendorLabels: Record<string, string>;
}

export type CompareOption = Pick<AgencySummary, "id" | "nama">;

/**
 * Membaca id instansi dari query string (`a`, `b`, `c`).
 * Hanya id yang dikenal, tanpa duplikat, maksimal COMPARE_MAX.
 */
export function parseCompareIds(
  get: (name: string) => string | null,
  validIds: ReadonlySet<string>
): string[] {
  const ids: string[] = [];
  for (const param of COMPARE_PARAMS) {
    const value = get(param)?.trim();
    if (value && validIds.has(value) && !ids.includes(value)) {
      ids.push(value);
    }
  }
  return ids;
}

/** Membuat tautan /bandingkan?a=...&b=...; slot kosong dilewati. */
export function buildComparePath(ids: readonly string[]): string {
  const params = new URLSearchParams();
  ids.slice(0, COMPARE_MAX).forEach((id, idx) => {
    params.set(COMPARE_PARAMS[idx], id);
  });
  const query = params.toString();
  return query ? `/bandingkan?${query}` : "/bandingkan";
}
