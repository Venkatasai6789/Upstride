import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  ChevronRight,
  Info,
  MoreVertical,
  Scale,
} from "lucide-react";
import { usePortalData } from "@/app/portal-context";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import { ProgressRing } from "@/components/shared/ProgressRing";
import { RankMedal } from "@/components/shared/RankMedal";
import {
  SegmentedControl,
  type SegmentedOption,
} from "@/components/shared/SegmentedControl";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  formatOrdinal,
  formatPercent,
  formatPercentagePoints,
  formatShortDate,
} from "@/lib/formatters";
import { findCurrentStudentLeaderboardEntry } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type { LeaderboardEntry } from "@/types/assessment";

export interface TopLearnersProps {
  className?: string;
}

type DashboardLeaderboardScope = "overall" | "monthly";

const SCOPE_OPTIONS: readonly SegmentedOption<DashboardLeaderboardScope>[] = [
  { value: "overall", label: "Overall" },
  { value: "monthly", label: "This month" },
] as const;

const AVATAR_TINTS = [
  { bg: "#ECEAFE", text: "#4A3ED6" },
  { bg: "#ECF9F5", text: "#0F7660" },
  { bg: "#FEF7E8", text: "#965E06" },
  { bg: "#EEF6FD", text: "#1D62A8" },
  { bg: "#FEF2F1", text: "#BC3430" },
  { bg: "#F2F4F7", text: "#464F60" },
] as const;

function getAvatarTint(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_TINTS.length;
  }
  return AVATAR_TINTS[Math.abs(hash) % AVATAR_TINTS.length];
}

function RankPill({ rank }: { rank: number }) {
  const isPodium = rank === 1 || rank === 2 || rank === 3;

  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full bg-surface-track px-2.5 text-xs leading-4 tabular-nums",
        isPodium
          ? "font-semibold text-ink"
          : "font-medium text-text-secondary"
      )}
    >
      {isPodium && <RankMedal rank={rank as 1 | 2 | 3} size="sm" />}
      <span>{formatOrdinal(rank)}</span>
    </span>
  );
}

/**
 * Reference 1 Top Learners row layout with Reference 2 rank medal shields:
 * - Header: "Top learners | 58 eligible, normalized across 4 assessments" + ink SegmentedControl.
 * - Borderless 64px rows: rounded-square avatar tile, name & completed count, rank medal pill
 *   (replacing Beginner/Expert/Intermediate), latest assessed date, ProgressRing + %, and ⋮ menu.
 * - Shows Top 5 + pinned "You" row if current student ranks outside Top 5.
 * - Privacy: strictly approved public fields only (never phone numbers, IDs, or private histories).
 */
