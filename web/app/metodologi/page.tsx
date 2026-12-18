import type { Metadata } from "next";
import Link from "next/link";
import { BadgeLevel } from "@/components/BadgeLevel";
import { ThresholdSimulator } from "@/components/ThresholdSimulator";
import {
  getAgencySimulationItems,
  getIndikatorConfig,
  getMeta,
} from "@/lib/data";
import { formatRentangTahun, formatSumberPublik } from "@/lib/format";
import { TINGKAT_COPY } from "@/lib/tingkatCopy";
import type { IndikatorMap, TingkatPerhatian } from "@/lib/types";

export const metadata: Metadata = {
  title: "Metodologi & Sumber Data",
  description:
    "Rumus perhitungan indikator pola pengadaan I1-I4, ambang batas, keterbatasan data, glosarium istilah pengadaan, dan atribusi sumber ODbL.",
};

const INDIKATOR_DESCRIPTIONS: {
  key: keyof IndikatorMap;
  kode: string;
  nama: string;
  ukuran: (rasioDekat?: number) => string;
}[] = [
  {
    key: "konsentrasi",
    kode: "I1",
    nama: "Konsentrasi pemenang",
    ukuran: () =>
      "Porsi nilai kontrak terbesar oleh satu penyedia di instansi tersebut",
  },
  {
    key: "rasio_hps",
    kode: "I2",
    nama: "Kontrak mendekati HPS",
    ukuran: (rasioDekat = 0.99) =>
      `Porsi tender dengan nilai kontrak / HPS ≥ ${rasioDekat.toFixed(2).replace(".", ",")}`,
  },
  {
    key: "peserta_tunggal",
    kode: "I3",
    nama: "Peserta tunggal",
    ukuran: () => "Porsi tender dengan hanya 1 peserta/penawar",
  },
  {
    key: "bawah_ambang",
    kode: "I4",
    nama: "Menumpuk di bawah ambang",
    ukuran: () => "Porsi paket non-tender pada rentang [0,9T, T)",
  },
];

function formatDesimalId(nilai: number): string {
  return nilai.toFixed(2).replace(".", ",");
}

const GLOSARIUM = [
  {
    istilah: "Pengadaan",
    arti: "Proses pemerintah membeli barang/jasa atau membangun fasilitas publik.",
  },
  {
    istilah: "Tender",
    arti: "Lelang terbuka tempat beberapa penyedia bersaing mengajukan penawaran.",
  },
  {
    istilah: "Pagu",
    arti: "Batas maksimal anggaran yang disediakan untuk sebuah kegiatan atau paket.",
  },
  {
    istilah: "HPS (Harga Perkiraan Sendiri)",
    arti: "Perkiraan harga wajar yang dihitung instansi sebagai acuan evaluasi penawaran.",
  },
  {
    istilah: "Nilai kontrak",
    arti: "Harga pada tahap pemenang tender di arsip sumber OCDS Opentender (dapat berbeda dari harga negosiasi final berkontrak di LPSE).",
  },
  {
    istilah: "Penyedia / vendor",
    arti: "Perusahaan atau perorangan yang menawarkan barang atau jasa dalam proses pengadaan.",
  },
  {
    istilah: "LPSE",
    arti: "Layanan Pengadaan Secara Elektronik, portal resmi tempat tender pemerintah diumumkan.",
  },
  {
    istilah: "PPID",
    arti: "Pejabat Pengelola Informasi dan Dokumentasi yang melayani permintaan informasi publik di tiap instansi.",
  },
];

