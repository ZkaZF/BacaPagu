import Link from "next/link";
import { BadgeLevel } from "@/components/BadgeLevel";
import { getMeta } from "@/lib/data";

const INDIKATOR_ROWS = [
  {
    kode: "I1",
    nama: "Konsentrasi pemenang",
    ukuran:
      "Porsi nilai kontrak terbesar oleh satu penyedia di instansi tersebut",
    nMin: "8",
    ambang: "0,25 – 0,60",
    bobot: "0,35",
    status: "Aktif",
  },
  {
    kode: "I2",
    nama: "Kontrak mendekati HPS",
    ukuran: "Porsi tender dengan nilai_kontrak / HPS ≥ 0,99",
    nMin: "10",
    ambang: "0,20 – 0,60",
    bobot: "0,25",
    status: "Aktif",
  },
  {
    kode: "I3",
    nama: "Peserta tunggal",
    ukuran: "Porsi tender dengan hanya 1 peserta/penawar",
    nMin: "10",
    ambang: "0,10 – 0,40",
    bobot: "0,25",
    status: "Aktif",
  },
  {
    kode: "I4",
    nama: "Menumpuk di bawah ambang",
    ukuran: "Porsi paket non-tender pada rentang [0,9T, T)",
    nMin: "15",
    ambang: "0,15 – 0,50",
    bobot: "0,15",
    status: "Nonaktif (T: null)",
  },
];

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
    arti: "Harga akhir yang disepakati antara instansi dengan pemenang tender.",
  },
  {
    istilah: "PPID",
    arti: "Pejabat Pengelola Informasi dan Dokumentasi yang melayani permintaan informasi publik di tiap instansi.",
  },
];

export default function MetodologiPage() {
  const meta = getMeta();

  return (
    <main className="mx-auto max-w-[1200px] space-y-12 px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <section className="space-y-4">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-mint-whisper">
          METODOLOGI &amp; SUMBER DATA · VERSI {meta.versi_metodologi}
        </p>
        <h1 className="text-[36px] font-bold leading-[1.12] tracking-[-0.02em] text-pure-white sm:text-[48px]">
          Cara Indikator Pola Dihitung dan Dibaca
        </h1>
        <p className="text-justify text-[16px] leading-[1.65] text-fog-border">
          Radar Pola Pengadaan hanya menampilkan pola statistik yang perlu dicek
          dan layak ditanyakan. Ambang perhitungan bersifat heuristik tim, bukan
          standar hukum maupun kesimpulan pelanggaran.
        </p>
      </section>

      <section className="rounded-[28px] bg-mint-frost p-6 text-obsidian-shell shadow-[var(--shadow-md)] sm:rounded-[60px] sm:p-12">
        <div className="space-y-2 border-b border-fog-border pb-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-graphite-fill">
            PARAMETER DARI DATA-PIPELINE/CONFIG/INDIKATOR.YAML
          </p>
          <h2 className="text-[26px] font-bold text-obsidian-shell sm:text-[36px]">
            Tabel Indikator &amp; Ambang
          </h2>
        </div>

        <div className="mt-6 overflow-x-auto rounded-[20px] border border-fog-border bg-pure-white">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-fog-border bg-mint-frost text-[12px] uppercase tracking-[0.05em] text-graphite-fill">
                <th className="px-5 py-3.5 font-medium">Kode</th>
                <th className="px-5 py-3.5 font-medium">Nama</th>
                <th className="px-5 py-3.5 font-medium">Ukuran (x)</th>
                <th className="px-5 py-3.5 font-medium">n min</th>
                <th className="px-5 py-3.5 font-medium">lo – hi</th>
                <th className="px-5 py-3.5 font-medium">Bobot</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-fog-border">
              {INDIKATOR_ROWS.map((row) => (
                <tr key={row.kode}>
                  <td className="px-5 py-3.5 font-medium text-obsidian-shell">
                    {row.kode}
                  </td>
                  <td className="px-5 py-3.5 font-medium text-obsidian-shell">
                    {row.nama}
                  </td>
                  <td className="px-5 py-3.5 text-graphite-fill">
                    {row.ukuran}
                  </td>
                  <td className="px-5 py-3.5 text-obsidian-shell">
                    {row.nMin}
                  </td>
                  <td className="px-5 py-3.5 text-obsidian-shell">
                    {row.ambang}
                  </td>
                  <td className="px-5 py-3.5 text-obsidian-shell">
                    {row.bobot}
                  </td>
                  <td className="px-5 py-3.5 text-graphite-fill">
                    {row.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-[20px] border border-fog-border bg-pure-white p-5">
          <span className="text-[14px] font-medium text-obsidian-shell">
            Tingkat perhatian instansi:
          </span>
          <BadgeLevel tingkat="rendah" />
          <span className="text-[13px] text-graphite-fill">(&lt; 34)</span>
          <BadgeLevel tingkat="sedang" />
          <span className="text-[13px] text-graphite-fill">(34–66)</span>
          <BadgeLevel tingkat="tinggi" />
          <span className="text-[13px] text-graphite-fill">(≥ 67)</span>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-[20px] border border-graphite-fill bg-deep-abyss p-6">
          <h2 className="text-[20px] font-medium text-pure-white">
            Glosarium Istilah Pengadaan
          </h2>
          <dl className="mt-4 space-y-3 text-[14px]">
            {GLOSARIUM.map((item) => (
              <div
                key={item.istilah}
                className="rounded-[10px] border border-graphite-fill bg-charcoal p-3.5"
              >
                <dt className="font-medium text-mint-whisper">
                  {item.istilah}
                </dt>
                <dd className="mt-1 text-fog-border">{item.arti}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-col justify-between gap-6 rounded-[20px] border border-graphite-fill bg-deep-abyss p-6">
          <div className="space-y-4">
            <h2 className="text-[20px] font-medium text-pure-white">
              Sumber Data, Lisensi &amp; Koreksi
            </h2>
            <p className="text-[14px] leading-[1.6] text-fog-border">
              Sumber data rilis berasal dari Opentender.net (dikelola ICW,
              bersumber dari LKPP) dalam format OCDS dengan lisensi{" "}
              <span className="font-medium text-pure-white">
                Open Database License (ODbL)
              </span>
              . Snapshot saat ini: {meta.sumber}.
            </p>
            <p className="text-[14px] leading-[1.6] text-fog-border">
              Bila terdapat ketidakcocokan angka dengan dokumen resmi instansi,
              silakan hubungi tim pengelola untuk verifikasi dan koreksi data.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/permohonan"
              className="inline-flex items-center rounded-[56px] bg-neon-pulse px-6 py-3 text-[14px] font-medium text-obsidian-shell transition-opacity hover:opacity-90"
            >
              Buat Draf Permohonan Informasi
            </Link>
            <Link
              href="/instansi"
              className="inline-flex items-center rounded-[56px] border-[1.5px] border-pure-white px-6 py-3 text-[14px] font-medium text-pure-white transition-colors hover:bg-obsidian-shell"
            >
              Lihat Peringkat
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
