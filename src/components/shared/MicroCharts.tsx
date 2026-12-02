import { useId, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export interface SparkBarDatum {
  key: string;
  /** Relative height 0..100 */
  value: number;
  tone: "primary" | "secondary" | "muted";
}

export interface SparkBarsProps {
  items: readonly SparkBarDatum[];
  palette?: "attendance" | "brand";
  className?: string;
}

const BAR_PALETTES: Record<
  "attendance" | "brand",
  Record<SparkBarDatum["tone"], string>
> = {
  attendance: {
    primary: "var(--color-success-viz)",
    secondary: "var(--color-success-soft)",
    muted: "#EEF0F4",
  },
  brand: {
    primary: "var(--color-brand-600)",
    secondary: "var(--color-brand-300)",
    muted: "#EEF0F4",
  },
};

/**
 * Axis-free vertical bar micro-chart (Reference 3 "Successfully Task" card).
 * Strictly decorative (`aria-hidden`) — all values are read from card text.
 */
export function SparkBars({
  items,
  palette = "attendance",
  className,
}: SparkBarsProps) {
  if (items.length === 0) return null;

  const colors = BAR_PALETTES[palette];
  const width = 88;
  const height = 52;
  const count = items.length;
  const gap = count > 8 ? 3 : 4;
  const barWidth = Math.max(4, Math.min(9, (width - gap * (count - 1)) / count));
  const totalContentWidth = count * barWidth + (count - 1) * gap;
  const startX = width - totalContentWidth;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0 overflow-visible", className)}
    >
      {items.map((item, idx) => {
        const clamped = Math.max(12, Math.min(100, item.value));
        const barHeight = Math.round((clamped / 100) * (height - 4));
        const x = startX + idx * (barWidth + gap);
        const y = height - barHeight;

        return (
          <rect
            key={item.key}
            x={x}
            y={y}
            width={barWidth}
            height={barHeight}
            rx={Math.min(3, barWidth / 2)}
            fill={colors[item.tone]}
            className="animate-s04-bar"
            style={{ animationDelay: `${idx * 28}ms` }}
          />
        );
      })}
    </svg>
  );
}

export interface SparklineProps {
  values: readonly number[];
  className?: string;
}

/**
 * Axis-free smooth trend sparkline with flat solid brand-100 area fill
 * (Reference 3 "Course Completed" card — zero gradients).
 */
export function Sparkline({ values, className }: SparklineProps) {
  const gradId = useId().replace(/:/g, "");
  if (values.length === 0) return null;

  const width = 88;
  const height = 52;
  const padX = 5;
  const padTop = 7;
  const padBottom = 6;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = Math.max(12, maxVal - minVal);
  const floorVal = Math.max(0, minVal - range * 0.25);
  const ceilVal = Math.min(100, maxVal + range * 0.2);
  const span = Math.max(1, ceilVal - floorVal);

  const pts =
    values.length === 1
      ? [
          { x: padX, y: padTop + plotH * 0.5 },
          { x: width - padX, y: padTop + plotH * 0.5 },
        ]
      : values.map((v, idx) => ({
          x: padX + (idx / (values.length - 1)) * plotW,
          y: padTop + (1 - (v - floorVal) / span) * plotH,
        }));

  // Smooth monotone-like cubic Bezier path
  let linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cpX = ((p0.x + p1.x) / 2).toFixed(1);
    linePath += ` C ${cpX} ${p0.y.toFixed(1)}, ${cpX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  const last = pts[pts.length - 1];
  const first = pts[0];
  const areaPath = `${linePath} L ${last.x.toFixed(1)} ${height} L ${first.x.toFixed(1)} ${height} Z`;

  const strokeStyle = {
    "--stroke-len": "180",
    "--stroke-target": "0",
  } as CSSProperties;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0 overflow-visible", className)}
    >
      <defs>
        <linearGradient id={`${gradId}-wash`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5B50E5" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#5B50E5" stopOpacity="0.00" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId}-wash)`} />
      <path
        d={linePath}
        fill="none"
        stroke="var(--color-chart-student)"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="180"
        style={strokeStyle}
        className="animate-s04-stroke"
      />
      <circle
        cx={last.x}
        cy={last.y}
        r="3.2"
        fill="var(--color-chart-student)"
        stroke="#FFFFFF"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export interface MiniDonutSegment {
  key: string;
  value: number;
  color: string;
}

export interface MiniDonutProps {
  segments: readonly MiniDonutSegment[];
  size?: number;
  strokeWidth?: number;
  className?: string;
}

/**
 * Crisp segmented micro-donut (Reference 3 "Active Courses" card).
 * Uses clean gaps between non-zero segments with solid duotone/status fills.
 */
export function MiniDonut({
  segments,
  size = 54,
  strokeWidth = 7,
  className,
}: MiniDonutProps) {
  const active = segments.filter((s) => s.value > 0);
  const total = active.reduce((sum, s) => sum + s.value, 0);
  if (total === 0) return null;

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const gapLen = active.length > 1 ? 3.2 : 0;

  const computed = active.reduce<
    { key: string; color: string; arcLen: number; offset: number }[]
  >((acc, seg) => {
    const rawLen = (seg.value / total) * circumference;
    const arcLen = Math.max(2, rawLen - gapLen);
    const prevUsed =
      acc.length === 0
        ? 0
        : -acc[acc.length - 1].offset +
          ((active[acc.length - 1].value / total) * circumference);
    acc.push({
      key: seg.key,
      color: seg.color,
      arcLen,
      offset: -prevUsed,
    });
    return acc;
  }, []);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0 -rotate-90", className)}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--color-surface-muted)"
        strokeWidth={strokeWidth}
      />
      {computed.map((seg) => (
        <circle
          key={seg.key}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={seg.color}
          strokeWidth={strokeWidth}
          strokeDasharray={`${seg.arcLen.toFixed(2)} ${(circumference - seg.arcLen).toFixed(2)}`}
          strokeDashoffset={seg.offset.toFixed(2)}
          strokeLinecap="butt"
        />
      ))}
    </svg>
  );
}

export interface RankBarsProps {
  /** Student's standing percentile (0 = bottom, 100 = #1) */
  standingPercent: number;
  className?: string;
}

/**
 * Three ascending bars micro-visual (Reference 3 "Leaderboard" card).
 * Highlights the tier bar matching the student's cohort standing.
 */
export function RankBars({ standingPercent, className }: RankBarsProps) {
  const clamped = Math.max(0, Math.min(100, standingPercent));
  const activeTier = clamped >= 70 ? 2 : clamped >= 35 ? 1 : 0;

  const bars = [
    { key: "tier-1", height: 18, x: 18 },
    { key: "tier-2", height: 31, x: 38 },
    { key: "tier-3", height: 46, x: 58 },
  ];

  return (
    <svg
      width={80}
      height={52}
      viewBox="0 0 80 52"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0 overflow-visible", className)}
    >
      {bars.map((bar, idx) => {
        const fill =
          idx === activeTier
            ? "var(--color-brand-600)"
            : idx < activeTier
              ? "var(--color-brand-300)"
              : "var(--color-brand-100)";

        return (
          <rect
            key={bar.key}
            x={bar.x}
            y={52 - bar.height}
            width={14}
            height={bar.height}
            rx={4}
            fill={fill}
            className="animate-s04-bar"
            style={{ animationDelay: `${idx * 55}ms` }}
          />
        );
      })}
    </svg>
  );
}
