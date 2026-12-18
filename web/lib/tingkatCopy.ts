import type { TingkatPerhatian } from "@/lib/types";

export interface TingkatInfo {
  label: string;
  warnaLabel: string;
  ringkas: string;
  alasanAwam: string;
  dotClass: string;
  barClass: string;
}

export const TINGKAT_COPY: Record<TingkatPerhatian, TingkatInfo> = {
  tinggi: {
    label: "Tinggi",
    warnaLabel: "Merah",
    ringkas: "Pola paling menonjol (skor 67–100)",
    alasanAwam:
      "Sebagian besar nilai belanja sangat terkumpul pada satu penyedia atau kontrak berulang kali nyaris menyentuh harga perkiraan (HPS). Pola seperti ini paling layak dicek dan ditanyakan dulu oleh publik, meski tetap bukan bukti pelanggaran.",
    dotClass: "bg-alert-red",
    barClass: "bg-alert-red",
  },
  sedang: {
    label: "Sedang",
    warnaLabel: "Kuning",
    ringkas: "Ada pola yang mulai menonjol (skor 34–66)",
    alasanAwam:
      "Salah satu pola pengadaan, seperti porsi pemenang terbesar atau kedekatan nilai kontrak dengan HPS, lebih tinggi dari rata-rata daerah lain. Perlu dilihat konteks proyeknya sebelum menarik kesimpulan.",
    dotClass: "bg-signal-yellow",
    barClass: "bg-signal-yellow",
  },
  rendah: {
    label: "Rendah",
    warnaLabel: "Biru",
    ringkas: "Pola relatif sebaran wajar (skor 0–33)",
    alasanAwam:
      "Belanja lebih tersebar ke banyak penyedia dan harga kontrak tidak banyak menumpuk di batas HPS. Tetap bisa ditelusuri per paket jika ada proyek tertentu yang ingin dipantau.",
    dotClass: "bg-calm-blue",
    barClass: "bg-calm-blue",
  },
};

export function getTingkatBarClass(tingkat: TingkatPerhatian | null): string {
  if (tingkat === "tinggi") return "bg-alert-red";
  if (tingkat === "sedang") return "bg-signal-yellow";
  if (tingkat === "rendah") return "bg-calm-blue";
  return "bg-graphite-fill";
}

export function getScorePctBarClass(scorePct: number): string {
  if (scorePct >= 67) return "bg-alert-red";
  if (scorePct >= 34) return "bg-signal-yellow";
  return "bg-calm-blue";
}

export function getTingkatAlasanAwam(tingkat: TingkatPerhatian | null): string {
  if (tingkat === null) {
    return "Jumlah paket pada tahun fokus masih terlalu sedikit untuk dihitung skornya, sehingga tidak diberi tanda warna kewaspadaan.";
  }
  return TINGKAT_COPY[tingkat].alasanAwam;
}
