import { useId, useMemo, useState } from "react";
import { GraduationCap } from "lucide-react";
import { usePortalData } from "@/app/portal-context";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getBloomBand, getBloomExtent } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type {
  BloomBand,
  SixPetalMetric,
  SixPetalMetricKey,
} from "@/types/dashboard";

export interface LearnerTrendsProps {
  className?: string;
}

interface SegmentSpec {
  key: SixPetalMetricKey;
  angleDeg: number;
  labelLines: [string, string];
}

/**
 * Six clockwise petals matching Reference 1's organic soft-bloom flower geometry (60° spacing).
 * Verified S04 indicators only — never fabricates "Focus Time" or "Motivation".
 */
const SEGMENT_SPECS: readonly SegmentSpec[] = [
  {
    key: "assessment_engagement",
    angleDeg: 0, // 12 o'clock
    labelLines: ["Assessment", "Engagement"],
  },
  {
    key: "learning_consistency",
    angleDeg: 60, // 2 o'clock
    labelLines: ["Learning", "Consistency"],
  },
  {
    key: "roadmap_completion",
    angleDeg: 120, // 4 o'clock
    labelLines: ["Roadmap", "Completion"],
  },
  {
    key: "performance_growth",
    angleDeg: 180, // 6 o'clock
    labelLines: ["Performance", "Growth"],
  },
  {
    key: "knowledge_retention",
    angleDeg: 240, // 8 o'clock
    labelLines: ["Knowledge", "Retention"],
  },
  {
    key: "attendance_rate",
    angleDeg: 300, // 10 o'clock
    labelLines: ["Attendance", "Rate"],
  },
] as const;

const BAND_LABELS: Record<BloomBand, string> = {
  strong: "Strong",
  steady: "Steady",
  focus: "Needs focus",
};

const CX = 190;
const CY = 186;
const HUB_RADIUS = 25;
const OUTER_RADIUS = 152;
const LABEL_RADIUS = 94;

/**
 * Reference 1 soft-lobed rounded cloud petal (pointing straight up at 0°).
 * - Plush rounded outer shoulders and gentle crown instead of hard polygonal pie slices.
 * - Clean airy ~7px channel between neighboring petals while maintaining a generous
 *   inscribed clear zone around r = 94 for crisp upright labels.
 */
const PETAL_LOCAL_PATH =
  "M -11 -24.5 L -55 -101.5 C -64.5 -118.5, -52.5 -143.5, -24 -148.5 C -8 -151.3, 8 -151.3, 24 -148.5 C 52.5 -143.5, 64.5 -118.5, 55 -101.5 L 11 -24.5 Q 0 -27.5, -11 -24.5 Z";

function getLabelCenter(angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((CX + LABEL_RADIUS * Math.sin(rad)).toFixed(2)),
    y: Number((CY - LABEL_RADIUS * Math.cos(rad)).toFixed(2)),
  };
}

interface GradientStopSpec {
  offset: string;
  color: string;
  opacity: number;
}

/**
 * Exact Reference 1 center-out botanical watercolor stops:
 * - Strong (>= 80): warm pastel coral-apricot core -> golden butter -> luminous soft mint feather
 * - Steady (60-79): warm pastel coral-apricot core -> warm honey-amber -> pale butter feather
 * - Needs focus (< 60): soft coral-salmon core -> warm peach blush -> airy mist fade
 */
function getBloomStops(band: BloomBand): readonly GradientStopSpec[] {
  switch (band) {
    case "strong":
      return [
        { offset: "0%", color: "#FFA488", opacity: 0.94 },
        { offset: "34%", color: "#FBC180", opacity: 0.9 },
        { offset: "58%", color: "#EDE087", opacity: 0.86 },
        { offset: "80%", color: "#A9EBA3", opacity: 0.86 },
        { offset: "94%", color: "#CBF7C5", opacity: 0.42 },
        { offset: "100%", color: "#F3F5FA", opacity: 0 },
      ];
    case "steady":
      return [
        { offset: "0%", color: "#FFA287", opacity: 0.94 },
        { offset: "40%", color: "#FCBA7D", opacity: 0.88 },
        { offset: "72%", color: "#F6DA84", opacity: 0.82 },
        { offset: "91%", color: "#FCE8AC", opacity: 0.36 },
        { offset: "100%", color: "#F3F5FA", opacity: 0 },
      ];
    case "focus":
      return [
        { offset: "0%", color: "#F99384", opacity: 0.96 },
        { offset: "44%", color: "#FAA983", opacity: 0.88 },
        { offset: "72%", color: "#FCC694", opacity: 0.62 },
        { offset: "90%", color: "#FDE2BD", opacity: 0.24 },
        { offset: "100%", color: "#F3F5FA", opacity: 0 },
      ];
  }
}

