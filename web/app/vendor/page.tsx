import type { Metadata } from "next";
import Link from "next/link";
import {
  VendorIndexClient,
  type VendorRowTuple,
} from "@/components/VendorIndexClient";
import { getMeta, getVendorSummaries } from "@/lib/data";
import { formatRentangTahun, isSampleDataset } from "@/lib/format";

export const metadata: Metadata = {
  title: "Daftar Penyedia (Deskriptif)",
  description:
    "Indeks seluruh penyedia barang dan jasa secara deskriptif tanpa skor, lengkap dengan pencarian dan pengurutan menurut nilai kontrak, nama, atau jumlah instansi.",
};

export default function VendorIndexPage() {
  const meta = getMeta();
  const vendors: VendorRowTuple[] = getVendorSummaries().map((v) => [
    v.id,
    v.nama,
    v.n_instansi,
    v.n_kontrak,
    v.total_nilai,
    v.rasio_rata_rata,
    v.in_graph ? 1 : 0,
  ]);
  const isSample = isSampleDataset(meta.versi_data, meta.sumber);
  const rentangTahun = formatRentangTahun(meta.tahun);

  return (
    <main className="mx-auto max-w-[1200px] space-y-5 px-4 pb-14 pt-4 sm:space-y-6 sm:px-6 sm:pt-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper">
            INDEKS PENYEDIA · TANPA SKOR{isSample ? " · DATA CONTOH" : ""}
          </p>
          <h1 className="font-display text-[30px] font-extrabold leading-[1.08] tracking-[-0.03em] text-pure-white sm:text-[38px]">
            Daftar Penyedia Pengadaan
          </h1>
          <p className="text-[14.5px] font-medium leading-[1.52] text-fog-border">
            Seluruh {vendors.length.toLocaleString("id-ID")} penyedia pada arsip{" "}
            {rentangTahun ?? "snapshot aktif"} ditampilkan murni secara
            deskriptif tanpa skor maupun label negatif, sehingga penyedia di
            luar batas 400 node peta graf tetap dapat ditelusuri. Bekerja di
            banyak pemda adalah hal yang wajar untuk penyedia berskala regional
            atau spesialis; baca{" "}
            <Link
              href="/metodologi"
              className="font-bold text-pure-white underline decoration-graphite-fill underline-offset-4 hover:decoration-pure-white"
            >
              halaman Metodologi
            </Link>
            .
          </p>
        </div>

        <Link
          href="/graf"
          className="inline-flex min-h-[44px] w-fit items-center justify-center whitespace-nowrap rounded-[56px] bg-deep-abyss px-5 py-2.5 text-[13.5px] font-bold text-pure-white transition-colors hover:bg-graphite-fill"
        >
          Buka Peta Graf
        </Link>
      </section>

      <VendorIndexClient vendors={vendors} isSample={isSample} />
    </main>
  );
}
