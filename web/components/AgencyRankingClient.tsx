"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BadgeLevel } from "@/components/BadgeLevel";
import { EntityEmblem } from "@/components/EntityEmblem";
import { formatRupiahRingkas } from "@/lib/format";
import { getTingkatBarClass } from "@/lib/tingkatCopy";
import type { AgencySummary, TingkatPerhatian } from "@/lib/types";

interface AgencyRankingClientProps {
  agencies: AgencySummary[];
  isSample: boolean;
}

type SortKey = "skor" | "total_nilai" | "n_paket";
type FilterTingkat = "semua" | TingkatPerhatian;

export function AgencyRankingClient({
  agencies,
  isSample,
}: AgencyRankingClientProps) {
  const [query, setQuery] = useState("");
  const [filterTingkat, setFilterTingkat] = useState<FilterTingkat>("semua");
  const [sortBy, setSortBy] = useState<SortKey>("skor");
  const [sortAsc, setSortAsc] = useState(false);

  const handleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortBy(key);
      setSortAsc(false);
    }
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...agencies]
      .filter((agency) => {
        if (filterTingkat !== "semua" && agency.tingkat !== filterTingkat) {
          return false;
        }
        if (q.length > 0) {
          return (
            agency.nama.toLowerCase().includes(q) ||
            (agency.wilayah ?? "").toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "skor") {
          if (a.skor === null && b.skor === null) {
            return a.nama.localeCompare(b.nama, "id");
          }
          if (a.skor === null) return 1;
          if (b.skor === null) return -1;
          if (a.skor !== b.skor) {
            return sortAsc ? a.skor - b.skor : b.skor - a.skor;
          }
          return b.total_nilai - a.total_nilai;
        }
        const valA = sortBy === "total_nilai" ? a.total_nilai : a.n_paket;
        const valB = sortBy === "total_nilai" ? b.total_nilai : b.n_paket;
        return sortAsc ? valA - valB : valB - valA;
      });
  }, [agencies, filterTingkat, query, sortAsc, sortBy]);

  return (
    <section className="rounded-[28px] bg-mint-frost p-4 text-obsidian-shell shadow-[var(--shadow-md)] sm:p-6 lg:rounded-[60px] lg:p-8">
      <div className="flex flex-col gap-3 border-b border-fog-border pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
            Filter tingkat perhatian
          </p>
          <div
            role="group"
            aria-label="Filter tingkat perhatian"
            className="inline-flex flex-wrap items-center gap-1 rounded-[56px] bg-pure-white p-1"
          >
            {(
              [
                { value: "semua", label: "Semua", dotClass: null },
                { value: "tinggi", label: "Tinggi", dotClass: "bg-alert-red" },
                { value: "sedang", label: "Sedang", dotClass: "bg-signal-yellow" },
                { value: "rendah", label: "Rendah", dotClass: "bg-calm-blue" },
              ] as const
            ).map((item) => {
              const active = filterTingkat === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilterTingkat(item.value)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[56px] px-4 py-2 text-[13px] font-bold transition-colors ${
                    active
                      ? "bg-obsidian-shell text-pure-white"
                      : "bg-transparent text-graphite-fill hover:bg-mint-frost hover:text-obsidian-shell"
                  }`}
                >
                  {item.dotClass && (
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 rounded-full ${item.dotClass}`}
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <label
              className="block text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill"
              htmlFor="cari-instansi"
            >
              Cari nama instansi
            </label>
            <input
              id="cari-instansi"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isSample
                  ? "Ketik nama instansi contoh..."
                  : "Ketik nama instansi..."
              }
              className="min-h-[46px] w-full rounded-[56px] bg-pure-white px-4 py-2 text-[14px] font-semibold text-obsidian-shell placeholder:font-medium placeholder:text-graphite-fill sm:w-64"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
              Urutkan daftar
            </p>
            <div
              role="group"
              aria-label="Urutkan daftar"
              className="inline-flex w-fit flex-wrap items-center gap-1 rounded-[56px] bg-pure-white p-1"
            >
              {(
                [
                  { key: "skor", label: "Skor" },
                  { key: "total_nilai", label: "Nilai" },
                  { key: "n_paket", label: "Paket" },
                ] as const
              ).map((opt) => {
                const active = sortBy === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSort(opt.key)}
                    className={`min-h-[44px] rounded-[56px] px-4 py-2 text-[13px] font-bold transition-colors ${
                      active
                        ? "bg-neon-pulse text-obsidian-shell"
                        : "bg-transparent text-graphite-fill hover:bg-mint-frost hover:text-obsidian-shell"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && (
                      <span aria-hidden="true" className="ml-1">
                        {sortAsc ? "↑" : "↓"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <p
        aria-live="polite"
        className="mt-3 text-[13px] font-semibold text-graphite-fill"
      >
        Menampilkan {rows.length} dari {agencies.length} instansi, diurutkan
        berdasarkan{" "}
        {sortBy === "skor"
          ? "skor pola"
          : sortBy === "total_nilai"
            ? "total nilai"
            : "jumlah paket"}{" "}
        ({sortAsc ? "terendah ke tertinggi" : "tertinggi ke terendah"}).
      </p>

      {rows.length === 0 ? (
        <div className="mt-6 rounded-[20px] bg-pure-white p-8 text-center">
          <p className="font-display text-[17px] font-bold text-obsidian-shell">
            Tidak ada data untuk filter ini
          </p>
          <p className="mt-1 text-[14px] font-medium text-graphite-fill">
            Atur ulang pencarian atau tingkat perhatian untuk melihat seluruh
            daftar instansi.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilterTingkat("semua");
            }}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-[56px] bg-neon-pulse px-6 py-2.5 text-[14px] font-bold text-obsidian-shell transition-opacity hover:opacity-90"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-4 lg:hidden">
            {rows.map((agency) => {
              const skorVal = agency.skor ?? 0;
              return (
                <article
                  key={agency.id}
                  className="rounded-[20px] bg-pure-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <EntityEmblem
                        kind="agency"
                        id={agency.id}
                        name={agency.nama}
                        tingkat={agency.tingkat}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h2 className="font-display text-[17px] font-extrabold leading-[1.2] tracking-[-0.015em] text-obsidian-shell">
                          <Link
                            href={`/instansi/${agency.id}`}
                            className="hover:underline"
                          >
                            {agency.nama}
                          </Link>
                        </h2>
                        {agency.wilayah && (
                          <p className="text-[12px] font-semibold text-graphite-fill">
                            {agency.wilayah}
                          </p>
                        )}
                      </div>
                    </div>
                    <BadgeLevel tingkat={agency.tingkat} />
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-[14px] bg-mint-frost p-3.5 text-[13px]">
                    <div>
                      <p className="text-[12px] font-bold uppercase text-graphite-fill">
                        Skor
                      </p>
                      <p className="font-display text-[15px] font-extrabold tabular-nums text-obsidian-shell">
                        {agency.skor !== null ? `${agency.skor}/100` : "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] font-bold uppercase text-graphite-fill">
                        Nilai
                      </p>
                      <p className="font-display text-[15px] font-extrabold tabular-nums text-obsidian-shell">
                        {formatRupiahRingkas(agency.total_nilai)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] font-bold uppercase text-graphite-fill">
                        Paket
                      </p>
                      <p className="font-display text-[15px] font-extrabold tabular-nums text-obsidian-shell">
                        {agency.n_paket}
                      </p>
                    </div>
                  </div>

                  {agency.skor !== null && (
                    <div
                      aria-hidden="true"
                      className="mt-3 h-2 w-full overflow-hidden rounded-[56px] bg-mint-frost"
                    >
                      <div
                        className={`h-full rounded-[56px] ${getTingkatBarClass(agency.tingkat)}`}
                        style={{
                          width:
                            skorVal === 0
                              ? "0%"
                              : `${Math.min(Math.max(skorVal, 2), 100)}%`,
                        }}
                      />
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/graf?node=${encodeURIComponent(agency.id)}`}
                      className="inline-flex min-h-[44px] items-center rounded-[56px] bg-mint-frost px-4 py-2 text-[13px] font-bold text-obsidian-shell transition-colors hover:bg-mint-whisper"
                    >
                      Fokus di Graf
                    </Link>
                    <Link
                      href={`/instansi/${agency.id}`}
                      aria-label={`Lihat detail ${agency.nama}`}
                      className="inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-5 py-2 text-[13px] font-bold text-pure-white transition-opacity hover:opacity-90"
                    >
                      Buka Detail
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="scroll-rail mt-3.5 hidden overflow-x-auto rounded-[18px] bg-pure-white lg:block">
            <table className="w-full border-collapse text-left text-[13.5px]">
              <caption className="sr-only">
                Daftar peringkat pola pengadaan instansi pemerintah
              </caption>
              <thead>
                <tr className="border-b border-fog-border bg-mint-frost/70 text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                  <th scope="col" className="px-5 py-3">
                    Instansi
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Tingkat Perhatian
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Skor Pola
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Total Nilai
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Paket
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-fog-border">
                {rows.map((agency) => {
                  const skorVal = agency.skor ?? 0;
                  return (
                    <tr
                      key={agency.id}
                      className="transition-colors hover:bg-mint-frost/60"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3.5">
                          <EntityEmblem
                            kind="agency"
                            id={agency.id}
                            name={agency.nama}
                            tingkat={agency.tingkat}
                            size="sm"
                          />
                          <div>
                            <p className="font-display text-[15.5px] font-extrabold tracking-[-0.015em] text-obsidian-shell">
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
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <BadgeLevel tingkat={agency.tingkat} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="w-28 space-y-1.5">
                          <p className="font-display text-[15px] font-extrabold tabular-nums text-obsidian-shell">
                            {agency.skor !== null
                              ? `${agency.skor} / 100`
                              : "Belum cukup"}
                          </p>
                          {agency.skor !== null && (
                            <div
                              aria-hidden="true"
                              className="h-2 w-full overflow-hidden rounded-[56px] bg-mint-frost"
                            >
                              <div
                                className={`h-full rounded-[56px] ${getTingkatBarClass(agency.tingkat)}`}
                                style={{
                                  width:
                                    skorVal === 0
                                      ? "0%"
                                      : `${Math.min(Math.max(skorVal, 2), 100)}%`,
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-bold tabular-nums text-obsidian-shell">
                        {formatRupiahRingkas(agency.total_nilai)}
                      </td>
                      <td className="px-5 py-4 font-bold tabular-nums text-obsidian-shell">
                        {agency.n_paket.toLocaleString("id-ID")}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/graf?node=${encodeURIComponent(agency.id)}`}
                            className="inline-flex min-h-[44px] items-center rounded-[56px] bg-mint-frost px-3.5 py-2 text-[12.5px] font-bold text-obsidian-shell transition-colors hover:bg-mint-whisper"
                          >
                            Graf
                          </Link>
                          <Link
                            href={`/instansi/${agency.id}`}
                            aria-label={`Lihat detail ${agency.nama}`}
                            className="inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-4 py-2 text-[12.5px] font-bold text-pure-white transition-opacity hover:opacity-90"
                          >
                            Detail
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
