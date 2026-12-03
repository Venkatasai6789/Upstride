import { useState } from "react";
import {
  ArrowDownUp,
  Check,
  ChevronDown,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { AssessmentStatusPill } from "@/components/assessments/AssessmentStatusPill";
import { SegmentedControl } from "@/components/shared/SegmentedControl";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  AssessmentCategoryFilter,
  AssessmentPageSummary,
  AssessmentSortOrder,
  AssessmentStatusFilter,
} from "@/lib/assessments";
import { cn } from "@/lib/utils";

export interface AssessmentToolbarProps {
  summary: AssessmentPageSummary;
  filteredCount: number;
  categoryFilter: AssessmentCategoryFilter;
  statusFilter: AssessmentStatusFilter;
  searchQuery: string;
  sortOrder: AssessmentSortOrder;
  onCategoryChange: (next: AssessmentCategoryFilter) => void;
  onStatusChange: (next: AssessmentStatusFilter) => void;
  onSearchChange: (next: string) => void;
  onSortChange: (next: AssessmentSortOrder) => void;
  onResetFilters: () => void;
}

const CATEGORY_OPTIONS: readonly {
  value: AssessmentCategoryFilter;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "quiz", label: "Quizzes" },
  { value: "coding_challenge", label: "Coding" },
] as const;

const STATUS_OPTIONS: readonly {
  value: AssessmentStatusFilter;
  label: string;
}[] = [
  { value: "all", label: "All statuses" },
  { value: "open", label: "Open" },
  { value: "upcoming", label: "Upcoming" },
  { value: "result_published", label: "Published" },
  { value: "submitted", label: "Submitted" },
  { value: "closed", label: "Closed" },
] as const;

const SORT_OPTIONS: readonly {
  value: AssessmentSortOrder;
  label: string;
}[] = [
  { value: "priority", label: "Priority order" },
  { value: "deadline", label: "Earliest deadline" },
  { value: "newest", label: "Newest first" },
  { value: "score", label: "Highest score" },
] as const;

/**
 * Reference-calibrated Assessments section header and filter toolbar:
 * - Top row: "All Assessments" heading + concise S04 status counts on the left,
 *   native S04 All / Quizzes / Coding SegmentedControl on the right.
 * - Filter bar: Left search input ("Search assessments…") aligned with
 *   right-side "Exam status" checkbox Popover (matching AttendanceSheet.tsx)
 *   showing borderless rounded-full pastel status pills + Sort dropdown.
 */
