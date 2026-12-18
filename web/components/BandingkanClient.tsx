"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useMemo } from "react";
import { BadgeLevel } from "@/components/BadgeLevel";
import { EntityEmblem } from "@/components/EntityEmblem";
import {
  COMPARE_MAX,
  COMPARE_MIN,
  COMPARE_PARAMS,
  type CompareAgency,
} from "@/lib/compare";
import { formatRupiahPenuh, formatRupiahRingkas } from "@/lib/format";
import {
  getScorePctBarClass,
  getTingkatAlasanAwam,
  getTingkatBarClass,
} from "@/lib/tingkatCopy";
import type { IndikatorMap } from "@/lib/types";

export interface IndikatorInfo {
  key: keyof IndikatorMap;
  kode: string;
  judul: string;
  aktif: boolean;
  nMin: number;
  /** Teks ambang dari indikator.yaml, mis. "25% – 60%". */
  ambang: string;
}

interface BandingkanClientProps {
  agencies: CompareAgency[];
  vendorLabels: Record<string, string>;
  indikatorInfo: IndikatorInfo[];
  tahunFokus?: number;
}

const COL_MIN_PX = 136;

function LabelRow({
  colSpan,
  children,
}: {
  colSpan: number;
  children: React.ReactNode;
}) {
  return (
    <tr>
      <th
        colSpan={colSpan}
        scope="colgroup"
        className="px-3 pb-1 pt-4 text-left text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill sm:px-5"
      >
        {children}
      </th>
    </tr>
  );
}

function SectionRow({
  colSpan,
  children,
}: {
  colSpan: number;
  children: React.ReactNode;
}) {
  return (
    <tr className="compare-section">
      <th
        colSpan={colSpan}
        scope="colgroup"
        className="border-y border-fog-border bg-mint-frost px-3 py-2.5 text-left font-display text-[14px] font-extrabold tracking-[-0.015em] text-obsidian-shell sm:px-5"
      >
        {children}
      </th>
    </tr>
  );
}

function Cell({ children }: { children: React.ReactNode }) {
  return (
    <td className="align-top px-3 pb-4 pt-1 text-[13.5px] font-semibold text-obsidian-shell sm:px-5">
      {children}
    </td>
  );
}

function IndikatorCell({
  item,
  info,
}: {
  item: IndikatorMap[keyof IndikatorMap];
  info: IndikatorInfo;
}) {
  if (item.status === "ok" && item.nilai !== null) {
    const skorPct = item.skor !== null ? Math.round(item.skor * 100) : 0;
    return (
      <>
        <p className="font-display text-[20px] font-extrabold tabular-nums tracking-[-0.02em] text-obsidian-shell">
          {Math.round(item.nilai * 100)}%
        </p>
        <div
          aria-hidden="true"
          className="mt-1.5 h-2 w-full overflow-hidden rounded-[56px] bg-mint-frost"
        >
          <div
            className={`print-bar h-full rounded-[56px] ${getScorePctBarClass(skorPct)}`}
            style={{
              width:
                skorPct === 0 ? "0%" : `${Math.min(Math.max(skorPct, 2), 100)}%`,
            }}
          />
        </div>
        <p className="mt-1.5 text-[12px] font-semibold text-graphite-fill">
          n = {item.n.toLocaleString("id-ID")} (min {info.nMin})
        </p>
      </>
    );
  }
  return (
    <p className="rounded-[10px] bg-mint-frost px-2.5 py-2 text-[12.5px] font-semibold leading-[1.45] text-graphite-fill">
      {!info.aktif
        ? "Nonaktif pada snapshot ini"
        : item.status === "sampel_kurang"
          ? "Data belum cukup (sampel kurang)"
          : "Data belum tersedia"}
    </p>
  );
}

