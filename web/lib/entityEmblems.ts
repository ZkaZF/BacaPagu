import type { TingkatPerhatian } from "@/lib/types";

export type AgencySector =
  | "pu"
  | "kesehatan"
  | "perhubungan"
  | "pendidikan"
  | "keuangan"
  | "umum";

export type VendorMotif =
  | "arch"
  | "medhex"
  | "prism"
  | "bars"
  | "diamond"
  | "compass";

export interface AgencyEmblemSpec {
  sector: AgencySector;
  monogram: string;
  sectorLabel: string;
}

export interface VendorEmblemSpec {
  motif: VendorMotif;
  monogram: string;
  entityType: string;
}

const IGNORED_AGENCY_WORDS = new Set([
  "dinas",
  "badan",
  "kantor",
  "contoh",
  "daerah",
  "kota",
  "kabupaten",
  "provinsi",
  "pemerintah",
  "pemda",
  "sekretariat",
  "bagian",
  "unit",
  "dan",
  "di",
]);

const IGNORED_VENDOR_WORDS = new Set([
  "pt",
  "cv",
  "ud",
  "fa",
  "tbk",
  "persero",
  "contoh",
  "perusahaan",
  "mitra",
  "dan",
]);

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function extractMonogram(name: string, ignored: Set<string>, fallback: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const meaningful = words.filter((w) => !ignored.has(w.toLowerCase()));
  const source = meaningful.length > 0 ? meaningful : words;
  if (source.length === 0) return fallback;
  if (source.length === 1) {
    return source[0].slice(0, 2).toUpperCase();
  }
  return `${source[0][0]}${source[1][0]}`.toUpperCase();
}

export function getAgencyEmblemSpec(name: string): AgencyEmblemSpec {
  const lower = name.toLowerCase();
  if (
    lower.includes("pekerjaan umum") ||
    lower.includes("pupr") ||
    lower.includes("bina marga") ||
    lower.includes("cipta karya") ||
    lower.includes("penataan ruang")
  ) {
    return {
      sector: "pu",
      monogram: "PU",
      sectorLabel: "Infrastruktur & PU",
    };
  }
  if (
    lower.includes("kesehatan") ||
    lower.includes("rsud") ||
    lower.includes("medis") ||
    lower.includes("rumah sakit")
  ) {
    return {
      sector: "kesehatan",
      monogram: "KS",
      sectorLabel: "Layanan Kesehatan",
    };
  }
  if (
    lower.includes("perhubungan") ||
    lower.includes("dishub") ||
    lower.includes("transport")
  ) {
    return {
      sector: "perhubungan",
      monogram: "HB",
      sectorLabel: "Perhubungan",
    };
  }
  if (
    lower.includes("pendidikan") ||
    lower.includes("dikbud") ||
    lower.includes("kebudayaan")
  ) {
    return {
      sector: "pendidikan",
      monogram: "PD",
      sectorLabel: "Pendidikan",
    };
  }
  if (
    lower.includes("keuangan") ||
    lower.includes("pendapatan") ||
    lower.includes("bpkad") ||
    lower.includes("anggaran")
  ) {
    return {
      sector: "keuangan",
      monogram: "KU",
      sectorLabel: "Keuangan Daerah",
    };
  }

  return {
    sector: "umum",
    monogram: extractMonogram(name, IGNORED_AGENCY_WORDS, "IP"),
    sectorLabel: "Instansi Pemerintah",
  };
}

const VENDOR_MOTIFS: VendorMotif[] = [
  "arch",
  "medhex",
  "prism",
  "bars",
  "diamond",
  "compass",
];

