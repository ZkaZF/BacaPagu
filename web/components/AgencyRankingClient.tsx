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
    <section className="rounded-[2px] border border-mist bg-white p-4 text-obsidian sm:p-6">
      <div className="flex flex-col gap-4 border-b border-mist pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
            Filter tingkat perhatian
          </p>
          <div
            role="group"
            aria-label="Filter tingkat perhatian"
            className="grid w-full grid-cols-4 gap-0.5 rounded-[2px] border border-mist bg-paper p-0.5 sm:inline-flex sm:w-fit"
          >
            {(
              [
                { value: "semua", label: "Semua", dotClass: null },
                { value: "tinggi", label: "Tinggi", dotClass: "bg-obsidian" },
                { value: "sedang", label: "Sedang", dotClass: "bg-signal-blue" },
                { value: "rendah", label: "Rendah", dotClass: "bg-steel" },
              ] as const
            ).map((item) => {
              const active = filterTingkat === item.value;
              const resolvedDotClass =
                active && item.value === "tinggi"
                  ? "bg-white border border-white/60"
                  : item.dotClass;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilterTingkat(item.value)}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] px-2 py-2 text-center text-[12px] font-medium transition-colors sm:px-3.5 sm:text-[13px] ${
                    active
                      ? "bg-pure-black text-white"
                      : "bg-transparent text-graphite hover:bg-white hover:text-pure-black"
                  }`}
                >
                  {resolvedDotClass && (
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 shrink-0 rounded-[2px] ${resolvedDotClass}`}
                    />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <label
              className="block text-[12px] font-medium uppercase tracking-[0.06em] text-iron"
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
              className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black placeholder:text-slate focus:border-pure-black sm:w-64"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
              Urutkan daftar
            </p>
            <div
              role="group"
              aria-label="Urutkan daftar"
              className="grid w-full grid-cols-3 gap-0.5 rounded-[2px] border border-mist bg-paper p-0.5 sm:inline-flex sm:w-fit"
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
                    className={`min-h-[44px] rounded-[2px] px-3.5 py-2 text-[13px] font-medium transition-colors ${
                      active
                        ? "bg-pure-black text-white"
                        : "bg-transparent text-graphite hover:bg-white hover:text-pure-black"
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
        className="mt-3 text-[13px] font-medium text-iron"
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
        <div className="mt-6 rounded-[2px] border border-mist bg-paper p-8 text-center">
          <p className="font-sans text-[17px] font-bold text-pure-black">
            Tidak ada data untuk filter ini
          </p>
          <p className="mt-1 text-[14px] font-normal text-iron">
            Atur ulang pencarian atau tingkat perhatian untuk melihat seluruh
            daftar instansi.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilterTingkat("semua");
            }}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-[2px] bg-pure-black px-5 py-2.5 text-[14px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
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
                  className="rounded-[2px] border border-mist bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="flex min-w-[200px] flex-1 items-center gap-3">
                      <EntityEmblem
                        kind="agency"
                        id={agency.id}
                        name={agency.nama}
                        tingkat={agency.tingkat}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h2 className="font-sans text-[16px] font-bold leading-[1.25] text-pure-black">
                          <Link
                            href={`/instansi/${agency.id}`}
                            className="hover:underline"
                          >
                            {agency.nama}
                          </Link>
                        </h2>
                        {agency.wilayah && (
                          <p className="text-[12px] font-medium text-iron">
                            {agency.wilayah}
                          </p>
                        )}
                      </div>
                    </div>
                    <BadgeLevel tingkat={agency.tingkat} />
                  </div>

                  <div className="mt-4 grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.25fr)_minmax(0,0.75fr)] gap-2 rounded-[2px] border border-mist bg-paper p-3 text-[13px]">
                    <div>
                      <p className="text-[12px] font-medium uppercase text-iron">
                        Skor
                      </p>
                      <p className="whitespace-nowrap font-sans text-[14.5px] font-bold tabular-nums text-pure-black">
                        {agency.skor !== null ? `${agency.skor}/100` : "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] font-medium uppercase text-iron">
                        Nilai
                      </p>
                      <p className="whitespace-nowrap font-sans text-[14.5px] font-bold tabular-nums text-pure-black">
                        {formatRupiahRingkas(agency.total_nilai)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] font-medium uppercase text-iron">
                        Paket
                      </p>
                      <p className="whitespace-nowrap font-sans text-[14.5px] font-bold tabular-nums text-pure-black">
                        {agency.n_paket}
                      </p>
                    </div>
                  </div>

                  {agency.skor !== null && (
                    <div
                      aria-hidden="true"
                      className="mt-3 h-2 w-full overflow-hidden rounded-[2px] border border-mist bg-paper"
                    >
                      <div
                        className={`h-full rounded-[2px] ${getTingkatBarClass(agency.tingkat)}`}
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
                      className="inline-flex min-h-[44px] items-center rounded-[2px] border border-mist bg-white px-4 py-2 text-[13px] font-medium text-pure-black transition-colors hover:border-pure-black"
                    >
                      Fokus di Graf
                    </Link>
                    <Link
                      href={`/instansi/${agency.id}`}
                      aria-label={`Lihat detail ${agency.nama}`}
                      className="inline-flex min-h-[44px] items-center rounded-[2px] bg-pure-black px-5 py-2 text-[13px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
                    >
                      Buka Detail
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="scroll-rail mt-4 hidden overflow-x-auto rounded-[2px] border border-mist bg-white lg:block">
            <table className="w-full border-collapse text-left text-[13.5px]">
              <caption className="sr-only">
                Daftar peringkat pola pengadaan instansi pemerintah
              </caption>
              <thead>
                <tr className="border-b border-mist bg-paper text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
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
              <tbody className="divide-y divide-mist">
                {rows.map((agency) => {
                  const skorVal = agency.skor ?? 0;
                  return (
                    <tr
                      key={agency.id}
                      className="transition-colors hover:bg-paper"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3.5">
                          <EntityEmblem
                            kind="agency"
                            id={agency.id}
                            name={agency.nama}
                            tingkat={agency.tingkat}
                            size="sm"
                          />
                          <div>
                            <p className="font-sans text-[15px] font-bold text-pure-black">
                              <Link
                                href={`/instansi/${agency.id}`}
                                className="hover:underline"
                              >
                                {agency.nama}
                              </Link>
                            </p>
                            {agency.wilayah && (
                              <p className="text-[12px] font-medium text-iron">
                                {agency.wilayah}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <BadgeLevel tingkat={agency.tingkat} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="w-28 space-y-1.5">
                          <p className="font-sans text-[14.5px] font-bold tabular-nums text-pure-black">
                            {agency.skor !== null
                              ? `${agency.skor} / 100`
                              : "Belum cukup"}
                          </p>
                          {agency.skor !== null && (
                            <div
                              aria-hidden="true"
                              className="h-1.5 w-full overflow-hidden rounded-[2px] border border-mist bg-paper"
                            >
                              <div
                                className={`h-full rounded-[2px] ${getTingkatBarClass(agency.tingkat)}`}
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
                      <td className="px-4 py-3.5 font-semibold tabular-nums text-pure-black">
                        {formatRupiahRingkas(agency.total_nilai)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold tabular-nums text-pure-black">
                        {agency.n_paket.toLocaleString("id-ID")}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/graf?node=${encodeURIComponent(agency.id)}`}
                            className="inline-flex min-h-[44px] items-center rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[12.5px] font-medium text-pure-black transition-colors hover:border-pure-black"
                          >
                            Graf
                          </Link>
                          <Link
                            href={`/instansi/${agency.id}`}
                            aria-label={`Lihat detail ${agency.nama}`}
                            className="inline-flex min-h-[44px] items-center rounded-[2px] bg-pure-black px-4 py-2 text-[12.5px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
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
