import { ExternalLink } from "lucide-react";
import { SparkBars, type SparkBarDatum } from "@/components/shared/MicroCharts";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { WhatsAppConfig } from "@/types/student";

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.12c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.8-4.18-4.95-4.38-.15-.2-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.01.9 2.16.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.75 1.23 1.61 2 1.1.98 2.03 1.29 2.32 1.43.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.19-.29.39-.24.65-.15.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38z" />
    </svg>
  );
}

export interface BestScoreSummary {
  percent: number;
  scoreObtained: number;
  maxScore: number;
  topicTitle: string;
}

export interface RoadmapSummaryRibbonProps {
  /** Average score percent (0–100) for the phase, or null if no published results */
  averageScorePercent: number | null;
  scoreDeltaPp: number | null;
  scoreSparkItems: readonly SparkBarDatum[];
  /** Concept coverage counts */
  completedTopics: number;
  inProgressTopics: number;
  upcomingTopics: number;
  totalPublishedTopics: number;
  /** WhatsApp community config */
  whatsapp: WhatsAppConfig;
  /** Best score achieved so far in this phase */
  bestScore: BestScoreSummary | null;
  className?: string;
}

/**
 * Attendance-proportioned 4-slot course summary ribbon:
 * 1. Average score + SparkBars
 * 2. Concepts covered + segmented pill strip
 * 3. Join WhatsApp community
 * 4. Best score till now + Donut chart & topic title
 */
