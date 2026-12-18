import fs from "node:fs";
import path from "node:path";
import type { CompareData } from "@/lib/compare";
import {
  INDIKATOR_META,
  INDIKATOR_ORDER,
  type IndikatorPromptOption,
} from "@/lib/indikatorMeta";
import type {
  AgencyDetail,
  AgencyQuickDetail,
  AgencySummary,
  GraphData,
  IndikatorConfigItem,
  IndikatorConfigMap,
  IndikatorMap,
  MetaData,
  PenjelasanItem,
  PenjelasanUmum,
  VendorDetail,
  VendorGraphNode,
  VendorIndexItem,
  AgencySimulationItem,
} from "@/lib/types";

export { formatRupiahPenuh, formatRupiahRingkas } from "@/lib/format";

const DATA_DIR = path.join(process.cwd(), "public", "data");
const PIPELINE_CONFIG_DIR = path.resolve(
  process.cwd(),
  "..",
  "data-pipeline",
  "config"
);
const jsonCache = new Map<string, unknown>();

const DEFAULT_INDIKATOR_CONFIG: IndikatorConfigMap = {
  konsentrasi: { n_min: 8, lo: 0.25, hi: 0.6, bobot: 0.35, aktif: true },
  rasio_hps: {
    n_min: 10,
    lo: 0.2,
    hi: 0.6,
    bobot: 0.25,
    aktif: true,
    rasio_dekat: 0.99,
  },
  peserta_tunggal: { n_min: 10, lo: 0.1, hi: 0.4, bobot: 0.25, aktif: true },
  bawah_ambang: {
    n_min: 15,
    lo: 0.15,
    hi: 0.5,
    bobot: 0.15,
    aktif: false,
    T: null,
  },
};

function readJsonFile<T>(relativePath: string): T {
  const cached = jsonCache.get(relativePath);
  if (cached !== undefined) {
    return cached as T;
  }
  const fullPath = path.join(DATA_DIR, relativePath);
  const raw = fs.readFileSync(fullPath, "utf-8");
  const parsed = JSON.parse(raw) as T;
  jsonCache.set(relativePath, parsed);
  return parsed;
}