export function getVendorEmblemSpec(id: string, name: string): VendorEmblemSpec {
  const lower = name.toLowerCase();
  const entityType = lower.startsWith("cv")
    ? "CV"
    : lower.startsWith("ud")
      ? "UD"
      : "PT";

  let motif: VendorMotif;
  if (
    lower.includes("karya") ||
    lower.includes("konstruksi") ||
    lower.includes("bangun")
  ) {
    motif = "arch";
  } else if (
    lower.includes("medika") ||
    lower.includes("farma") ||
    lower.includes("alkes")
  ) {
    motif = "medhex";
  } else if (
    lower.includes("sinar") ||
    lower.includes("energi") ||
    lower.includes("mandiri")
  ) {
    motif = "prism";
  } else {
    motif = VENDOR_MOTIFS[hashString(`${id}-${name}`) % VENDOR_MOTIFS.length];
  }

  return {
    motif,
    monogram: extractMonogram(name, IGNORED_VENDOR_WORDS, "PR"),
    entityType,
  };
}

function makeSvgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getAgencyGlyphPaths(sector: AgencySector, stroke: string): string {
  switch (sector) {
    case "pu":
      // Bridge arch + pillars symbolizing public works / infrastructure
      return `<path d="M18 35h28" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round"/><path d="M22 35v-7c0-5.5 4.5-10 10-10s10 4.5 10 10v7" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round"/><path d="M27 35v-6a5 5 0 0 1 10 0v6" fill="none" stroke="${stroke}" stroke-width="2.2"/><path d="M32 14v4" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/>`;
    case "kesehatan":
      // Institutional health cross inside crest
      return `<rect x="28.5" y="17" width="7" height="19" rx="1.6" fill="${stroke}"/><rect x="22.5" y="23" width="19" height="7" rx="1.6" fill="${stroke}"/>`;
    case "perhubungan":
      // Winged transit wheel / compass symbolizing transportation ministry
      return `<circle cx="32" cy="26.5" r="7.5" fill="none" stroke="${stroke}" stroke-width="2.6"/><circle cx="32" cy="26.5" r="2.3" fill="${stroke}"/><path d="M16 23h7.5M18 28h5.5M40.5 23H48M40.5 28H46" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/>`;
    case "pendidikan":
      // Open book + beacon crest
      return `<path d="M19 20.5c4.5 0 9 1.6 13 4.5 4-2.9 8.5-4.5 13-4.5v13.5c-4.5 0-9 1.3-13 4-4-2.7-8.5-4-13-4V20.5Z" fill="none" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/><path d="M32 25v13" stroke="${stroke}" stroke-width="2.2"/>`;
    case "keuangan":
      // Classical treasury pillars
      return `<path d="M19 22l13-6 13 6H19Z" fill="none" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round"/><path d="M23 25v9M32 25v9M41 25v9M19 36h26" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/>`;
    default:
      // Civic government building dome + columns
      return `<path d="M20 22l12-6 12 6" fill="none" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 25v9M29 25v9M35 25v9M41 25v9M19 36h26" stroke="${stroke}" stroke-width="2.3" stroke-linecap="round"/>`;
  }
}

