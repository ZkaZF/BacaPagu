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
  align?: "left" | "right";
}

const POPOVER_WIDTH_PX = 256;
const VIEWPORT_MARGIN_PX = 16;

export function GlossaryTerm({ term, label, align }: GlossaryTermProps) {
  const [open, setOpen] = useState(false);
  const [resolvedAlign, setResolvedAlign] = useState<"left" | "right">(
    align ?? "left"
  );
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
    const handleOutsideEvent = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && !wrapperRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handleOutsideEvent);
    document.addEventListener("mousedown", handleOutsideEvent);
    document.addEventListener("focusin", handleOutsideEvent);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handleOutsideEvent);
      document.removeEventListener("mousedown", handleOutsideEvent);
      document.removeEventListener("focusin", handleOutsideEvent);
    };
  }, [open]);

  const handleToggle = () => {
    if (!open && buttonRef.current && typeof window !== "undefined") {
      const rect = buttonRef.current.getBoundingClientRect();
      const canAlignLeft =
        rect.left + POPOVER_WIDTH_PX <= window.innerWidth - VIEWPORT_MARGIN_PX;
      const canAlignRight =
        rect.right - POPOVER_WIDTH_PX >= VIEWPORT_MARGIN_PX;

      if (align === "right") {
        setResolvedAlign(canAlignRight || !canAlignLeft ? "right" : "left");
      } else {
        setResolvedAlign(canAlignLeft || !canAlignRight ? "left" : "right");
      }
    }
    setOpen((prev) => !prev);
  };

  const smAlignClass =
    resolvedAlign === "right"
      ? "sm:right-0 sm:left-auto"
      : "sm:left-0 sm:right-auto";

  return (
    <span ref={wrapperRef} className="relative inline-block">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        onClick={handleToggle}
        className="-mx-1 -my-2.5 inline-flex min-h-[44px] cursor-pointer items-center justify-center px-1 font-bold text-current underline decoration-dotted underline-offset-4"
      >
        {label ?? term}
      </button>
      {open && (
        <span
          id={popoverId}
          role="region"
          aria-label={`Arti istilah ${term}`}
          className={`fixed inset-x-4 bottom-4 z-50 block rounded-[16px] border border-graphite-fill bg-deep-abyss p-4 text-left text-[13px] font-medium leading-[1.48] text-pure-white shadow-[var(--shadow-md)] sm:absolute sm:inset-x-auto sm:bottom-auto sm:top-full sm:z-40 sm:mt-2 sm:w-64 sm:max-w-[calc(100vw-2rem)] sm:rounded-[12px] sm:p-3 sm:text-[12.5px] ${smAlignClass}`}
        >
          <span className="flex items-start justify-between gap-2">
            <span className="block font-display text-[13.5px] font-bold text-mint-whisper sm:text-[13px]">
              {definition.judul}
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
              }}
              aria-label={`Tutup arti istilah ${term}`}
              className="-mr-1.5 -mt-2 inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[56px] text-[16px] font-bold text-fog-border transition-colors hover:bg-obsidian-shell hover:text-pure-white sm:hidden"
            >
              ×
            </button>
          </span>
          <span className="mt-1 block text-fog-border">{definition.arti}</span>
          <Link
            href="/metodologi#glosarium"
            onClick={() => setOpen(false)}
            className="mt-2 inline-flex min-h-[44px] items-center font-bold text-mint-whisper underline underline-offset-4"
          >
            Lihat glosarium lengkap
          </Link>
        </span>
      )}
    </span>
  );
}
