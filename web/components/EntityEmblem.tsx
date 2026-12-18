import {
  getAgencyEmblemSpec,
  getVendorEmblemSpec,
  type AgencySector,
  type VendorMotif,
} from "@/lib/entityEmblems";
import type { TingkatPerhatian } from "@/lib/types";

interface EntityEmblemProps {
  kind: "agency" | "vendor";
  id: string;
  name: string;
  tingkat?: TingkatPerhatian | null;
  size?: "sm" | "md" | "lg";
}

const SIZE_MAP = {
  sm: "h-9 w-9",
  md: "h-11 w-11",
  lg: "h-14 w-14",
} as const;

function AgencyVector({
  sector,
  stroke,
}: {
  sector: AgencySector;
  stroke: string;
}) {
  switch (sector) {
    case "pu":
      return (
        <>
          <path
            d="M14 33h28"
            stroke={stroke}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M18 33v-7c0-5.5 4.5-10 10-10s10 4.5 10 10v7"
            fill="none"
            stroke={stroke}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M23 33v-6a5 5 0 0 1 10 0v6"
            fill="none"
            stroke={stroke}
            strokeWidth="2.1"
          />
        </>
      );
    case "kesehatan":
      return (
        <>
          <rect x="24.5" y="15" width="7" height="19" rx="1.6" fill={stroke} />
          <rect x="18.5" y="21" width="19" height="7" rx="1.6" fill={stroke} />
        </>
      );
    case "perhubungan":
      return (
        <>
          <circle
            cx="28"
            cy="24.5"
            r="7.2"
            fill="none"
            stroke={stroke}
            strokeWidth="2.6"
          />
          <circle cx="28" cy="24.5" r="2.2" fill={stroke} />
          <path
            d="M13 21h7M15 26h5M36 21h7M36 26h5"
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </>
      );
    case "pendidikan":
      return (
        <>
          <path
            d="M15 19c4.5 0 9 1.6 13 4.5 4-2.9 8.5-4.5 13-4.5v13c-4.5 0-9 1.3-13 4-4-2.7-8.5-4-13-4V19Z"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M28 23.5v12.5" stroke={stroke} strokeWidth="2.1" />
        </>
      );
    default:
      return (
        <>
          <path
            d="M16 20l12-6 12 6"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19 23v9M25 23v9M31 23v9M37 23v9M15 34h26"
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </>
      );
  }
}

function VendorVector({ motif }: { motif: VendorMotif }) {
  const ink = "#1a1a1a";
  switch (motif) {
    case "arch":
      return (
        <>
          <path
            d="M15 33V20l13-7.5L41 20v13"
            fill="none"
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M21.5 33v-7.5L28 21.8l6.5 3.7V33"
            fill="none"
            stroke={ink}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </>
      );
    case "medhex":
      return (
        <>
          <polygon
            points="28,11 41,18.5 41,32.5 28,40 15,32.5 15,18.5"
            fill="none"
            stroke={ink}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <rect x="25.6" y="18" width="4.8" height="14.5" rx="1.2" fill={ink} />
          <rect x="20.8" y="22.8" width="14.4" height="4.8" rx="1.2" fill={ink} />
        </>
      );
    case "prism":
      return (
        <>
          <polygon
            points="28,12 42,34 14,34"
            fill="none"
            stroke={ink}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <polygon points="28,21 34.5,32 21.5,32" fill={ink} />
        </>
      );
    case "bars":
      return (
        <>
          <rect x="15" y="25" width="6" height="10" rx="1.4" fill={ink} />
          <rect x="25" y="19" width="6" height="16" rx="1.4" fill={ink} />
          <rect x="35" y="13" width="6" height="22" rx="1.4" fill={ink} />
        </>
      );
    case "diamond":
      return (
        <>
          <rect
            x="20"
            y="16"
            width="16"
            height="16"
            rx="3"
            transform="rotate(45 28 24)"
            fill="none"
            stroke={ink}
            strokeWidth="2.7"
          />
          <circle cx="28" cy="24" r="3.5" fill={ink} />
        </>
      );
    default:
      return (
        <>
          <circle
            cx="28"
            cy="24"
            r="10.5"
            fill="none"
            stroke={ink}
            strokeWidth="2.5"
          />
          <polygon points="28,15.5 31,24 28,32.5 25,24" fill={ink} />
        </>
      );
  }
}

export function EntityEmblem({
  kind,
  id,
  name,
  tingkat = null,
  size = "md",
}: EntityEmblemProps) {
  const sizeClass = SIZE_MAP[size];

  if (kind === "agency") {
    const spec = getAgencyEmblemSpec(name);
    const boxClass =
      tingkat === "tinggi"
        ? "print-badge-dark border-pure-black bg-obsidian"
        : tingkat === "sedang"
          ? "border-signal-blue/45 bg-glacier-tint"
          : "border-mist bg-paper";
    const stroke =
      tingkat === "tinggi" ? "#ffffff" : "#1a1a1a";

    return (
      <span
        aria-hidden="true"
        title={`Emblem ilustratif ${spec.sectorLabel}`}
        className={`inline-flex shrink-0 items-center justify-center rounded-[2px] border ${boxClass} ${sizeClass}`}
      >
        <svg viewBox="0 0 56 56" className="h-[84%] w-[84%]">
          <path
            d="M28 4L46 10.5v15.8c0 11.4-7.8 20.5-18 24.7C17.8 46.8 10 37.7 10 26.3V10.5L28 4Z"
            fill="none"
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <AgencyVector sector={spec.sector} stroke={stroke} />
          <text
            x="28"
            y="45.5"
            textAnchor="middle"
            fontFamily="var(--font-sans), sans-serif"
            fontSize="10"
            fontWeight="700"
            letterSpacing="0.5"
            fill={stroke}
          >
            {spec.monogram}
          </text>
        </svg>
      </span>
    );
  }

  const spec = getVendorEmblemSpec(id, name);
  return (
    <span
      aria-hidden="true"
      title={`Logo ilustratif penyedia (${spec.entityType})`}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-mist bg-white ${sizeClass}`}
    >
      <svg viewBox="0 0 56 56" className="h-[88%] w-[88%]">
        <VendorVector motif={spec.motif} />
        <rect x="16" y="38" width="24" height="11.5" rx="2" fill="#1a1a1a" />
        <text
          x="28"
          y="46.4"
          textAnchor="middle"
          fontFamily="var(--font-sans), sans-serif"
          fontSize="9"
          fontWeight="700"
          letterSpacing="0.7"
          fill="#ffffff"
        >
          {spec.monogram}
        </text>
      </svg>
    </span>
  );
}
