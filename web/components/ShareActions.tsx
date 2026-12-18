"use client";

import { useEffect, useRef, useState } from "react";

type CopyState = "idle" | "ok" | "error";

function currentUrlWithoutHash(): string {
  const { href, hash } = window.location;
  return hash ? href.slice(0, href.length - hash.length) : href;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // lanjut ke cadangan di bawah (mis. konteks non-HTTPS)
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Tombol "Salin tautan" + petunjuk cetak/simpan PDF (FR-14).
 * Tombol cetak memanggil window.print() (sama dengan Ctrl+P / ⌘+P);
 * hasilnya dirapikan oleh gaya @media print di globals.css.
 */
export function ShareActions() {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const handleCopy = async () => {
    const ok = await copyText(currentUrlWithoutHash());
    setState(ok ? "ok" : "error");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 3000);
  };

  return (
    <div className="no-print flex flex-col gap-2 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[2px] border border-mist bg-white px-3 py-2 text-[13px] font-medium text-pure-black transition-colors hover:border-pure-black sm:gap-2 sm:px-4 sm:text-[14px]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5" />
            <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5" />
          </svg>
          Salin tautan
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[2px] border border-mist bg-white px-3 py-2 text-[13px] font-medium text-pure-black transition-colors hover:border-pure-black sm:gap-2 sm:px-4 sm:text-[14px]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M6 9V3h12v6" />
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <rect x="6" y="14" width="12" height="8" rx="1" />
          </svg>
          Cetak / Simpan PDF
        </button>
        <span
          role="status"
          aria-live="polite"
          className="text-[13px] font-medium text-pure-black"
        >
          {state === "ok" && "Tautan disalin."}
          {state === "error" &&
            "Tautan belum bisa disalin otomatis. Salin dari bilah alamat browser."}
        </span>
      </div>
    </div>
  );
}
