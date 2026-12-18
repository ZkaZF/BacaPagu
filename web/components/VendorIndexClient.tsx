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
    <section className="rounded-[2px] border border-mist bg-white p-4 text-obsidian sm:p-6">
      <div className="flex flex-col gap-4 border-b border-mist pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="w-full space-y-1.5 lg:w-auto">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
            Saring daftar penyedia (deskriptif)
          </p>
          <div
            role="group"
            aria-label="Saring daftar penyedia"
            className="grid w-full grid-cols-3 gap-0.5 rounded-[2px] border border-mist bg-paper p-0.5 sm:inline-flex sm:w-fit"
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
                  className={`flex min-h-[44px] items-center justify-center rounded-[2px] px-1.5 py-1.5 text-center text-[11px] font-medium leading-[1.2] transition-colors sm:px-3.5 sm:text-[13px] ${
                    active
                      ? "bg-pure-black text-white"
                      : "bg-transparent text-graphite hover:bg-white hover:text-pure-black"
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
              className="block text-[12px] font-medium uppercase tracking-[0.06em] text-iron"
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
              className="min-h-[44px] w-full rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[14px] font-normal text-pure-black placeholder:text-slate focus:border-pure-black sm:w-64"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
              Urutkan daftar
            </p>
            <div
              role="group"
              aria-label="Urutkan daftar penyedia"
              className="grid w-full grid-cols-2 gap-0.5 rounded-[2px] border border-mist bg-paper p-0.5 sm:inline-flex sm:w-fit"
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
                    className={`flex min-h-[44px] items-center justify-center rounded-[2px] px-1.5 py-1.5 text-center text-[11px] font-medium leading-[1.2] transition-colors sm:px-3.5 sm:text-[13px] ${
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

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p aria-live="polite" className="text-[13px] font-medium text-iron">
          Menampilkan {showingFrom.toLocaleString("id-ID")}-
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

        <span className="inline-flex w-fit items-center rounded-[2px] border border-mist bg-paper px-3 py-1 text-[12px] font-medium text-graphite">
          Deskriptif / Tanpa skor
        </span>
      </div>

      {pagedRows.length === 0 ? (
        <div className="mt-6 rounded-[2px] border border-mist bg-paper p-8 text-center">
          <p className="font-sans text-[17px] font-bold text-pure-black">
            Tidak ada penyedia yang cocok dengan filter ini
          </p>
          <p className="mt-1 text-[14px] font-normal text-iron">
            Atur ulang kata kunci pencarian atau cakupan untuk melihat seluruh
            daftar penyedia.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-[2px] bg-pure-black px-5 py-2.5 text-[14px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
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
                className="rounded-[2px] border border-mist bg-white p-4"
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
                      <h2 className="break-words font-sans text-[16px] font-bold leading-[1.28] text-pure-black">
                        <Link
                          href={`/vendor/${vendor.id}`}
                          className="hover:underline"
                        >
                          {vendor.nama}
                        </Link>
                      </h2>
                      <p className="text-[12px] font-medium text-iron">
                        {vendor.in_graph
                          ? "Masuk peta graf"
                          : "Di luar 400 node graf"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1.25fr)] gap-2 rounded-[2px] border border-mist bg-paper p-2.5 text-[13px] sm:p-3">
                  <div>
                    <p className="text-[11.5px] font-medium uppercase text-iron">
                      Instansi
                    </p>
                    <p className="whitespace-nowrap font-sans text-[13px] font-bold tabular-nums text-pure-black sm:text-[14.5px]">
                      {vendor.n_instansi} pemda
                    </p>
                  </div>
                  <div>
                    <p className="text-[11.5px] font-medium uppercase text-iron">
                      Kontrak
                    </p>
                    <p className="whitespace-nowrap font-sans text-[13px] font-bold tabular-nums text-pure-black sm:text-[14.5px]">
                      {vendor.n_kontrak.toLocaleString("id-ID")}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11.5px] font-medium uppercase text-iron">
                      Total Nilai
                    </p>
                    <p className="whitespace-nowrap font-sans text-[13px] font-bold tabular-nums text-pure-black sm:text-[14.5px]">
                      {formatRupiahRingkas(vendor.total_nilai)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  {vendor.in_graph ? (
                    <Link
                      href={`/graf?node=${encodeURIComponent(vendor.id)}`}
                      className="inline-flex min-h-[44px] items-center rounded-[2px] border border-mist bg-white px-4 py-2 text-[13px] font-medium text-pure-black transition-colors hover:border-pure-black"
                    >
                      Fokus di Graf
                    </Link>
                  ) : (
                    <span className="text-[12px] font-medium text-iron">
                      Di luar 400 node graf
                    </span>
                  )}
                  <Link
                    href={`/vendor/${vendor.id}`}
                    aria-label={`Lihat profil ${vendor.nama}`}
                    className="inline-flex min-h-[44px] items-center rounded-[2px] bg-pure-black px-5 py-2 text-[13px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
                  >
                    Buka Profil
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="scroll-rail mt-4 hidden overflow-x-auto rounded-[2px] border border-mist bg-white lg:block">
            <table className="w-full border-collapse text-left text-[13.5px]">
              <caption className="sr-only">
                Daftar penyedia barang dan jasa secara deskriptif tanpa skor
              </caption>
              <thead>
                <tr className="border-b border-mist bg-paper text-[12px] font-medium uppercase tracking-[0.06em] text-iron">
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
              <tbody className="divide-y divide-mist">
                {pagedRows.map((vendor) => (
                  <tr
                    key={vendor.id}
                    className="transition-colors hover:bg-paper"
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
                          <p className="font-sans text-[14.5px] font-bold text-pure-black">
                            <Link
                              href={`/vendor/${vendor.id}`}
                              className="hover:underline"
                            >
                              {vendor.nama}
                            </Link>
                          </p>
                          <p className="text-[12px] font-medium text-iron">
                            {vendor.in_graph
                              ? "Masuk peta graf"
                              : "Di luar 400 node graf"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-pure-black">
                      {vendor.n_instansi} pemda
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-pure-black">
                      {vendor.n_kontrak.toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-pure-black">
                      {formatRupiahRingkas(vendor.total_nilai)}
                    </td>
                    <td className="px-4 py-3 font-medium tabular-nums text-graphite">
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
                            className="inline-flex min-h-[44px] items-center rounded-[2px] border border-mist bg-white px-3.5 py-2 text-[12.5px] font-medium text-pure-black transition-colors hover:border-pure-black"
                          >
                            Graf
                          </Link>
                        )}
                        <Link
                          href={`/vendor/${vendor.id}`}
                          aria-label={`Lihat profil ${vendor.nama}`}
                          className="inline-flex min-h-[44px] items-center rounded-[2px] bg-pure-black px-4 py-2 text-[12.5px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian"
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
              className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-mist pt-4"
            >
              <p className="text-[13px] font-medium text-iron">
                Halaman {safePage} dari {totalPages}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex min-h-[44px] items-center rounded-[2px] border border-mist bg-white px-4 py-2 text-[13px] font-medium text-pure-black transition-colors hover:border-pure-black disabled:opacity-45 disabled:hover:border-mist"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex min-h-[44px] items-center rounded-[2px] bg-pure-black px-4 py-2 text-[13px] font-medium text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-obsidian disabled:opacity-45"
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
