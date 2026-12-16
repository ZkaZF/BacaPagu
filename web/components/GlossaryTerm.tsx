"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

const DEFINITIONS = {
  HPS: {
    judul: "HPS (Harga Perkiraan Sendiri)",
    arti: "Perkiraan harga wajar yang dihitung instansi; penawaran tidak boleh melebihinya.",
  },
  Pagu: {
    judul: "Pagu",
    arti: "Batas maksimal anggaran yang disediakan untuk sebuah kegiatan atau paket.",
  },
  PPID: {
    judul: "PPID",
    arti: "Pejabat yang melayani permintaan informasi publik di tiap instansi.",
  },
  ODbL: {
    judul: "ODbL (Open Database License)",
    arti: "Lisensi data terbuka sumber Opentender; data turunan wajib mencantumkan atribusi.",
  },
  Tender: {
    judul: "Tender",
    arti: "Lelang terbuka: beberapa penyedia bersaing menawar.",
  },
  LPSE: {
    judul: "LPSE",
    arti: "Layanan Pengadaan Secara Elektronik, portal tempat tender diumumkan.",
  },
} as const;

export type GlossaryKey = keyof typeof DEFINITIONS;

interface GlossaryTermProps {
  term: GlossaryKey;
  label?: string;
}

export function GlossaryTerm({ term, label }: GlossaryTermProps) {
  const [open, setOpen] = useState(false);
  const popoverId = useId();
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const definition = DEFINITIONS[term];

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  return (
    <span ref={wrapperRef} className="relative inline-block">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="-my-2.5 inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1 font-bold text-current underline decoration-dotted underline-offset-4"
      >
        {label ?? term}
      </button>
      {open && (
        <span
          id={popoverId}
          role="region"
          aria-label={`Arti istilah ${term}`}
          className="absolute left-0 top-full z-40 block w-64 max-w-[82vw] rounded-[12px] border border-graphite-fill bg-deep-abyss p-3 text-left text-[12.5px] font-medium leading-[1.48] text-pure-white shadow-[var(--shadow-md)] sm:left-1/2 sm:-translate-x-1/2"
        >
          <span className="block font-display text-[13px] font-bold text-mint-whisper">
            {definition.judul}
          </span>
          <span className="mt-1 block text-fog-border">{definition.arti}</span>
          <Link
            href="/metodologi#glosarium"
            className="mt-2 inline-flex min-h-[44px] items-center font-bold text-mint-whisper underline underline-offset-4"
          >
            Lihat glosarium lengkap
          </Link>
        </span>
      )}
    </span>
  );
}