function getStatusCornerBadgeSvg(tingkat: TingkatPerhatian | null): string {
  if (tingkat === "tinggi") {
    return `<circle cx="51" cy="13" r="9.5" fill="#000000"/><path d="M51 8.4l4.6 8.2h-9.2L51 8.4Z" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/><path d="M51 11.4v2.3M51 15.2h.01" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>`;
  }
  if (tingkat === "sedang") {
    return `<circle cx="51" cy="13" r="9.5" fill="#1a1a1a"/><circle cx="51" cy="13" r="5" fill="none" stroke="#e2e7fc" stroke-width="1.8"/><path d="M51 12.2v3M51 10.2h.01" stroke="#e2e7fc" stroke-width="1.8" stroke-linecap="round"/>`;
  }
  return `<circle cx="51" cy="13" r="9.5" fill="#f7f8fa" stroke="#dedfe1" stroke-width="1.2"/><path d="m47.4 13.2 2.4 2.4 4.8-4.8" fill="none" stroke="#1a1a1a" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/**
 * Generates a crisp inline SVG data URI for a Government / Instansi node on Cytoscape.
 * Includes institutional crest emblem, 2-letter monogram, and corner attention-level icon
 * so color + emblem + status icon work together for accessibility.
 */
export function buildAgencyNodeLogoUri(
  name: string,
  tingkat: TingkatPerhatian | null
): string {
  const spec = getAgencyEmblemSpec(name);
  const ink =
    tingkat === "tinggi"
      ? "#000000"
      : tingkat === "sedang"
        ? "#1a1a1a"
        : "#ffffff";
  const shieldFill =
    tingkat === "tinggi"
      ? "rgba(0,0,0,0.06)"
      : tingkat === "sedang"
        ? "rgba(26,26,26,0.08)"
        : "rgba(255,255,255,0.08)";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <path d="M32 6L52 13v17c0 12.5-8.5 22.4-20 27C20.5 52.4 12 42.5 12 30V13L32 6Z" fill="${shieldFill}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
    ${getAgencyGlyphPaths(spec.sector, ink)}
    <text x="32" y="49.5" text-anchor="middle" font-family="Inter, Arial, Helvetica, sans-serif" font-size="10.5" font-weight="700" letter-spacing="0.6" fill="${ink}">${spec.monogram}</text>
    ${getStatusCornerBadgeSvg(tingkat)}
  </svg>`;

  return makeSvgDataUri(svg);
}

function getVendorGlyphPaths(motif: VendorMotif, ink: string): string {
  switch (motif) {
    case "arch":
      // Construction / engineering geometric arch
      return `<path d="M18 35V22l14-8 14 8v13" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M25 35v-8l7-4 7 4v8" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>`;
    case "medhex":
      // Corporate medical / technical hexagon mark
      return `<polygon points="32,12 46,20 46,35 32,43 18,35 18,20" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/><rect x="29.5" y="19.5" width="5" height="15" rx="1.2" fill="${ink}"/><rect x="24.5" y="24.5" width="15" height="5" rx="1.2" fill="${ink}"/>`;
    case "prism":
      // Corporate rising prism / sunburst mark
      return `<polygon points="32,13 47,36 17,36" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/><polygon points="32,22 39,34 25,34" fill="${ink}"/>`;
    case "bars":
      // Corporate ascending blocks
      return `<rect x="18" y="27" width="6.5" height="10" rx="1.5" fill="${ink}"/><rect x="28.75" y="21" width="6.5" height="16" rx="1.5" fill="${ink}"/><rect x="39.5" y="15" width="6.5" height="22" rx="1.5" fill="${ink}"/>`;
    case "diamond":
      // Dual interlocked corporate diamond
      return `<rect x="23" y="17" width="18" height="18" rx="3" transform="rotate(45 32 26)" fill="none" stroke="${ink}" stroke-width="2.8"/><circle cx="32" cy="26" r="3.8" fill="${ink}"/>`;
    default:
      // Corporate compass star
      return `<circle cx="32" cy="26" r="11" fill="none" stroke="${ink}" stroke-width="2.6"/><polygon points="32,17 35,26 32,35 29,26" fill="${ink}"/>`;
  }
}

/**
 * Generates a crisp neutral corporate logo SVG data URI for Vendor nodes on Cytoscape.
 * Muted obsidian-slate circle so 364 vendor circles stay visually subordinate to agency tiers
 * while preserving readable vector glyphs and monograms without scores.
 */
export function buildVendorNodeLogoUri(id: string, name: string): string {
  const spec = getVendorEmblemSpec(id, name);
  const ink = "#dedfe1";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="28" fill="#2b2e35" stroke="#808080" stroke-width="2"/>
    ${getVendorGlyphPaths(spec.motif, ink)}
    <rect x="19" y="42" width="26" height="12.5" rx="2" fill="#1a1a1a"/>
    <text x="32" y="51.2" text-anchor="middle" font-family="Inter, Arial, Helvetica, sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.8" fill="#ffffff">${spec.monogram}</text>
  </svg>`;

  return makeSvgDataUri(svg);
}
