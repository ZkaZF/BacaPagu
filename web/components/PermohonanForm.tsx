"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  formatIndikatorQuestions,
  type IndikatorPromptOption,
} from "@/lib/indikatorMeta";
import type { AgencySummary } from "@/lib/types";

interface PermohonanFormProps {
  agencies: AgencySummary[];
  indikatorOptions: IndikatorPromptOption[];
}

const TUJUAN_PRESETS = [
  {
    id: "warga",
    label: "Pemantauan Warga",
    text: "Pemantauan partisipatif atas keterbukaan informasi pengadaan barang dan jasa pemerintah.",
  },
  {
    id: "jurnalis",
    label: "Liputan Jurnalistik",
    text: "Bahan verifikasi dan konfirmasi data untuk pemberitaan publik yang berimbang.",
  },
  {
    id: "riset",
    label: "Riset Akademik",
    text: "Kajian akademik dan penelitian mahasiswa mengenai tata kelola pengadaan terbuka.",
  },
] as const;

export function PermohonanForm({
  agencies,
  indikatorOptions,
}: PermohonanFormProps) {
  const searchParams = useSearchParams();
  const initialInstansiParam = searchParams.get("instansi");
  const initialPaketParam = searchParams.get("paket") ?? "";
  const initialIndikatorParam = searchParams.get("indikator") ?? "";

  const resolvedInitialAgencyId = useMemo(() => {
    if (
      initialInstansiParam &&
      agencies.some((agency) => agency.id === initialInstansiParam)
    ) {
      return initialInstansiParam;
    }
    return agencies[0]?.id ?? "";
  }, [agencies, initialInstansiParam]);

  const resolvedInitialIndikator = useMemo(
    () =>
      indikatorOptions.find((option) => option.key === initialIndikatorParam) ??
      null,
    [indikatorOptions, initialIndikatorParam]
  );

  const initialIndikatorKey = resolvedInitialIndikator?.key ?? "";
  const initialPertanyaanText = resolvedInitialIndikator
    ? formatIndikatorQuestions(resolvedInitialIndikator.pertanyaan)
    : "";

  const [namaPemohon, setNamaPemohon] = useState("");
  const [instansiId, setInstansiId] = useState(resolvedInitialAgencyId);
  const [namaPaket, setNamaPaket] = useState(initialPaketParam);
  const [indikatorKey, setIndikatorKey] = useState(initialIndikatorKey);
  const [pertanyaan, setPertanyaan] = useState(initialPertanyaanText);
  const paramKey = `${resolvedInitialAgencyId}::${initialPaketParam}::${initialIndikatorKey}`;
  const [syncedParamKey, setSyncedParamKey] = useState(paramKey);
  if (paramKey !== syncedParamKey) {
    setSyncedParamKey(paramKey);
    setInstansiId(resolvedInitialAgencyId);
    setNamaPaket(initialPaketParam);
    setIndikatorKey(initialIndikatorKey);
    setPertanyaan(initialPertanyaanText);
  }
  const [alasan, setAlasan] = useState<string>(TUJUAN_PRESETS[0].text);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">(
    "idle"
  );
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const selectedAgency = useMemo(
    () => agencies.find((agency) => agency.id === instansiId),
    [agencies, instansiId]
  );

  const selectedIndikator = useMemo(
    () =>
      indikatorOptions.find((option) => option.key === indikatorKey) ?? null,
    [indikatorKey, indikatorOptions]
  );

  const handleIndikatorChange = (nextKey: string) => {
    setIndikatorKey(nextKey);
    const matched = indikatorOptions.find((option) => option.key === nextKey);
    setPertanyaan(
      matched ? formatIndikatorQuestions(matched.pertanyaan) : ""
    );
  };

  const drafTeks = useMemo(() => {
    const pemohon = namaPemohon.trim() || "[Nama Lengkap Pemohon]";
    const tujuan = selectedAgency?.nama ?? "[Nama Instansi Tujuan]";
    const paketTrimmed = namaPaket.trim();
    const pertanyaanTrimmed = pertanyaan.trim();
    const paket =
      paketTrimmed || "[Nama Paket / Nomor Tender yang Ingin Ditanyakan]";
    const fokusLabel = selectedIndikator
      ? ` (fokus indikator ${selectedIndikator.kode}: ${selectedIndikator.judul})`
      : "";

    const bagianIsi: string[] = [];
    if (pertanyaanTrimmed && !paketTrimmed) {
      bagianIsi.push(
        `Bermaksud mengajukan permohonan informasi publik terkait dokumen perencanaan, metode pemilihan, dan hasil evaluasi pengadaan tahun fokus 2023 pada instansi Bapak/Ibu${fokusLabel}. Adapun hal yang ingin kami tanyakan adalah sebagai berikut:`,
        pertanyaanTrimmed
      );
    } else {
      bagianIsi.push(
        `Bermaksud mengajukan permohonan informasi publik berupa salinan dokumen ringkasan perencanaan, jadwal, metode pemilihan, serta hasil evaluasi pengadaan untuk paket:`,
        paket
      );
      if (pertanyaanTrimmed) {
        bagianIsi.push(
          ``,
          `Adapun hal yang ingin kami tanyakan${fokusLabel} adalah sebagai berikut:`,
          pertanyaanTrimmed
        );
      }
    }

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
      ...bagianIsi,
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
  }, [alasan, namaPaket, namaPemohon, pertanyaan, selectedAgency, selectedIndikator]);

  const handleCopy = async () => {
    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(drafTeks);
      setCopyStatus("copied");
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopyStatus("idle"), 2500);
    } catch {
      setCopyStatus("error");
    }
  };

  const handleDownload = () => {
    const blob = new Blob([drafTeks], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `draf-ppid-${instansiId || "instansi"}${indikatorKey ? `-${indikatorKey}` : ""}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-[2px] border border-mist bg-white p-4 text-obsidian sm:p-6">
      <div className="grid gap-5 lg:grid-cols-2 lg:items-stretch lg:gap-6">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="space-y-4 rounded-[2px] border border-mist bg-paper p-5"
        >
          <div className="space-y-1 border-b border-mist pb-3">
            <h2 className="font-display text-[24px] font-normal tracking-[-0.015em] text-pure-black">
              Isian Draf Permohonan
            </h2>
            <p className="text-[13.5px] font-normal text-iron">
              Diproses langsung di browser Anda; tidak ada data yang dikirim ke
              server.
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="nama-pemohon"
              className="block text-[13px] font-medium text-pure-black"
            >
              Nama pemohon
            </label>
            <input
              id="nama-pemohon"
              type="text"
              value={namaPemohon}
              onChange={(e) => setNamaPemohon(e.target.value)}
              placeholder="Nama lengkap Anda"
              className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black placeholder:text-slate focus:border-pure-black"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="instansi-tujuan"
              className="block text-[13px] font-medium text-pure-black"
            >
              Instansi tujuan
            </label>
            <select
              id="instansi-tujuan"
              value={instansiId}
              onChange={(e) => setInstansiId(e.target.value)}
              className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-medium text-pure-black focus:border-pure-black"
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
              className="block text-[13px] font-medium text-pure-black"
            >
              Nama paket / tahun pengadaan (opsional jika menanyakan indikator)
            </label>
            <input
              id="nama-paket"
              type="text"
              value={namaPaket}
              onChange={(e) => setNamaPaket(e.target.value)}
              placeholder="Nama paket atau nomor tender yang ingin ditanyakan"
              className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black placeholder:text-slate focus:border-pure-black"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="indikator-temuan"
              className="block text-[13px] font-medium text-pure-black"
            >
              Fokus indikator temuan (opsional)
            </label>
            <select
              id="indikator-temuan"
              value={indikatorKey}
              onChange={(e) => handleIndikatorChange(e.target.value)}
              className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-medium text-pure-black focus:border-pure-black"
            >
              <option value="">Tidak dipilih (pertanyaan umum paket)</option>
              {indikatorOptions.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.kode} / {option.judul}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pertanyaan-indikator"
              className="block text-[13px] font-medium text-pure-black"
            >
              Pertanyaan yang dimasukkan ke draf (opsional)
            </label>
            {selectedIndikator && (
              <p className="text-[12.5px] font-normal text-iron">
                Otomatis diisi dari kartu indikator {selectedIndikator.kode} (
                {selectedIndikator.judul}). Anda dapat menyunting teks di bawah.
              </p>
            )}
            <textarea
              id="pertanyaan-indikator"
              rows={4}
              value={pertanyaan}
              onChange={(e) => setPertanyaan(e.target.value)}
              placeholder="Tulis pertanyaan spesifik atau pilih fokus indikator di atas agar terisi otomatis"
              className="w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal leading-[1.5] text-pure-black placeholder:text-slate focus:border-pure-black"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="alasan-permohonan"
              className="block text-[13px] font-medium text-pure-black"
            >
              Tujuan penggunaan informasi
            </label>

            <div
              role="group"
              aria-label="Template tujuan penggunaan informasi"
              className="inline-flex flex-wrap items-center gap-0.5 rounded-[2px] border border-mist bg-white p-0.5"
            >
              {TUJUAN_PRESETS.map((preset) => {
                const isSelected = alasan === preset.text;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setAlasan(preset.text)}
                    className={`min-h-[44px] rounded-[2px] px-3 py-1 text-[12px] font-medium transition-colors ${
                      isSelected
                        ? "bg-pure-black text-white"
                        : "bg-transparent text-graphite hover:bg-paper hover:text-pure-black"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <textarea
              id="alasan-permohonan"
              rows={2}
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              className="w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black focus:border-pure-black"
            />
          </div>

          <div className="rounded-[2px] border border-mist bg-white px-3.5 py-2.5 text-[12.5px] font-normal leading-[1.5] text-graphite">
            <span className="font-semibold text-pure-black">Catatan:</span>{" "}
            Alat ini hanya membantu menyusun draf surat berdasarkan UU No. 14
            Tahun 2008 dan{" "}
            <span className="font-semibold text-pure-black">
              bukan nasihat hukum
            </span>
            .
          </div>
        </form>

        <div className="flex h-full flex-col justify-between gap-4 rounded-[2px] border border-graphite bg-obsidian p-5 text-white">
          <div className="flex flex-1 flex-col space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-graphite pb-3">
              <h2 className="font-display text-[22px] font-normal tracking-[-0.015em] text-white">
                Pratinjau Draf Surat
              </h2>
              <span className="rounded-[2px] border border-signal-blue/40 bg-glacier-tint px-2.5 py-1 text-[11px] font-medium text-pure-black">
                Otomatis diperbarui
              </span>
            </div>

            <pre className="scroll-rail max-h-[440px] flex-1 overflow-auto whitespace-pre-wrap rounded-[2px] border border-graphite bg-[#222222] p-4 font-sans text-[13.5px] font-normal leading-[1.55] text-mist">
              {drafTeks}
            </pre>
          </div>

          <div className="space-y-2 border-t border-graphite pt-3">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] bg-white px-5 py-2.5 text-[14px] font-medium text-pure-black transition-colors hover:bg-glacier-tint"
              >
                {copyStatus === "copied" ? "Draf Tersalin" : "Salin Draf"}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] border border-ash bg-transparent px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:border-white"
              >
                Unduh .txt
              </button>
            </div>
            {copyStatus !== "idle" && (
              <p
                role="status"
                aria-live="polite"
                className="text-[12.5px] font-medium text-glacier-tint"
              >
                {copyStatus === "copied"
                  ? "Draf surat berhasil disalin ke papan klip."
                  : "Gagal menyalin otomatis. Silakan blok teks pratinjau atau gunakan tombol Unduh .txt."}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
