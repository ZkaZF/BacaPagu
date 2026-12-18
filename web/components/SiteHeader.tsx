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
        <div className="w-full bg-neon-pulse px-4 py-1.5 text-obsidian-shell sm:px-6 print:hidden">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[12.5px] font-bold leading-[1.35] tracking-[-0.01em] sm:text-[13px]">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 shrink-0"
              >
                <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9" />
                <path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5" />
                <circle cx="12" cy="12" r="2" />
                <path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5" />
                <path d="M19.1 4.9C23 8.8 23 15.1 19.1 19" />
              </svg>
              <span>
                {isSample ? "Data contoh · " : ""}
                {cakupan} · Snapshot {versiData} · Menampilkan pola yang perlu
                dicek, bukan tuduhan.
              </span>
            </div>
            <button
              type="button"
              onClick={handleCloseBanner}
              aria-label="Tutup banner pengumuman"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-transparent text-obsidian-shell transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian-shell"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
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

      <header className="sticky top-0 z-40 w-full border-b border-graphite-fill/50 bg-obsidian-shell print:hidden">
        <div className="mx-auto flex h-[62px] max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[10px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-deep-abyss"
            >
              <svg viewBox="0 0 28 28" className="h-7 w-7">
                <circle
                  cx="14"
                  cy="14"
                  r="11"
                  fill="none"
                  stroke="#3ddc91"
                  strokeWidth="2"
                />
                <circle
                  cx="14"
                  cy="14"
                  r="6"
                  fill="none"
                  stroke="#97ddbc"
                  strokeWidth="1.5"
                />
                <circle cx="14" cy="14" r="3.2" fill="#3ddc91" />
              </svg>
            </span>
            <span className="font-display text-[20px] font-extrabold tracking-[-0.03em] text-pure-white">
              BacaPagu
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-0.5 rounded-[56px] bg-deep-abyss p-1 md:flex lg:gap-1"
          >
            {DESKTOP_NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-[44px] items-center whitespace-nowrap rounded-[56px] px-2.5 py-2 text-[13px] font-bold tracking-[-0.015em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse lg:px-3.5 lg:text-[14px] ${
                    active
                      ? "bg-neon-pulse text-obsidian-shell"
                      : "text-fog-border hover:bg-obsidian-shell hover:text-pure-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              href="/permohonan"
              aria-current={isPermohonanActive ? "page" : undefined}
              className={`inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[56px] px-5 py-2.5 text-[14px] font-bold tracking-[-0.015em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse ${
                isPermohonanActive
                  ? "bg-mint-whisper text-obsidian-shell"
                  : "bg-neon-pulse text-obsidian-shell hover:opacity-90"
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
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[56px] px-4 text-[14px] font-bold transition-colors md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse ${
              mobileMenuOpen
                ? "bg-neon-pulse text-obsidian-shell"
                : "bg-deep-abyss text-pure-white hover:bg-graphite-fill"
            }`}
          >
            {mobileMenuOpen ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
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
                strokeWidth="2.4"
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
            className="border-t border-graphite-fill/60 bg-deep-abyss px-4 py-4 md:hidden"
          >
            <div className="mx-auto flex max-w-[1200px] flex-col gap-1.5">
              {MOBILE_NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-[44px] items-center rounded-[56px] px-4 py-2.5 text-[14px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-pulse ${
                      active
                        ? "bg-neon-pulse text-obsidian-shell"
                        : "text-fog-border hover:bg-obsidian-shell hover:text-pure-white"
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
