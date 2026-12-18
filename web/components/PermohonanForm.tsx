"use client";

import { useSearchParams } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { copyTextToClipboard } from "@/lib/clipboard";
import {
  formatIndikatorQuestions,
  type IndikatorPromptOption,
} from "@/lib/indikatorMeta";
import type { AgencySummary } from "@/lib/types";

interface PermohonanFormProps {
  agencies: AgencySummary[];
  indikatorOptions: IndikatorPromptOption[];
  tahunFokus?: number;
}

const CARA_MEMPEROLEH_OPTIONS = [
  {
    value: "Mendapatkan salinan elektronik (email / PDF)",
    label: "Salinan elektronik (email / PDF)",
  },
  {
    value: "Mendapatkan salinan cetak (fotokopi / diambil langsung)",
    label: "Salinan cetak (fotokopi / diambil)",
  },
  {
    value: "Melihat, membaca, mendengarkan, atau mencatat di tempat",
    label: "Melihat / mencatat di tempat",
  },
] as const;

function subscribeNoop(): () => void {
  return () => {};
}

function getTodayIsoLocal(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTanggalIndonesia(isoDate: string): string {
  if (!isoDate) return "[Tanggal Surat]";
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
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
  tahunFokus = 2023,
}: PermohonanFormProps) {
  const searchParams = useSearchParams();
  const initialInstansiParam = searchParams.get("instansi");
  const initialPaketParam = searchParams.get("paket") ?? "";
  const initialTenderParam = searchParams.get("tender") ?? "";
  const initialIndikatorParam = searchParams.get("indikator") ?? "";

  const resolvedInitialAgencyId = useMemo(() => {
    if (
      initialInstansiParam &&
      agencies.some((agency) => agency.id === initialInstansiParam)
    ) {
      return initialInstansiParam;
    }
    return "";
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

  const defaultTanggal = useSyncExternalStore(
    subscribeNoop,
    getTodayIsoLocal,
    () => ""
  );

  const [namaPemohon, setNamaPemohon] = useState("");
  const [nik, setNik] = useState("");
  const [pekerjaan, setPekerjaan] = useState("");
  const [kontak, setKontak] = useState("");
  const [alamat, setAlamat] = useState("");
  const [tempat, setTempat] = useState("");
  const [tanggalOverride, setTanggalOverride] = useState<string | null>(null);
  const [instansiId, setInstansiId] = useState(resolvedInitialAgencyId);
  const [namaPaket, setNamaPaket] = useState(initialPaketParam);
  const [nomorTender, setNomorTender] = useState(initialTenderParam);
  const [indikatorKey, setIndikatorKey] = useState(initialIndikatorKey);
  const [pertanyaan, setPertanyaan] = useState(initialPertanyaanText);
  const [caraMemperoleh, setCaraMemperoleh] = useState<string>(
    CARA_MEMPEROLEH_OPTIONS[0].value
  );
  const paramKey = `${resolvedInitialAgencyId}::${initialPaketParam}::${initialTenderParam}::${initialIndikatorKey}`;
  const [syncedParamKey, setSyncedParamKey] = useState(paramKey);
  if (paramKey !== syncedParamKey) {
    setSyncedParamKey(paramKey);
    setInstansiId(resolvedInitialAgencyId);
    setNamaPaket(initialPaketParam);
    setNomorTender(initialTenderParam);
    setIndikatorKey(initialIndikatorKey);
    setPertanyaan(initialPertanyaanText);
  }
  const tanggal = tanggalOverride ?? defaultTanggal;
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
    const nikTeks = nik.trim() || "[NIK / Nomor KTP]";
    const pekerjaanTeks = pekerjaan.trim() || "[Pekerjaan]";
    const kontakTeks = kontak.trim() || "[Nomor Telepon / Email]";
    const alamatTeks = alamat.trim() || "[Alamat Lengkap]";
    const tempatTeks = tempat.trim() || "[Kota/Kabupaten]";
    const tanggalTeks = formatTanggalIndonesia(tanggal);
    const tujuan = selectedAgency?.nama ?? "[Nama Instansi Tujuan]";
    const paketTrimmed = namaPaket.trim();
    const tenderTrimmed = nomorTender.trim();
    const pertanyaanTrimmed = pertanyaan.trim();
    const paket =
      paketTrimmed || "[Nama Paket / Tahun Pengadaan yang Ingin Ditanyakan]";
    const fokusLabel = selectedIndikator
      ? ` (fokus indikator ${selectedIndikator.kode}: ${selectedIndikator.judul})`
      : "";

    const bagianIsi: string[] = [];
    if (pertanyaanTrimmed && !paketTrimmed && !tenderTrimmed) {
      bagianIsi.push(
        `Bermaksud mengajukan permohonan informasi publik terkait dokumen perencanaan, metode pemilihan, dan hasil evaluasi pengadaan tahun fokus ${tahunFokus} pada instansi Bapak/Ibu${fokusLabel}. Adapun hal yang ingin kami tanyakan adalah sebagai berikut:`,
        pertanyaanTrimmed
      );
    } else {
      bagianIsi.push(
        `Bermaksud mengajukan permohonan informasi publik berupa salinan dokumen ringkasan perencanaan, jadwal, metode pemilihan, serta hasil evaluasi pengadaan untuk paket:`,
        paket
      );
      if (tenderTrimmed) {
        bagianIsi.push(`Nomor / ID Tender: ${tenderTrimmed}`);
      }
      if (pertanyaanTrimmed) {
        bagianIsi.push(
          ``,
          `Adapun hal yang ingin kami tanyakan${fokusLabel} adalah sebagai berikut:`,
          pertanyaanTrimmed
        );
      }
    }

    return [
      `${tempatTeks}, ${tanggalTeks}`,
      ``,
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
      `NIK / Nomor KTP: ${nikTeks}`,
      `Pekerjaan: ${pekerjaanTeks}`,
      `Alamat: ${alamatTeks}`,
      `Telepon / Email: ${kontakTeks}`,
      ``,
      ...bagianIsi,
      ``,
      `Tujuan penggunaan informasi:`,
      `${alasan.trim() || "-"}`,
      ``,
      `Cara memperoleh informasi:`,
      `${caraMemperoleh}`,
      ``,
      `Demikian permohonan ini disampaikan sebagai bentuk partisipasi warga. Atas perhatian dan kerja sama Bapak/Ibu, saya ucapkan terima kasih.`,
      ``,
      `${tempatTeks}, ${tanggalTeks}`,
      `Hormat saya,`,
      ``,
      `${pemohon}`,
      ``,
      `---`,
      `Catatan: Draf ini disusun di browser Anda tanpa menyimpan data pribadi dan bukan merupakan nasihat hukum.`,
    ].join("\n");
  }, [
    alamat,
    alasan,
    caraMemperoleh,
    kontak,
    namaPaket,
    namaPemohon,
    nik,
    nomorTender,
    pekerjaan,
    pertanyaan,
    selectedAgency,
    selectedIndikator,
    tahunFokus,
    tanggal,
    tempat,
  ]);

  const handleCopy = async () => {
    const result = await copyTextToClipboard(drafTeks);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    if (result.ok) {
      setCopyStatus("copied");
      copyTimerRef.current = setTimeout(() => setCopyStatus("idle"), 2500);
    } else {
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

          <div className="grid gap-3 sm:grid-cols-2">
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
                htmlFor="nik-pemohon"
                className="block text-[13px] font-medium text-pure-black"
              >
                NIK / Nomor KTP
              </label>
              <input
                id="nik-pemohon"
                type="text"
                inputMode="numeric"
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                placeholder="16 digit NIK"
                className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black placeholder:text-slate focus:border-pure-black"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="pekerjaan-pemohon"
                className="block text-[13px] font-medium text-pure-black"
              >
                Pekerjaan
              </label>
              <input
                id="pekerjaan-pemohon"
                type="text"
                value={pekerjaan}
                onChange={(e) => setPekerjaan(e.target.value)}
                placeholder="Mis. Mahasiswa / Jurnalis"
                className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black placeholder:text-slate focus:border-pure-black"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="kontak-pemohon"
                className="block text-[13px] font-medium text-pure-black"
              >
                Telepon / Email
              </label>
              <input
                id="kontak-pemohon"
                type="text"
                value={kontak}
                onChange={(e) => setKontak(e.target.value)}
                placeholder="Nomor HP atau alamat email"
                className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black placeholder:text-slate focus:border-pure-black"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="alamat-pemohon"
              className="block text-[13px] font-medium text-pure-black"
            >
              Alamat
            </label>
            <input
              id="alamat-pemohon"
              type="text"
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              placeholder="Alamat domisili sesuai identitas"
              className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black placeholder:text-slate focus:border-pure-black"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="tempat-surat"
                className="block text-[13px] font-medium text-pure-black"
              >
                Tempat penulisan surat
              </label>
              <input
                id="tempat-surat"
                type="text"
                value={tempat}
                onChange={(e) => setTempat(e.target.value)}
                placeholder="Mis. Semarang"
                className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black placeholder:text-slate focus:border-pure-black"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="tanggal-surat"
                className="block text-[13px] font-medium text-pure-black"
              >
                Tanggal surat
              </label>
              <input
                id="tanggal-surat"
                type="date"
                value={tanggal}
                onChange={(e) => setTanggalOverride(e.target.value)}
                className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black focus:border-pure-black"
              />
            </div>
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
              <option value="">Pilih instansi tujuan…</option>
              {agencies.map((agency) => (
                <option key={agency.id} value={agency.id}>
                  {agency.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="nama-paket"
                className="block text-[13px] font-medium text-pure-black"
              >
                Nama paket / tahun (opsional)
              </label>
              <input
                id="nama-paket"
                type="text"
                value={namaPaket}
                onChange={(e) => setNamaPaket(e.target.value)}
                placeholder="Nama paket / kegiatan"
                className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black placeholder:text-slate focus:border-pure-black"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="nomor-tender"
                className="block text-[13px] font-medium text-pure-black"
              >
                Nomor / ID tender (opsional)
              </label>
              <input
                id="nomor-tender"
                type="text"
                value={nomorTender}
                onChange={(e) => setNomorTender(e.target.value)}
                placeholder="Nomor tender / kode RUP"
                className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black placeholder:text-slate focus:border-pure-black"
              />
            </div>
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
              <option value="">Pertanyaan umum paket</option>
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

          <div className="space-y-1.5">
            <label
              htmlFor="cara-memperoleh"
              className="block text-[13px] font-medium text-pure-black"
            >
              Cara memperoleh informasi
            </label>
            <select
              id="cara-memperoleh"
              value={caraMemperoleh}
              onChange={(e) => setCaraMemperoleh(e.target.value)}
              className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-medium text-pure-black focus:border-pure-black"
            >
              {CARA_MEMPEROLEH_OPTIONS.map((opsi) => (
                <option key={opsi.value} value={opsi.value}>
                  {opsi.label}
                </option>
              ))}
            </select>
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
              className="grid w-full grid-cols-1 gap-1 rounded-[2px] border border-mist bg-white p-1 sm:grid-cols-3"
            >
              {TUJUAN_PRESETS.map((preset) => {
                const isSelected = alasan === preset.text;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setAlasan(preset.text)}
                    className={`min-h-[44px] rounded-[2px] px-2.5 py-1.5 text-center text-[12px] font-medium transition-colors ${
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
              rows={4}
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
              <span className="rounded-[2px] border border-signal-blue/40 bg-glacier-tint px-2.5 py-1 text-[11.5px] font-medium text-pure-black">
                Otomatis diperbarui
              </span>
            </div>

            <pre className="scroll-rail min-h-[440px] flex-1 overflow-auto whitespace-pre-wrap rounded-[2px] border border-graphite bg-[#222222] p-4 font-sans text-[13.5px] font-normal leading-[1.55] text-mist lg:max-h-none">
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