export function AssessmentToolbar({
  summary,
  filteredCount,
  categoryFilter,
  statusFilter,
  searchQuery,
  sortOrder,
  onCategoryChange,
  onStatusChange,
  onSearchChange,
  onSortChange,
  onResetFilters,
}: AssessmentToolbarProps) {
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);

  const hasActiveFilters =
    categoryFilter !== "all" ||
    statusFilter !== "all" ||
    searchQuery.trim().length > 0;

  const summaryBits: string[] = [];
  if (summary.totalCount > 0) {
    summaryBits.push(
      `${summary.totalCount} ${summary.totalCount === 1 ? "exam" : "exams"}`
    );
    if (summary.openCount > 0) {
      summaryBits.push(`${summary.openCount} open`);
    }
    if (summary.upcomingCount > 0) {
      summaryBits.push(`${summary.upcomingCount} upcoming`);
    }
    if (summary.publishedCount > 0) {
      summaryBits.push(`${summary.publishedCount} published`);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* Row 1: Section Title + Quiz/Coding Category Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[20px] leading-[28px] font-semibold tracking-[-0.02em] text-ink">
            All Assessments
          </h2>
          {summaryBits.length > 0 && (
            <p className="mt-0.5 text-xs leading-[18px] text-text-supporting tabular-nums">
              {summaryBits.join(" · ")}
            </p>
          )}
        </div>

        {summary.totalCount > 0 && (
          <SegmentedControl
            value={categoryFilter}
            onValueChange={onCategoryChange}
            options={CATEGORY_OPTIONS}
            ariaLabel="Filter assessments by category"
            size="md"
          />
        )}
      </div>

      {/* Row 2: Reference-Aligned Search (Left) + Attendance-Matched Status Popover & Sort (Right) */}
      {summary.totalCount > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Left: In-Page Assessment Search Input */}
          <div className="relative w-full sm:w-[270px] lg:w-[300px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-icon"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <input
              type="text"
              role="searchbox"
              inputMode="search"
              name="assessments-search"
              autoComplete="off"
              spellCheck={false}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search assessments by title, topic, or platform"
              placeholder="Search assessments…"
              className="s04-control-depth h-10 w-full rounded-[8px] border border-border bg-surface pr-9 pl-9 text-[13.5px] text-text-primary transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-text-supporting hover:border-border-strong focus:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear assessment search"
                className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-[6px] text-icon transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-600"
              >
                <X className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Right: Exam Status Popover (AttendanceSheet Pattern) + Sort Select + Reset */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Popover open={statusMenuOpen} onOpenChange={setStatusMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Filter by exam status"
                  className="s04-control-depth inline-flex h-10 min-w-[146px] items-center justify-between gap-2 rounded-[8px] border border-border bg-surface px-3.5 text-[13px] font-medium text-ink transition-colors duration-150 hover:border-border-strong hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  {statusFilter === "all" ? (
                    <span className="truncate">Exam status</span>
                  ) : (
                    <AssessmentStatusPill status={statusFilter} />
                  )}
                  <ChevronDown
                    className="size-4 shrink-0 text-text-supporting"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                sideOffset={6}
                className="w-[228px] gap-0 rounded-[12px] border border-border bg-surface p-1.5 s04-popover-elevation"
              >
                <p className="px-2 py-1 text-[11px] font-medium text-text-supporting">
                  Exam status
                </p>
                <div className="flex flex-col gap-0.5">
                  {STATUS_OPTIONS.map((opt) => {
                    const isChecked = statusFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={isChecked}
                        onClick={() => {
                          onStatusChange(opt.value);
                          setStatusMenuOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-[7px] px-2 py-1.5 text-left text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-brand-600",
                          isChecked
                            ? "bg-brand-050 font-medium text-ink"
                            : "text-text-secondary hover:bg-surface-subtle hover:text-ink"
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex size-[15px] shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                              isChecked
                                ? "border-brand-600 bg-brand-600 text-white"
                                : "border-border-strong bg-surface"
                            )}
                          >
                            {isChecked && (
                              <Check className="size-2.5" strokeWidth={3} />
                            )}
                          </span>
                          {opt.value === "all" ? (
                            <span>{opt.label}</span>
                          ) : (
                            <AssessmentStatusPill status={opt.value} />
                          )}
                        </span>
                        <span className="text-[11px] text-text-supporting tabular-nums">
                          {summary.statusCounts[opt.value]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>

            <Select
              value={sortOrder}
              onValueChange={(value) =>
                onSortChange(value as AssessmentSortOrder)
              }
            >
              <SelectTrigger
                aria-label="Sort assessments"
                className="s04-control-depth h-10 min-w-[154px] rounded-[8px] border-border bg-surface px-3 text-[13px] font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle"
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <ArrowDownUp
                    className="size-3.5 shrink-0 text-icon"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <SelectValue />
                </span>
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                <SelectGroup>
                  {SORT_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="text-[13px]"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onResetFilters}
                className="h-10 gap-1.5 px-3 text-[13px] text-text-secondary hover:text-ink"
              >
                <RotateCcw
                  className="size-3.5"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>Reset</span>
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Screen-reader live region announcing active filter match count */}
      <p className="sr-only" aria-live="polite">
        Showing {filteredCount} of {summary.totalCount} assessments
      </p>
    </div>
  );
}
