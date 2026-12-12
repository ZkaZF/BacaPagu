"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BadgeLevel } from "@/components/BadgeLevel";
import type {
  AgencySummary,
  GraphData,
  TingkatPerhatian,
} from "@/lib/types";

interface HomeInteractiveSectionProps {
  agencies: AgencySummary[];
  graph: GraphData;
}

type ActiveTab = "instansi" | "relasi";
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

function getMeterColorClass(tingkat: TingkatPerhatian | null): string {
  if (tingkat === "tinggi") return "bg-signal-yellow";
  if (tingkat === "sedang") return "bg-mint-whisper";
  return "bg-graphite-fill";
}

function getTipeLabel(tipe?: string): string {
  if (tipe === "provinsi") return "Pemerintah Provinsi";
  if (tipe === "kota") return "Pemerintah Kota";
  return "Instansi Publik";
}

const FILTER_OPTIONS: { value: FilterTingkat; label: string }[] = [
  { value: "semua", label: "Semua tingkat" },
  { value: "tinggi", label: "Tinggi" },
  { value: "sedang", label: "Sedang" },
  { value: "rendah", label: "Rendah" },
];

export function HomeInteractiveSection({
  agencies,
  graph,
}: HomeInteractiveSectionProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("instansi");
  const [filterTingkat, setFilterTingkat] = useState<FilterTingkat>("semua");

  const filteredAgencies = useMemo(() => {
    if (filterTingkat === "semua") return agencies;
    return agencies.filter((agency) => agency.tingkat === filterTingkat);
  }, [agencies, filterTingkat]);

  const nodeMap = useMemo(
    () => new Map(graph.nodes.map((node) => [node.id, node])),
    [graph.nodes]
  );

  return (
    <section
      id="ringkasan-contoh"
      className="rounded-[28px] bg-mint-frost p-6 text-obsidian-shell shadow-[var(--shadow-md)] sm:rounded-[60px] sm:p-12"
    >
      <div className="flex flex-col gap-6 border-b border-fog-border pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-graphite-fill">
            KONSOL DATA CONTOH · FASE 1 (T-05)
          </p>
          <h2 className="text-[28px] font-bold leading-[1.2] tracking-[-0.015em] text-obsidian-shell sm:text-[38px]">
            Jelajahi Instansi &amp; Relasi Contoh
          </h2>
          <p className="text-justify text-[16px] leading-[1.6] text-graphite-fill">
            Pilih tab atau saring tingkat perhatian di bawah, lalu klik kartu
            instansi atau penyedia untuk membuka halaman detailnya.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Mode tampilan data contoh"
          className="inline-flex w-fit items-center gap-1 rounded-[56px] border border-fog-border bg-pure-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "instansi"}
            onClick={() => setActiveTab("instansi")}
            className={`cursor-pointer rounded-[56px] px-5 py-2 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell ${
              activeTab === "instansi"
                ? "bg-neon-pulse text-obsidian-shell"
                : "text-graphite-fill hover:text-obsidian-shell"
            }`}
          >
            Sampel Instansi ({agencies.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "relasi"}
            onClick={() => setActiveTab("relasi")}
            className={`cursor-pointer rounded-[56px] px-5 py-2 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell ${
              activeTab === "relasi"
                ? "bg-neon-pulse text-obsidian-shell"
                : "text-graphite-fill hover:text-obsidian-shell"
            }`}
          >
            Relasi Graf ({graph.edges.length})
          </button>
        </div>
      </div>

      {activeTab === "instansi" ? (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter tingkat perhatian"
              className="flex flex-wrap items-center gap-2"
            >
              {FILTER_OPTIONS.map((option) => {
                const selected = filterTingkat === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFilterTingkat(option.value)}
                    className={`cursor-pointer rounded-[56px] px-4 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell ${
                      selected
                        ? "bg-obsidian-shell text-pure-white"
                        : "border border-stone-border bg-pure-white text-graphite-fill hover:border-obsidian-shell hover:text-obsidian-shell"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <Link
              href="/instansi"
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-obsidian-shell underline decoration-stone-border underline-offset-4 transition-colors hover:decoration-obsidian-shell"
            >
              <span>Buka tabel peringkat lengkap</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          {filteredAgencies.length === 0 ? (
            <div className="rounded-[20px] border border-fog-border bg-pure-white p-8 text-center">
              <p className="text-[16px] font-medium text-obsidian-shell">
                Tidak ada data untuk filter ini
              </p>
              <p className="mt-1 text-[14px] text-graphite-fill">
                Coba tampilkan semua tingkat perhatian untuk melihat seluruh
                instansi contoh.
              </p>
              <button
                type="button"
                onClick={() => setFilterTingkat("semua")}
                className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-[56px] bg-neon-pulse px-5 py-2.5 text-[14px] font-medium text-obsidian-shell transition-opacity hover:opacity-90"
              >
                Reset filter
              </button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {filteredAgencies.map((agency) => {
                const skor = agency.skor ?? 0;

                return (
                  <Link
                    key={agency.id}
                    href={`/instansi/${agency.id}`}
                    className="group flex h-full flex-col justify-between rounded-[20px] border border-fog-border bg-pure-white p-6 transition-colors hover:border-obsidian-shell focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[12px] font-medium text-graphite-fill">
                          {getTipeLabel(agency.tipe)}
                        </span>
                        <BadgeLevel tingkat={agency.tingkat} />
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-[21px] font-bold leading-[1.25] tracking-[-0.01em] text-obsidian-shell group-hover:underline">
                          {agency.nama}
                        </h3>
                        <p className="text-[13px] text-graphite-fill">
                          {agency.wilayah ?? "Contoh Wilayah"} · ID {agency.id}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 space-y-4">
                      <div className="grid grid-cols-2 gap-3 rounded-[10px] bg-mint-frost p-3.5">
                        <div className="space-y-0.5">
                          <p className="text-[11px] uppercase tracking-[0.04em] text-graphite-fill">
                            Total Nilai
                          </p>
                          <p className="text-[16px] font-semibold text-obsidian-shell">
                            {formatRupiahRingkas(agency.total_nilai)}
                          </p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[11px] uppercase tracking-[0.04em] text-graphite-fill">
                            Jumlah Paket
                          </p>
                          <p className="text-[16px] font-semibold text-obsidian-shell">
                            {agency.n_paket.toLocaleString("id-ID")} paket
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2 border-t border-fog-border pt-4">
                        <div className="flex items-baseline justify-between text-[14px]">
                          <span className="text-graphite-fill">
                            Skor pola contoh
                          </span>
                          <span className="font-bold text-obsidian-shell">
                            {agency.skor !== null
                              ? `${agency.skor} / 100`
                              : "—"}
                          </span>
                        </div>
                        <div
                          aria-hidden="true"
                          className="h-2 w-full overflow-hidden rounded-[56px] bg-mint-frost"
                        >
                          <div
                            className={`h-full rounded-[56px] ${getMeterColorClass(agency.tingkat)}`}
                            style={{
                              width: `${Math.min(Math.max(skor, 0), 100)}%`,
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between pt-1 text-[14px] font-semibold text-obsidian-shell">
                          <span>Lihat detail &amp; indikator</span>
                          <span aria-hidden="true">→</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="rounded-[20px] border border-graphite-fill bg-deep-abyss p-6 text-pure-white">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-mint-whisper">
                  PRATINJAU KONEKSI GRAPH.JSON
                </p>
                <p className="mt-1 text-[14px] text-fog-border">
                  Kanvas graf interaktif Cytoscape.js akan dipasang pada Fase 2
                  (T-07). Sementara ini kamu sudah bisa menelusuri relasi
                  instansi dan penyedia langsung ke halaman detailnya.
                </p>
              </div>
              <span className="inline-flex w-fit rounded-[56px] border border-stone-border bg-charcoal px-4 py-1.5 text-[12px] text-fog-border">
                {graph.nodes.length} node · {graph.edges.length} relasi
              </span>
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {graph.edges.map((edge) => {
                const sourceNode = nodeMap.get(edge.source);
                const targetNode = nodeMap.get(edge.target);

                return (
                  <div
                    key={`${edge.source}-${edge.target}`}
                    className="flex flex-col justify-between gap-3 rounded-[10px] border border-graphite-fill bg-charcoal p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        href={`/instansi/${edge.source}`}
                        className="text-[15px] font-medium text-pure-white hover:text-neon-pulse hover:underline"
                      >
                        {sourceNode?.label ?? edge.source}
                      </Link>
                      {edge.dominan && (
                        <span className="rounded-[56px] bg-signal-yellow px-3 py-1 text-[11px] font-medium text-obsidian-shell">
                          Hubungan dominan
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-fog-border">
                      <span>
                        Penyedia:{" "}
                        <Link
                          href={`/vendor/${edge.target}`}
                          className="font-medium text-mint-whisper hover:underline"
                        >
                          {targetNode?.label ?? edge.target}
                        </Link>
                      </span>
                      <span>
                        {formatRupiahRingkas(edge.value)} · {edge.count} kontrak
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