export default function MetodologiPage() {
  const meta = getMeta();
  const indikatorConfig = getIndikatorConfig();
  const simulationAgencies = getAgencySimulationItems();
  const sumberPublik = formatSumberPublik(meta.sumber);
  const rentangTahun = formatRentangTahun(meta.tahun);
  const tahunFokus =
    meta.tahun_fokus ??
    (meta.tahun.length > 0 ? Math.max(...meta.tahun) : 2023);
  const jumlahInstansi = meta.n_instansi.toLocaleString("id-ID");

  const indikatorRows = INDIKATOR_DESCRIPTIONS.map((item) => {
    const cfg = indikatorConfig[item.key];
    const statusText = cfg.aktif
      ? "Aktif"
      : item.key === "bawah_ambang"
        ? "Nonaktif (T menunggu verifikasi regulasi)"
        : "Nonaktif (kolom sumber belum tersedia)";
    return {
      kode: item.kode,
      nama: item.nama,
      ukuran: item.ukuran(cfg.rasio_dekat),
      nMin: String(cfg.n_min),
      ambang: `${formatDesimalId(cfg.lo)} – ${formatDesimalId(cfg.hi)}`,
      bobot: formatDesimalId(cfg.bobot),
      aktif: cfg.aktif,
      status: statusText,
    };
  });

  return (
    <main className="mx-auto max-w-[1200px] space-y-6 px-4 pb-16 pt-4 sm:space-y-8 sm:px-6 sm:pt-6">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
            METODOLOGI &amp; SUMBER DATA · VERSI {meta.versi_metodologi}
          </p>
          <h1 className="font-display text-[30px] font-extrabold leading-[1.08] tracking-[-0.03em] text-pure-white sm:text-[38px]">
            Cara Indikator Pola Dihitung dan Dibaca
          </h1>
          <p className="text-[14.5px] font-medium leading-[1.52] text-fog-border">
            Mulai dari versi ringkas untuk warga di bawah ini, lalu lanjut ke
            rumus dan simulator bila ingin memeriksa detail teknisnya. Semua
            angka hanya menandai pola yang perlu dicek dan layak ditanyakan,
            bukan tuduhan maupun kesimpulan pelanggaran.
          </p>
        </div>

        <nav
          aria-label="Lompat ke bagian metodologi"
          className="no-scrollbar flex w-fit max-w-full shrink-0 items-center gap-1 overflow-x-auto rounded-[56px] bg-deep-abyss p-1"
        >
          <a
            href="#ringkas-warga"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-[56px] bg-neon-pulse px-3.5 py-1.5 text-[12px] font-bold text-obsidian-shell transition-opacity hover:opacity-90"
          >
            Versi Ringkas
          </a>
          <a
            href="#indikator"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-[56px] bg-obsidian-shell px-3.5 py-1.5 text-[12px] font-bold text-pure-white transition-colors hover:bg-neon-pulse hover:text-obsidian-shell"
          >
            Rumus &amp; Tabel
          </a>
          <a
            href="#glosarium"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-[56px] bg-obsidian-shell px-3.5 py-1.5 text-[12px] font-bold text-pure-white transition-colors hover:bg-neon-pulse hover:text-obsidian-shell"
          >
            Glosarium
          </a>
          <a
            href="#sumber-data"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-[56px] bg-obsidian-shell px-3.5 py-1.5 text-[12px] font-bold text-pure-white transition-colors hover:bg-neon-pulse hover:text-obsidian-shell"
          >
            Sumber &amp; JSON
          </a>
          <a
            href="#simulasi-peneliti"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-[56px] bg-obsidian-shell px-3.5 py-1.5 text-[12px] font-bold text-pure-white transition-colors hover:bg-neon-pulse hover:text-obsidian-shell"
          >
            Untuk Peneliti
          </a>
        </nav>
      </section>

      <section
        id="ringkas-warga"
        aria-labelledby="ringkas-warga-judul"
        className="scroll-mt-24 space-y-5 rounded-[24px] bg-deep-abyss p-5 text-pure-white sm:p-7"
      >
        <div className="space-y-1.5 border-b border-graphite-fill/60 pb-4">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
            VERSI RINGKAS UNTUK WARGA
          </p>
          <h2
            id="ringkas-warga-judul"
            className="font-display text-[22px] font-extrabold tracking-[-0.025em] text-pure-white sm:text-[26px]"
          >
            Cara Cepat Memahami Skor dan Warna (Tanpa Rumus)
          </h2>
          <p className="max-w-3xl text-[14px] font-medium leading-[1.58] text-fog-border">
            Untuk melihat apakah pengadaan di sebuah pemerintah daerah perlu
            dicek lebih lanjut pada tahun {tahunFokus}, situs ini mengukur dua
            hal sederhana lalu merangkumnya menjadi skor 0 sampai 100 dan tiga
            warna tanda.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-[18px] bg-charcoal p-4 sm:p-5">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
              1. KONSENTRASI PEMENANG (I1)
            </p>
            <h3 className="mt-1 font-display text-[17px] font-bold text-pure-white">
              Apakah sebagian besar nilai tender masuk ke satu perusahaan?
            </h3>
            <p className="mt-2 text-[13.5px] font-medium leading-[1.58] text-fog-border">
              Jika 1 penyedia memegang porsi nilai belanja yang sangat besar di
              satu instansi, publik wajar mengecek apakah ada satu proyek besar
              berkeahlian khusus atau memang persaingannya sempit.
            </p>
          </div>
          <div className="rounded-[18px] bg-charcoal p-4 sm:p-5">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
              2. KONTRAK MENDEKATI HPS (I2)
            </p>
            <h3 className="mt-1 font-display text-[17px] font-bold text-pure-white">
              Apakah harga kontrak berulang kali nyaris sama dengan pagu perkiraan?
            </h3>
            <p className="mt-2 text-[13.5px] font-medium leading-[1.58] text-fog-border">
              Dalam lelang yang ramai peserta, harga biasanya turun bersaing.
              Bila banyak kontrak hampir menyentuh batas HPS (99% ke atas),
              warga patut menanyakan bagaimana HPS disusun dan berapa peserta
              yang ikut menawar.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
            ARTI WARNA TINGKAT PERHATIAN DAN ALASANNYA
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            {(["tinggi", "sedang", "rendah"] as TingkatPerhatian[]).map(
              (level) => {
                const info = TINGKAT_COPY[level];
                return (
                  <div
                    key={level}
                    className="flex flex-col gap-2.5 rounded-[18px] bg-charcoal p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <BadgeLevel tingkat={level} />
                      <span className="text-[12px] font-bold text-fog-border">
                        Warna {info.warnaLabel}
                      </span>
                    </div>
                    <p className="text-[13.5px] font-bold text-pure-white">
                      {info.ringkas}
                    </p>
                    <p className="text-[13px] font-medium leading-[1.55] text-fog-border">
                      {info.alasanAwam}
                    </p>
                  </div>
                );
              }
            )}
          </div>
        </div>

        <p className="rounded-[14px] bg-obsidian-shell px-4 py-3 text-[13px] font-medium leading-[1.55] text-fog-border">
          <strong className="font-bold text-pure-white">Ingat:</strong> warna
          merah atau skor tinggi adalah{" "}
          <strong className="font-bold text-pure-white">
            sinyal awal untuk bertanya
          </strong>{" "}
          (misalnya lewat surat PPID), bukan bukti adanya kesalahan. Kadang
          sebuah daerah memang sedang membangun satu proyek besar seperti rumah
          sakit atau jalan utama.
        </p>
      </section>

      <section
        id="indikator"
        className="scroll-mt-24 rounded-[28px] bg-mint-frost p-4 text-obsidian-shell shadow-[var(--shadow-md)] sm:p-6 lg:rounded-[60px] lg:p-8"
      >
        <div className="flex flex-col gap-1 border-b border-fog-border pb-3.5 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="font-display text-[22px] font-extrabold tracking-[-0.03em] text-obsidian-shell sm:text-[26px]">
            Tabel Indikator &amp; Rumus Skor
          </h2>
          <p className="text-[13px] font-semibold text-graphite-fill">
            Parameter sinkron langsung dari konfigurasi aplikasi (indikator
            I1–I2 dan skor dihitung pada tahun fokus {tahunFokus}).
          </p>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-[16px] bg-pure-white p-4">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
              NORMALISASI TIAP INDIKATOR (0 S.D. 1)
            </p>
            <p className="mt-1 font-mono text-[13.5px] font-semibold text-obsidian-shell">
              s_i = clamp((x_i - lo_i) / (hi_i - lo_i), 0, 1)
            </p>
            <p className="mt-1.5 text-[12.5px] font-semibold leading-[1.48] text-obsidian-shell">
              Bahasa sederhana: mengubah persentase mentah menjadi skala 0
              sampai 1 supaya tiap indikator bisa dibandingkan secara adil.
            </p>
            <p className="mt-1 text-[12.5px] font-medium leading-[1.48] text-graphite-fill">
              Jika paket kurang dari n min atau kolom kosong, indikator tidak
              ikut dihitung dan tampil sebagai data belum cukup.
            </p>
          </div>
          <div className="rounded-[16px] bg-pure-white p-4">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
              SKOR GABUNGAN INSTANSI (0 S.D. 100)
            </p>
            <p className="mt-1 font-mono text-[13.5px] font-semibold text-obsidian-shell">
              Skor = 100 × Σ(w_i · s_i) / Σ(w_i)
            </p>
            <p className="mt-1.5 text-[12.5px] font-semibold leading-[1.48] text-obsidian-shell">
              Bahasa sederhana: rata-rata nilai indikator yang aktif, lalu
              dikalikan 100 agar mudah dibaca dari 0 sampai 100.
            </p>
            <p className="mt-1 text-[12.5px] font-medium leading-[1.48] text-graphite-fill">
              Hanya atas indikator cukup sampel. Hanya instansi publik yang
              diberi skor; penyedia selalu deskriptif.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:hidden">
          {indikatorRows.map((row) => (
            <article key={row.kode} className="rounded-[20px] bg-pure-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                    Indikator {row.kode}
                  </p>
                  <h3 className="font-display text-[18px] font-extrabold text-obsidian-shell">
                    {row.nama}
                  </h3>
                </div>
                <span
                  className={`shrink-0 rounded-[56px] px-3 py-1 text-[12px] font-bold ${
                    row.aktif
                      ? "bg-mint-whisper text-obsidian-shell"
                      : "bg-fog-border text-obsidian-shell"
                  }`}
                >
                  {row.aktif ? "Aktif" : "Nonaktif"}
                </span>
              </div>
              <p className="mt-2 text-[13.5px] font-medium leading-[1.55] text-graphite-fill">
                {row.ukuran}
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-[12px] bg-mint-frost p-3 text-[12.5px]">
                <div>
                  <p className="text-[12px] font-bold uppercase text-graphite-fill">
                    n min
                  </p>
                  <p className="font-display font-extrabold tabular-nums text-obsidian-shell">
                    {row.nMin}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] font-bold uppercase text-graphite-fill">
                    lo – hi
                  </p>
                  <p className="font-display font-extrabold tabular-nums text-obsidian-shell">
                    {row.ambang}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] font-bold uppercase text-graphite-fill">
                    Bobot
                  </p>
                  <p className="font-display font-extrabold tabular-nums text-obsidian-shell">
                    {row.bobot}
                  </p>
                </div>
              </div>
              {!row.aktif && (
                <p className="mt-2 text-[12px] font-semibold text-graphite-fill">
                  {row.status}
                </p>
              )}
            </article>
          ))}
        </div>

        <div className="scroll-rail mt-4 hidden overflow-x-auto rounded-[16px] bg-pure-white lg:block">
          <table className="w-full border-collapse text-left text-[13px]">
            <caption className="sr-only">
              Tabel parameter indikator pola pengadaan I1 sampai I4
            </caption>
            <thead>
              <tr className="border-b border-fog-border bg-mint-frost/70 text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                <th scope="col" className="px-4 py-2.5">
                  Kode
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Nama
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Ukuran (x)
                </th>
                <th scope="col" className="px-4 py-2.5">
                  n min
                </th>
                <th scope="col" className="px-4 py-2.5">
                  lo – hi
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Bobot
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-fog-border">
              {indikatorRows.map((row) => (
                <tr key={row.kode}>
                  <td className="px-4 py-2.5 font-display font-extrabold text-obsidian-shell">
                    {row.kode}
                  </td>
                  <td className="px-4 py-2.5 font-bold text-obsidian-shell">
                    {row.nama}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-graphite-fill">
                    {row.ukuran}
                  </td>
                  <td className="px-4 py-2.5 font-bold tabular-nums text-obsidian-shell">
                    {row.nMin}
                  </td>
                  <td className="px-4 py-2.5 font-bold tabular-nums text-obsidian-shell">
                    {row.ambang}
                  </td>
                  <td className="px-4 py-2.5 font-bold tabular-nums text-obsidian-shell">
                    {row.bobot}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-graphite-fill">
                    {row.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-[16px] bg-pure-white px-4 py-3">
          <span className="text-[14px] font-bold text-obsidian-shell">
            Tingkat perhatian instansi (relatif terhadap cakupan data):
          </span>
          <BadgeLevel tingkat="rendah" />
          <span className="text-[13px] font-bold text-graphite-fill">
            (&lt; 34)
          </span>
          <BadgeLevel tingkat="sedang" />
          <span className="text-[13px] font-bold text-graphite-fill">
            (34–66)
          </span>
          <BadgeLevel tingkat="tinggi" />
          <span className="text-[13px] font-bold text-graphite-fill">
            (≥ 67)
          </span>
        </div>
      </section>

      <section className="grid items-start gap-6 lg:grid-cols-2">
        <div
          id="glosarium"
          className="scroll-mt-28 rounded-[20px] bg-deep-abyss p-6"
        >
          <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-pure-white">
            Glosarium Istilah Pengadaan
          </h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {GLOSARIUM.map((item) => (
              <div
                key={item.istilah}
                className="rounded-[14px] bg-charcoal p-4 text-[14px]"
              >
                <dt className="font-display font-bold text-mint-whisper">
                  {item.istilah}
                </dt>
                <dd className="mt-1 font-medium leading-[1.55] text-fog-border">
                  {item.arti}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div
          id="sumber-data"
          className="scroll-mt-28 flex flex-col justify-between gap-6 rounded-[20px] bg-deep-abyss p-6 lg:sticky lg:top-[84px]"
        >
          <div className="space-y-4">
            <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-pure-white">
              Sumber Data, Keterbatasan &amp; Koreksi
            </h2>
            <p className="text-[14px] font-medium leading-[1.6] text-fog-border">
              Sumber data rilis berasal dari{" "}
              <a
                href="https://data.open-contracting.org/en/publication/101"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-mint-whisper underline underline-offset-4 hover:text-pure-white"
              >
                Opentender.net (ICW / LKPP)
              </a>{" "}
              dalam format OCDS dengan lisensi{" "}
              <span className="font-bold text-pure-white">
                Open Database License (ODbL)
              </span>
              . Data turunan yang dipublikasikan mengikuti ketentuan lisensi
              sumber.
            </p>
            <p className="text-[14px] font-medium leading-[1.6] text-fog-border">
              <span className="font-bold text-pure-white">Snapshot aktif:</span>{" "}
              {sumberPublik} · Versi data {meta.versi_data} · Cakupan{" "}
              {meta.cakupan} ({jumlahInstansi} pemda,{" "}
              {meta.n_paket.toLocaleString("id-ID")} paket
              {rentangTahun ? `, rentang ${rentangTahun}` : ""}; indikator &amp;
              skor pada tahun fokus {tahunFokus}).
            </p>
            <div className="rounded-[14px] bg-charcoal p-4 text-[13.5px] font-medium leading-[1.6] text-fog-border">
              <p className="font-display font-bold text-pure-white">
                Keterbatasan data
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-4">
                <li>
                  Data mencakup {jumlahInstansi} pemerintah daerah di{" "}
                  {meta.cakupan}
                  {rentangTahun ? ` pada rentang ${rentangTahun}` : ""} (
                  {meta.n_paket.toLocaleString("id-ID")} paket bersih) dan tidak
                  mencakup seluruh Indonesia. Indikator aktif, skor instansi,
                  tingkat perhatian, serta penanda hubungan dominan pada graf
                  dihitung khusus dari tahun fokus {tahunFokus} (tahun dengan
                  pagu RUP paling lengkap dan telah diaudit), sedangkan total
                  paket, nilai kontrak, tren tahunan, 5 penyedia teratas, dan
                  nilai relasi graf mencakup gabungan{" "}
                  {rentangTahun ?? `tahun ${tahunFokus}`}.
                </li>
                <li>
                  Kelengkapan arsip sumber antartahun tidak seragam: berkas awal
                  tidak memuat kolom pagu RUP (cek HPS melebihi pagu RUP
                  dilewati), sebagian tahun hanya memiliki sebagian kecil pagu
                  RUP, dan beberapa pemda memiliki jumlah paket tahun fokus{" "}
                  {tahunFokus} jauh lebih sedikit dibanding tahun sebelumnya.
                  Perbedaan angka tren tahunan dapat dipengaruhi kelengkapan
                  arsip sumber, bukan otomatis perubahan belanja nyata.
                </li>
                <li>
                  Kolom jumlah peserta tidak tersedia pada arsip OCDS Opentender
                  sehingga indikator I3 (Peserta tunggal) berstatus nonaktif dan
                  tidak diperkirakan.
                </li>
                <li>
                  Nilai kontrak dan nama pemenang berasal dari tahap{" "}
                  <span className="font-bold text-pure-white">Pemenang</span>{" "}
                  (Harga Terkoreksi) pada arsip Opentender, sehingga dapat
                  berbeda dari{" "}
                  <span className="font-bold text-pure-white">
                    Pemenang Berkontrak
                  </span>{" "}
                  (Harga Negosiasi, hasil Reverse Auction, atau pergantian
                  pemenang) di portal LPSE setempat. Audit sampel acak terhadap
                  paket tahun fokus {tahunFokus} dan tahun sebelumnya mencatat
                  adanya selisih negosiasi maupun perbedaan pemenang berkontrak
                  pada sebagian paket. Seluruh nilai ditampilkan apa adanya dari
                  sumber.
                </li>
                <li>
                  Normalisasi nama penyedia hanya menyatukan variasi huruf
                  besar/kecil, spasi, tanda baca, dan letak bentuk badan usaha
                  (PT/CV/UD/PD/FA).
                </li>
                <li>
                  Ambang{" "}
                  <span className="font-mono font-semibold text-pure-white">
                    lo
                  </span>{" "}
                  dan{" "}
                  <span className="font-mono font-semibold text-pure-white">
                    hi
                  </span>{" "}
                  adalah heuristik tim yang bersifat relatif terhadap cakupan
                  data, bukan standar hukum maupun kesimpulan pelanggaran.
                </li>
              </ul>
            </div>
            <p className="text-[14px] font-medium leading-[1.6] text-fog-border">
              <span className="font-bold text-pure-white">Koreksi data:</span>{" "}
              Bila terdapat perbedaan angka dengan dokumen resmi instansi atau
              portal LPSE, silakan lakukan konfirmasi langsung ke instansi
              terkait melalui{" "}
              <Link
                href="/permohonan"
                className="font-bold text-mint-whisper underline underline-offset-4 hover:text-pure-white"
              >
                Generator Draf Permohonan PPID
              </Link>{" "}
              atau periksa arsip sumber terbuka di{" "}
              <a
                href="https://data.open-contracting.org/en/publication/101"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-mint-whisper underline underline-offset-4 hover:text-pure-white"
              >
                publikasi OCDS Opentender
              </a>{" "}
              dengan menyertakan nomor tender dan dokumen resminya.
            </p>
            <div className="rounded-[14px] bg-charcoal p-4 text-[13px] text-fog-border">
              <p className="font-display font-bold text-pure-white">
                Unduh data olahan publik (JSON · ODbL)
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href="/data/meta.json"
                  download="meta.json"
                  className="inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-4 py-2 font-mono text-[12.5px] font-semibold text-pure-white transition-colors hover:bg-neon-pulse hover:text-obsidian-shell"
                >
                  meta.json
                </a>
                <a
                  href="/data/agencies.json"
                  download="agencies.json"
                  className="inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-4 py-2 font-mono text-[12.5px] font-semibold text-pure-white transition-colors hover:bg-neon-pulse hover:text-obsidian-shell"
                >
                  agencies.json
                </a>
                <a
                  href="/data/graph.json"
                  download="graph.json"
                  className="inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-4 py-2 font-mono text-[12.5px] font-semibold text-pure-white transition-colors hover:bg-neon-pulse hover:text-obsidian-shell"
                >
                  graph.json
                </a>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/permohonan"
              className="inline-flex min-h-[44px] items-center rounded-[56px] bg-neon-pulse px-6 py-3 text-[14px] font-bold text-obsidian-shell transition-opacity hover:opacity-90"
            >
              Buat Draf PPID
            </Link>
            <Link
              href="/instansi"
              className="inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-6 py-3 text-[14px] font-bold text-pure-white transition-colors hover:bg-graphite-fill"
            >
              Lihat Peringkat
            </Link>
          </div>
        </div>
      </section>

      <ThresholdSimulator
        agencies={simulationAgencies}
        indikatorConfig={indikatorConfig}
        tahunFokus={tahunFokus}
      />
    </main>
  );
}