export function TopLearners({ className }: TopLearnersProps) {
  const { dataset, metrics, getLeaderboard } = usePortalData();
  const [scope, setScope] = useState<DashboardLeaderboardScope>("overall");
  const [compareTarget, setCompareTarget] = useState<LeaderboardEntry | null>(
    null
  );
  const [rulesDialogOpen, setRulesDialogOpen] = useState(false);

  const entries = useMemo(() => getLeaderboard(scope), [getLeaderboard, scope]);

  const topFive = useMemo(() => entries.slice(0, 5), [entries]);

  const currentStudentEntry = useMemo(
    () =>
      findCurrentStudentLeaderboardEntry(
        dataset.leaderboardCandidates,
        dataset.publishedResults,
        scope
      ),
    [dataset.leaderboardCandidates, dataset.publishedResults, scope]
  );

  const pinnedOutsideTopFive = useMemo(() => {
    if (!currentStudentEntry) return null;
    const alreadyVisible = topFive.some((e) => e.isCurrentStudent);
    return alreadyVisible ? null : currentStudentEntry;
  }, [currentStudentEntry, topFive]);

  // Conditional visibility: hide completely before the first published result
  if (metrics.assessments.publishedCount === 0 || entries.length === 0) {
    return null;
  }

  const cohortSize =
    dataset.publishedResults[dataset.publishedResults.length - 1]?.cohortSize ??
    dataset.leaderboardCandidates.length;

  function renderLearnerRow(entry: LeaderboardEntry, keyPrefix: string) {
    const tint = entry.isCurrentStudent
      ? { bg: "#ECEAFE", text: "#4A3ED6" }
      : getAvatarTint(entry.displayName);

    return (
      <li
        key={`${keyPrefix}-${scope}-${entry.rank}-${entry.displayName}`}
        className={cn(
          "min-h-[64px] rounded-[12px] border px-2.5 py-2.5 transition-colors duration-150 sm:px-3",
          entry.isCurrentStudent
            ? "border-brand-200/75 bg-brand-050/90"
            : "border-transparent hover:bg-surface-subtle"
        )}
      >
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_32px] items-center gap-2.5 sm:grid-cols-[minmax(0,1fr)_96px_84px_92px_32px] sm:gap-3">
          {/* 1. Profile tile + Name & Completed count */}
          <div className="flex min-w-0 items-center gap-3">
            <div
              aria-hidden="true"
              style={{ backgroundColor: tint.bg, color: tint.text }}
              className="flex size-10 shrink-0 items-center justify-center rounded-[10px] text-[13px] font-semibold select-none"
            >
              {entry.initials}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-sm leading-5 font-semibold text-ink">
                  {entry.displayName}
                </span>
                {entry.isCurrentStudent && (
                  <Badge
                    variant="outline"
                    className="h-[19px] shrink-0 rounded-full border-brand-200 bg-brand-100 px-2 text-[10.5px] leading-4 font-semibold text-brand-700"
                  >
                    You
                  </Badge>
                )}
              </div>

              <div className="mt-0.5 flex items-center gap-2">
                <span className="hidden truncate text-xs leading-4 text-text-supporting tabular-nums sm:inline">
                  {entry.completedEligibleCount}{" "}
                  {entry.completedEligibleCount === 1
                    ? "assessment"
                    : "assessments"}{" "}
                  completed
                </span>
                <span className="truncate text-xs leading-4 text-text-supporting tabular-nums sm:hidden">
                  {entry.completedEligibleCount}{" "}
                  {entry.completedEligibleCount === 1 ? "test" : "tests"}
                </span>
                <span className="sm:hidden">
                  <RankPill rank={entry.rank} />
                </span>
              </div>
            </div>
          </div>

          {/* 2. Rank Medal Pill (replaces ref1 Beginner/Expert/Intermediate) */}
          <div className="hidden justify-start sm:flex">
            <RankPill rank={entry.rank} />
          </div>

          {/* 3. Latest Assessed Date (hidden on < sm) */}
          <div className="hidden items-center gap-1.5 text-xs leading-4 font-medium text-text-secondary tabular-nums sm:flex">
            <CalendarDays
              className="size-3.5 shrink-0 text-icon"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <span className="truncate">
              {entry.lastAssessedDate
                ? formatShortDate(entry.lastAssessedDate)
                : "—"}
            </span>
          </div>

          {/* 4. Progress Ring + Normalized Percentage */}
          <div className="flex shrink-0 items-center justify-end gap-2 tabular-nums">
            <ProgressRing
              percent={entry.normalizedPercent}
              size={22}
              strokeWidth={3}
            />
            <span className="min-w-[44px] text-right text-sm leading-5 font-semibold text-ink">
              {formatPercent(entry.normalizedPercent, 1)}
            </span>
          </div>

          {/* 5. Three-Dot Overflow Menu (strictly public actions) */}
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`More options for ${entry.displayName}`}
                  className="inline-flex size-8 items-center justify-center rounded-[8px] text-icon transition-colors duration-150 hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  <MoreVertical
                    className="size-4"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={6} className="w-52">
                <DropdownMenuGroup>
                  {!entry.isCurrentStudent && currentStudentEntry && (
                    <DropdownMenuItem
                      onSelect={() => setCompareTarget(entry)}
                      className="cursor-pointer gap-2 rounded-[6px] px-2.5 py-2 text-[13px]"
                    >
                      <Scale className="size-4 text-icon" strokeWidth={1.8} />
                      <span>Compare with my score</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onSelect={() => setRulesDialogOpen(true)}
                    className="cursor-pointer gap-2 rounded-[6px] px-2.5 py-2 text-[13px]"
                  >
                    <Info className="size-4 text-icon" strokeWidth={1.8} />
                    <span>How rankings work</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </li>
    );
  }

  const compareDelta =
    compareTarget && currentStudentEntry
      ? Math.round(
          (currentStudentEntry.normalizedPercent -
            compareTarget.normalizedPercent) *
            10
        ) / 10
      : null;

  return (
    <>
      <section
        id="top-learners"
        aria-labelledby="top-learners-heading"
        className={cn(
          "s04-card flex h-full min-w-0 flex-col overflow-hidden",
          className
        )}
      >
        {/* Header: Title | Eligible summary + Reference 1 Ink SegmentedControl */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-3 sm:px-6 sm:pt-6">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
            <div className="flex items-center gap-1.5">
              <h2
                id="top-learners-heading"
                className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink"
              >
                Top learners
              </h2>
              <MetricInfoTooltip
                label="Section S04 leaderboard rules"
                definition="Scores are normalized to percentages before averaging across published assessments. Ties break by completed eligible assessments, then latest comparable score."
                periodLabel={`Section ${dataset.student.section} · Public fields only`}
              />
            </div>

            <span
              aria-hidden="true"
              className="hidden h-4 w-px bg-border sm:inline-block"
            />

            <p className="text-xs leading-[18px] text-text-supporting tabular-nums">
              <strong className="font-semibold text-ink">
                {cohortSize} eligible
              </strong>
              , normalized across {metrics.assessments.publishedCount}{" "}
              {metrics.assessments.publishedCount === 1
                ? "assessment"
                : "assessments"}
            </p>
          </div>

          <SegmentedControl
            value={scope}
            onValueChange={setScope}
            options={SCOPE_OPTIONS}
            ariaLabel="Leaderboard time scope"
            size="sm"
          />
        </div>

        {/* Borderless List Body (64px row rhythm) */}
        <div className="flex min-w-0 flex-1 flex-col justify-between px-3 pb-4 sm:px-4">
          <ol
            aria-label="Top Section S04 learners"
            className="flex flex-col gap-0.5"
          >
            {topFive.map((entry) => renderLearnerRow(entry, "top"))}
          </ol>

          {pinnedOutsideTopFive && (
            <div className="mt-2 border-t border-border-subtle pt-2">
              <ul aria-label="Your current standing">
                {renderLearnerRow(pinnedOutsideTopFive, "pinned")}
              </ul>
            </div>
          )}
        </div>

        {/* Clean Pure-White Hairline Footer Row */}
        <Link
          to="/performance"
          className="group flex h-[44px] shrink-0 items-center justify-between border-t border-border-subtle bg-surface px-5 text-[13px] font-medium text-text-primary transition-colors duration-150 hover:bg-surface-subtle hover:text-brand-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 sm:px-6"
        >
          <span>View full top 10</span>
          <ChevronRight
            className="size-4 shrink-0 text-icon transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600"
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </Link>
      </section>

      {/* Public Score Comparison Dialog (strictly public normalized fields) */}
      <Dialog
        open={compareTarget !== null}
        onOpenChange={(open) => {
          if (!open) setCompareTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Score comparison</DialogTitle>
            <DialogDescription>
              Public normalized {scope === "monthly" ? "monthly" : "overall"}{" "}
              standing across published Section {dataset.student.section}{" "}
              assessments.
            </DialogDescription>
          </DialogHeader>

          {compareTarget && currentStudentEntry && (
            <div className="flex flex-col gap-3 tabular-nums">
              <div className="flex items-center justify-between rounded-[10px] border border-border bg-surface-subtle px-3.5 py-3">
                <div>
                  <p className="text-xs text-text-supporting">
                    {formatOrdinal(compareTarget.rank)} place
                  </p>
                  <p className="text-sm font-semibold text-ink">
                    {compareTarget.displayName}
                  </p>
                </div>
                <span className="text-lg font-bold text-ink">
                  {formatPercent(compareTarget.normalizedPercent, 1)}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-[10px] border border-brand-200 bg-brand-050 px-3.5 py-3">
                <div>
                  <p className="text-xs text-brand-700">
                    Your standing ({formatOrdinal(currentStudentEntry.rank)})
                  </p>
                  <p className="text-sm font-semibold text-ink">
                    {currentStudentEntry.displayName}
                  </p>
                </div>
                <span className="text-lg font-bold text-brand-700">
                  {formatPercent(currentStudentEntry.normalizedPercent, 1)}
                </span>
              </div>

              {compareDelta !== null && (
                <p className="text-center text-xs text-text-secondary">
                  Difference:{" "}
                  <strong
                    className={cn(
                      "font-semibold",
                      compareDelta >= 0 ? "text-success" : "text-ink"
                    )}
                  >
                    {formatPercentagePoints(compareDelta, 1)}
                  </strong>
                </p>
              )}
            </div>
          )}

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>

      {/* Ranking Methodology Dialog */}
      <Dialog open={rulesDialogOpen} onOpenChange={setRulesDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>How Section S04 rankings work</DialogTitle>
            <DialogDescription>
              Published assessment normalization and deterministic tie-break
              rules.
            </DialogDescription>
          </DialogHeader>

          <ol className="flex list-decimal flex-col gap-2 pl-5 text-[13px] leading-5 text-text-secondary">
            <li>
              Every published assessment is normalized to 0–100% before
              averaging across assessments with different maximum marks.
            </li>
            <li>
              Ties break by higher number of completed eligible assessments.
            </li>
            <li>
              Remaining ties break by higher score on the most recent comparable
              assessment.
            </li>
            <li>
              Public rankings display only rank, student name, normalized
              percentage, and latest assessment date.
            </li>
          </ol>

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    </>
  );
}
