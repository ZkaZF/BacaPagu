"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BadgeLevel } from "@/components/BadgeLevel";
import type { AgencySummary, TingkatPerhatian } from "@/lib/types";

interface AgencyRankingClientProps {
  agencies: AgencySummary[];
}

type SortKey = "skor" | "total_nilai" | "n_paket";
type FilterTingkat = "semua" | TingkatPerhatian;

function formatRupiahRingkas(nilai: number): string {
  if (nilai >= 1_000_000_000_000) {
    return `Rp${(nilai / 1_000_000_000_000).toFixed(1).replace(".", ",")} T`;
  }
  if (nilai >= 1_000_000_000) {
    return `Rp${(nilai / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
  }
  if (nilai >= 1_000_000) {
    return `Rp${(nilai / 1_000_000).toFixed(1).replace(".", ",")} Jt`;
  }
  return `Rp${nilai.toLocaleString("id-ID")}`;
}

export function AgencyRankingClient({ agencies }: AgencyRankingClientProps) {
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
        const valA =
          sortBy === "skor"
            ? (a.skor ?? -1)
            : sortBy === "total_nilai"
              ? a.total_nilai
              : a.n_paket;
        const valB =
          sortBy === "skor"
            ? (b.skor ?? -1)
            : sortBy === "total_nilai"
              ? b.total_nilai
              : b.n_paket;
        return sortAsc ? valA - valB : valB - valA;
      });
  }, [agencies, filterTingkat, query, sortAsc, sortBy]);

  return (
    <section className="rounded-[28px] bg-mint-frost p-6 text-obsidian-shell shadow-[var(--shadow-md)] sm:rounded-[60px] sm:p-12">
      <div className="flex flex-col gap-4 border-b border-fog-border pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { value: "semua", label: "Semua" },
              { value: "tinggi", label: "Tinggi" },
              { value: "sedang", label: "Sedang" },
              { value: "rendah", label: "Rendah" },
            ] as const
          ).map((item) => {
            const active = filterTingkat === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilterTingkat(item.value)}
                className={`cursor-pointer rounded-[56px] px-4 py-2 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell ${
                  active
                    ? "bg-neon-pulse text-obsidian-shell"
                    : "border border-stone-border bg-pure-white text-graphite-fill hover:border-obsidian-shell hover:text-obsidian-shell"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="sr-only" htmlFor="cari-instansi">
            Cari nama instansi
          </label>
          <input
            id="cari-instansi"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari instansi contoh..."
            className="w-full rounded-[10px] border border-stone-border bg-pure-white px-4 py-2 text-[14px] text-obsidian-shell placeholder:text-graphite-fill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell sm:w-64"
          />

          <div
            role="group"
            aria-label="Urutkan daftar"
            className="inline-flex w-fit items-center gap-1 rounded-[56px] border border-fog-border bg-pure-white p-1"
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
                  onClick={() => handleSort(opt.key)}
                  className={`cursor-pointer rounded-[56px] px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                    active
                      ? "bg-obsidian-shell text-pure-white"
                      : "text-graphite-fill hover:text-obsidian-shell"
                  }`}
                >
                  {opt.label} {active ? (sortAsc ? "↑" : "↓") : ""}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="mt-8 rounded-[20px] border border-fog-border bg-pure-white p-8 text-center">
          <p className="text-[16px] font-medium text-obsidian-shell">
            Tidak ada data untuk filter ini
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilterTingkat("semua");
            }}
            className="mt-4 inline-flex cursor-pointer items-center rounded-[56px] bg-neon-pulse px-5 py-2.5 text-[14px] font-medium text-obsidian-shell"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 md:hidden">
            {rows.map((agency) => (
              <Link
                key={agency.id}
                href={`/instansi/${agency.id}`}
                className="block rounded-[20px] border border-fog-border bg-pure-white p-5 transition-colors hover:border-obsidian-shell"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[17px] font-medium text-obsidian-shell">
                    {agency.nama}
                  </h2>
                  <BadgeLevel tingkat={agency.tingkat} />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-[10px] bg-mint-frost p-3 text-[13px]">
                  <div>
                    <p className="text-[11px] text-graphite-fill">Skor</p>
                    <p className="font-medium text-obsidian-shell">
                      {agency.skor ?? "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-graphite-fill">Nilai</p>
                    <p className="font-medium text-obsidian-shell">
                      {formatRupiahRingkas(agency.total_nilai)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-graphite-fill">Paket</p>
                    <p className="font-medium text-obsidian-shell">
                      {agency.n_paket}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-6 hidden overflow-x-auto rounded-[20px] border border-fog-border bg-pure-white md:block">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-fog-border bg-mint-frost text-[12px] uppercase tracking-[0.05em] text-graphite-fill">
                  <th className="px-6 py-4 font-medium">Instansi</th>
                  <th className="px-6 py-4 font-medium">Tingkat Perhatian</th>
                  <th className="px-6 py-4 font-medium">Skor Pola</th>
                  <th className="px-6 py-4 font-medium">Total Nilai</th>
                  <th className="px-6 py-4 font-medium">Jumlah Paket</th>
                  <th className="px-6 py-4 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-fog-border">
                {rows.map((agency) => (
                  <tr
                    key={agency.id}
                    className="transition-colors hover:bg-mint-frost"
                  >
                    <td className="px-6 py-4">
                      <p className="font-medium text-obsidian-shell">
                        {agency.nama}
                      </p>
                      <p className="text-[12px] text-graphite-fill">
                        {agency.wilayah ?? "Contoh Wilayah"} · {agency.id}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <BadgeLevel tingkat={agency.tingkat} />
                    </td>
                    <td className="px-6 py-4 font-medium text-obsidian-shell">
                      {agency.skor !== null ? `${agency.skor} / 100` : "—"}
                    </td>
                    <td className="px-6 py-4 text-obsidian-shell">
                      {formatRupiahRingkas(agency.total_nilai)}
                    </td>
                    <td className="px-6 py-4 text-obsidian-shell">
                      {agency.n_paket.toLocaleString("id-ID")}
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        href={`/instansi/${agency.id}`}
                        className="inline-flex items-center rounded-[56px] border border-stone-border bg-pure-white px-4 py-1.5 text-[13px] font-medium text-obsidian-shell transition-colors hover:border-obsidian-shell"
                      >
                        Detail →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