interface ResolvedSegment {
  spec: SegmentSpec;
  metric: SixPetalMetric;
  center: { x: number; y: number };
  band: BloomBand | null;
  extent: number | null;
  bloomRadius: number | null;
  isUnavailable: boolean;
}

/**
 * Reference 1 Learner Trends signature six-petal bloom:
 * - Six soft rounded cloud petals on airy #F3F5FA pearl mist.
 * - Center-out luminous coral -> apricot -> butter -> mint radial watercolor bloom
 *   scaled proportionally to each verified S04 indicator.
 * - Floating pure-white center hub with soft ambient shadow and crisp deep-ink cap icon.
 * - Interactive Radix Tooltips + full sr-only accessible summary list (WCAG 2.2 AA).
 */
export function LearnerTrends({ className }: LearnerTrendsProps) {
  const { metrics } = usePortalData();
  const uid = useId().replace(/:/g, "");
  const [hoveredKey, setHoveredKey] = useState<SixPetalMetricKey | null>(null);
  const [focusedKey, setFocusedKey] = useState<SixPetalMetricKey | null>(null);
  const [pinnedKey, setPinnedKey] = useState<SixPetalMetricKey | null>(null);

  const segments = useMemo<ResolvedSegment[]>(() => {
    const metricMap = new Map(metrics.sixPetals.map((m) => [m.key, m]));
    return SEGMENT_SPECS.map((spec) => {
      const metric: SixPetalMetric = metricMap.get(spec.key) ?? {
        key: spec.key,
        label: `${spec.labelLines[0]} ${spec.labelLines[1]}`,
        shortLabel: spec.labelLines[1],
        value: null,
        displayValue: "—",
        unit: spec.key === "performance_growth" ? "pp" : "%",
        visualExtent: null,
        definition: "Published records are required to compute this indicator.",
        periodLabel: "Insufficient data",
        unavailableReason: "Insufficient data",
        accentHex: "#5B5772",
        tintHex: "#F3F5FA",
      };

      const band = getBloomBand(metric);
      const extent = getBloomExtent(metric);
      const isUnavailable =
        metric.value === null || band === null || extent === null;

      // Scale radial bloom smoothly between hub and outer petal edge so strong
      // indicators softly kiss the petal crown while lower values glow warmly into mid-petal
      const scaledExtent =
        extent !== null
          ? Math.min(0.98, Math.max(0.56, extent * 0.8 + 0.21))
          : null;
      const bloomRadius =
        scaledExtent !== null
          ? Number(
              (HUB_RADIUS + scaledExtent * (OUTER_RADIUS - HUB_RADIUS)).toFixed(1)
            )
          : null;

      return {
        spec,
        metric,
        center: getLabelCenter(spec.angleDeg),
        band,
        extent,
        bloomRadius,
        isUnavailable,
      };
    });
  }, [metrics.sixPetals]);

  return (
    <section
      id="learner-trends"
      aria-labelledby="learner-trends-heading"
      className={cn(
        "s04-card flex h-full min-w-0 flex-col justify-between p-5 sm:p-6",
        className
      )}
    >
      {/* Clean Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h2
            id="learner-trends-heading"
            className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink"
          >
            Learner trends
          </h2>
          <MetricInfoTooltip
            label="Six verified S04 indicators"
            definition="Each petal blooms outward from the hub in proportion to your verified score. Hover or focus any petal for its exact formula and scope."
            periodLabel="Published Section S04 records"
          />
        </div>
      </div>

      {/* Reference 1 Luminous Six-Petal Botanical Bloom SVG */}
      <div className="my-2 flex w-full min-w-0 flex-1 items-center justify-center">
        <svg
          viewBox="26 22 328 328"
          role="img"
          aria-labelledby="learner-trends-svg-title learner-trends-svg-desc"
          className="h-auto w-full max-w-[336px] select-none overflow-visible"
        >
          <title id="learner-trends-svg-title">
            Learner trends six-petal visualization
          </title>
          <desc id="learner-trends-svg-desc">
            Six verified indicators arranged clockwise around a central hub:
            Assessment Engagement, Learning Consistency, Roadmap Completion,
            Performance Growth in percentage points, Knowledge Retention, and
            Attendance Rate. Hover, focus, or select any petal to inspect its
            formula and scope.
          </desc>

          <defs>
            {/* Soft feather blur for silk-smooth watercolor radial transitions */}
            <filter
              id={`${uid}-bloom-soft`}
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
              <feGaussianBlur stdDeviation="4.5" />
            </filter>

            {/* Floating center hub ambient shadow matching Reference 1 */}
            <filter
              id={`${uid}-hub-shadow`}
              x="-40%"
              y="-40%"
              width="180%"
              height="180%"
            >
              <feDropShadow
                dx="0"
                dy="2"
                stdDeviation="4.5"
                floodColor="#14151A"
                floodOpacity="0.10"
              />
            </filter>

            {segments.map((seg) => (
              <clipPath
                key={`clip-${seg.spec.key}`}
                id={`${uid}-clip-${seg.spec.key}`}
              >
                <path
                  d={PETAL_LOCAL_PATH}
                  transform={`translate(${CX} ${CY}) rotate(${seg.spec.angleDeg})`}
                />
              </clipPath>
            ))}

            {segments.map((seg) => {
              if (seg.isUnavailable || !seg.band || seg.bloomRadius === null) {
                return null;
              }
              const stops = getBloomStops(seg.band);
              return (
                <radialGradient
                  key={`grad-${seg.spec.key}`}
                  id={`${uid}-grad-${seg.spec.key}`}
                  gradientUnits="userSpaceOnUse"
                  cx={CX}
                  cy={CY}
                  r={seg.bloomRadius}
                >
                  {stops.map((stop) => (
                    <stop
                      key={`${seg.spec.key}-${stop.offset}`}
                      offset={stop.offset}
                      stopColor={stop.color}
                      stopOpacity={stop.opacity}
                    />
                  ))}
                </radialGradient>
              );
            })}
          </defs>

          {/* Interactive Six Petals */}
          <g data-layer="petals">
            {segments.map((seg, idx) => {
              const isHovered = hoveredKey === seg.spec.key;
              const isFocused = focusedKey === seg.spec.key;
              const isPinned = pinnedKey === seg.spec.key;
              const isHighlighted = isHovered || isFocused || isPinned;
              const ariaValue = seg.isUnavailable
                ? "Insufficient data"
                : seg.metric.displayValue;

              return (
                <Tooltip
                  key={seg.spec.key}
                  open={isHovered || isFocused || isPinned}
                  onOpenChange={(open) => {
                    if (!open && pinnedKey === seg.spec.key) {
                      setPinnedKey(null);
                    }
                  }}
                >
                  <TooltipTrigger asChild>
                    <g
                      role="button"
                      tabIndex={0}
                      aria-label={`${seg.metric.label}: ${ariaValue}. ${seg.metric.periodLabel}.`}
                      onMouseEnter={() => setHoveredKey(seg.spec.key)}
                      onMouseLeave={() =>
                        setHoveredKey((prev) =>
                          prev === seg.spec.key ? null : prev
                        )
                      }
                      onFocus={() => setFocusedKey(seg.spec.key)}
                      onBlur={() => {
                        setFocusedKey((prev) =>
                          prev === seg.spec.key ? null : prev
                        );
                        setPinnedKey((prev) =>
                          prev === seg.spec.key ? null : prev
                        );
                      }}
                      onClick={() =>
                        setPinnedKey((prev) =>
                          prev === seg.spec.key ? null : seg.spec.key
                        )
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setPinnedKey((prev) =>
                            prev === seg.spec.key ? null : seg.spec.key
                          );
                        } else if (e.key === "Escape") {
                          setPinnedKey(null);
                        }
                      }}
                      className="cursor-pointer outline-none"
                    >
                      {/* Base airy pearl-mist petal cushion */}
                      <path
                        d={PETAL_LOCAL_PATH}
                        transform={`translate(${CX} ${CY}) rotate(${seg.spec.angleDeg})`}
                        fill="var(--color-bloom-base)"
                        stroke={
                          seg.isUnavailable ? "#D7D4E6" : "rgba(234,232,243,0.45)"
                        }
                        strokeWidth={seg.isUnavailable ? 1.25 : 0.75}
                        strokeDasharray={seg.isUnavailable ? "4 3" : undefined}
                      />

                      {/* Luminous Reference 1 center-out pastel radial bloom clipped to petal */}
                      {!seg.isUnavailable &&
                        seg.band &&
                        seg.bloomRadius !== null && (
                          <g clipPath={`url(#${uid}-clip-${seg.spec.key})`}>
                            <circle
                              cx={CX}
                              cy={CY}
                              r={seg.bloomRadius}
                              fill={`url(#${uid}-grad-${seg.spec.key})`}
                              filter={`url(#${uid}-bloom-soft)`}
                              className="animate-s04-bloom"
                              style={{
                                transformOrigin: `${CX}px ${CY}px`,
                                transformBox: "view-box",
                                animationDelay: `${idx * 45}ms`,
                              }}
                            />
                          </g>
                        )}

                      {/* Refined soft iris hover / keyboard focus contour */}
                      <path
                        d={PETAL_LOCAL_PATH}
                        transform={`translate(${CX} ${CY}) rotate(${seg.spec.angleDeg})`}
                        fill="none"
                        stroke={
                          isFocused
                            ? "#5B50E5"
                            : isHighlighted
                              ? "#6C61EE"
                              : "transparent"
                        }
                        strokeWidth={isFocused ? 2.2 : 1.5}
                        className="transition-[stroke] duration-150 ease-out"
                      />

                      {/* Upright centered numeric value + 2-line label (WCAG AA verified >= 5.3:1) */}
                      <text
                        x={seg.center.x}
                        y={seg.center.y - 7}
                        textAnchor="middle"
                        fill={seg.isUnavailable ? "#555D6E" : "#14151A"}
                        fontSize="15.5"
                        fontWeight="700"
                        letterSpacing="-0.02em"
                        pointerEvents="none"
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {seg.isUnavailable ? "—" : seg.metric.displayValue}
                      </text>
                      <text
                        x={seg.center.x}
                        y={seg.center.y + 9}
                        textAnchor="middle"
                        fill="#373D4A"
                        fontSize="10.75"
                        fontWeight="500"
                        pointerEvents="none"
                        style={{ fontFamily: "var(--font-sans)" }}
                      >
                        <tspan x={seg.center.x} dy="0">
                          {seg.spec.labelLines[0]}
                        </tspan>
                        <tspan x={seg.center.x} dy="13">
                          {seg.spec.labelLines[1]}
                        </tspan>
                      </text>
                    </g>
                  </TooltipTrigger>

                  <TooltipContent
                    side="top"
                    sideOffset={8}
                    className="max-w-[264px] flex-col items-start gap-1.5 rounded-[10px] border border-border bg-surface p-3.5 text-left text-text-primary s04-popover-elevation [&>svg]:bg-surface [&>svg]:fill-surface"
                  >
                    <div className="flex w-full items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-ink">
                        {seg.metric.label}
                      </span>
                      <span className="text-xs font-bold text-ink tabular-nums">
                        {seg.isUnavailable ? "—" : seg.metric.displayValue}
                      </span>
                    </div>
                    <p className="text-xs leading-[17px] font-normal text-text-secondary">
                      {seg.metric.definition}
                    </p>
                    <div className="flex w-full items-center justify-between gap-2 border-t border-border-subtle pt-1.5 text-[11px] text-text-supporting tabular-nums">
                      <span>
                        {seg.isUnavailable && seg.metric.unavailableReason
                          ? seg.metric.unavailableReason
                          : seg.metric.periodLabel}
                      </span>
                      {seg.band && (
                        <span className="font-semibold text-brand-700">
                          {BAND_LABELS[seg.band]}
                        </span>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </g>

          {/* Reference 1 Floating Pure-White Center Hub + Deep Ink Academic Icon */}
          <g data-layer="center-hub" pointerEvents="none">
            <circle
              cx={CX}
              cy={CY}
              r={HUB_RADIUS}
              fill="#FFFFFF"
              filter={`url(#${uid}-hub-shadow)`}
            />
            <GraduationCap
              x={CX - 9.5}
              y={CY - 9.5}
              width={19}
              height={19}
              stroke="#14151A"
              strokeWidth={1.9}
              aria-hidden="true"
            />
          </g>
        </svg>
      </div>

      {/* Screen-reader accessible summary list */}
      <ul className="sr-only" aria-label="All six learner trends indicators">
        {segments.map((seg) => (
          <li key={`sr-${seg.spec.key}`}>
            {seg.metric.label}:{" "}
            {seg.isUnavailable ? "Insufficient data" : seg.metric.displayValue}.{" "}
            {seg.metric.definition} Scope: {seg.metric.periodLabel}.
          </li>
        ))}
      </ul>

      {/* Compact Soft-Tone Band Legend */}
      <div
        aria-label="Learner trends band legend"
        className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 border-t border-border-subtle pt-3.5 text-[11.5px] leading-4 text-text-supporting"
      >
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full bg-bloom-strong ring-1 ring-black/8"
          />
          <span>Strong ≥ 80</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full bg-bloom-steady ring-1 ring-black/8"
          />
          <span>Steady 60–79</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full bg-bloom-focus ring-1 ring-black/8"
          />
          <span>Needs focus &lt; 60</span>
        </span>
        <span className="text-text-supporting">· Growth in pp</span>
      </div>
    </section>
  );
}
