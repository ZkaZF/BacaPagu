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
import type { IndikatorMap } from "@/lib/types";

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
      ambang: `${formatDesimalId(cfg.lo)} - ${formatDesimalId(cfg.hi)}`,
      bobot: formatDesimalId(cfg.bobot),
      aktif: cfg.aktif,
      status: statusText,
    };
  });

  return (
    <main className="flex flex-col">
      {/* Pita Header & Tabel Indikator Terang */}
      <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 pb-12 pt-6 sm:px-6 sm:pt-8">
        <section className="flex flex-col gap-4 border-b border-mist pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
              METODOLOGI &amp; SUMBER DATA / VERSI {meta.versi_metodologi}
            </p>
            <h1 className="font-display text-[32px] font-normal leading-[1.18] tracking-[-0.02em] text-pure-black sm:text-[42px]">
              Cara Indikator Pola Dihitung dan Dibaca
            </h1>
            <p className="text-[15px] font-normal leading-[1.55] text-graphite">
              Radar Pola Pengadaan hanya menampilkan pola statistik yang perlu
              dicek dan layak ditanyakan, bukan tuduhan. Ambang perhitungan
              bersifat heuristik tim dan relatif terhadap cakupan data, bukan
              standar hukum maupun kesimpulan pelanggaran.
            </p>
          </div>

          <nav
            aria-label="Lompat ke bagian metodologi"
            className="grid w-full grid-cols-2 gap-1 rounded-[2px] border border-mist bg-white p-1 sm:flex sm:w-fit sm:flex-wrap sm:items-center"
          >
            <a
              href="#indikator"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] px-2.5 py-1.5 text-center text-[13px] font-medium text-pure-black transition-colors hover:bg-glacier-tint sm:justify-start sm:px-3"
            >
              Rumus &amp; Tabel
            </a>
            <a
              href="#glosarium"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] px-2.5 py-1.5 text-center text-[13px] font-medium text-pure-black transition-colors hover:bg-glacier-tint sm:justify-start sm:px-3"
            >
              Glosarium
            </a>
            <a
              href="#sumber-data"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] px-2.5 py-1.5 text-center text-[13px] font-medium text-pure-black transition-colors hover:bg-glacier-tint sm:justify-start sm:px-3"
            >
              Sumber &amp; JSON
            </a>
            <a
              href="#simulasi-peneliti"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] px-2.5 py-1.5 text-center text-[13px] font-medium text-pure-black transition-colors hover:bg-glacier-tint sm:justify-start sm:px-3"
            >
              Untuk Peneliti
            </a>
          </nav>
        </section>

        <section
          id="indikator"
          className="scroll-mt-24 rounded-[2px] border border-mist bg-white p-5 text-obsidian sm:p-7"
        >
          <div className="flex flex-col gap-1 border-b border-mist pb-4 sm:flex-row sm:items-baseline sm:justify-between">
            <h2 className="font-display text-[26px] font-normal tracking-[-0.015em] text-pure-black sm:text-[30px]">
              Tabel Indikator &amp; Rumus Skor
            </h2>
            <p className="text-[13px] font-medium text-iron">
              Parameter sinkron dari konfigurasi pipeline (indikator I1-I2 dan
              skor dihitung pada tahun fokus 2023).
            </p>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-[2px] border border-mist bg-paper p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-iron">
                NORMALISASI TIAP INDIKATOR (0 S.D. 1)
              </p>
              <p className="mt-1.5 font-mono text-[14px] font-semibold text-pure-black">
                s_i = clamp((x_i - lo_i) / (hi_i - lo_i), 0, 1)
              </p>
              <p className="mt-1.5 text-[13px] font-normal leading-[1.5] text-iron">
                Jika paket kurang dari n min atau kolom kosong, indikator tidak
                ikut dihitung dan tampil sebagai data belum cukup.
              </p>
            </div>
            <div className="rounded-[2px] border border-mist bg-paper p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-iron">
                SKOR GABUNGAN INSTANSI (0 S.D. 100)
              </p>
              <p className="mt-1.5 font-mono text-[14px] font-semibold text-pure-black">
                Skor = 100 × Σ(w_i · s_i) / Σ(w_i)
              </p>
              <p className="mt-1.5 text-[13px] font-normal leading-[1.5] text-iron">
                Hanya atas indikator cukup sampel. Hanya instansi publik yang
                diberi skor; penyedia selalu deskriptif.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:hidden">
            {indikatorRows.map((row) => (
              <article
                key={row.kode}
                className="rounded-[2px] border border-mist bg-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-iron">
                      Indikator {row.kode}
                    </p>
                    <h3 className="font-sans text-[17px] font-bold text-pure-black">
                      {row.nama}
                    </h3>
                  </div>
                  <span
                    className={`shrink-0 rounded-[2px] border px-2.5 py-1 text-[11.5px] font-medium ${
                      row.aktif
                        ? "border-signal-blue/45 bg-glacier-tint text-obsidian"
                        : "border-mist bg-paper text-iron"
                    }`}
                  >
                    {row.aktif ? "Aktif" : "Nonaktif"}
                  </span>
                </div>
                <p className="mt-2 text-[13.5px] font-normal leading-[1.55] text-iron">
                  {row.ukuran}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-[2px] border border-mist bg-paper p-3 text-[12.5px]">
                  <div>
                    <p className="text-[10.5px] font-medium uppercase text-iron">
                      n min
                    </p>
                    <p className="font-sans font-bold tabular-nums text-pure-black">
                      {row.nMin}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10.5px] font-medium uppercase text-iron">
                      lo - hi
                    </p>
                    <p className="font-sans font-bold tabular-nums text-pure-black">
                      {row.ambang}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10.5px] font-medium uppercase text-iron">
                      Bobot
                    </p>
                    <p className="font-sans font-bold tabular-nums text-pure-black">
                      {row.bobot}
                    </p>
                  </div>
                </div>
                {!row.aktif && (
                  <p className="mt-2 text-[12px] font-medium text-iron">
                    {row.status}
                  </p>
                )}
              </article>
            ))}
          </div>

          <div className="scroll-rail mt-5 hidden overflow-x-auto rounded-[2px] border border-mist bg-white lg:block">
            <table className="w-full border-collapse text-left text-[13.5px]">
              <caption className="sr-only">
                Tabel parameter indikator pola pengadaan I1 sampai I4
              </caption>
              <thead>
                <tr className="border-b border-mist bg-paper text-[11.5px] font-medium uppercase tracking-[0.06em] text-iron">
                  <th scope="col" className="px-4 py-3">
                    Kode
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Nama
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Ukuran (x)
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">
                    n min
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">
                    lo - hi
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">
                    Bobot
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mist">
                {indikatorRows.map((row) => (
                  <tr key={row.kode} className="hover:bg-paper">
                    <td className="px-4 py-3 font-mono font-semibold text-pure-black">
                      {row.kode}
                    </td>
                    <td className="px-4 py-3 font-semibold text-pure-black">
                      {row.nama}
                    </td>
                    <td className="px-4 py-3 font-normal text-iron">
                      {row.ukuran}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-pure-black">
                      {row.nMin}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-pure-black">
                      {row.ambang}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-pure-black">
                      {row.bobot}
                    </td>
                    <td className="px-4 py-3 font-medium text-iron">
                      {row.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 rounded-[2px] border border-mist bg-paper px-4 py-3">
            <span className="text-[14px] font-medium text-pure-black">
              Tingkat perhatian instansi (relatif terhadap cakupan data):
            </span>
            <BadgeLevel tingkat="rendah" />
            <span className="text-[13px] font-medium text-iron">(&lt; 34)</span>
            <BadgeLevel tingkat="sedang" />
            <span className="text-[13px] font-medium text-iron">(34-66)</span>
            <BadgeLevel tingkat="tinggi" />
            <span className="text-[13px] font-medium text-iron">(≥ 67)</span>
          </div>
        </section>
      </div>

      {/* Pita Gelap Obsidian: Glosarium & Keterbatasan Sumber */}
      <section className="w-full border-y border-graphite bg-obsidian px-4 py-12 text-white sm:px-6 lg:py-14">
        <div className="mx-auto grid max-w-[1200px] items-start gap-6 lg:grid-cols-2">
          <div
            id="glosarium"
            className="scroll-mt-24 rounded-[2px] border border-graphite bg-[#222222] p-6"
          >
            <h2 className="font-display text-[26px] font-normal tracking-[-0.015em] text-white">
              Glosarium Istilah Pengadaan
            </h2>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {GLOSARIUM.map((item) => (
                <div
                  key={item.istilah}
                  className="rounded-[2px] border border-graphite bg-obsidian p-4 text-[14px]"
                >
                  <dt className="font-sans font-bold text-glacier-tint">
                    {item.istilah}
                  </dt>
                  <dd className="mt-1 font-normal leading-[1.55] text-mist">
                    {item.arti}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div
            id="sumber-data"
            className="scroll-mt-24 flex flex-col justify-between gap-6 rounded-[2px] border border-graphite bg-[#222222] p-6 lg:sticky lg:top-[84px]"
          >
            <div className="space-y-4">
              <h2 className="font-display text-[26px] font-normal tracking-[-0.015em] text-white">
                Sumber Data, Keterbatasan &amp; Koreksi
              </h2>
              <p className="text-[14px] font-normal leading-[1.6] text-mist">
                Sumber data rilis berasal dari{" "}
                <a
                  href="https://data.open-contracting.org/en/publication/101"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-glacier-tint underline underline-offset-4 hover:text-white"
                >
                  Opentender.net (ICW / LKPP)
                </a>{" "}
                dalam format OCDS dengan lisensi{" "}
                <span className="font-semibold text-white">
                  Open Database License (ODbL)
                </span>
                . Data turunan yang dipublikasikan mengikuti ketentuan lisensi
                sumber.
              </p>
              <p className="text-[14px] font-normal leading-[1.6] text-mist">
                <span className="font-semibold text-white">
                  Snapshot aktif:
                </span>{" "}
                {sumberPublik} | Versi data {meta.versi_data} | Cakupan{" "}
                {meta.cakupan} ({meta.n_instansi} pemda,{" "}
                {meta.n_paket.toLocaleString("id-ID")} paket
                {rentangTahun ? `, rentang ${rentangTahun}` : ""}; indikator
                &amp; skor pada tahun fokus 2023).
              </p>
              <div className="rounded-[2px] border border-graphite bg-obsidian p-4 text-[13.5px] font-normal leading-[1.6] text-mist">
                <p className="font-sans font-bold text-white">
                  Keterbatasan data
                </p>
                <ul className="mt-2 list-disc space-y-1.5 pl-4">
                  <li>
                    Data mencakup 36 pemerintah daerah di Jawa Tengah pada
                    rentang 2019-2023 (22.762 paket bersih; arsip 2024-2025 pada
                    sumber yang diunduh tidak memuat tender pemda Jawa Tengah)
                    dan tidak mencakup seluruh Indonesia. Indikator I1-I2, skor
                    instansi, tingkat perhatian, serta penanda hubungan dominan
                    pada graf dihitung khusus dari tahun fokus 2023 (3.154 paket;
                    satu-satunya tahun dengan pagu RUP lengkap dan telah
                    diaudit), sedangkan total paket, nilai kontrak, tren
                    tahunan, 5 penyedia teratas, dan nilai relasi graf mencakup
                    gabungan 2019-2023.
                  </li>
                  <li>
                    Kelengkapan arsip sumber antartahun tidak seragam: berkas
                    2019 tidak memuat kolom pagu RUP (cek HPS melebihi pagu RUP
                    dilewati), pagu RUP hanya terisi pada sekitar 10,5% baris
                    2020 dan 45% baris 2021-2022, tahun 2020 tidak memuat paket
                    Kab. Kebumen, serta 7 pemda memiliki jumlah paket 2023 jauh
                    lebih sedikit dibanding 2019-2022. Perbedaan angka tren
                    tahunan dapat dipengaruhi kelengkapan arsip sumber, bukan
                    otomatis perubahan belanja nyata.
                  </li>
                  <li>
                    Kolom jumlah peserta tidak tersedia pada arsip OCDS
                    Opentender sehingga indikator I3 (Peserta tunggal) berstatus
                    nonaktif dan tidak diperkirakan.
                  </li>
                  <li>
                    Nilai kontrak dan nama pemenang berasal dari tahap{" "}
                    <span className="font-semibold text-white">Pemenang</span>{" "}
                    (Harga Terkoreksi) pada arsip Opentender, sehingga dapat
                    berbeda dari{" "}
                    <span className="font-semibold text-white">
                      Pemenang Berkontrak
                    </span>{" "}
                    (Harga Negosiasi, hasil Reverse Auction, atau pergantian
                    pemenang) di portal LPSE setempat. Audit dua putaran terhadap
                    40 paket sampel acak 2023 menunjukkan selisih negosiasi
                    hingga 3,5% serta 1 perbedaan pemenang berkontrak; audit awal
                    12 paket 2019-2022 mencatat selisih hingga 7,4% pada paket
                    Reverse Auction serta 5 paket tanpa data Pemenang Berkontrak
                    di LPSE. Seluruh nilai ditampilkan apa adanya dari sumber.
                  </li>
                  <li>
                    Normalisasi nama penyedia hanya menyatukan variasi huruf
                    besar/kecil, spasi, tanda baca, dan letak bentuk badan
                    usaha (PT/CV/UD/PD/FA).
                  </li>
                  <li>
                    Ambang{" "}
                    <span className="font-mono font-semibold text-white">
                      lo
                    </span>{" "}
                    dan{" "}
                    <span className="font-mono font-semibold text-white">
                      hi
                    </span>{" "}
                    adalah heuristik tim yang bersifat relatif terhadap cakupan
                    data, bukan standar hukum maupun kesimpulan pelanggaran.
                  </li>
                </ul>
              </div>
              <p className="text-[14px] font-normal leading-[1.6] text-mist">
                <span className="font-semibold text-white">Koreksi data:</span>{" "}
                Bila terdapat ketidakcocokan angka dengan dokumen resmi
                instansi atau LPSE, sampaikan laporan koreksi melalui{" "}
                <a
                  href="https://github.com/ZkaZF/BacaPagu/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-glacier-tint underline underline-offset-4 hover:text-white"
                >
                  Issues repositori BacaPagu
                </a>{" "}
                dengan menyertakan kode tender dan tautan sumber resmi untuk
                verifikasi ulang.
              </p>
              <div className="rounded-[2px] border border-graphite bg-obsidian p-4 text-[13px] text-mist">
                <p className="font-sans font-bold text-white">
                  Unduh data olahan publik (JSON / ODbL)
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href="/data/meta.json"
                    download="meta.json"
                    className="inline-flex min-h-[44px] items-center rounded-[2px] border border-ash px-4 py-2 font-mono text-[12.5px] font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-pure-black"
                  >
                    meta.json
                  </a>
                  <a
                    href="/data/agencies.json"
                    download="agencies.json"
                    className="inline-flex min-h-[44px] items-center rounded-[2px] border border-ash px-4 py-2 font-mono text-[12.5px] font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-pure-black"
                  >
                    agencies.json
                  </a>
                  <a
                    href="/data/graph.json"
                    download="graph.json"
                    className="inline-flex min-h-[44px] items-center rounded-[2px] border border-ash px-4 py-2 font-mono text-[12.5px] font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-pure-black"
                  >
                    graph.json
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/permohonan"
                className="inline-flex min-h-[44px] items-center rounded-[2px] bg-white px-5 py-2.5 text-[14px] font-medium text-pure-black transition-colors hover:bg-glacier-tint"
              >
                Buat Draf PPID
              </Link>
              <Link
                href="/instansi"
                className="inline-flex min-h-[44px] items-center rounded-[2px] border border-ash bg-transparent px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:border-white"
              >
                Lihat Peringkat
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Pita Terang Penutup: Simulator Peneliti */}
      <div className="mx-auto w-full max-w-[1200px] px-4 py-12 sm:px-6 lg:py-14">
        <ThresholdSimulator
          agencies={simulationAgencies}
          indikatorConfig={indikatorConfig}
        />
      </div>
    </main>
  );
}
