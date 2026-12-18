"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

interface SiteHeaderProps {
  versiData: string;
  cakupan: string;
  isSample: boolean;
}

const BANNER_STORAGE_PREFIX = "bacapagu:banner-dismissed:";
const bannerListeners = new Set<() => void>();

function subscribeBanner(listener: () => void): () => void {
  bannerListeners.add(listener);
  const handleStorage = () => listener();
  window.addEventListener("storage", handleStorage);
  return () => {
    bannerListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function readBannerDismissed(storageKey: string): boolean {
  try {
    return window.localStorage.getItem(storageKey) === "1";
  } catch {
    return false;
  }
}

function persistBannerDismissed(storageKey: string): void {
  try {
    window.localStorage.setItem(storageKey, "1");
  } catch {
    // Abaikan jika penyimpanan browser dibatasi (mode privat).
  }
  bannerListeners.forEach((listener) => listener());
}

const DESKTOP_NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/graf", label: "Peta Graf" },
  { href: "/instansi", label: "Peringkat" },
  { href: "/bandingkan", label: "Bandingkan" },
  { href: "/vendor", label: "Penyedia" },
  { href: "/metodologi", label: "Metodologi" },
] as const;

const MOBILE_NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/graf", label: "Peta Graf" },
  { href: "/instansi", label: "Peringkat" },
  { href: "/bandingkan", label: "Bandingkan" },
  { href: "/vendor", label: "Penyedia" },
  { href: "/metodologi", label: "Metodologi" },
  { href: "/permohonan", label: "Buat Draf PPID" },
] as const;

export function SiteHeader({ versiData, cakupan, isSample }: SiteHeaderProps) {
  const pathname = usePathname();
  const storageKey = `${BANNER_STORAGE_PREFIX}${versiData}`;
  const bannerDismissedInStorage = useSyncExternalStore(
    subscribeBanner,
    () => readBannerDismissed(storageKey),
    () => false
  );
  const [bannerClosedLocal, setBannerClosedLocal] = useState(false);
  const bannerOpen = !bannerClosedLocal && !bannerDismissedInStorage;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  const handleCloseBanner = () => {
    setBannerClosedLocal(true);
    persistBannerDismissed(storageKey);
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const isPermohonanActive = isActive("/permohonan");

  return (
    <>
      {bannerOpen && (
        <div className="w-full bg-obsidian px-4 py-1.5 text-white sm:px-6 print:hidden">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[13px] font-medium leading-[1.35]">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 shrink-0 text-glacier-tint"
              >
                <rect x="3" y="3" width="18" height="18" rx="1" />
                <circle cx="12" cy="12" r="3" />
                <path d="M12 3v6M12 15v6M3 12h6M15 12h6" />
              </svg>
              <span>
                {isSample ? "Data contoh: " : ""}
                {cakupan} (Snapshot {versiData}) - Menampilkan pola statistik
                yang perlu dicek, bukan tuduhan.
              </span>
            </div>
            <button
              type="button"
              onClick={handleCloseBanner}
              aria-label="Tutup banner pengumuman"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] bg-transparent text-mist transition-colors hover:bg-graphite hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glacier-tint"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 w-full border-b border-mist bg-white print:hidden">
        <div className="mx-auto flex h-[64px] max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[2px] py-1"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border border-pure-black bg-pure-black text-white"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                <rect
                  x="3"
                  y="3"
                  width="18"
                  height="18"
                  stroke="#ffffff"
                  strokeWidth="1.75"
                />
                <circle cx="9" cy="15" r="2.2" fill="#ffffff" />
                <circle cx="15" cy="9" r="2.2" fill="#e2e7fc" />
                <path d="M10.5 13.5 13.5 10.5" stroke="#ffffff" strokeWidth="1.5" />
              </svg>
            </span>
            <span className="font-sans text-[18px] font-bold tracking-[-0.02em] text-pure-black">
              BacaPagu
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 md:flex lg:gap-2"
          >
            {DESKTOP_NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-[44px] items-center whitespace-nowrap rounded-[2px] px-2.5 py-2 text-[14px] font-medium transition-colors lg:px-3.5 ${
                    active
                      ? "bg-glacier-tint text-pure-black"
                      : "text-graphite hover:bg-paper hover:text-pure-black"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <Link
              href="/permohonan"
              aria-current={isPermohonanActive ? "page" : undefined}
              className={`inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[2px] px-5 py-2 text-[14px] font-medium transition-colors ${
                isPermohonanActive
                  ? "border border-pure-black bg-glacier-tint text-pure-black"
                  : "bg-pure-black text-white shadow-[var(--shadow-sm)] hover:bg-obsidian"
              }`}
            >
              Buat Draf PPID
            </Link>
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={
              mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"
            }
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] border px-3.5 text-[14px] font-medium transition-colors md:hidden ${
              mobileMenuOpen
                ? "border-pure-black bg-pure-black text-white"
                : "border-mist bg-white text-pure-black hover:border-pure-black"
            }`}
          >
            {mobileMenuOpen ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <line x1="4" x2="20" y1="6" y2="6" />
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="18" y2="18" />
              </svg>
            )}
            <span>{mobileMenuOpen ? "Tutup" : "Menu"}</span>
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-menu"
            aria-label="Navigasi mobile"
            className="border-t border-mist bg-white px-4 py-3 md:hidden"
          >
            <div className="mx-auto flex max-w-[1200px] flex-col gap-1">
              {MOBILE_NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-[44px] items-center rounded-[2px] px-3.5 py-2 text-[14px] font-medium transition-colors ${
                      active
                        ? "bg-pure-black text-white"
                        : "text-graphite hover:bg-paper hover:text-pure-black"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
