"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { EntityEmblem } from "@/components/EntityEmblem";
import { formatRupiahRingkas } from "@/lib/format";

/** Format ringkas baris penyedia agar payload HTML /vendor tetap kecil. */
export type VendorRowTuple = [
  id: string,
  nama: string,
  n_instansi: number,
  n_kontrak: number,
  total_nilai: number,
  rasio_rata_rata: number | null,
  in_graph: 0 | 1,
];

interface VendorRow {
  id: string;
  nama: string;
  n_instansi: number;
  n_kontrak: number;
  total_nilai: number;
  rasio_rata_rata: number | null;
  in_graph: boolean;
}

interface VendorIndexClientProps {
  vendors: VendorRowTuple[];
  isSample: boolean;
}

type ScopeFilter = "semua" | "lintas" | "graf";
type SortKey = "total_nilai" | "nama" | "n_instansi" | "n_kontrak";

const PAGE_SIZE = 48;

export function VendorIndexClient({
  vendors: vendorTuples,
  isSample,
}: VendorIndexClientProps) {
  const vendors = useMemo<VendorRow[]>(
    () =>
      vendorTuples.map(
        ([
          id,
          nama,
          n_instansi,
          n_kontrak,
          total_nilai,
          rasio_rata_rata,
          in_graph,
        ]) => ({
          id,
          nama,
          n_instansi,
          n_kontrak,
          total_nilai,
          rasio_rata_rata,
          in_graph: in_graph === 1,
        })
      ),
    [vendorTuples]
  );

  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<ScopeFilter>("semua");
  const [sortBy, setSortBy] = useState<SortKey>("total_nilai");
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);

  const stats = useMemo(() => {
    let multiCount = 0;
    let graphCount = 0;
    for (const v of vendors) {
      if (v.n_instansi >= 2) multiCount += 1;
      if (v.in_graph) graphCount += 1;
    }
    return { multiCount, graphCount };
  }, [vendors]);

  const handleScopeChange = (next: ScopeFilter) => {
    setScope(next);
    setPage(1);
  };

  const handleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortBy(key);
      setSortAsc(key === "nama");
    }
    setPage(1);
  };

  const handleReset = () => {
    setQuery("");
    setScope("semua");
    setSortBy("total_nilai");
    setSortAsc(false);
    setPage(1);
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...vendors]
      .filter((vendor) => {
        if (scope === "lintas" && vendor.n_instansi < 2) return false;
        if (scope === "graf" && !vendor.in_graph) return false;
        if (q.length > 0) {
          return vendor.nama.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "nama") {
          const cmp = a.nama.localeCompare(b.nama, "id");
          if (cmp !== 0) return sortAsc ? cmp : -cmp;
          return b.total_nilai - a.total_nilai;
        }
        const primaryA =
          sortBy === "total_nilai"
            ? a.total_nilai
            : sortBy === "n_instansi"
              ? a.n_instansi
              : a.n_kontrak;
        const primaryB =
          sortBy === "total_nilai"
            ? b.total_nilai
            : sortBy === "n_instansi"
              ? b.n_instansi
              : b.n_kontrak;

        if (primaryA !== primaryB) {
          return sortAsc ? primaryA - primaryB : primaryB - primaryA;
        }
        if (a.total_nilai !== b.total_nilai) {
          return sortAsc
            ? a.total_nilai - b.total_nilai
            : b.total_nilai - a.total_nilai;
        }
        return a.nama.localeCompare(b.nama, "id");
      });
  }, [query, scope, sortAsc, sortBy, vendors]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pagedRows = rows.slice(startIdx, startIdx + PAGE_SIZE);
  const showingFrom = rows.length === 0 ? 0 : startIdx + 1;
  const showingTo = Math.min(startIdx + PAGE_SIZE, rows.length);

  return (
    <section className="rounded-[28px] bg-mint-frost p-4 text-obsidian-shell shadow-[var(--shadow-md)] sm:p-6 lg:rounded-[60px] lg:p-8">
      <div className="flex flex-col gap-3 border-b border-fog-border pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
            Saring daftar penyedia (deskriptif)
          </p>
          <div
            role="group"
            aria-label="Saring daftar penyedia"
            className="inline-flex flex-wrap items-center gap-1 rounded-[56px] bg-pure-white p-1"
          >
            {(
              [
                {
                  value: "semua",
                  label: `Semua (${vendors.length.toLocaleString("id-ID")})`,
                },
                {
                  value: "lintas",
                  label: `≥ 2 Instansi (${stats.multiCount.toLocaleString("id-ID")})`,
                },
                {
                  value: "graf",
                  label: `Masuk Graf (${stats.graphCount.toLocaleString("id-ID")})`,
                },
              ] as const
            ).map((item) => {
              const active = scope === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleScopeChange(item.value)}
                  className={`min-h-[44px] rounded-[56px] px-3.5 py-2 text-[12.5px] font-bold transition-colors sm:px-4 sm:text-[13px] ${
                    active
                      ? "bg-obsidian-shell text-pure-white"
                      : "bg-transparent text-graphite-fill hover:bg-mint-frost hover:text-obsidian-shell"
                  }`}
                >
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
              htmlFor="cari-vendor"
            >
              Cari nama penyedia
            </label>
            <input
              id="cari-vendor"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={
                isSample
                  ? "Ketik nama penyedia contoh..."
                  : "Ketik nama penyedia..."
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
              aria-label="Urutkan daftar penyedia"
              className="inline-flex w-fit flex-wrap items-center gap-1 rounded-[56px] bg-pure-white p-1"
            >
              {(
                [
                  { key: "total_nilai", label: "Nilai" },
                  { key: "nama", label: "Nama" },
                  { key: "n_instansi", label: "Instansi" },
                  { key: "n_kontrak", label: "Kontrak" },
                ] as const
              ).map((opt) => {
                const active = sortBy === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSort(opt.key)}
                    className={`min-h-[44px] rounded-[56px] px-3.5 py-2 text-[12.5px] font-bold transition-colors sm:px-4 sm:text-[13px] ${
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

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p aria-live="polite" className="text-[13px] font-semibold text-graphite-fill">
          Menampilkan {showingFrom.toLocaleString("id-ID")}–
          {showingTo.toLocaleString("id-ID")} dari{" "}
          {rows.length.toLocaleString("id-ID")} penyedia (total{" "}
          {vendors.length.toLocaleString("id-ID")}), diurutkan menurut{" "}
          {sortBy === "total_nilai"
            ? "total nilai kontrak"
            : sortBy === "nama"
              ? "nama penyedia"
              : sortBy === "n_instansi"
                ? "jumlah instansi pemberi kerja"
                : "jumlah kontrak"}{" "}
          (
          {sortBy === "nama"
            ? sortAsc
              ? "A ke Z"
              : "Z ke A"
            : sortAsc
              ? "terendah ke tertinggi"
              : "tertinggi ke terendah"}
          ).
        </p>

        <span className="inline-flex w-fit items-center rounded-[56px] bg-pure-white px-3.5 py-1.5 text-[11.5px] font-bold text-obsidian-shell">
          Deskriptif · Tanpa skor
        </span>
      </div>

      {pagedRows.length === 0 ? (
        <div className="mt-6 rounded-[20px] bg-pure-white p-8 text-center">
          <p className="font-display text-[17px] font-bold text-obsidian-shell">
            Tidak ada penyedia yang cocok dengan filter ini
          </p>
          <p className="mt-1 text-[14px] font-medium text-graphite-fill">
            Atur ulang kata kunci pencarian atau cakupan untuk melihat seluruh
            daftar penyedia.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-[56px] bg-neon-pulse px-6 py-2.5 text-[14px] font-bold text-obsidian-shell transition-opacity hover:opacity-90"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-4 lg:hidden">
            {pagedRows.map((vendor) => (
              <article
                key={vendor.id}
                className="rounded-[20px] bg-pure-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <EntityEmblem
                      kind="vendor"
                      id={vendor.id}
                      name={vendor.nama}
                      size="md"
                    />
                    <div className="min-w-0">
                      <h2 className="break-words font-display text-[16.5px] font-extrabold leading-[1.22] tracking-[-0.015em] text-obsidian-shell">
                        <Link
                          href={`/vendor/${vendor.id}`}
                          className="hover:underline"
                        >
                          {vendor.nama}
                        </Link>
                      </h2>
                      <p className="text-[12px] font-semibold text-graphite-fill">
                        {vendor.in_graph
                          ? "Masuk peta graf"
                          : "Di luar 400 node graf"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-[14px] bg-mint-frost p-3.5 text-[13px]">
                  <div>
                    <p className="text-[12px] font-bold uppercase text-graphite-fill">
                      Instansi
                    </p>
                    <p className="font-display text-[15px] font-extrabold tabular-nums text-obsidian-shell">
                      {vendor.n_instansi} pemda
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] font-bold uppercase text-graphite-fill">
                      Kontrak
                    </p>
                    <p className="font-display text-[15px] font-extrabold tabular-nums text-obsidian-shell">
                      {vendor.n_kontrak.toLocaleString("id-ID")}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] font-bold uppercase text-graphite-fill">
                      Total Nilai
                    </p>
                    <p className="font-display text-[15px] font-extrabold tabular-nums text-obsidian-shell">
                      {formatRupiahRingkas(vendor.total_nilai)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  {vendor.in_graph ? (
                    <Link
                      href={`/graf?node=${encodeURIComponent(vendor.id)}`}
                      className="inline-flex min-h-[44px] items-center rounded-[56px] bg-mint-frost px-4 py-2 text-[13px] font-bold text-obsidian-shell transition-colors hover:bg-mint-whisper"
                    >
                      Fokus di Graf
                    </Link>
                  ) : (
                    <span className="text-[12px] font-semibold text-graphite-fill">
                      Di luar 400 node graf
                    </span>
                  )}
                  <Link
                    href={`/vendor/${vendor.id}`}
                    aria-label={`Lihat profil ${vendor.nama}`}
                    className="inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-5 py-2 text-[13px] font-bold text-pure-white transition-opacity hover:opacity-90"
                  >
                    Buka Profil
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="scroll-rail mt-4 hidden overflow-x-auto rounded-[18px] bg-pure-white lg:block">
            <table className="w-full border-collapse text-left text-[13.5px]">
              <caption className="sr-only">
                Daftar penyedia barang dan jasa secara deskriptif tanpa skor
              </caption>
              <thead>
                <tr className="border-b border-fog-border bg-mint-frost/70 text-[12px] font-bold uppercase tracking-[0.06em] text-graphite-fill">
                  <th scope="col" className="px-5 py-3">
                    Penyedia
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Jumlah Instansi
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Kontrak
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Total Nilai Kontrak
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Rata-rata / HPS
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-fog-border">
                {pagedRows.map((vendor) => (
                  <tr
                    key={vendor.id}
                    className="transition-colors hover:bg-mint-frost/60"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3.5">
                        <EntityEmblem
                          kind="vendor"
                          id={vendor.id}
                          name={vendor.nama}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="font-display text-[15px] font-extrabold tracking-[-0.015em] text-obsidian-shell">
                            <Link
                              href={`/vendor/${vendor.id}`}
                              className="hover:underline"
                            >
                              {vendor.nama}
                            </Link>
                          </p>
                          <p className="text-[12px] font-semibold text-graphite-fill">
                            {vendor.in_graph
                              ? "Masuk peta graf"
                              : "Di luar 400 node graf"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-display font-extrabold tabular-nums text-obsidian-shell">
                      {vendor.n_instansi} pemda
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums text-obsidian-shell">
                      {vendor.n_kontrak.toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums text-obsidian-shell">
                      {formatRupiahRingkas(vendor.total_nilai)}
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-graphite-fill">
                      {vendor.rasio_rata_rata !== null
                        ? `${(vendor.rasio_rata_rata * 100).toLocaleString("id-ID", {
                            maximumFractionDigits: 1,
                          })}%`
                        : "-"}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {vendor.in_graph && (
                          <Link
                            href={`/graf?node=${encodeURIComponent(vendor.id)}`}
                            className="inline-flex min-h-[44px] items-center rounded-[56px] bg-mint-frost px-3.5 py-2 text-[12.5px] font-bold text-obsidian-shell transition-colors hover:bg-mint-whisper"
                          >
                            Graf
                          </Link>
                        )}
                        <Link
                          href={`/vendor/${vendor.id}`}
                          aria-label={`Lihat profil ${vendor.nama}`}
                          className="inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-4 py-2 text-[12.5px] font-bold text-pure-white transition-opacity hover:opacity-90"
                        >
                          Profil
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Navigasi halaman daftar penyedia"
              className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-fog-border pt-4"
            >
              <p className="text-[13px] font-semibold text-graphite-fill">
                Halaman {safePage} dari {totalPages}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex min-h-[44px] items-center rounded-[56px] bg-pure-white px-4 py-2 text-[13px] font-bold text-obsidian-shell transition-colors hover:bg-obsidian-shell hover:text-pure-white disabled:opacity-45 disabled:hover:bg-pure-white disabled:hover:text-obsidian-shell"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex min-h-[44px] items-center rounded-[56px] bg-obsidian-shell px-4 py-2 text-[13px] font-bold text-pure-white transition-opacity hover:opacity-90 disabled:opacity-45"
                >
                  Berikutnya
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
