"use client";

import { useMemo, useState } from "react";
import type { AgencySummary } from "@/lib/types";

interface PermohonanFormProps {
  agencies: AgencySummary[];
}

export function PermohonanForm({ agencies }: PermohonanFormProps) {
  const [namaPemohon, setNamaPemohon] = useState("");
  const [instansiId, setInstansiId] = useState(agencies[0]?.id ?? "");
  const [namaPaket, setNamaPaket] = useState("");
  const [alasan, setAlasan] = useState(
    "Pemantauan partisipatif atas keterbukaan informasi pengadaan barang dan jasa pemerintah."
  );
  const [copied, setCopied] = useState(false);

  const selectedAgency = useMemo(
    () => agencies.find((agency) => agency.id === instansiId),
    [agencies, instansiId]
  );

  const drafTeks = useMemo(() => {
    const pemohon = namaPemohon.trim() || "[Nama Lengkap Pemohon]";
    const tujuan = selectedAgency?.nama ?? "[Nama Instansi Tujuan]";
    const paket =
      namaPaket.trim() || "[Nama Paket / Nomor Tender yang Ingin Ditanyakan]";

    return [
      `Perihal: Permohonan Informasi Publik Terkait Pengadaan Barang/Jasa`,
      ``,
      `Kepada Yth.`,
      `Pejabat Pengelola Informasi dan Dokumentasi (PPID)`,
      `${tujuan}`,
      `Di tempat`,
      ``,
      `Dengan hormat,`,
      ``,
      `Mengacu pada Undang-Undang Nomor 14 Tahun 2008 tentang Keterbukaan Informasi Publik, saya yang bertanda tangan di bawah ini:`,
      `Nama: ${pemohon}`,
      ``,
      `Bermaksud mengajukan permohonan informasi publik berupa salinan dokumen ringkasan perencanaan, jadwal, metode pemilihan, serta hasil evaluasi pengadaan untuk paket:`,
      `${paket}`,
      ``,
      `Tujuan penggunaan informasi:`,
      `${alasan.trim() || "-"}`,
      ``,
      `Demikian permohonan ini disampaikan sebagai bentuk partisipasi warga. Atas perhatian dan kerja sama Bapak/Ibu, saya ucapkan terima kasih.`,
      ``,
      `Hormat saya,`,
      `${pemohon}`,
      ``,
      `---`,
      `Catatan: Draf ini disusun di browser Anda tanpa menyimpan data pribadi dan bukan merupakan nasihat hukum.`,
    ].join("\n");
  }, [alasan, namaPaket, namaPemohon, selectedAgency]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(drafTeks);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([drafTeks], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `draf-ppid-${instansiId || "instansi"}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-[28px] bg-mint-frost p-6 text-obsidian-shell shadow-[var(--shadow-md)] sm:rounded-[60px] sm:p-12">
      <div className="grid gap-8 lg:grid-cols-2">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="space-y-5 rounded-[20px] border border-fog-border bg-pure-white p-6"
        >
          <div className="space-y-1">
            <h2 className="text-[20px] font-medium text-obsidian-shell">
              Isian Draf Permohonan
            </h2>
            <p className="text-[13px] text-graphite-fill">
              Diproses 100% di browser. Data yang kamu ketik tidak dikirim ke
              server mana pun.
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="nama-pemohon"
              className="block text-[13px] font-medium text-obsidian-shell"
            >
              Nama pemohon
            </label>
            <input
              id="nama-pemohon"
              type="text"
              value={namaPemohon}
              onChange={(e) => setNamaPemohon(e.target.value)}
              placeholder="Contoh: Rina Wijaya"
              className="w-full rounded-[10px] border border-stone-border bg-pure-white px-4 py-2.5 text-[14px] text-obsidian-shell focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="instansi-tujuan"
              className="block text-[13px] font-medium text-obsidian-shell"
            >
              Instansi tujuan
            </label>
            <select
              id="instansi-tujuan"
              value={instansiId}
              onChange={(e) => setInstansiId(e.target.value)}
              className="w-full rounded-[10px] border border-stone-border bg-pure-white px-4 py-2.5 text-[14px] text-obsidian-shell focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell"
            >
              {agencies.map((agency) => (
                <option key={agency.id} value={agency.id}>
                  {agency.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="nama-paket"
              className="block text-[13px] font-medium text-obsidian-shell"
            >
              Nama paket / tahun pengadaan
            </label>
            <input
              id="nama-paket"
              type="text"
              value={namaPaket}
              onChange={(e) => setNamaPaket(e.target.value)}
              placeholder="Contoh: Peningkatan Jalan Ruas Utara (2024)"
              className="w-full rounded-[10px] border border-stone-border bg-pure-white px-4 py-2.5 text-[14px] text-obsidian-shell focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="alasan-permohonan"
              className="block text-[13px] font-medium text-obsidian-shell"
            >
              Tujuan penggunaan informasi
            </label>
            <textarea
              id="alasan-permohonan"
              rows={3}
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              className="w-full rounded-[10px] border border-stone-border bg-pure-white px-4 py-2.5 text-[14px] text-obsidian-shell focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell"
            />
          </div>

          <div className="rounded-[10px] bg-mint-frost p-3.5 text-[12px] text-graphite-fill">
            <span className="font-medium text-obsidian-shell">Catatan:</span>{" "}
            Alat ini hanya membantu menyusun draf surat berdasarkan UU No. 14
            Tahun 2008 dan{" "}
            <span className="font-medium text-obsidian-shell">
              bukan nasihat hukum
            </span>
            .
          </div>
        </form>

        <div className="flex flex-col justify-between gap-5 rounded-[20px] border border-graphite-fill bg-deep-abyss p-6 text-pure-white">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[18px] font-medium text-pure-white">
                Pratinjau Draf Surat
              </h2>
              <span className="rounded-[56px] border border-stone-border px-3 py-1 text-[11px] text-fog-border">
                UU 14/2008
              </span>
            </div>

            <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-[10px] border border-graphite-fill bg-charcoal p-4 font-sans text-[13px] leading-[1.6] text-fog-border">
              {drafTeks}
            </pre>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex cursor-pointer items-center justify-center rounded-[56px] bg-neon-pulse px-6 py-3 text-[14px] font-medium text-obsidian-shell transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
            >
              {copied ? "Draf Tersalin" : "Salin Draf"}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex cursor-pointer items-center justify-center rounded-[56px] border-[1.5px] border-pure-white px-6 py-3 text-[14px] font-medium text-pure-white transition-colors hover:bg-obsidian-shell focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
            >
              Unduh .txt
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
