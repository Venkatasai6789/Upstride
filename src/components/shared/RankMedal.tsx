import { cn } from "@/lib/utils";

export interface RankMedalProps {
  rank: 1 | 2 | 3;
  size?: "sm" | "md";
  className?: string;
}

const MEDAL_PALETTE: Record<
  1 | 2 | 3,
  { fill: string; rim: string; inner: string; text: string }
> = {
  1: {
    fill: "var(--color-medal-gold)",
    rim: "var(--color-medal-gold-rim)",
    inner: "#F8CF78",
    text: "var(--color-medal-gold-text)",
  },
  2: {
    fill: "var(--color-medal-silver)",
    rim: "var(--color-medal-silver-rim)",
    inner: "#DDE2E9",
    text: "var(--color-medal-silver-text)",
  },
  3: {
    fill: "var(--color-medal-bronze)",
    rim: "var(--color-medal-bronze-rim)",
    inner: "#EBB894",
    text: "var(--color-medal-bronze-text)",
  },
};

/**
 * Reference 2 inspired geometric rank shield for 1st / 2nd / 3rd places.
 * - Pure flat vector geometry (zero gradients), crisp rim, WCAG AA numeral contrast (>= 6.5:1).
 * - Always decorative (`aria-hidden="true"`) and paired with visible ordinal text ("1st", "2nd", "3rd").
 */
export function RankMedal({ rank, size = "md", className }: RankMedalProps) {
  const palette = MEDAL_PALETTE[rank];
  const dims = size === "sm" ? { w: 18, h: 20 } : { w: 20, h: 22 };

  return (
    <svg
      width={dims.w}
      height={dims.h}
      viewBox="0 0 22 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
    >
      {/* Outer shield silhouette */}
      <path
        d="M11 1.5L19.5 4.75V12.1C19.5 17.05 15.85 20.85 11 22.5C6.15 20.85 2.5 17.05 2.5 12.1V4.75L11 1.5Z"
        fill={palette.fill}
        stroke={palette.rim}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Crisp inner facet highlight (flat solid stroke, zero gradient) */}
      <path
        d="M11 3.7L17.4 6.15V12C17.4 15.8 14.6 18.75 11 20.15C7.4 18.75 4.6 15.8 4.6 12V6.15L11 3.7Z"
        stroke={palette.inner}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <text
        x="11"
        y="15.3"
        textAnchor="middle"
        fill={palette.text}
        fontSize="10.5"
        fontWeight="700"
        style={{
          fontFamily: "var(--font-sans)",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {rank}
      </text>
    </svg>
  );
}