export function RoadmapSummaryRibbon({
  averageScorePercent,
  scoreDeltaPp,
  scoreSparkItems,
  completedTopics,
  inProgressTopics,
  upcomingTopics,
  totalPublishedTopics,
  whatsapp,
  bestScore,
  className,
}: RoadmapSummaryRibbonProps) {
  const hasConcepts = totalPublishedTopics > 0;
  const pillCount = Math.min(12, totalPublishedTopics);
  const pills: Array<"covered" | "active" | "upcoming"> = [];
  if (hasConcepts) {
    for (let i = 0; i < pillCount; i++) {
      if (i < completedTopics) {
        pills.push("covered");
      } else if (i < completedTopics + inProgressTopics) {
        pills.push("active");
      } else {
        pills.push("upcoming");
      }
    }
  }

  // Best score donut geometry
  const donutSize = 64;
  const donutStroke = 6.5;
  const donutRadius = (donutSize - donutStroke) / 2;
  const donutCirc = 2 * Math.PI * donutRadius;
  const bestFrac = bestScore ? Math.max(0, Math.min(1, bestScore.percent / 100)) : 0;
  const bestArc = bestFrac * donutCirc;

  return (
    <section
      aria-label="Course summary metrics"
      className={cn("s04-card min-w-0 overflow-hidden", className)}
    >
      <div className="grid min-h-[118px] min-w-0 grid-cols-1 divide-y divide-border-subtle sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-[1.15fr_1.15fr_1.2fr_1fr] xl:divide-x xl:divide-y-0 xl:divide-border-subtle">
        {/* 1. Average Score + SparkBars */}
        <div className="flex min-w-0 items-center justify-between gap-3 px-5 py-5 sm:border-b sm:border-r sm:border-border-subtle xl:border-b-0 xl:border-r-0 xl:px-6">
          <div className="min-w-0">
            <p className="truncate text-[12.5px] leading-4 font-medium text-text-supporting">
              Average score
            </p>
            {averageScorePercent !== null ? (
              <>
                <p className="mt-1.5 text-[28px] leading-8 font-semibold tracking-[-0.03em] text-ink tabular-nums">
                  {averageScorePercent}%
                </p>
                <p className="mt-1 truncate text-[12px] leading-4 text-text-supporting tabular-nums">
                  {scoreDeltaPp !== null
                    ? `${scoreDeltaPp >= 0 ? "+" : ""}${scoreDeltaPp} pp since first`
                    : "From published quizzes"}
                </p>
              </>
            ) : (
              <>
                <p className="mt-2 text-[15px] leading-6 font-semibold text-text-secondary">
                  Not available yet
                </p>
                <p className="mt-0.5 truncate text-[12px] leading-4 text-text-supporting">
                  No published results yet
                </p>
              </>
            )}
          </div>

          {scoreSparkItems.length > 0 && (
            <SparkBars
              items={scoreSparkItems}
              palette="attendance"
              className="shrink-0 opacity-95"
            />
          )}
        </div>

        {/* 2. Concepts Covered + Segmented Pill Strip */}
        <div className="flex min-w-0 flex-col justify-center px-5 py-5 sm:border-b sm:border-border-subtle xl:border-b-0 xl:px-6">
          <p className="truncate text-[12.5px] leading-4 font-medium text-text-supporting">
            Concepts covered
          </p>

          {hasConcepts ? (
            <>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-2 tabular-nums">
                <p className="text-[28px] leading-8 font-semibold tracking-[-0.03em] text-ink">
                  {completedTopics}
                  <span className="text-[16px] font-medium text-text-supporting">
                    /{totalPublishedTopics}
                  </span>
                </p>
                {upcomingTopics > 0 && (
                  <span className="text-[12.5px] font-semibold text-brand-600">
                    +{upcomingTopics} upcoming
                  </span>
                )}
              </div>

              <div
                aria-hidden="true"
                className="mt-2.5 flex w-full items-center gap-1"
              >
                {pills.map((state, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      "h-2 flex-1 rounded-full",
                      state === "covered"
                        ? "bg-success-viz"
                        : state === "active"
                          ? "bg-brand-600"
                          : "bg-[#E5E8EF]"
                    )}
                  />
                ))}
              </div>
            </>
          ) : (
            <>
              <p className="mt-2 text-[15px] leading-6 font-semibold text-text-secondary">
                Not available yet
              </p>
              <p className="mt-0.5 truncate text-[12px] leading-4 text-text-supporting">
                Syllabus pending release
              </p>
            </>
          )}
        </div>

        {/* 3. Best Score Till Now + Donut Chart & Topic */}
        <div className="flex min-w-0 items-center gap-3.5 px-5 py-5 sm:border-r sm:border-border-subtle xl:border-r-0 xl:px-6">
          <div className="relative flex size-[64px] shrink-0 items-center justify-center">
            <svg
              width={donutSize}
              height={donutSize}
              viewBox={`0 0 ${donutSize} ${donutSize}`}
              role="img"
              aria-label={
                bestScore
                  ? `Best score ${bestScore.percent}% on ${bestScore.topicTitle}`
                  : "Best score not available yet"
              }
              className="-rotate-90"
            >
              <circle
                cx={donutSize / 2}
                cy={donutSize / 2}
                r={donutRadius}
                fill="none"
                stroke="var(--color-surface-track)"
                strokeWidth={donutStroke}
              />
              {bestScore && bestArc > 0 && (
                <circle
                  cx={donutSize / 2}
                  cy={donutSize / 2}
                  r={donutRadius}
                  fill="none"
                  stroke="var(--color-success-viz)"
                  strokeWidth={donutStroke}
                  strokeLinecap="round"
                  strokeDasharray={`${bestArc} ${donutCirc}`}
                />
              )}
            </svg>
            <span className="absolute text-[13px] font-bold text-ink tabular-nums">
              {bestScore ? `${bestScore.percent}%` : "—"}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] leading-4 font-medium text-text-supporting">
              Best score till now
            </p>
            {bestScore ? (
              <>
                <p className="mt-1 text-[16px] leading-5 font-semibold text-ink tabular-nums">
                  {bestScore.scoreObtained}/{bestScore.maxScore}
                </p>
                <p
                  title={bestScore.topicTitle}
                  className="mt-0.5 line-clamp-2 text-[12px] leading-4 text-text-secondary"
                >
                  {bestScore.topicTitle}
                </p>
              </>
            ) : (
              <>
                <p className="mt-1.5 text-[14px] leading-5 font-semibold text-text-secondary">
                  Not available yet
                </p>
                <p className="mt-0.5 truncate text-[12px] leading-4 text-text-supporting">
                  No published results yet
                </p>
              </>
            )}
          </div>
        </div>

        {/* 4. Join WhatsApp */}
        <div className="flex min-w-0 items-center gap-3.5 px-5 py-5 xl:px-6">
          <div
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#E7F8EE] text-[#25D366]"
          >
            <WhatsAppIcon className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] leading-4 font-medium text-text-supporting">
              {whatsapp.communityName}
            </p>
            {whatsapp.inviteUrl ? (
              <a
                href={whatsapp.inviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Join WhatsApp Community (opens in a new tab)"
                className="mt-1 inline-flex items-center gap-1.5 text-[15px] leading-5 font-semibold tracking-[-0.015em] text-success transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                <span>Join WhatsApp</span>
                <ExternalLink
                  className="size-3.5 shrink-0"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </a>
            ) : (
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="mt-1 inline-flex items-center gap-1.5 rounded-[6px] text-left text-[15px] leading-5 font-semibold tracking-[-0.015em] text-success transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <span>Join WhatsApp</span>
                    <ExternalLink
                      className="size-3.5 shrink-0 opacity-80"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-72 p-3.5 text-xs">
                  <p className="font-semibold text-ink">
                    {whatsapp.communityName}
                  </p>
                  <p className="mt-0.5 text-[11px] text-text-supporting">
                    {whatsapp.clubCoordinatorLabel}
                  </p>
                  <p className="mt-2 leading-4 text-text-secondary">
                    {whatsapp.pendingNotice}
                  </p>
                </PopoverContent>
              </Popover>
            )}
            <p className="mt-0.5 truncate text-[12px] leading-4 text-text-secondary">
              {whatsapp.clubCoordinatorLabel}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
