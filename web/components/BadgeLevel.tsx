import type { TingkatPerhatian } from "@/lib/types";

interface BadgeLevelProps {
  tingkat: TingkatPerhatian | null;
}

export function BadgeLevel({ tingkat }: BadgeLevelProps) {
  if (tingkat === "tinggi") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[56px] bg-signal-yellow px-3.5 py-1.5 text-[12px] font-bold leading-none tracking-[0.01em] text-obsidian-shell">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3.5 w-3.5 shrink-0"
        >
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </svg>
        <span>Tinggi</span>
      </span>
    );
  }

  if (tingkat === "sedang") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[56px] bg-mint-whisper px-3.5 py-1.5 text-[12px] font-bold leading-none tracking-[0.01em] text-obsidian-shell">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3.5 w-3.5 shrink-0"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
        <span>Sedang</span>
      </span>
    );
  }

  if (tingkat === "rendah") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[56px] bg-graphite-fill px-3.5 py-1.5 text-[12px] font-bold leading-none tracking-[0.01em] text-pure-white">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3.5 w-3.5 shrink-0"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
        <span>Rendah</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-[56px] bg-fog-border px-3.5 py-1.5 text-[12px] font-bold leading-none tracking-[0.01em] text-obsidian-shell">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3.5 w-3.5 shrink-0"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M8 12h8" />
      </svg>
      <span>Data belum cukup</span>
    </span>
  );
}