export function BandingkanClient({
  agencies,
  vendorLabels,
  indikatorInfo,
  tahunFokus = 2023,
}: BandingkanClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const byId = useMemo(
    () => new Map(agencies.map((agency) => [agency.id, agency])),
    [agencies]
  );

  // Nilai tiap slot dari URL: hanya id yang dikenal dan tanpa duplikat.
  const { slotValues, unknownCount } = useMemo(() => {
    const raws = COMPARE_PARAMS.map(
      (param) => searchParams.get(param)?.trim() ?? ""
    );
    const unknown = raws.filter((raw) => raw && !byId.has(raw)).length;
    const values = raws.map((raw, idx) =>
      raw && byId.has(raw) && raws.indexOf(raw) === idx ? raw : ""
    );
    return { slotValues: values, unknownCount: unknown };
  }, [searchParams, byId]);

  const selected = useMemo(
    () =>
      slotValues.flatMap((id) => {
        const agency = id ? byId.get(id) : undefined;
        return agency ? [agency] : [];
      }),
    [slotValues, byId]
  );
  const cols = selected.length;

  const handleChange = (slot: number, value: string) => {
    const next = [...slotValues];
    next[slot] = value;
    const params = new URLSearchParams();
    COMPARE_PARAMS.forEach((param, idx) => {
      if (next[idx]) params.set(param, next[idx]);
    });
    const query = params.toString();
    router.replace(query ? `/bandingkan?${query}` : "/bandingkan", {
      scroll: false,
    });
  };

  // Penyedia yang tampil di daftar teratas lebih dari satu instansi terpilih.
  const vendorCount = useMemo(() => {
    const counts = new Map<string, number>();
    for (const agency of selected) {
      for (const vendor of agency.top_vendor) {
        counts.set(vendor.vendor_id, (counts.get(vendor.vendor_id) ?? 0) + 1);
      }
    }
    return counts;
  }, [selected]);

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="pilih-instansi"
        className="no-print rounded-[20px] bg-deep-abyss p-5 sm:p-6 print:hidden"
      >
        <h2
          id="pilih-instansi"
          className="font-display text-[18px] font-extrabold tracking-[-0.02em] text-pure-white"
        >
          Pilih instansi
        </h2>
        <p className="mt-1 text-[13.5px] font-medium text-fog-border">
          Pilih {COMPARE_MIN} sampai {COMPARE_MAX} instansi. Pilihan tersimpan
          di alamat halaman, jadi tautannya bisa dibagikan.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {COMPARE_PARAMS.map((param, slot) => {
            const id = `bandingkan-${param}`;
            const optional = slot >= COMPARE_MIN;
            return (
              <div key={param} className="space-y-1.5">
                <label
                  htmlFor={id}
                  className="block text-[12px] font-bold uppercase tracking-[0.06em] text-fog-border"
                >
                  Instansi {param.toUpperCase()}
                  {optional ? " (opsional)" : ""}
                </label>
                <select
                  id={id}
                  value={slotValues[slot]}
                  onChange={(event) => handleChange(slot, event.target.value)}
                  className="min-h-[46px] w-full rounded-[56px] border border-graphite-fill bg-charcoal px-4 py-2 text-[14px] font-semibold text-pure-white"
                >
                  <option value="">
                    {optional ? "Tanpa instansi ketiga" : "Pilih instansi…"}
                  </option>
                  {agencies.map((agency) => {
                    const takenElsewhere =
                      slotValues.includes(agency.id) &&
                      slotValues[slot] !== agency.id;
                    return (
                      <option
                        key={agency.id}
                        value={agency.id}
                        disabled={takenElsewhere}
                      >
                        {agency.nama}
                      </option>
                    );
                  })}
                </select>
              </div>
            );
          })}
        </div>
        {unknownCount > 0 && (
          <p
            role="note"
            className="mt-4 rounded-[10px] bg-charcoal px-4 py-3 text-[13px] font-medium text-fog-border"
          >
            {unknownCount} instansi pada tautan tidak ditemukan di data ini dan
            dilewati.
          </p>
        )}
      </section>

      {cols < COMPARE_MIN ? (
        <section className="rounded-[20px] bg-deep-abyss p-8 text-center">
          <p className="font-display text-[18px] font-extrabold text-pure-white">
            Pilih minimal dua instansi untuk mulai membandingkan
          </p>
          <p className="mx-auto mt-1 max-w-md text-[14px] font-medium text-fog-border">
            Skor, indikator, dan penyedia teratas akan ditampilkan
            berdampingan.{" "}
            <Link
              href="/instansi"
              className="font-bold text-mint-whisper underline underline-offset-4 hover:text-pure-white"
            >
              Lihat daftar peringkat
            </Link>{" "}
            bila ingin mencari instansi lebih dulu.
          </p>
        </section>
      ) : (
        <section
          aria-labelledby="hasil-bandingkan"
          className="rounded-[28px] bg-mint-frost p-4 text-obsidian-shell shadow-[var(--shadow-md)] sm:p-8 lg:rounded-[60px]"
        >
          <div className="space-y-2 pb-5">
            <h2
              id="hasil-bandingkan"
              className="font-display text-[24px] font-extrabold leading-[1.12] tracking-[-0.03em] text-obsidian-shell sm:text-[30px]"
            >
              Perbandingan {cols} instansi
            </h2>
            <p className="text-[14.5px] font-medium leading-[1.58] text-graphite-fill">
              Skor dan indikator dihitung dari paket tahun fokus {tahunFokus}{" "}
              dan bersifat relatif terhadap cakupan data. Perhatikan juga jumlah
              paket (n) tiap instansi, karena sampel yang kecil membuat angka
              lebih mudah berubah. Baca dasar perhitungan di{" "}
              <Link
                href="/metodologi"
                className="font-bold text-obsidian-shell underline decoration-graphite-fill underline-offset-4 hover:decoration-obsidian-shell"
              >
                halaman Metodologi
              </Link>
              .
            </p>
            {cols >= COMPARE_MAX && (
              <p
                aria-hidden="true"
                className="no-print text-[12.5px] font-semibold text-graphite-fill sm:hidden print:hidden"
              >
                Geser tabel ke samping bila kolom terpotong.
              </p>
            )}
          </div>

          <div className="compare-scroll scroll-rail overflow-x-auto rounded-[20px] border border-fog-border bg-pure-white">
            <table
              className="compare-table w-full table-fixed border-collapse text-left"
              style={{ minWidth: `${cols * COL_MIN_PX}px` }}
            >
              <caption className="sr-only">
                Perbandingan skor pola, indikator, dan penyedia teratas
                antarinstansi
              </caption>
              <thead>
                <tr>
                  {selected.map((agency) => (
                    <th
                      key={agency.id}
                      scope="col"
                      className="align-top px-3 py-4 sm:px-5"
                    >
                      <div className="space-y-2.5">
                        <EntityEmblem
                          kind="agency"
                          id={agency.id}
                          name={agency.nama}
                          tingkat={agency.tingkat}
                          size="md"
                        />
                        <p className="break-words font-display text-[15px] font-extrabold leading-[1.2] tracking-[-0.015em] text-obsidian-shell sm:text-[17px]">
                          <Link
                            href={`/instansi/${agency.id}`}
                            className="hover:underline"
                          >
                            {agency.nama}
                          </Link>
                        </p>
                        {agency.wilayah && (
                          <p className="text-[12px] font-semibold text-graphite-fill">
                            {agency.wilayah}
                          </p>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                <SectionRow colSpan={cols}>Ringkasan</SectionRow>

                <LabelRow colSpan={cols}>Tingkat perhatian</LabelRow>
                <tr>
                  {selected.map((agency) => (
                    <Cell key={agency.id}>
                      <div className="space-y-1.5">
                        <BadgeLevel tingkat={agency.tingkat} />
                        <p className="text-[12px] font-medium leading-[1.48] text-graphite-fill">
                          {getTingkatAlasanAwam(agency.tingkat)}
                        </p>
                      </div>
                    </Cell>
                  ))}
                </tr>

                <LabelRow colSpan={cols}>Skor pola (0–100)</LabelRow>
                <tr>
                  {selected.map((agency) => (
                    <Cell key={agency.id}>
                      <p className="font-display text-[24px] font-extrabold tabular-nums tracking-[-0.02em] text-obsidian-shell">
                        {agency.skor !== null ? agency.skor : "Belum cukup"}
                      </p>
                      {agency.skor !== null && (
                        <div
                          aria-hidden="true"
                          className="mt-1.5 h-2 w-full overflow-hidden rounded-[56px] bg-mint-frost"
                        >
                          <div
                            className={`print-bar h-full rounded-[56px] ${getTingkatBarClass(agency.tingkat)}`}
                            style={{
                              width:
                                agency.skor === 0
                                  ? "0%"
                                  : `${Math.min(Math.max(agency.skor, 2), 100)}%`,
                            }}
                          />
                        </div>
                      )}
                    </Cell>
                  ))}
                </tr>

                <LabelRow colSpan={cols}>Total nilai kontrak</LabelRow>
                <tr>
                  {selected.map((agency) => (
                    <Cell key={agency.id}>
                      <p className="font-display text-[18px] font-extrabold tabular-nums text-obsidian-shell">
                        {formatRupiahRingkas(agency.total_nilai)}
                      </p>
                      <p className="mt-0.5 break-words text-[12px] font-semibold tabular-nums text-graphite-fill">
                        {formatRupiahPenuh(agency.total_nilai)}
                      </p>
                    </Cell>
                  ))}
                </tr>

                <LabelRow colSpan={cols}>Jumlah paket</LabelRow>
                <tr>
                  {selected.map((agency) => (
                    <Cell key={agency.id}>
                      <p className="font-display text-[18px] font-extrabold tabular-nums text-obsidian-shell">
                        {agency.n_paket.toLocaleString("id-ID")}
                      </p>
                    </Cell>
                  ))}
                </tr>

                <SectionRow colSpan={cols}>
                  Indikator pola (tahun fokus {tahunFokus})
                </SectionRow>
                {indikatorInfo.map((info) => (
                  <Fragment key={info.key}>
                    <LabelRow colSpan={cols}>
                      {info.kode} · {info.judul}
                      {info.aktif ? ` · ambang ${info.ambang}` : ""}
                    </LabelRow>
                    <tr>
                      {selected.map((agency) => (
                        <Cell key={agency.id}>
                          <IndikatorCell
                            item={agency.indikator[info.key]}
                            info={info}
                          />
                        </Cell>
                      ))}
                    </tr>
                  </Fragment>
                ))}

                <SectionRow colSpan={cols}>
                  Penyedia teratas (deskriptif, tanpa skor)
                </SectionRow>
                <tr>
                  {selected.map((agency) => {
                    const top = agency.top_vendor.slice(0, 5);
                    const maxNilai = Math.max(...top.map((v) => v.nilai), 1);
                    return (
                      <td
                        key={agency.id}
                        className="align-top px-3 pb-5 pt-3 sm:px-5"
                      >
                        {top.length === 0 ? (
                          <p className="text-[12.5px] font-semibold text-graphite-fill">
                            Data penyedia belum tersedia.
                          </p>
                        ) : (
                          <ol className="space-y-3.5">
                            {top.map((vendor) => {
                              const nama =
                                vendorLabels[vendor.vendor_id] ??
                                vendor.vendor_id;
                              const pct = Math.max(
                                Math.round((vendor.nilai / maxNilai) * 100),
                                6
                              );
                              const shared =
                                (vendorCount.get(vendor.vendor_id) ?? 0) > 1;
                              return (
                                <li key={vendor.vendor_id} className="compare-vendor">
                                  <Link
                                    href={`/vendor/${vendor.vendor_id}`}
                                    className="break-words text-[13px] font-bold leading-[1.3] text-obsidian-shell hover:underline"
                                  >
                                    {nama}
                                  </Link>
                                  <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-graphite-fill">
                                    {formatRupiahRingkas(vendor.nilai)} ·{" "}
                                    {vendor.n} kontrak · porsi{" "}
                                    {Math.round(vendor.porsi * 100)}%
                                  </p>
                                  <div
                                    aria-hidden="true"
                                    className="mt-1 h-1.5 w-full overflow-hidden rounded-[56px] bg-mint-frost"
                                  >
                                    <div
                                      className="print-bar h-full rounded-[56px] bg-mint-whisper"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  {shared && (
                                    <span className="mt-1.5 inline-flex rounded-[56px] border border-stone-border px-2.5 py-0.5 text-[12px] font-bold text-graphite-fill">
                                      Juga di instansi lain di tabel ini
                                    </span>
                                  )}
                                </li>
                              );
                            })}
                          </ol>
                        )}
                      </td>
                    );
                  })}
                </tr>

                <tr className="no-print print:hidden">
                  {selected.map((agency) => (
                    <td key={agency.id} className="px-3 pb-5 sm:px-5">
                      <Link
                        href={`/instansi/${agency.id}`}
                        aria-label={`Lihat detail ${agency.nama}`}
                        className="inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-4 py-2 text-[12.5px] font-bold text-pure-white transition-opacity hover:opacity-90"
                      >
                        Buka detail
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-[12.5px] font-medium leading-[1.55] text-graphite-fill">
            Penyedia yang tampil di lebih dari satu instansi hanya ditandai
            sebagai informasi deskriptif. Hal itu bisa terjadi karena banyak
            alasan yang wajar, misalnya penyedia memang bekerja di beberapa
            daerah.
          </p>
        </section>
      )}
    </div>
  );
}
