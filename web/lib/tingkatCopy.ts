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
    warnaLabel: "Gelap",
    ringkas: "Pola paling menonjol (skor 67–100)",
    alasanAwam:
      "Sebagian besar nilai belanja sangat terkumpul pada satu penyedia atau kontrak berulang kali nyaris menyentuh harga perkiraan (HPS). Pola seperti ini paling layak dicek dan ditanyakan dulu oleh publik, meski tetap bukan bukti pelanggaran.",
    dotClass: "bg-obsidian",
    barClass: "bg-obsidian",
  },
  sedang: {
    label: "Sedang",
    warnaLabel: "Biru Sinyal",
    ringkas: "Ada pola yang mulai menonjol (skor 34–66)",
    alasanAwam:
      "Salah satu pola pengadaan, seperti porsi pemenang terbesar atau kedekatan nilai kontrak dengan HPS, lebih tinggi dari rata-rata daerah lain. Perlu dilihat konteks proyeknya sebelum menarik kesimpulan.",
    dotClass: "bg-signal-blue",
    barClass: "bg-signal-blue",
  },
  rendah: {
    label: "Rendah",
    warnaLabel: "Abu-abu",
    ringkas: "Pola relatif sebaran wajar (skor 0–33)",
    alasanAwam:
      "Belanja lebih tersebar ke banyak penyedia dan harga kontrak tidak banyak menumpuk di batas HPS. Tetap bisa ditelusuri per paket jika ada proyek tertentu yang ingin dipantau.",
    dotClass: "bg-steel",
    barClass: "bg-steel",
  },
};

export function getTingkatBarClass(tingkat: TingkatPerhatian | null): string {
  if (tingkat === "tinggi") return "bg-obsidian";
  if (tingkat === "sedang") return "bg-signal-blue";
  if (tingkat === "rendah") return "bg-steel";
  return "bg-ash";
}

export function getScorePctBarClass(scorePct: number): string {
  if (scorePct >= 67) return "bg-obsidian";
  if (scorePct >= 34) return "bg-signal-blue";
  return "bg-steel";
}

export function getTingkatAlasanAwam(tingkat: TingkatPerhatian | null): string {
  if (tingkat === null) {
    return "Jumlah paket pada tahun fokus masih terlalu sedikit untuk dihitung skornya, sehingga tidak diberi tingkat perhatian.";
  }
  return TINGKAT_COPY[tingkat].alasanAwam;
}