function parseYamlScalar(rawValue: string): string | number | boolean | null {
  const v = rawValue.trim().replace(/^['"]|['"]$/g, "");
  if (v === "null" || v === "~") return null;
  if (v === "true") return true;
  if (v === "false") return false;
  const num = Number(v);
  if (v !== "" && Number.isFinite(num)) return num;
  return v;
}

export function getIndikatorConfig(): IndikatorConfigMap {
  const cacheKey = "__indikator_yaml__";
  const cached = jsonCache.get(cacheKey);
  if (cached !== undefined) {
    return cached as IndikatorConfigMap;
  }

  const config: IndikatorConfigMap = {
    konsentrasi: { ...DEFAULT_INDIKATOR_CONFIG.konsentrasi },
    rasio_hps: { ...DEFAULT_INDIKATOR_CONFIG.rasio_hps },
    peserta_tunggal: { ...DEFAULT_INDIKATOR_CONFIG.peserta_tunggal },
    bawah_ambang: { ...DEFAULT_INDIKATOR_CONFIG.bawah_ambang },
  };

  const yamlPath = path.join(PIPELINE_CONFIG_DIR, "indikator.yaml");
  if (fs.existsSync(yamlPath)) {
    const raw = fs.readFileSync(yamlPath, "utf-8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const match = trimmed.match(/^([a-z_]+)\s*:\s*\{(.+)\}\s*$/);
      if (!match) continue;
      const key = match[1] as keyof IndikatorMap;
      if (!(key in config)) continue;

      const parsedItem: Record<string, string | number | boolean | null> = {};
      for (const pair of match[2].split(",")) {
        const kv = pair.match(/^\s*([A-Za-z_]+)\s*:\s*(.+?)\s*$/);
        if (!kv) continue;
        parsedItem[kv[1]] = parseYamlScalar(kv[2]);
      }

      const target: IndikatorConfigItem = { ...config[key] };
      if (typeof parsedItem.n_min === "number") target.n_min = parsedItem.n_min;
      if (typeof parsedItem.lo === "number") target.lo = parsedItem.lo;
      if (typeof parsedItem.hi === "number") target.hi = parsedItem.hi;
      if (typeof parsedItem.bobot === "number") target.bobot = parsedItem.bobot;
      if (typeof parsedItem.aktif === "boolean") target.aktif = parsedItem.aktif;
      if (typeof parsedItem.rasio_dekat === "number") {
        target.rasio_dekat = parsedItem.rasio_dekat;
      }
      if ("T" in parsedItem) {
        target.T = typeof parsedItem.T === "number" ? parsedItem.T : null;
      }
      config[key] = target;
    }
  }

  jsonCache.set(cacheKey, config);
  return config;
}

function cleanYamlText(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

interface RawPenjelasanSection {
  pola?: string;
  mengapa?: string;
  penjelasan_lain: string[];
  pertanyaan: string[];
}

export function getPenjelasanConfig(): Partial<
  Record<keyof IndikatorMap, PenjelasanItem>
> {
  const cacheKey = "__penjelasan_yaml_v2__";
  const cached = jsonCache.get(cacheKey);
  if (cached !== undefined) {
    return cached as Partial<Record<keyof IndikatorMap, PenjelasanItem>>;
  }

  const result: Partial<Record<keyof IndikatorMap, PenjelasanItem>> = {};
  const yamlPath = path.join(PIPELINE_CONFIG_DIR, "penjelasan.yaml");
  if (fs.existsSync(yamlPath)) {
    const raw = fs.readFileSync(yamlPath, "utf-8");
    const lines = raw.split(/\r?\n/);
    const partial: Partial<Record<keyof IndikatorMap, RawPenjelasanSection>> =
      {};

    let inIndikatorGroup = false;
    let currentKey: keyof IndikatorMap | null = null;
    let currentField:
      | "pola"
      | "mengapa"
      | "penjelasan_lain"
      | "pertanyaan"
      | null = null;
    let blockIndent = -1;
    let blockLines: string[] = [];

    const flushBlock = () => {
      if (
        currentKey &&
        (currentField === "pola" || currentField === "mengapa") &&
        blockLines.length > 0
      ) {
        partial[currentKey]![currentField] = blockLines
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
      }
      blockIndent = -1;
      blockLines = [];
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const indent = line.search(/\S/);

      if (blockIndent >= 0) {
        if (indent > blockIndent) {
          blockLines.push(trimmed);
          continue;
        }
        flushBlock();
      }

      if (indent === 0) {
        currentKey = null;
        currentField = null;
        const rootMatch = trimmed.match(/^([a-z_]+)\s*:\s*$/);
        if (!rootMatch) continue;
        const rootKey = rootMatch[1];
        if (rootKey === "indikator") {
          inIndikatorGroup = true;
        } else {
          inIndikatorGroup = false;
          if (rootKey in DEFAULT_INDIKATOR_CONFIG) {
            currentKey = rootKey as keyof IndikatorMap;
            partial[currentKey] = partial[currentKey] ?? {
              penjelasan_lain: [],
              pertanyaan: [],
            };
          }
        }
        continue;
      }

      if (inIndikatorGroup && indent === 2) {
        currentField = null;
        const secMatch = trimmed.match(/^([a-z_]+)\s*:\s*$/);
        if (secMatch && secMatch[1] in DEFAULT_INDIKATOR_CONFIG) {
          currentKey = secMatch[1] as keyof IndikatorMap;
          partial[currentKey] = partial[currentKey] ?? {
            penjelasan_lain: [],
            pertanyaan: [],
          };
        } else {
          currentKey = null;
        }
        continue;
      }

      if (!currentKey) continue;

      if (
        (currentField === "penjelasan_lain" || currentField === "pertanyaan") &&
        trimmed.startsWith("- ")
      ) {
        const listVal = cleanYamlText(trimmed.slice(2));
        if (listVal) partial[currentKey]![currentField].push(listVal);
        continue;
      }

      const fieldMatch = trimmed.match(/^([a-z_]+)\s*:\s*(.*)$/);
      if (!fieldMatch) continue;
      const rawField = fieldMatch[1];
      const rawVal = fieldMatch[2].trim();

      const mappedField =
        rawField === "apa_polanya" || rawField === "pola"
          ? "pola"
          : rawField === "mengapa_dilihat" || rawField === "mengapa"
            ? "mengapa"
            : rawField === "kemungkinan_penjelasan_lain" ||
                rawField === "penjelasan_lain"
              ? "penjelasan_lain"
              : rawField === "hal_yang_bisa_ditanyakan" ||
                  rawField === "pertanyaan"
                ? "pertanyaan"
                : null;

      currentField = mappedField;
      if (!mappedField) continue;

      if (rawVal === ">-" || rawVal === ">" || rawVal === "|-" || rawVal === "|") {
        if (mappedField === "pola" || mappedField === "mengapa") {
          blockIndent = indent;
          blockLines = [];
        }
        continue;
      }

      if (rawVal) {
        const cleaned = cleanYamlText(rawVal);
        if (mappedField === "pola" || mappedField === "mengapa") {
          partial[currentKey]![mappedField] = cleaned;
        } else if (cleaned) {
          partial[currentKey]![mappedField].push(cleaned);
        }
      }
    }
    flushBlock();

    for (const [key, item] of Object.entries(partial)) {
      if (
        item?.pola &&
        item.penjelasan_lain.length > 0 &&
        item.pertanyaan.length > 0
      ) {
        result[key as keyof IndikatorMap] = {
          pola: item.pola,
          mengapa: item.mengapa,
          penjelasan_lain: item.penjelasan_lain,
          pertanyaan: item.pertanyaan,
        };
      }
    }
  }

  jsonCache.set(cacheKey, result);
  return result;
}

const DEFAULT_PENJELASAN_UMUM: PenjelasanUmum = {
  label_temuan: "Pola yang perlu dicek",
  disclaimer:
    "Temuan hanya menunjukkan pola statistik yang layak ditanyakan; kemungkinan penjelasan lain yang wajar selalu ada.",
  status_pesan: {
    sampel_kurang:
      "Data belum cukup untuk menilai indikator ini karena jumlah paket yang memenuhi syarat masih di bawah batas minimum sampel. Indikator ini tidak dimasukkan ke perhitungan skor instansi.",
    data_tidak_tersedia:
      "Data belum cukup untuk menilai indikator ini karena kolom sumber yang dibutuhkan tidak tersedia pada arsip data terbuka. Nilai tidak diperkirakan dan indikator tidak dimasukkan ke perhitungan skor instansi.",
    nonaktif:
      "Indikator ini belum diaktifkan pada rilis saat ini karena parameter ambang regulasi atau data paket non-tender terkait belum tersedia.",
  },
};

export function getPenjelasanUmum(): PenjelasanUmum {
  const cacheKey = "__penjelasan_umum_yaml__";
  const cached = jsonCache.get(cacheKey);
  if (cached !== undefined) return cached as PenjelasanUmum;

  const result: PenjelasanUmum = {
    ...DEFAULT_PENJELASAN_UMUM,
    status_pesan: { ...DEFAULT_PENJELASAN_UMUM.status_pesan },
  };
  const yamlPath = path.join(PIPELINE_CONFIG_DIR, "penjelasan.yaml");
  if (fs.existsSync(yamlPath)) {
    const lines = fs.readFileSync(yamlPath, "utf-8").split(/\r?\n/);
    const start = lines.findIndex((line) => /^umum:\s*$/.test(line));
    if (start >= 0) {
      const setField = (name: string, value: string) => {
        if (!value) return;
        if (name === "label_temuan") result.label_temuan = value;
        else if (name === "disclaimer") result.disclaimer = value;
        else if (
          name === "sampel_kurang" ||
          name === "data_tidak_tersedia" ||
          name === "nonaktif"
        ) {
          result.status_pesan[name] = value;
        }
      };

      let fieldName = "";
      let fieldIndent = -1;
      let block: string[] = [];
      const flush = () => {
        if (fieldName) {
          setField(fieldName, block.join(" ").replace(/\s+/g, " ").trim());
        }
        fieldName = "";
        block = [];
      };

      for (const line of lines.slice(start + 1)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const indent = line.search(/\S/);
        if (indent === 0) break;
        if (fieldName && indent > fieldIndent) {
          block.push(trimmed);
          continue;
        }
        flush();
        const match = trimmed.match(/^([a-z_]+)\s*:\s*(.*)$/);
        if (!match) continue;
        const rawVal = match[2].trim();
        if (
          rawVal === ">-" ||
          rawVal === ">" ||
          rawVal === "|-" ||
          rawVal === "|"
        ) {
          fieldName = match[1];
          fieldIndent = indent;
        } else if (rawVal) {
          setField(match[1], cleanYamlText(rawVal));
        }
      }
      flush();
    }
  }

  jsonCache.set(cacheKey, result);
  return result;
}

export function getMeta(): MetaData {
  return readJsonFile<MetaData>("meta.json");
}

export function getAgencies(): AgencySummary[] {
  return readJsonFile<AgencySummary[]>("agencies.json");
}

export function getAgencyDetail(id: string): AgencyDetail | null {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "");
  const relativePath = path.join("agency", `${safeId}.json`);
  const cached = jsonCache.get(relativePath);
  if (cached !== undefined) {
    return cached as AgencyDetail | null;
  }
  const filePath = path.join(DATA_DIR, relativePath);
  if (!fs.existsSync(filePath)) {
    jsonCache.set(relativePath, null);
    return null;
  }
  const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8")) as AgencyDetail;
  jsonCache.set(relativePath, parsed);
  return parsed;
}

export function getGraphData(): GraphData {
  return readJsonFile<GraphData>("graph.json");
}

export function getVendorDetail(id: string): VendorDetail | null {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "");
  const relativePath = path.join("vendor", `${safeId}.json`);
  const cached = jsonCache.get(relativePath);
  if (cached !== undefined) {
    return cached as VendorDetail | null;
  }
  const filePath = path.join(DATA_DIR, relativePath);
  if (!fs.existsSync(filePath)) {
    jsonCache.set(relativePath, null);
    return null;
  }
  const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8")) as VendorDetail;
  jsonCache.set(relativePath, parsed);
  return parsed;
}

export function getAllVendorIds(): string[] {
  const ids = new Set<string>(getVendorNodes().map((node) => node.id));
  const vendorDir = path.join(DATA_DIR, "vendor");
  if (fs.existsSync(vendorDir)) {
    for (const entry of fs.readdirSync(vendorDir)) {
      if (entry.endsWith(".json")) {
        ids.add(entry.slice(0, -5));
      }
    }
  }
  return [...ids].sort();
}

export function getVendorLabelMap(): Map<string, string> {
  const graph = getGraphData();
  const map = new Map<string, string>(
    graph.nodes
      .filter((node): node is VendorGraphNode => node.type === "vendor")
      .map((node) => [node.id, node.label])
  );
  const vendorDir = path.join(DATA_DIR, "vendor");
  if (fs.existsSync(vendorDir)) {
    for (const entry of fs.readdirSync(vendorDir)) {
      if (!entry.endsWith(".json")) continue;
      const id = entry.slice(0, -5);
      if (map.has(id)) continue;
      const detail = getVendorDetail(id);
      if (detail?.nama) {
        map.set(id, detail.nama);
      }
    }
  }
  return map;
}

export function getAgencyQuickDetails(): Record<string, AgencyQuickDetail> {
  const graph = getGraphData();
  const graphAgencyIds = new Set(
    graph.nodes
      .filter((node) => node.type === "agency")
      .map((node) => node.id)
  );
  const vendorLabelMap = getVendorLabelMap();

  const result: Record<string, AgencyQuickDetail> = {};
  for (const agencyId of graphAgencyIds) {
    const detail = getAgencyDetail(agencyId);
    if (!detail) continue;

    const top = detail.top_vendor[0];
    result[agencyId] = {
      id: agencyId,
      indikator: detail.indikator,
      topVendor: top
        ? {
            vendorId: top.vendor_id,
            vendorNama: vendorLabelMap.get(top.vendor_id) ?? top.vendor_id,
            nilai: top.nilai,
            porsi: top.porsi,
            n: top.n,
          }
        : null,
    };
  }
  return result;
}

export function getVendorNodes(): VendorGraphNode[] {
  const graph = getGraphData();
  return graph.nodes.filter(
    (node): node is VendorGraphNode => node.type === "vendor"
  );
}

/** Ringkasan seluruh penyedia untuk indeks /vendor, terurut dari instansi terbanyak. */
export function getVendorSummaries(): VendorIndexItem[] {
  const cacheKey = "__vendor_summaries__";
  const cached = jsonCache.get(cacheKey);
  if (cached !== undefined) {
    return cached as VendorIndexItem[];
  }

  const graph = getGraphData();
  const graphVendorMap = new Map<string, VendorGraphNode>(
    graph.nodes
      .filter((node): node is VendorGraphNode => node.type === "vendor")
      .map((node) => [node.id, node])
  );
  const edgeStatsMap = new Map<string, { n_instansi: number; n_kontrak: number }>();
  for (const edge of graph.edges) {
    const vendorId = graphVendorMap.has(edge.source)
      ? edge.source
      : graphVendorMap.has(edge.target)
        ? edge.target
        : null;
    if (!vendorId) continue;
    const prev = edgeStatsMap.get(vendorId) ?? { n_instansi: 0, n_kontrak: 0 };
    edgeStatsMap.set(vendorId, {
      n_instansi: prev.n_instansi + 1,
      n_kontrak: prev.n_kontrak + edge.count,
    });
  }

  const items: VendorIndexItem[] = [];
  for (const id of getAllVendorIds()) {
    const detail = getVendorDetail(id);
    const graphNode = graphVendorMap.get(id);
    const edgeStats = edgeStatsMap.get(id);
    if (!detail && !graphNode) continue;

    items.push({
      id,
      nama: detail?.nama ?? graphNode?.label ?? id,
      n_kontrak: detail?.n_kontrak ?? edgeStats?.n_kontrak ?? 0,
      total_nilai: detail?.total_nilai ?? graphNode?.value ?? 0,
      n_instansi: detail ? detail.instansi.length : (edgeStats?.n_instansi ?? 0),
      rasio_rata_rata: detail?.rasio_rata_rata ?? null,
      in_graph: Boolean(graphNode),
    });
  }

  items.sort(
    (a, b) =>
      b.n_instansi - a.n_instansi ||
      b.total_nilai - a.total_nilai ||
      a.nama.localeCompare(b.nama, "id")
  );

  jsonCache.set(cacheKey, items);
  return items;
}

/** Ringkasan indikator tiap instansi untuk simulator ambang peneliti di /metodologi. */
export function getAgencySimulationItems(): AgencySimulationItem[] {
  const cacheKey = "__agency_simulation_items__";
  const cached = jsonCache.get(cacheKey);
  if (cached !== undefined) {
    return cached as AgencySimulationItem[];
  }

  const items: AgencySimulationItem[] = [];
  for (const agency of getAgencies()) {
    const detail = getAgencyDetail(agency.id);
    if (!detail) continue;
    items.push({
      id: detail.id,
      nama: detail.nama,
      skor: detail.skor,
      tingkat: detail.tingkat,
      indikator: detail.indikator,
    });
  }

  jsonCache.set(cacheKey, items);
  return items;
}

export function getVendorById(id: string) {
  const graph = getGraphData();
  const agencyMap = new Map(
    getAgencies().map((agency) => [agency.id, agency])
  );
  const graphVendor = graph.nodes.find(
    (node): node is VendorGraphNode => node.type === "vendor" && node.id === id
  );
  const detail = getVendorDetail(id);

  if (!graphVendor && !detail) {
    return null;
  }

  const vendor: VendorGraphNode = graphVendor ?? {
    id: detail!.id,
    type: "vendor",
    label: detail!.nama,
    value: detail!.total_nilai,
    x: 0,
    y: 0,
  };

  const relasiFromGraph = graph.edges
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

  const relasi =
    relasiFromGraph.length > 0
      ? relasiFromGraph
      : (detail?.instansi ?? []).map((item) => ({
          agencyId: item.agency_id,
          agencyNama: agencyMap.get(item.agency_id)?.nama ?? item.agency_id,
          value: item.nilai,
          count: item.n,
          tahun: [] as number[],
        }));

  return {
    vendor,
    relasi,
    detail,
    inGraph: Boolean(graphVendor),
  };
}

/** Data ringkas semua instansi untuk halaman /bandingkan (dibaca saat build). */
export function getCompareData(): CompareData {
  const vendorLabelMap = getVendorLabelMap();
  const vendorLabels: Record<string, string> = {};
  const agencies = getAgencies().flatMap((summary) => {
    const detail = getAgencyDetail(summary.id);
    if (!detail) return [];
    for (const vendor of detail.top_vendor) {
      vendorLabels[vendor.vendor_id] =
        vendorLabelMap.get(vendor.vendor_id) ?? vendor.vendor_id;
    }
    return [
      {
        id: detail.id,
        nama: detail.nama,
        tipe: detail.tipe,
        wilayah: detail.wilayah,
        n_paket: detail.n_paket,
        total_nilai: detail.total_nilai,
        skor: detail.skor,
        tingkat: detail.tingkat,
        indikator: detail.indikator,
        top_vendor: detail.top_vendor.slice(0, 5),
      },
    ];
  });
  return { agencies, vendorLabels };
}

/** Daftar indikator beserta pertanyaan tindak lanjut untuk generator draf PPID. */
export function getIndikatorPromptOptions(): IndikatorPromptOption[] {
  const penjelasan = getPenjelasanConfig();
  return INDIKATOR_ORDER.map((key) => {
    const meta = INDIKATOR_META[key];
    const copy = penjelasan[key];
    return {
      key,
      kode: meta.kode,
      judul: meta.judul,
      pertanyaan: copy?.pertanyaan ?? [meta.pertanyaan],
    };
  });
}
