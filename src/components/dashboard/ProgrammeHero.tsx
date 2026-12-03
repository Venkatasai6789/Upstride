import { Link } from "react-router-dom";
import { usePortalData } from "@/app/portal-context";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import { formatGreeting, formatShortDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface ProgrammeHeroProps {
  className?: string;
}

/**
 * Tier 1 Orientation Hero (Reference 1 + Reference 2 synthesis):
 * - Strong personal greeting band with Section S04 phase context and calendar day pill.
 * - Velvety ink hero display numeral (`Week 4`) paired with Reference 1's signature
 *   soft pastel spectrum progress bar (coral -> apricot -> butter -> mint) and crisp needle marker.
 * - Honest four-month phase milestones (Aptitude + Programming Phases 1–3).
 */
export function ProgrammeHero({ className }: ProgrammeHeroProps) {
  const { dataset, metrics } = usePortalData();
  const { programmeProgress } = metrics;
  const greeting = formatGreeting(dataset.asOfDate, dataset.student.fullName);

  const markerLeftPercent = Math.max(
    1.5,
    Math.min(98.5, programmeProgress.elapsedPercent)
  );

  return (
    <section
      id="programme-hero"
      aria-labelledby="programme-hero-heading"
      className={cn(
        "s04-card min-w-0 px-5 py-5 sm:px-7 sm:py-6",
        className
      )}
    >
      {/* Top Greeting Band: Crisp Editorial Greeting & Context */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 border-b border-border-subtle pb-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
          <p className="text-[19px] leading-7 font-semibold tracking-[-0.025em] text-ink sm:text-[22px] sm:leading-7">
            {greeting}
          </p>
          <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-brand-200/75 bg-brand-050 px-2.5 text-xs font-medium text-brand-700">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-brand-600"
            />
            <span>
              Section {dataset.student.section} ·{" "}
              {programmeProgress.currentPhaseTitle}
            </span>
          </span>
        </div>

        <span className="inline-flex h-7 items-center rounded-full border border-border bg-surface-subtle px-3 text-xs font-medium text-text-secondary tabular-nums">
          Day {programmeProgress.elapsedDays} of {programmeProgress.totalDays}
        </span>
      </div>

      {/* Main Orientation Row: Hero Week Display + Ref 1 Pastel Spectrum Bar */}
      <div className="mt-5 grid min-w-0 grid-cols-1 items-center gap-6 lg:grid-cols-[268px_minmax(0,1fr)] lg:gap-8">
        {/* Left: Hero Display Numeral */}
        <div className="min-w-0 lg:border-r lg:border-border-subtle lg:pr-8">
          <h2
            id="programme-hero-heading"
            className="type-hero whitespace-nowrap tracking-[-0.035em]"
          >
            Week {programmeProgress.currentWeekNumber}
          </h2>
          <p className="mt-2 whitespace-nowrap text-[13px] leading-5 text-text-secondary tabular-nums">
            of {programmeProgress.totalWeeks} weeks ·{" "}
            <span className="font-medium text-ink">
              Month {programmeProgress.currentMonthNumber} of 4
            </span>
          </p>
        </div>

        {/* Right: Goal percentage + Ref 1 Soft Spectrum Bar + 4-Phase Milestones */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div className="flex items-center gap-1.5 tabular-nums">
              <span className="text-[16px] leading-5 font-bold text-success">
                {programmeProgress.elapsedPercent}%
              </span>
              <span className="text-[13.5px] leading-5 font-medium text-text-secondary">
                through the programme
              </span>
              <MetricInfoTooltip
                label="Programme time progress"
                definition="Calendar time elapsed across the four-month Section S04 placement training window. Measured separately from syllabus topic completion."
                periodLabel={`Day ${programmeProgress.elapsedDays} of ${programmeProgress.totalDays}`}
              />
            </div>
            <p className="text-xs leading-[18px] text-text-supporting tabular-nums">
              {formatShortDate(dataset.student.programStartDate)} –{" "}
              {formatShortDate(dataset.student.programEndDate)}
            </p>
          </div>

          {/* Reference 1 Thick 42px Soft Pastel Spectrum Bar + Crisp Vertical Needle */}
          <div
            role="progressbar"
            aria-label="Four-month programme elapsed time"
            aria-valuenow={programmeProgress.elapsedPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={`${programmeProgress.elapsedPercent}% elapsed, Week ${programmeProgress.currentWeekNumber} of ${programmeProgress.totalWeeks}, currently in Month ${programmeProgress.currentMonthNumber} ${programmeProgress.currentPhaseTitle}`}
            className="relative mt-3.5"
          >
            {/* Base 4-phase whisper neutral track */}
            <div className="relative h-[40px] w-full overflow-hidden rounded-[11px] bg-[#F2F4F8] ring-1 ring-inset ring-black/[0.03]">
              {/* Subtle phase boundary separators at 25%, 50%, 75% */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/4 z-20 w-[3px] -translate-x-1/2 bg-surface"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-2/4 z-20 w-[3px] -translate-x-1/2 bg-surface"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3/4 z-20 w-[3px] -translate-x-1/2 bg-surface"
              />

              {/* Elapsed pastel spectrum fill (Reference 1 coral -> apricot -> butter -> mint) */}
              {programmeProgress.elapsedPercent > 0 && (
                <div
                  className="s04-hero-spectrum s04-hero-spectrum-glow relative z-10 h-full rounded-l-[12px] transition-[width] duration-300 ease-out"
                  style={{
                    width: `${Math.min(100, programmeProgress.elapsedPercent)}%`,
                    borderTopRightRadius:
                      programmeProgress.elapsedPercent >= 99 ? "12px" : "4px",
                    borderBottomRightRadius:
                      programmeProgress.elapsedPercent >= 99 ? "12px" : "4px",
                  }}
                />
              )}
            </div>

            {/* Crisp Vertical Needle "Now" Indicator */}
            <span
              aria-hidden="true"
              style={{ left: `${markerLeftPercent}%` }}
              className="pointer-events-none absolute -top-1 z-30 h-[48px] w-[2.5px] -translate-x-1/2 rounded-full bg-ink/85 ring-[3px] ring-surface"
            />
          </div>

          {/* Under-Bar Phase Labels (honest Months 2–4 Programming Phase 1/2/3 labels) */}
          <div className="mt-3.5 grid grid-cols-4 gap-2 sm:gap-3">
            {dataset.phases.map((phase) => {
              const isCurrent = phase.status === "in_progress";
              return (
                <Link
                  key={`label-${phase.id}`}
                  to={`/roadmap/${phase.id}`}
                  className="group min-w-0 rounded-[6px] py-0.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  <div className="flex items-center gap-1.5">
                    {isCurrent && (
                      <span
                        aria-hidden="true"
                        className="size-1.5 shrink-0 rounded-full bg-brand-600"
                      />
                    )}
                    <span
                      className={cn(
                        "truncate text-xs leading-4 transition-colors duration-150 group-hover:text-brand-700",
                        isCurrent
                          ? "font-semibold text-ink"
                          : "font-medium text-text-secondary"
                      )}
                    >
                      <span className="sm:hidden">M{phase.monthNumber}</span>
                      <span className="hidden sm:inline">{phase.title}</span>
                    </span>
                  </div>
                  <p className="mt-0.5 hidden truncate text-[11px] leading-4 text-text-supporting tabular-nums sm:block">
                    {formatShortDate(phase.startDate)} –{" "}
                    {formatShortDate(phase.endDate)}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
