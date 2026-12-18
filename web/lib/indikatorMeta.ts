import type { IndikatorMap } from "@/lib/types";

export interface IndikatorMetaItem {
  kode: string;
  judul: string;
  ambang: string;
  nMin: number;
  pola: string;
  mengapa: string;
  penjelasanLain: string;
  pertanyaan: string;
}

export interface IndikatorPromptOption {
  key: keyof IndikatorMap;
  kode: string;
  judul: string;
  pertanyaan: string[];
}

export const INDIKATOR_ORDER: (keyof IndikatorMap)[] = [
  "konsentrasi",
  "rasio_hps",
  "peserta_tunggal",
  "bawah_ambang",
];

export const INDIKATOR_META: Record<keyof IndikatorMap, IndikatorMetaItem> = {
  konsentrasi: {
    kode: "I1",
    judul: "Konsentrasi Pemenang",
    ambang: "lo 25% – hi 60%",
    nMin: 8,
    pola: "Porsi nilai kontrak terbesar yang dimenangkan oleh satu penyedia di instansi ini.",
    mengapa:
      "Porsi dominan yang tinggi layak diperiksa untuk memastikan akses pasar penyedia tetap terbuka.",
    penjelasanLain:
      "Pasar penyedia spesifik di daerah terbatas, kontrak lanjutan multi-tahun, atau hanya segelintir penyedia memenuhi kualifikasi teknis.",
    pertanyaan:
      "Berapa jumlah penyedia yang memenuhi kualifikasi pada sektor ini dan bagaimana evaluasi persaingannya?",
  },
  rasio_hps: {
    kode: "I2",
    judul: "Kontrak Mendekati HPS",
    ambang: "lo 20% – hi 60%",
    nMin: 10,
    pola: "Proporsi tender dengan nilai kontrak akhir sangat dekat dengan Harga Perkiraan Sendiri (≥ 99%).",
    mengapa:
      "Penawaran yang konsisten hampir menyentuh pagu perkiraan wajar menjadi bahan pertanyaan atas dinamika persaingan harga.",
    penjelasanLain:
      "Penyusunan HPS sudah mengacu harga pasar aktual atau standar biaya baku yang sempit ruang penurunannya.",
    pertanyaan:
      "Bagaimana metode survei harga dalam penyusunan HPS serta sebaran harga penawaran para peserta?",
  },
  peserta_tunggal: {
    kode: "I3",
    judul: "Peserta Tunggal",
    ambang: "lo 10% – hi 40%",
    nMin: 10,
    pola: "Proporsi paket tender yang hanya diikuti oleh satu penyedia yang memasukkan penawaran.",
    mengapa:
      "Frekuensi lelang dengan satu penawar membantu melihat seberapa kompetitif proses tender di instansi ini.",
    penjelasanLain:
      "Jadwal lelang mepet, spesifikasi khusus berlisensi tunggal, atau minat pasar rendah pada lokasi proyek terpencil.",
    pertanyaan:
      "Apakah spesifikasi teknis sudah membuka ruang kompetisi wajar dan bagaimana evaluasi ulang bila peserta hanya satu?",
  },
  bawah_ambang: {
    kode: "I4",
    judul: "Menumpuk di Bawah Ambang",
    ambang: "lo 15% – hi 50%",
    nMin: 15,
    pola: "Porsi paket non-tender bernilai tepat di bawah batas metode pengadaan langsung.",
    mengapa:
      "Konsentrasi nilai paket tepat di bawah ambang metode pengadaan langsung layak dilihat dari sisi perencanaan paket.",
    penjelasanLain:
      "Kebutuhan rutin memang berskala kecil atau tersebar di beberapa unit kerja yang terpisah secara operasional.",
    pertanyaan:
      "Apakah pengelompokan paket sudah mempertimbangkan efisiensi penggabungan sesuai aturan pengadaan yang berlaku?",
  },
};

export function formatIndikatorQuestions(pertanyaan: string[]): string {
  const cleaned = pertanyaan.map((item) => item.trim()).filter(Boolean);
  if (cleaned.length <= 1) {
    return cleaned[0] ?? "";
  }
  return cleaned.map((item, idx) => `${idx + 1}. ${item}`).join("\n");
}
