"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BadgeLevel } from "@/components/BadgeLevel";
import type {
  AgencySimulationItem,
  IndikatorConfigMap,
  TingkatPerhatian,
} from "@/lib/types";

interface ThresholdSimulatorProps {
  agencies: AgencySimulationItem[];
  indikatorConfig: IndikatorConfigMap;
  tahunFokus?: number;
}

const MIN_GAP = 0.05;
const SLIDER_MIN = 0.05;
const SLIDER_MAX = 0.95;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatPct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function getLevelFromScore(skor: number | null): TingkatPerhatian | null {
  if (skor === null) return null;
  if (skor < 34) return "rendah";
  if (skor < 67) return "sedang";
  return "tinggi";
}

function computeNormalized(nilai: number, lo: number, hi: number): number {
  const span = Math.max(hi - lo, MIN_GAP);
  const clamped = Math.min(Math.max((nilai - lo) / span, 0), 1);
  return Math.round(clamped * 10000) / 10000;
}

export function ThresholdSimulator({
  agencies,
  indikatorConfig,
  tahunFokus = 2023,
}: ThresholdSimulatorProps) {
  const defaultI1Lo = round2(indikatorConfig.konsentrasi.lo);
  const defaultI1Hi = round2(indikatorConfig.konsentrasi.hi);
  const defaultI2Lo = round2(indikatorConfig.rasio_hps.lo);
  const defaultI2Hi = round2(indikatorConfig.rasio_hps.hi);

  const [i1Lo, setI1Lo] = useState(defaultI1Lo);
  const [i1Hi, setI1Hi] = useState(defaultI1Hi);
  const [i2Lo, setI2Lo] = useState(defaultI2Lo);
  const [i2Hi, setI2Hi] = useState(defaultI2Hi);
  const [onlyChanged, setOnlyChanged] = useState(false);

  const sortedAgencies = useMemo(
    () =>
      [...agencies].sort(
        (a, b) =>
          (b.skor ?? -1) - (a.skor ?? -1) || a.nama.localeCompare(b.nama, "id")
      ),
    [agencies]
  );

  const [focusAgencyId, setFocusAgencyId] = useState<string>(
    () => sortedAgencies[0]?.id ?? ""
  );

  const isDefault =
    Math.abs(i1Lo - defaultI1Lo) < 0.001 &&
    Math.abs(i1Hi - defaultI1Hi) < 0.001 &&
    Math.abs(i2Lo - defaultI2Lo) < 0.001 &&
    Math.abs(i2Hi - defaultI2Hi) < 0.001;

  const isStrictPreset =
    Math.abs(i1Lo - 0.15) < 0.001 &&
    Math.abs(i1Hi - 0.5) < 0.001 &&
    Math.abs(i2Lo - 0.15) < 0.001 &&
    Math.abs(i2Hi - 0.5) < 0.001;

  const isLoosePreset =
    Math.abs(i1Lo - 0.35) < 0.001 &&
    Math.abs(i1Hi - 0.75) < 0.001 &&
    Math.abs(i2Lo - 0.3) < 0.001 &&
    Math.abs(i2Hi - 0.75) < 0.001;

  const simulatedRows = useMemo(() => {
    const bobotI1 = indikatorConfig.konsentrasi.bobot;
    const bobotI2 = indikatorConfig.rasio_hps.bobot;
    const aktifI1 = indikatorConfig.konsentrasi.aktif;
    const aktifI2 = indikatorConfig.rasio_hps.aktif;

    return sortedAgencies.map((agency) => {
      const k1 = agency.indikator.konsentrasi;
      const k2 = agency.indikator.rasio_hps;

      let total = 0;
      let totalBobot = 0;
      let s1: number | null = null;
      let s2: number | null = null;

      if (aktifI1 && k1.status === "ok" && k1.nilai !== null) {
        s1 = computeNormalized(k1.nilai, i1Lo, i1Hi);
        total += bobotI1 * s1;
        totalBobot += bobotI1;
      }
      if (aktifI2 && k2.status === "ok" && k2.nilai !== null) {
        s2 = computeNormalized(k2.nilai, i2Lo, i2Hi);
        total += bobotI2 * s2;
        totalBobot += bobotI2;
      }

      const simSkor =
        totalBobot === 0 ? null : Math.floor((100 * total) / totalBobot + 0.5);
      const simTingkat = getLevelFromScore(simSkor);
      const levelChanged = simTingkat !== agency.tingkat;

      return {
        agency,
        i1Nilai: k1.nilai,
        i2Nilai: k2.nilai,
        s1,
        s2,
        simSkor,
        simTingkat,
        levelChanged,
      };
    });
  }, [i1Hi, i1Lo, i2Hi, i2Lo, indikatorConfig, sortedAgencies]);

  const summary = useMemo(() => {
    const base = { tinggi: 0, sedang: 0, rendah: 0, kurang: 0 };
    const sim = { tinggi: 0, sedang: 0, rendah: 0, kurang: 0 };
    let changedCount = 0;

    for (const row of simulatedRows) {
      if (row.agency.tingkat === "tinggi") base.tinggi += 1;
      else if (row.agency.tingkat === "sedang") base.sedang += 1;
      else if (row.agency.tingkat === "rendah") base.rendah += 1;
      else base.kurang += 1;

      if (row.simTingkat === "tinggi") sim.tinggi += 1;
      else if (row.simTingkat === "sedang") sim.sedang += 1;
      else if (row.simTingkat === "rendah") sim.rendah += 1;
      else sim.kurang += 1;

      if (row.levelChanged) changedCount += 1;
    }
    return { base, sim, changedCount };
  }, [simulatedRows]);

  const focusedRow =
    simulatedRows.find((row) => row.agency.id === focusAgencyId) ??
    simulatedRows[0] ??
    null;

  const displayedRows = onlyChanged
    ? simulatedRows.filter((row) => row.levelChanged)
    : simulatedRows;

  const applyPreset = (
    nextI1Lo: number,
    nextI1Hi: number,
    nextI2Lo: number,
    nextI2Hi: number
  ) => {
    setI1Lo(nextI1Lo);
    setI1Hi(nextI1Hi);
    setI2Lo(nextI2Lo);
    setI2Hi(nextI2Hi);
  };

  return (
    <section
      id="simulasi-peneliti"
      aria-labelledby="simulasi-peneliti-judul"
      className="scroll-mt-24 rounded-[2px] border border-mist bg-white p-5 text-obsidian sm:p-7"
    >
      <div className="flex flex-col gap-4 border-b border-mist pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
            UNTUK PENELITI / UJI KEPEKAAN AMBANG HEURISTIK
          </p>
          <h2
            id="simulasi-peneliti-judul"
            className="font-display text-[26px] font-normal leading-[1.2] tracking-[-0.015em] text-pure-black sm:text-[32px]"
          >
            Simulasi Ambang{" "}
            <span className="whitespace-nowrap font-mono text-[22px] sm:text-[26px]">
              lo / hi
            </span>
          </h2>
          <p className="text-[14px] font-normal leading-[1.55] text-iron">
            Geser batas bawah (<span className="font-mono font-semibold">lo</span>)
            dan batas atas (<span className="font-mono font-semibold">hi</span>)
            untuk menguji bagaimana sebaran skor dan tingkat perhatian{" "}
            {agencies.length} pemda berubah ketika parameter heuristik digeser.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              applyPreset(defaultI1Lo, defaultI1Hi, defaultI2Lo, defaultI2Hi)
            }
            aria-pressed={isDefault}
            className={`min-h-[44px] rounded-[2px] border px-4 py-2 text-[13px] font-medium transition-colors ${
              isDefault
                ? "border-pure-black bg-pure-black text-white"
                : "border-mist bg-white text-pure-black hover:border-pure-black"
            }`}
          >
            Ambang Baku
          </button>
          <button
            type="button"
            onClick={() => applyPreset(0.15, 0.5, 0.15, 0.5)}
            aria-pressed={isStrictPreset}
            className={`min-h-[44px] rounded-[2px] border px-4 py-2 text-[13px] font-medium transition-colors ${
              isStrictPreset
                ? "border-pure-black bg-pure-black text-white"
                : "border-mist bg-white text-pure-black hover:border-pure-black"
            }`}
          >
            Ketat (15%-50%)
          </button>
          <button
            type="button"
            onClick={() => applyPreset(0.35, 0.75, 0.3, 0.75)}
            aria-pressed={isLoosePreset}
            className={`min-h-[44px] rounded-[2px] border px-4 py-2 text-[13px] font-medium transition-colors ${
              isLoosePreset
                ? "border-pure-black bg-pure-black text-white"
                : "border-mist bg-white text-pure-black hover:border-pure-black"
            }`}
          >
            Longgar (35%/30%-75%)
          </button>
        </div>
      </div>

      <div
        role="note"
        className="mt-4 rounded-[2px] border border-mist border-l-2 border-l-pure-black bg-paper px-4 py-3 text-[13.5px] font-normal leading-[1.52] text-graphite"
      >
        <span className="font-semibold text-pure-black">
          Catatan untuk pembaca umum:
        </span>{" "}
        Simulasi ini berjalan lokal di browser khusus untuk keperluan uji
        sensitivitas metodologi. Angka resmi pada halaman Peringkat, Peta Graf,
        dan Detail Instansi tetap mengikuti konfigurasi{" "}
        <span className="font-mono font-semibold text-pure-black">
          indikator.yaml
        </span>{" "}
        (tahun fokus {tahunFokus}).
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="space-y-4 rounded-[2px] border border-mist bg-paper p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
                INDIKATOR I1 / BOBOT{" "}
                {indikatorConfig.konsentrasi.bobot.toFixed(2).replace(".", ",")}
              </p>
              <h3 className="font-sans text-[17px] font-bold text-pure-black">
                Konsentrasi Pemenang
              </h3>
            </div>
            <span className="rounded-[2px] border border-mist bg-white px-3 py-1 font-mono text-[12px] font-semibold text-pure-black">
              {formatPct(i1Lo)} - {formatPct(i1Hi)}
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-[13px] font-medium text-pure-black">
                <label htmlFor="sim-i1-lo">Batas bawah (lo)</label>
                <span className="font-mono tabular-nums">{formatPct(i1Lo)}</span>
              </div>
              <input
                id="sim-i1-lo"
                type="range"
                min={SLIDER_MIN}
                max={round2(i1Hi - MIN_GAP)}
                step={0.01}
                value={i1Lo}
                onChange={(e) => setI1Lo(round2(Number(e.target.value)))}
                className="mt-1.5 h-8 w-full cursor-pointer accent-pure-black"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[13px] font-medium text-pure-black">
                <label htmlFor="sim-i1-hi">Batas atas (hi)</label>
                <span className="font-mono tabular-nums">{formatPct(i1Hi)}</span>
              </div>
              <input
                id="sim-i1-hi"
                type="range"
                min={round2(i1Lo + MIN_GAP)}
                max={SLIDER_MAX}
                step={0.01}
                value={i1Hi}
                onChange={(e) => setI1Hi(round2(Number(e.target.value)))}
                className="mt-1.5 h-8 w-full cursor-pointer accent-pure-black"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-[2px] border border-mist bg-paper p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
                INDIKATOR I2 / BOBOT{" "}
                {indikatorConfig.rasio_hps.bobot.toFixed(2).replace(".", ",")}
              </p>
              <h3 className="font-sans text-[17px] font-bold text-pure-black">
                Kontrak Mendekati HPS
              </h3>
            </div>
            <span className="rounded-[2px] border border-mist bg-white px-3 py-1 font-mono text-[12px] font-semibold text-pure-black">
              {formatPct(i2Lo)} - {formatPct(i2Hi)}
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-[13px] font-medium text-pure-black">
                <label htmlFor="sim-i2-lo">Batas bawah (lo)</label>
                <span className="font-mono tabular-nums">{formatPct(i2Lo)}</span>
              </div>
              <input
                id="sim-i2-lo"
                type="range"
                min={SLIDER_MIN}
                max={round2(i2Hi - MIN_GAP)}
                step={0.01}
                value={i2Lo}
                onChange={(e) => setI2Lo(round2(Number(e.target.value)))}
                className="mt-1.5 h-8 w-full cursor-pointer accent-pure-black"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[13px] font-medium text-pure-black">
                <label htmlFor="sim-i2-hi">Batas atas (hi)</label>
                <span className="font-mono tabular-nums">{formatPct(i2Hi)}</span>
              </div>
              <input
                id="sim-i2-hi"
                type="range"
                min={round2(i2Lo + MIN_GAP)}
                max={SLIDER_MAX}
                step={0.01}
                value={i2Hi}
                onChange={(e) => setI2Hi(round2(Number(e.target.value)))}
                className="mt-1.5 h-8 w-full cursor-pointer accent-pure-black"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[2px] border border-mist bg-paper p-4">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
            TINGGI (≥ 67)
          </p>
          <p className="mt-1 font-sans text-[22px] font-bold tabular-nums text-pure-black">
            {summary.sim.tinggi} pemda
          </p>
          <p className="mt-0.5 text-[12px] font-medium text-iron">
            Baku: {summary.base.tinggi}
          </p>
        </div>
        <div className="rounded-[2px] border border-mist bg-paper p-4">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
            SEDANG (34–66)
          </p>
          <p className="mt-1 font-sans text-[22px] font-bold tabular-nums text-pure-black">
            {summary.sim.sedang} pemda
          </p>
          <p className="mt-0.5 text-[12px] font-medium text-iron">
            Baku: {summary.base.sedang}
          </p>
        </div>
        <div className="rounded-[2px] border border-mist bg-paper p-4">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
            RENDAH (&lt; 34)
          </p>
          <p className="mt-1 font-sans text-[22px] font-bold tabular-nums text-pure-black">
            {summary.sim.rendah} pemda
          </p>
          <p className="mt-0.5 text-[12px] font-medium text-iron">
            Baku: {summary.base.rendah}
          </p>
        </div>
        <div className="rounded-[2px] border border-graphite bg-obsidian p-4 text-white">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-mist">
            BERGESER KATEGORI
          </p>
          <p className="mt-1 font-sans text-[22px] font-bold tabular-nums text-glacier-tint">
            {summary.changedCount} / {agencies.length}
          </p>
          <p className="mt-0.5 text-[12px] font-normal text-mist">
            {summary.sim.kurang} pemda sampel kurang
          </p>
        </div>
      </div>

      {focusedRow && (
        <div className="mt-5 rounded-[2px] border border-graphite bg-obsidian p-5 text-white">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <label
                htmlFor="sim-fokus-instansi"
                className="block text-[12px] font-medium uppercase tracking-[0.06em] text-glacier-tint"
              >
                SOROTAN SATU INSTANSI
              </label>
              <select
                id="sim-fokus-instansi"
                value={focusedRow.agency.id}
                onChange={(e) => setFocusAgencyId(e.target.value)}
                className="min-h-[44px] w-full max-w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-medium text-pure-black focus:border-glacier-tint sm:w-80"
              >
                {sortedAgencies.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.nama} ({ag.skor !== null ? `Skor ${ag.skor}` : "Sampel kurang"})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-[2px] border border-graphite bg-[#222222] px-3.5 py-2.5">
                <p className="text-[11.5px] font-medium uppercase text-mist">
                  I1 (s1 simulasi)
                </p>
                <p className="mt-0.5 font-mono text-[13.5px] font-semibold text-white">
                  {focusedRow.i1Nilai !== null
                    ? `${formatPct(focusedRow.i1Nilai)} (${focusedRow.s1?.toFixed(2) ?? "-"})`
                    : "Sampel kurang"}
                </p>
              </div>
              <div className="rounded-[2px] border border-graphite bg-[#222222] px-3.5 py-2.5">
                <p className="text-[11.5px] font-medium uppercase text-mist">
                  I2 (s2 simulasi)
                </p>
                <p className="mt-0.5 font-mono text-[13.5px] font-semibold text-white">
                  {focusedRow.i2Nilai !== null
                    ? `${formatPct(focusedRow.i2Nilai)} (${focusedRow.s2?.toFixed(2) ?? "-"})`
                    : "Sampel kurang"}
                </p>
              </div>
              <div className="rounded-[2px] border border-graphite bg-[#222222] px-3.5 py-2.5">
                <p className="text-[11.5px] font-medium uppercase text-mist">
                  Resmi (Baku)
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-sans text-[15px] font-bold tabular-nums text-white">
                    {focusedRow.agency.skor ?? "-"}
                  </span>
                  <BadgeLevel tingkat={focusedRow.agency.tingkat} />
                </div>
              </div>
              <div className="rounded-[2px] border border-graphite bg-[#222222] px-3.5 py-2.5">
                <p className="text-[11.5px] font-medium uppercase text-glacier-tint">
                  Hasil Simulasi
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-sans text-[15px] font-bold tabular-nums text-glacier-tint">
                    {focusedRow.simSkor ?? "-"}
                  </span>
                  <BadgeLevel tingkat={focusedRow.simTingkat} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mt-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13.5px] font-medium text-pure-black">
            Perbandingan {agencies.length} pemda ({displayedRows.length}{" "}
            ditampilkan)
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={!onlyChanged}
              onClick={() => setOnlyChanged(false)}
              className={`min-h-[44px] rounded-[2px] border px-4 py-1.5 text-[13px] font-medium transition-colors ${
                !onlyChanged
                  ? "border-pure-black bg-pure-black text-white"
                  : "border-mist bg-white text-graphite hover:border-pure-black hover:text-pure-black"
              }`}
            >
              Semua ({simulatedRows.length})
            </button>
            <button
              type="button"
              aria-pressed={onlyChanged}
              onClick={() => setOnlyChanged(true)}
              className={`min-h-[44px] rounded-[2px] border px-4 py-1.5 text-[13px] font-medium transition-colors ${
                onlyChanged
                  ? "border-pure-black bg-pure-black text-white"
                  : "border-mist bg-white text-graphite hover:border-pure-black hover:text-pure-black"
              }`}
            >
              Berubah Tingkat ({summary.changedCount})
            </button>
          </div>
        </div>

        {displayedRows.length === 0 ? (
          <div className="rounded-[2px] border border-mist bg-paper p-6 text-center text-[13.5px] font-normal text-iron">
            Belum ada pemda yang berpindah kategori pada kombinasi ambang ini.
            Geser slider atau pilih preset{" "}
            <span className="font-semibold text-pure-black">Ketat</span> untuk
            melihat perubahan kategori.
          </div>
        ) : (
          <>
            <div className="scroll-rail grid max-h-[380px] gap-2.5 overflow-y-auto pr-1 md:hidden">
              {displayedRows.map((row) => (
                <div
                  key={row.agency.id}
                  className="rounded-[2px] border border-mist bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/instansi/${row.agency.id}`}
                      className="font-sans text-[14.5px] font-bold text-pure-black hover:underline"
                    >
                      {row.agency.nama}
                    </Link>
                    {row.levelChanged && (
                      <span className="shrink-0 rounded-[2px] border border-signal-blue/45 bg-glacier-tint px-2 py-0.5 text-[11.5px] font-medium text-obsidian">
                        Berubah
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-[12px] font-semibold text-iron">
                    I1: {row.i1Nilai !== null ? formatPct(row.i1Nilai) : "-"} |{" "}
                    I2: {row.i2Nilai !== null ? formatPct(row.i2Nilai) : "-"}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-iron">
                        Baku ({row.agency.skor ?? "-"}):
                      </span>
                      <BadgeLevel tingkat={row.agency.tingkat} />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-pure-black">
                        Sim ({row.simSkor ?? "-"}):
                      </span>
                      <BadgeLevel tingkat={row.simTingkat} />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="scroll-rail hidden max-h-[380px] overflow-auto rounded-[2px] border border-mist bg-white md:block">
              <table className="w-full border-collapse text-left text-[13px]">
                <caption className="sr-only">
                  Simulasi perbandingan skor dan tingkat perhatian instansi
                </caption>
                <thead className="sticky top-0 z-10 border-b border-mist bg-paper text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
                  <tr>
                    <th scope="col" className="px-4 py-2.5">
                      Instansi
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      I1
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      I2
                    </th>
                    <th scope="col" className="px-4 py-2.5">
                      Baku
                    </th>
                    <th scope="col" className="px-4 py-2.5">
                      Simulasi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-mist">
                  {displayedRows.map((row) => (
                    <tr
                      key={row.agency.id}
                      className={
                        row.levelChanged ? "bg-glacier-tint/35" : undefined
                      }
                    >
                      <td className="px-4 py-2.5 font-semibold text-pure-black">
                        <Link
                          href={`/instansi/${row.agency.id}`}
                          className="hover:underline"
                        >
                          {row.agency.nama}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 font-mono font-semibold tabular-nums text-graphite">
                        {row.i1Nilai !== null ? formatPct(row.i1Nilai) : "-"}
                      </td>
                      <td className="px-3 py-2.5 font-mono font-semibold tabular-nums text-graphite">
                        {row.i2Nilai !== null ? formatPct(row.i2Nilai) : "-"}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="inline-flex items-center gap-2">
                          <span className="w-7 font-sans font-bold tabular-nums text-pure-black">
                            {row.agency.skor ?? "-"}
                          </span>
                          <BadgeLevel tingkat={row.agency.tingkat} />
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="inline-flex items-center gap-2">
                          <span className="w-7 font-sans font-bold tabular-nums text-pure-black">
                            {row.simSkor ?? "-"}
                          </span>
                          <BadgeLevel tingkat={row.simTingkat} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
