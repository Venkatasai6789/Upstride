import { useId, useMemo, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Gauge } from "lucide-react";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ATTENDANCE_TARGET_PERCENT,
  type DeliveryBreakdownRow,
  type DeliveryFilter,
  type ModuleAttendanceRow,
} from "@/lib/attendance";
import { formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface AttendanceStandingCardProps {
  ratePercent: number | null;
  conductedCount: number;
  moduleBreakdown: readonly ModuleAttendanceRow[];
  deliveryBreakdown: readonly DeliveryBreakdownRow[];
  activePhaseTitle: string;
  selectedModule: string;
  selectedDelivery: DeliveryFilter;
  onSelectModule: (moduleTitle: string) => void;
  onSelectDelivery: (delivery: DeliveryFilter) => void;
  className?: string;
}

type StandingViewMode = "modules" | "delivery";

function formatSmartPercent(value: number | null): string {
  if (value === null || Number.isNaN(value)) return "—";
  const decimals = Number.isInteger(value) ? 0 : 1;
  return formatPercent(value, decimals);
}

/**
 * SkillHub "Course Performance" luminous open-arch gauge:
 * - Soft tapering botanical lime-mint arc sweeping across an airy vanishing-mist ring.
 * - Pure typography inside the open arch — zero heavy pill badges jammed beneath.
 */
function LuminousAttendanceGauge({ ratePercent }: { ratePercent: number }) {
  const uid = useId().replace(/:/g, "");
  const clamped = Math.max(0, Math.min(100, ratePercent));
  const size = 204;
  const height = 166;
  const strokeWidth = 20;
  const cx = size / 2;
  const cy = 104;
  const radius = 76;

  // Open 230° arch from 155° (lower-left) clockwise to 385° (lower-right)
  const startAngleDeg = 155;
  const sweepDeg = 230;
  const endAngleDeg = startAngleDeg + sweepDeg;

  const toXY = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const start = toXY(startAngleDeg);
  const end = toXY(endAngleDeg);
  const arcPath = `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 1 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;

  const arcLength = (sweepDeg / 360) * 2 * Math.PI * radius;
  const filledLen = (clamped / 100) * arcLength;
  const targetOffset = arcLength - filledLen;

  const animStyle = {
    "--stroke-len": `${arcLength.toFixed(2)}`,
    "--stroke-target": `${targetOffset.toFixed(2)}`,
  } as CSSProperties;

  const band =
    clamped >= ATTENDANCE_TARGET_PERCENT
      ? "strong"
      : clamped >= 60
        ? "watch"
        : "focus";

  const statusSr =
    band === "strong"
      ? "On track at or above 75% target"
      : band === "watch"
        ? "Near 75% target"
        : "Below 75% target";

  return (
    <div className="relative mx-auto flex h-[166px] w-[204px] items-center justify-center">
      <svg
        width={size}
        height={height}
        viewBox={`0 0 ${size} ${height}`}
        role="img"
        aria-label={`Average attendance rate ${formatSmartPercent(clamped)}, ${statusSr}`}
        className="overflow-visible"
      >
        <defs>
          {/* Vanishing mist track dissolving softly toward bottom legs */}
          <linearGradient
            id={`${uid}-track-fade`}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop offset="0%" stopColor="#ECEFF4" stopOpacity="0.95" />
            <stop offset="68%" stopColor="#F2F4F8" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
          </linearGradient>

          {/* SkillHub luminous botanical mint arc */}
          <linearGradient id={`${uid}-arc-fill`} x1="0" y1="1" x2="1" y2="0">
            {band === "strong" ? (
              <>
                <stop offset="0%" stopColor="#EBFBF0" stopOpacity="0.4" />
                <stop offset="32%" stopColor="#B8F2B0" stopOpacity="0.92" />
                <stop offset="72%" stopColor="#7DE2A8" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#28BC84" stopOpacity="1" />
              </>
            ) : band === "watch" ? (
              <>
                <stop offset="0%" stopColor="#FEF7E2" stopOpacity="0.45" />
                <stop offset="45%" stopColor="#FAD885" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#E6A118" stopOpacity="1" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#FEECEB" stopOpacity="0.45" />
                <stop offset="45%" stopColor="#F7A79F" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#E05248" stopOpacity="1" />
              </>
            )}
          </linearGradient>
        </defs>

        {/* Vanishing Mist Track */}
        <path
          d={arcPath}
          fill="none"
          stroke={`url(#${uid}-track-fade)`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {/* Luminous Active Arc */}
        <path
          d={arcPath}
          fill="none"
          stroke={`url(#${uid}-arc-fill)`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={arcLength}
          strokeDashoffset={targetOffset}
          style={animStyle}
          className="animate-s04-stroke"
        />
      </svg>

      {/* Pure Editorial Typography inside Open Arch */}
      <div className="pointer-events-none absolute inset-x-0 top-[76px] flex flex-col items-center text-center">
        <span className="text-[30px] leading-[34px] font-bold tracking-[-0.035em] text-ink tabular-nums">
          {formatSmartPercent(clamped)}
        </span>
        <span className="mt-1 text-[12px] leading-4 font-normal text-text-supporting">
          Avg. Attendance Rate
        </span>
      </div>
    </div>
  );
}

/**
 * SkillHub Bottom-Left "Course Performance" translated cleanly to S04 Attendance Standing:
 * - Left: Luminous open-arch botanical gauge (87.5% Avg. Attendance Rate).
 * - Right: Unboxed, quiet editorial rows (no heavy gray box wrappers) linking
 *   directly to Month 1 Roadmap modules & filtering the Attendance Sheet on click.
 */
export function AttendanceStandingCard({
  ratePercent,
  conductedCount,
  moduleBreakdown,
  deliveryBreakdown,
  activePhaseTitle,
  selectedModule,
  selectedDelivery,
  onSelectModule,
  onSelectDelivery,
  className,
}: AttendanceStandingCardProps) {
  const [viewMode, setViewMode] = useState<StandingViewMode>("modules");

  const visibleModules = useMemo(
    () => moduleBreakdown.slice(0, 4),
    [moduleBreakdown]
  );

  const hasData = conductedCount > 0 && ratePercent !== null;

  return (
    <section
      id="attendance-standing"
      aria-labelledby="attendance-standing-heading"
      className={cn(
        "s04-card flex h-full min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      {/* SkillHub Clean Header: Title left + whisper soft Select pill right */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-2 sm:px-6 sm:pt-6">
        <div className="flex min-w-0 items-center gap-1.5">
          <h2
            id="attendance-standing-heading"
            className="truncate text-[16px] leading-6 font-semibold tracking-[-0.015em] text-ink"
          >
            Attendance standing
          </h2>
          <MetricInfoTooltip
            label="Attendance standing & module breakdown"
            definition="Overall attendance gauge paired with Month 1 Aptitude roadmap modules or class delivery breakdowns. Click any row to filter the Attendance sheet below."
            periodLabel={`Month 1 · ${activePhaseTitle}`}
          />
        </div>

        {hasData && (
          <Select
            value={viewMode}
            onValueChange={(v) => setViewMode(v as StandingViewMode)}
          >
            <SelectTrigger
              size="sm"
              aria-label="Choose attendance breakdown dimension"
              className="h-8 rounded-[9px] border-border bg-surface-subtle/80 px-3 text-xs font-medium text-text-secondary hover:border-border-strong hover:text-ink"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              <SelectGroup>
                <SelectItem value="modules">By Module</SelectItem>
                <SelectItem value="delivery">Delivery & Punctuality</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Body: Luminous Arch Gauge Left + Unboxed Pure-Typography Rows Right */}
      <div className="flex min-w-0 flex-1 flex-col justify-center px-5 py-4 sm:px-6">
        {!hasData ? (
          <EmptyStateCard
            variant="inset"
            icon={Gauge}
            title="Attendance records are not available yet."
            description="Your attendance standing gauge and module breakdown will appear once sessions are conducted."
            className="min-h-[196px]"
          />
        ) : (
          <div className="grid min-w-0 grid-cols-1 items-center gap-6 sm:grid-cols-[204px_minmax(0,1fr)] sm:gap-8">
            <LuminousAttendanceGauge ratePercent={ratePercent} />

            {/* Unboxed SkillHub-Calibrated Editorial Breakdown Rows */}
            {viewMode === "modules" ? (
              <ul
                aria-label="Attendance rate by syllabus module"
                className="flex min-w-0 flex-col gap-1"
              >
                {visibleModules.map((mod) => {
                  const isSelected = selectedModule === mod.moduleTitle;
                  const isConducted = mod.conductedCount > 0;
                  const belowTarget =
                    isConducted &&
                    (mod.ratePercent ?? 100) < ATTENDANCE_TARGET_PERCENT;

                  return (
                    <li key={mod.moduleTitle} className="min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectModule(isSelected ? "all" : mod.moduleTitle)
                        }
                        aria-pressed={isSelected}
                        className={cn(
                          "group flex w-full min-w-0 items-center justify-between gap-3 rounded-[8px] px-2.5 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                          isSelected
                            ? "bg-brand-050 text-brand-700"
                            : "hover:bg-surface-subtle"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {isSelected && (
                            <span
                              aria-hidden="true"
                              className="size-1.5 shrink-0 rounded-full bg-brand-600"
                            />
                          )}
                          <span
                            className={cn(
                              "truncate text-[13.5px] leading-5",
                              isSelected
                                ? "font-medium text-brand-700"
                                : "font-normal text-text-secondary group-hover:text-ink"
                            )}
                          >
                            {mod.moduleTitle}
                          </span>
                        </span>

                        <span
                          className={cn(
                            "shrink-0 text-[13.5px] leading-5 font-semibold tabular-nums",
                            !isConducted
                              ? "text-xs font-normal text-text-supporting"
                              : belowTarget
                                ? "text-danger"
                                : "text-ink"
                          )}
                        >
                          {isConducted
                            ? formatSmartPercent(mod.ratePercent)
                            : "Upcoming"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <ul
                aria-label="Attendance breakdown by delivery mode and punctuality"
                className="flex min-w-0 flex-col gap-1"
              >
                {deliveryBreakdown.map((row) => {
                  const filterTarget: DeliveryFilter | null =
                    row.key === "offline"
                      ? "offline"
                      : row.key === "online"
                        ? "online"
                        : null;
                  const isSelected =
                    filterTarget !== null && selectedDelivery === filterTarget;

                  const rowInner = (
                    <>
                      <span className="flex min-w-0 items-center gap-2">
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="size-1.5 shrink-0 rounded-full bg-brand-600"
                          />
                        )}
                        <span
                          className={cn(
                            "truncate text-[13.5px] leading-5",
                            isSelected
                              ? "font-medium text-brand-700"
                              : "font-normal text-text-secondary"
                          )}
                        >
                          {row.label}
                        </span>
                      </span>
                      <span className="shrink-0 text-[13.5px] leading-5 font-semibold text-ink tabular-nums">
                        {formatSmartPercent(row.ratePercent)}
                      </span>
                    </>
                  );

                  if (filterTarget) {
                    return (
                      <li key={row.key} className="min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectDelivery(isSelected ? "all" : filterTarget)
                          }
                          aria-pressed={isSelected}
                          className={cn(
                            "flex w-full min-w-0 items-center justify-between gap-3 rounded-[8px] px-2.5 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                            isSelected
                              ? "bg-brand-050"
                              : "hover:bg-surface-subtle"
                          )}
                        >
                          {rowInner}
                        </button>
                      </li>
                    );
                  }

                  return (
                    <li
                      key={row.key}
                      className="flex min-w-0 items-center justify-between gap-3 px-2.5 py-2.5"
                    >
                      {rowInner}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Connected Hairline Footer Row linking directly to Month 1 Roadmap */}
      <Link
        to="/roadmap/month-1"
        className="group flex h-[42px] shrink-0 items-center justify-between border-t border-border-subtle bg-surface px-5 text-[12.5px] font-medium text-text-secondary transition-colors duration-150 hover:bg-surface-subtle/60 hover:text-brand-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 sm:px-6"
      >
        <span>View Month 1 syllabus in My Roadmap</span>
        <ChevronRight
          className="size-3.5 shrink-0 text-icon transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600"
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </Link>
    </section>
  );
}
