export type TingkatPerhatian = "rendah" | "sedang" | "tinggi";

export type StatusIndikator =
  | "ok"
  | "sampel_kurang"
  | "data_tidak_tersedia";

export interface MetaData {
  versi_data: string;
  sumber: string;
  tahun: number[];
  tahun_fokus?: number;
  cakupan: string;
  n_paket: number;
  total_nilai: number;
  n_instansi: number;
  versi_metodologi: string;
}

export interface IndikatorItem {
  nilai: number | null;
  skor: number | null;
  n: number;
  status: StatusIndikator;
}

export interface IndikatorMap {
  konsentrasi: IndikatorItem;
  rasio_hps: IndikatorItem;
  peserta_tunggal: IndikatorItem;
  bawah_ambang: IndikatorItem;
}

export interface TopVendorItem {
  vendor_id: string;
  nilai: number;
  porsi: number;
  n: number;
}

export interface PerTahunItem {
  tahun: number;
  n: number;
  nilai: number;
}

export interface PaketTerbesarItem {
  nama: string;
  vendor_id: string;
  nilai: number;
  tahun: number;
  id_tender?: string | null;
  url_sumber?: string | null;
}

export interface AgencySummary {
  id: string;
  nama: string;
  tipe?: string;
  wilayah?: string;
  n_paket: number;
  total_nilai: number;
  skor: number | null;
  tingkat: TingkatPerhatian | null;
}

export interface AgencyDetail extends AgencySummary {
  indikator: IndikatorMap;
  top_vendor: TopVendorItem[];
  per_tahun: PerTahunItem[];
  paket_terbesar: PaketTerbesarItem[];
}

export interface VendorDetail {
  id: string;
  nama: string;
  n_kontrak: number;
  total_nilai: number;
  rasio_rata_rata: number | null;
  instansi: { agency_id: string; n: number; nilai: number }[];
  paket_terbesar: {
    nama: string;
    agency_id: string;
    nilai: number;
    tahun: number;
    id_tender?: string | null;
    url_sumber?: string | null;
  }[];
}

export interface IndikatorConfigItem {
  n_min: number;
  lo: number;
  hi: number;
  bobot: number;
  aktif: boolean;
  rasio_dekat?: number;
  T?: number | null;
}

export type IndikatorConfigMap = Record<keyof IndikatorMap, IndikatorConfigItem>;

export interface PenjelasanItem {
  pola: string;
  mengapa?: string;
  penjelasan_lain: string[];
  pertanyaan: string[];
}

export interface PenjelasanUmum {
  label_temuan: string;
  disclaimer: string;
  status_pesan: {
    sampel_kurang: string;
    data_tidak_tersedia: string;
    nonaktif: string;
  };
}

export interface AgencyGraphNode {
  id: string;
  type: "agency";
  label: string;
  value: number;
  tingkat: TingkatPerhatian | null;
  x: number;
  y: number;
}

export interface VendorGraphNode {
  id: string;
  type: "vendor";
  label: string;
  value: number;
  x: number;
  y: number;
}

export type GraphNode = AgencyGraphNode | VendorGraphNode;

export interface GraphEdge {
  source: string;
  target: string;
  value: number;
  count: number;
  dominan: boolean;
  tahun: number[];
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface AgencyQuickDetail {
  id: string;
  indikator: IndikatorMap;
  topVendor: {
    vendorId: string;
    vendorNama: string;
    nilai: number;
    porsi: number;
    n: number;
  } | null;
}

export interface VendorIndexItem {
  id: string;
  nama: string;
  n_kontrak: number;
  total_nilai: number;
  n_instansi: number;
  rasio_rata_rata: number | null;
  in_graph: boolean;
}

export interface AgencySimulationItem {
  id: string;
  nama: string;
  skor: number | null;
  tingkat: TingkatPerhatian | null;
  indikator: IndikatorMap;
}
