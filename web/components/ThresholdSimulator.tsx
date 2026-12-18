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
        (a, b) => (b.skor ?? -1) - (a.skor ?? -1) || a.nama.localeCompare(b.nama, "id")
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
      className="scroll-mt-24 rounded-[28px] bg-mint-frost p-5 text-obsidian-shell shadow-[var(--shadow-md)] sm:p-7 lg:rounded-[60px] lg:p-9"
    >
      <div className="flex flex-col gap-3 border-b border-fog-border pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
            UNTUK PENELITI · UJI KEPEKAAN AMBANG HEURISTIK
          </p>
          <h2
            id="simulasi-peneliti-judul"
            className="font-display text-[22px] font-extrabold leading-[1.14] tracking-[-0.03em] text-obsidian-shell sm:text-[28px]"
          >
            Simulasi Ambang <span className="font-mono">lo / hi</span>
          </h2>
          <p className="text-[13.5px] font-medium leading-[1.55] text-graphite-fill">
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
            className={`min-h-[44px] rounded-[56px] px-4 py-2 text-[12.5px] font-bold transition-colors ${
              isDefault
                ? "bg-neon-pulse text-obsidian-shell"
                : "bg-pure-white text-obsidian-shell hover:bg-obsidian-shell hover:text-pure-white"
            }`}
          >
            Ambang Baku
          </button>
          <button
            type="button"
            onClick={() => applyPreset(0.15, 0.5, 0.15, 0.5)}
            aria-pressed={isStrictPreset}
            className={`min-h-[44px] rounded-[56px] px-4 py-2 text-[12.5px] font-bold transition-colors ${
              isStrictPreset
                ? "bg-neon-pulse text-obsidian-shell"
                : "bg-pure-white text-obsidian-shell hover:bg-obsidian-shell hover:text-pure-white"
            }`}
          >
            Ketat (15%–50%)
          </button>
          <button
            type="button"
            onClick={() => applyPreset(0.35, 0.75, 0.3, 0.75)}
            aria-pressed={isLoosePreset}
            className={`min-h-[44px] rounded-[56px] px-4 py-2 text-[12.5px] font-bold transition-colors ${
              isLoosePreset
                ? "bg-neon-pulse text-obsidian-shell"
                : "bg-pure-white text-obsidian-shell hover:bg-obsidian-shell hover:text-pure-white"
            }`}
          >
            Longgar (35%/30%–75%)
          </button>
        </div>
      </div>

      <div
        role="note"
        className="mt-4 rounded-[14px] bg-pure-white px-4 py-3 text-[13px] font-medium leading-[1.52] text-graphite-fill"
      >
        <span className="font-bold text-obsidian-shell">
          Catatan untuk pembaca umum:
        </span>{" "}
        Simulasi ini berjalan lokal di browser khusus untuk keperluan uji
        sensitivitas metodologi. Angka resmi pada halaman Peringkat, Peta Graf,
        dan Detail Instansi tetap mengikuti konfigurasi{" "}
        <span className="font-mono font-semibold text-obsidian-shell">
          indikator.yaml
        </span>{" "}
        (tahun fokus {tahunFokus}).
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="space-y-4 rounded-[20px] bg-pure-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                INDIKATOR I1 · BOBOT{" "}
                {indikatorConfig.konsentrasi.bobot.toFixed(2).replace(".", ",")}
              </p>
              <h3 className="font-display text-[17px] font-extrabold text-obsidian-shell">
                Konsentrasi Pemenang
              </h3>
            </div>
            <span className="rounded-[56px] bg-mint-frost px-3 py-1 font-mono text-[12px] font-semibold text-obsidian-shell">
              {formatPct(i1Lo)} – {formatPct(i1Hi)}
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-[12.5px] font-bold text-obsidian-shell">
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
                className="mt-1.5 h-8 w-full cursor-pointer accent-obsidian-shell"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[12.5px] font-bold text-obsidian-shell">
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
                className="mt-1.5 h-8 w-full cursor-pointer accent-obsidian-shell"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-[20px] bg-pure-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                INDIKATOR I2 · BOBOT{" "}
                {indikatorConfig.rasio_hps.bobot.toFixed(2).replace(".", ",")}
              </p>
              <h3 className="font-display text-[17px] font-extrabold text-obsidian-shell">
                Kontrak Mendekati HPS
              </h3>
            </div>
            <span className="rounded-[56px] bg-mint-frost px-3 py-1 font-mono text-[12px] font-semibold text-obsidian-shell">
              {formatPct(i2Lo)} – {formatPct(i2Hi)}
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-[12.5px] font-bold text-obsidian-shell">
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
                className="mt-1.5 h-8 w-full cursor-pointer accent-obsidian-shell"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[12.5px] font-bold text-obsidian-shell">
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
                className="mt-1.5 h-8 w-full cursor-pointer accent-obsidian-shell"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[16px] bg-pure-white p-4">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
            TINGGI (≥ 67)
          </p>
          <p className="mt-1 font-display text-[22px] font-extrabold tabular-nums text-obsidian-shell">
            {summary.sim.tinggi} pemda
          </p>
          <p className="mt-0.5 text-[12px] font-semibold text-graphite-fill">
            Baku: {summary.base.tinggi}
          </p>
        </div>
        <div className="rounded-[16px] bg-pure-white p-4">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
            SEDANG (34–66)
          </p>
          <p className="mt-1 font-display text-[22px] font-extrabold tabular-nums text-obsidian-shell">
            {summary.sim.sedang} pemda
          </p>
          <p className="mt-0.5 text-[12px] font-semibold text-graphite-fill">
            Baku: {summary.base.sedang}
          </p>
        </div>
        <div className="rounded-[16px] bg-pure-white p-4">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
            RENDAH (&lt; 34)
          </p>
          <p className="mt-1 font-display text-[22px] font-extrabold tabular-nums text-obsidian-shell">
            {summary.sim.rendah} pemda
          </p>
          <p className="mt-0.5 text-[12px] font-semibold text-graphite-fill">
            Baku: {summary.base.rendah}
          </p>
        </div>
        <div className="rounded-[16px] bg-deep-abyss p-4 text-pure-white">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-fog-border">
            BERGESER KATEGORI
          </p>
          <p className="mt-1 font-display text-[22px] font-extrabold tabular-nums text-neon-pulse">
            {summary.changedCount} / {agencies.length}
          </p>
          <p className="mt-0.5 text-[12px] font-semibold text-fog-border">
            {summary.sim.kurang} pemda sampel kurang
          </p>
        </div>
      </div>

      {focusedRow && (
        <div className="mt-5 rounded-[20px] bg-deep-abyss p-5 text-pure-white">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <label
                htmlFor="sim-fokus-instansi"
                className="block text-[12px] font-bold uppercase tracking-[0.06em] text-mint-whisper"
              >
                SOROTAN SATU INSTANSI
              </label>
              <select
                id="sim-fokus-instansi"
                value={focusedRow.agency.id}
                onChange={(e) => setFocusAgencyId(e.target.value)}
                className="min-h-[44px] w-full max-w-full rounded-[56px] bg-charcoal px-4 py-2 text-[14px] font-bold text-pure-white sm:w-80"
              >
                {sortedAgencies.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.nama} ({ag.skor !== null ? `Skor ${ag.skor}` : "Sampel kurang"})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-[12px] bg-charcoal px-3.5 py-2.5">
                <p className="text-[12px] font-bold uppercase text-fog-border">
                  I1 (s1 simulasi)
                </p>
                <p className="mt-0.5 font-mono text-[13.5px] font-semibold text-pure-white">
                  {focusedRow.i1Nilai !== null
                    ? `${formatPct(focusedRow.i1Nilai)} (${focusedRow.s1?.toFixed(2) ?? "-"})`
                    : "Sampel kurang"}
                </p>
              </div>
              <div className="rounded-[12px] bg-charcoal px-3.5 py-2.5">
                <p className="text-[12px] font-bold uppercase text-fog-border">
                  I2 (s2 simulasi)
                </p>
                <p className="mt-0.5 font-mono text-[13.5px] font-semibold text-pure-white">
                  {focusedRow.i2Nilai !== null
                    ? `${formatPct(focusedRow.i2Nilai)} (${focusedRow.s2?.toFixed(2) ?? "-"})`
                    : "Sampel kurang"}
                </p>
              </div>
              <div className="rounded-[12px] bg-charcoal px-3.5 py-2.5">
                <p className="text-[12px] font-bold uppercase text-fog-border">
                  Resmi (Baku)
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-display text-[15px] font-extrabold tabular-nums text-pure-white">
                    {focusedRow.agency.skor ?? "-"}
                  </span>
                  <BadgeLevel tingkat={focusedRow.agency.tingkat} />
                </div>
              </div>
              <div className="rounded-[12px] bg-charcoal px-3.5 py-2.5">
                <p className="text-[12px] font-bold uppercase text-mint-whisper">
                  Hasil Simulasi
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-display text-[15px] font-extrabold tabular-nums text-neon-pulse">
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
          <p className="text-[13px] font-bold text-obsidian-shell">
            Perbandingan {agencies.length} pemda ({displayedRows.length}{" "}
            ditampilkan)
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={!onlyChanged}
              onClick={() => setOnlyChanged(false)}
              className={`min-h-[44px] rounded-[56px] px-4 py-1.5 text-[12.5px] font-bold transition-colors ${
                !onlyChanged
                  ? "bg-obsidian-shell text-pure-white"
                  : "bg-pure-white text-graphite-fill hover:text-obsidian-shell"
              }`}
            >
              Semua ({simulatedRows.length})
            </button>
            <button
              type="button"
              aria-pressed={onlyChanged}
              onClick={() => setOnlyChanged(true)}
              className={`min-h-[44px] rounded-[56px] px-4 py-1.5 text-[12.5px] font-bold transition-colors ${
                onlyChanged
                  ? "bg-obsidian-shell text-pure-white"
                  : "bg-pure-white text-graphite-fill hover:text-obsidian-shell"
              }`}
            >
              Berubah Tingkat ({summary.changedCount})
            </button>
          </div>
        </div>

        {displayedRows.length === 0 ? (
          <div className="rounded-[18px] bg-pure-white p-6 text-center text-[13.5px] font-semibold text-graphite-fill">
            Belum ada pemda yang berpindah kategori pada kombinasi ambang ini.
            Geser slider atau pilih preset{" "}
            <span className="font-bold text-obsidian-shell">Ketat</span> untuk
            melihat perubahan kategori.
          </div>
        ) : (
          <>
            <div className="scroll-rail grid max-h-[380px] gap-2.5 overflow-y-auto pr-1 md:hidden">
              {displayedRows.map((row) => (
                <div
                  key={row.agency.id}
                  className="rounded-[16px] bg-pure-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/instansi/${row.agency.id}`}
                      className="font-display text-[14.5px] font-extrabold text-obsidian-shell hover:underline"
                    >
                      {row.agency.nama}
                    </Link>
                    {row.levelChanged && (
                      <span className="shrink-0 rounded-[56px] bg-mint-frost px-2.5 py-0.5 text-[12px] font-bold text-obsidian-shell">
                        Berubah
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-[12px] font-semibold text-graphite-fill">
                    I1: {row.i1Nilai !== null ? formatPct(row.i1Nilai) : "—"} ·
                    I2: {row.i2Nilai !== null ? formatPct(row.i2Nilai) : "—"}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-graphite-fill">
                        Baku ({row.agency.skor ?? "—"}):
                      </span>
                      <BadgeLevel tingkat={row.agency.tingkat} />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-obsidian-shell">
                        Sim ({row.simSkor ?? "—"}):
                      </span>
                      <BadgeLevel tingkat={row.simTingkat} />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="scroll-rail hidden max-h-[380px] overflow-auto rounded-[18px] bg-pure-white md:block">
              <table className="w-full border-collapse text-left text-[13px]">
                <caption className="sr-only">
                  Simulasi perbandingan skor dan tingkat perhatian instansi
                </caption>
                <thead className="sticky top-0 z-10 bg-mint-frost text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                  <tr className="border-b border-fog-border">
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
                <tbody className="divide-y divide-fog-border">
                  {displayedRows.map((row) => (
                    <tr
                      key={row.agency.id}
                      className={
                        row.levelChanged ? "bg-mint-frost/50" : undefined
                      }
                    >
                      <td className="px-4 py-2.5 font-bold text-obsidian-shell">
                        <Link
                          href={`/instansi/${row.agency.id}`}
                          className="hover:underline"
                        >
                          {row.agency.nama}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 font-mono font-semibold tabular-nums text-graphite-fill">
                        {row.i1Nilai !== null ? formatPct(row.i1Nilai) : "—"}
                      </td>
                      <td className="px-3 py-2.5 font-mono font-semibold tabular-nums text-graphite-fill">
                        {row.i2Nilai !== null ? formatPct(row.i2Nilai) : "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="inline-flex items-center gap-2">
                          <span className="w-7 font-display font-extrabold tabular-nums text-obsidian-shell">
                            {row.agency.skor ?? "—"}
                          </span>
                          <BadgeLevel tingkat={row.agency.tingkat} />
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="inline-flex items-center gap-2">
                          <span className="w-7 font-display font-extrabold tabular-nums text-obsidian-shell">
                            {row.simSkor ?? "—"}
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
