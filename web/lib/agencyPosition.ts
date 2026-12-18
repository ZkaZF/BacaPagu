import type { AgencySummary } from "@/lib/types";

export interface AgencyScorePosition {
  skor: number | null;
  totalAgencies: number;
  totalScored: number;
  otherScored: number;
  unscoredCount: number;
  lowerCount: number;
  equalCount: number;
  higherCount: number;
  rank: number | null;
  median: number | null;
  minScore: number | null;
  maxScore: number | null;
  entitasLabel: "pemda" | "instansi";
}

function isPemdaEntry(agency: AgencySummary): boolean {
  if (
    agency.tipe === "kabupaten" ||
    agency.tipe === "kota" ||
    agency.tipe === "provinsi"
  ) {
    return true;
  }
  return agency.nama.toLowerCase().startsWith("pemda");
}

function computeMedian(sortedScores: number[]): number | null {
  if (sortedScores.length === 0) return null;
  const mid = Math.floor(sortedScores.length / 2);
  if (sortedScores.length % 2 === 1) {
    return sortedScores[mid];
  }
  return (sortedScores[mid - 1] + sortedScores[mid]) / 2;
}

export function formatSkorStat(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace(".", ",");
}

export function computeAgencyScorePosition(
  agencyId: string,
  agencySkor: number | null,
  agencies: AgencySummary[]
): AgencyScorePosition {
  const scored = agencies.filter(
    (item): item is AgencySummary & { skor: number } => item.skor !== null
  );
  const sortedScores = scored.map((item) => item.skor).sort((a, b) => a - b);
  const entitasLabel: "pemda" | "instansi" =
    agencies.length > 0 && agencies.every(isPemdaEntry) ? "pemda" : "instansi";

  const median = computeMedian(sortedScores);
  const minScore = sortedScores.length > 0 ? sortedScores[0] : null;
  const maxScore =
    sortedScores.length > 0 ? sortedScores[sortedScores.length - 1] : null;
  const totalAgencies = agencies.length;
  const totalScored = scored.length;
  const unscoredCount = totalAgencies - totalScored;

  const others = scored.filter((item) => item.id !== agencyId);
  const otherScored = others.length;

  if (agencySkor === null) {
    return {
      skor: null,
      totalAgencies,
      totalScored,
      otherScored,
      unscoredCount,
      lowerCount: 0,
      equalCount: 0,
      higherCount: 0,
      rank: null,
      median,
      minScore,
      maxScore,
      entitasLabel,
    };
  }

  let lowerCount = 0;
  let equalCount = 0;
  let higherCount = 0;
  for (const other of others) {
    if (other.skor < agencySkor) lowerCount += 1;
    else if (other.skor === agencySkor) equalCount += 1;
    else higherCount += 1;
  }

  return {
    skor: agencySkor,
    totalAgencies,
    totalScored,
    otherScored,
    unscoredCount,
    lowerCount,
    equalCount,
    higherCount,
    rank: higherCount + 1,
    median,
    minScore,
    maxScore,
    entitasLabel,
  };
}
