import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowDownUp,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Filter,
  MapPin,
  Search,
  Video,
  X,
} from "lucide-react";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  AttendanceSortOrder,
  AttendanceStatusFilter,
  AttendanceVisualState,
  DeliveryFilter,
  EnrichedAttendanceSession,
  PaginationResult,
} from "@/lib/attendance";
import {
  formatDuration,
  formatShortDate,
  formatTime12h,
  formatTimeRange,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { AttendancePolicy } from "@/types/dashboard";

export interface AttendanceSheetProps {
  pagination: PaginationResult<EnrichedAttendanceSession>;
  totalSessionsCount: number;
  conductedCount: number;
  statusCounts: Record<AttendanceStatusFilter, number>;
  availableWeeks: readonly {
    weekKey: string;
    weekLabel: string;
    dateRangeLabel: string;
  }[];
  asOfDayIso: string;
  policy: AttendancePolicy;
  // Controlled URL-synced filter state
  statusFilter: AttendanceStatusFilter;
  deliveryFilter: DeliveryFilter;
  weekFilter: string;
  moduleFilter: string;
  searchQuery: string;
  sortOrder: AttendanceSortOrder;
  pageSize: number;
  selectedSessionId: string | null;
  // Callbacks
  onStatusFilterChange: (next: AttendanceStatusFilter) => void;
  onDeliveryFilterChange: (next: DeliveryFilter) => void;
  onWeekFilterChange: (next: string) => void;
  onModuleFilterChange: (next: string) => void;
  onSearchQueryChange: (next: string) => void;
  onSortOrderChange: (next: AttendanceSortOrder) => void;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  onResetFilters: () => void;
  onInspectSession: (item: EnrichedAttendanceSession) => void;
  className?: string;
}

const STATUS_OPTIONS: readonly {
  value: AttendanceStatusFilter;
  label: string;
}[] = [
  { value: "all", label: "All statuses" },
  { value: "present", label: "Present" },
  { value: "late", label: "Late" },
  { value: "absent", label: "Absent" },
  { value: "future", label: "Upcoming" },
  { value: "cancelled", label: "Cancelled" },
] as const;

const PAGE_SIZE_OPTIONS: readonly { value: number; label: string }[] = [
  { value: 5, label: "5 per page" },
  { value: 8, label: "8 per page" },
  { value: 13, label: "13 per page" },
] as const;

/**
 * Grovio-calibrated soft pastel low-chroma status pills (borderless feel, AA verified).
 */
const PASTEL_STATUS_PILLS: Record<
  AttendanceVisualState,
  { label: string; pillClass: string; dotClass: string }
> = {
  present: {
    label: "Present",
    pillClass: "bg-[#E7F8F0] text-[#0E7359]",
    dotClass: "bg-[#1DB57C]",
  },
  late: {
    label: "Late",
    pillClass: "bg-[#FEF5DF] text-[#945D06]",
    dotClass: "bg-[#EBA517]",
  },
  absent: {
    label: "Absent",
    pillClass: "bg-[#FDECEB] text-[#B8322E]",
    dotClass: "bg-[#E5584E]",
  },
  future: {
    label: "Scheduled",
    pillClass: "bg-[#F1EFFD] text-[#5447D9]",
    dotClass: "bg-[#5B50E5]",
  },
  cancelled: {
    label: "Cancelled",
    pillClass: "bg-[#F3F4F7] text-[#5D6677]",
    dotClass: "bg-[#9BA3B2]",
  },
  not_recorded: {
    label: "Unrecorded",
    pillClass: "bg-[#F3F4F7] text-[#555D6E]",
    dotClass: "bg-[#9BA3B2]",
  },
  no_session: {
    label: "No class",
    pillClass: "bg-[#F3F4F7] text-[#646D7E]",
    dotClass: "bg-[#CDD4DE]",
  },
};

function formatCheckInShort(item: EnrichedAttendanceSession): {
  primary: string;
  accent?: string;
  toneClass: string;
} {
  if (item.visualState === "present" && item.session.attendanceMarkedAt) {
    return {
      primary: formatTime12h(item.session.attendanceMarkedAt),
      toneClass: "text-ink",
    };
  }
  if (item.visualState === "late" && item.session.attendanceMarkedAt) {
    return {
      primary: formatTime12h(item.session.attendanceMarkedAt),
      accent:
        item.lateOffsetMinutes !== null
          ? `+${item.lateOffsetMinutes}m`
          : undefined,
      toneClass: "text-warning font-medium",
    };
  }
  if (item.visualState === "absent") {
    return { primary: "Missed", toneClass: "text-danger" };
  }
  if (item.visualState === "cancelled") {
    return { primary: "Excluded", toneClass: "text-text-supporting" };
  }
  if (item.visualState === "future") {
    return { primary: "Upcoming", toneClass: "text-text-supporting" };
  }
  return { primary: "Pending", toneClass: "text-text-supporting" };
}

function compactVenue(venue?: string): string {
  if (!venue) return "Offline";
  const parts = venue.split("·").map((p) => p.trim());
  const roomOrHall = parts.find((p) => /\b(room|hall|lab|auditorium)\b/i.test(p));
  return roomOrHall ?? parts[0] ?? venue;
}

/**
 * Grovio-calibrated Class Attendance Sheet:
 * - Clean single-line header + compound structured filter chips (`Status | is | Value ×`).
 * - Sleek 50px pure-white editorial rows separated by whisper `#F2F4F7` hairlines,
 *   soft pastel Grovio status pills, and zero internal horizontal scrollbar.
 * - Grovio's exact bottom-right pagination bar:
 *   `[ 5 per page ⌄ ]` with indigo checkbox Popover + `1–5 of 13` + whisper `‹  ›` chevrons.
 */
export function AttendanceSheet({
  pagination,
  totalSessionsCount,
  conductedCount,
  statusCounts,
  availableWeeks,
  asOfDayIso,
  policy,
  statusFilter,
  deliveryFilter,
  weekFilter,
  moduleFilter,
  searchQuery,
  sortOrder,
  pageSize,
  selectedSessionId,
  onStatusFilterChange,
  onDeliveryFilterChange,
  onWeekFilterChange,
  onModuleFilterChange,
  onSearchQueryChange,
  onSortOrderChange,
  onPageChange,
  onPageSizeChange,
  onResetFilters,
  onInspectSession,
  className,
}: AttendanceSheetProps) {
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [perPageMenuOpen, setPerPageMenuOpen] = useState(false);

  const hasActiveFilters =
    statusFilter !== "all" ||
    deliveryFilter !== "all" ||
    weekFilter !== "all" ||
    moduleFilter !== "all" ||
    searchQuery.trim().length > 0;

  const activeWeekObj = availableWeeks.find((w) => w.weekKey === weekFilter);
  const activeStatusLabel =
    STATUS_OPTIONS.find((s) => s.value === statusFilter)?.label ??
    "All statuses";

  return (
    <section
      id="class-attendance-sheet"
      aria-labelledby="class-attendance-sheet-heading"
      className={cn(
        "s04-card flex min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      {/* Top Header Band (Grovio-calibrated clean header + compact controls) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <h2
            id="class-attendance-sheet-heading"
            className="text-[16px] leading-6 font-semibold tracking-[-0.015em] text-ink"
          >
            Class attendance
          </h2>
          <MetricInfoTooltip
            label="Class attendance register"
            definition="Chronological record of every Section S04 class with actual evening timings, check-in timestamps, delivery mode, and linked roadmap modules. Select any class to inspect full details."
            periodLabel={
              totalSessionsCount > 0
                ? `${conductedCount} conducted · ${totalSessionsCount} total classes`
                : "No sessions recorded"
            }
          />
          {totalSessionsCount > 0 && (
            <span className="hidden text-xs text-text-supporting tabular-nums sm:inline">
              · {conductedCount} conducted
            </span>
          )}
        </div>

        {totalSessionsCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {/* Week Scope Select (echoing Grovio's "Last 12 Days" chip) */}
            <Select value={weekFilter} onValueChange={onWeekFilterChange}>
              <SelectTrigger
                size="sm"
                aria-label="Filter by training week"
                className="h-8 gap-1.5 rounded-[8px] border-border bg-surface px-2.5 text-xs font-medium text-text-primary hover:border-border-strong"
              >
                <CalendarDays
                  className="size-3.5 text-icon"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <SelectValue placeholder="All weeks" />
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                <SelectGroup>
                  <SelectItem value="all">All weeks</SelectItem>
                  {availableWeeks.map((wk) => (
                    <SelectItem key={wk.weekKey} value={wk.weekKey}>
                      {wk.weekLabel} · {wk.dateRangeLabel}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            {/* Delivery Mode Select */}
            <Select
              value={deliveryFilter}
              onValueChange={(v) => onDeliveryFilterChange(v as DeliveryFilter)}
            >
              <SelectTrigger
                size="sm"
                aria-label="Filter by delivery mode"
                className="h-8 gap-1.5 rounded-[8px] border-border bg-surface px-2.5 text-xs font-medium text-text-primary hover:border-border-strong"
              >
                {deliveryFilter === "online" && (
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-[#1DB57C]"
                  />
                )}
                <SelectValue placeholder="All modes" />
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                <SelectGroup>
                  <SelectItem value="all">All modes</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="offline">Offline</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            {/* Sort Order Select */}
            <Select
              value={sortOrder}
              onValueChange={(v) => onSortOrderChange(v as AttendanceSortOrder)}
            >
              <SelectTrigger
                size="sm"
                aria-label="Sort class attendance records"
                className="h-8 gap-1.5 rounded-[8px] border-border bg-surface px-2.5 text-xs font-medium text-text-primary hover:border-border-strong"
              >
                <ArrowDownUp
                  className="size-3.5 text-icon"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                <SelectGroup>
                  <SelectItem value="recorded">Recent recorded</SelectItem>
                  <SelectItem value="newest">Newest date</SelectItem>
                  <SelectItem value="oldest">Oldest date</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* Empty Dataset State */}
      {totalSessionsCount === 0 ? (
        <div className="px-5 pb-6 sm:px-6">
          <EmptyStateCard
            variant="inset"
            icon={CalendarCheck}
            title="Attendance records are not available yet."
            description="Your paginated class attendance register, session timings, and check-in statuses will appear here once Section S04 classes begin."
            action={
              <Button asChild variant="outline" size="sm">
                <Link to="/schedule">View class schedule</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <>
          {/* Grovio Compound Filter Bar (Single Razor-Clean 44px Strip) */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-y border-border-subtle bg-surface px-5 py-2.5 sm:px-6">
            {/* Left: Grovio Filter Trigger + Structured Property Chips */}
            <div className="flex flex-wrap items-center gap-2">
              <Popover open={statusMenuOpen} onOpenChange={setStatusMenuOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Filter by attendance status"
                    className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border bg-surface px-2.5 text-xs font-medium text-text-primary transition-colors duration-150 hover:border-border-strong hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <Filter
                      className="size-3.5 text-icon"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>Filter</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={6}
                  className="w-[196px] gap-0 rounded-[12px] border border-border bg-surface p-1.5 s04-popover-elevation"
                >
                  <p className="px-2 py-1 text-[11px] font-medium text-text-supporting">
                    Attendance status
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
                            onStatusFilterChange(opt.value);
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
                            <span>{opt.label}</span>
                          </span>
                          <span className="text-[11px] text-text-supporting tabular-nums">
                            {statusCounts[opt.value]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>

              {/* Grovio Compound Filter Pill: [ Status | is | Value × ] */}
              <div className="inline-flex h-8 items-center divide-x divide-border-subtle rounded-[8px] border border-border bg-surface text-xs">
                <span className="px-2.5 font-medium text-text-secondary">
                  Status
                </span>
                <span className="px-2 text-text-supporting">is</span>
                <button
                  type="button"
                  onClick={() => setStatusMenuOpen(true)}
                  className="inline-flex h-full items-center gap-1 px-2.5 font-medium text-brand-600 transition-colors hover:bg-brand-050/60 focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  <span>{activeStatusLabel}</span>
                </button>
                {statusFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => onStatusFilterChange("all")}
                    aria-label="Clear status filter"
                    className="inline-flex h-full items-center px-2 text-icon transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-600"
                  >
                    <X className="size-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Active Week Compound Chip (synced with Weekly Overview chart clicks) */}
              {activeWeekObj && (
                <div className="inline-flex h-8 items-center divide-x divide-border-subtle rounded-[8px] border border-border bg-surface text-xs">
                  <span className="px-2.5 font-medium text-text-secondary">
                    Week
                  </span>
                  <span className="px-2 text-text-supporting">is</span>
                  <span className="px-2.5 font-medium text-brand-600">
                    {activeWeekObj.weekLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => onWeekFilterChange("all")}
                    aria-label={`Remove ${activeWeekObj.weekLabel} filter`}
                    className="inline-flex h-full items-center px-2 text-icon transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-600"
                  >
                    <X className="size-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Active Module Compound Chip (synced with Attendance Standing clicks) */}
              {moduleFilter !== "all" && (
                <div className="inline-flex h-8 max-w-[260px] items-center divide-x divide-border-subtle rounded-[8px] border border-border bg-surface text-xs">
                  <span className="shrink-0 px-2.5 font-medium text-text-secondary">
                    Module
                  </span>
                  <span className="shrink-0 px-2 text-text-supporting">is</span>
                  <span className="truncate px-2.5 font-medium text-brand-600">
                    {moduleFilter}
                  </span>
                  <button
                    type="button"
                    onClick={() => onModuleFilterChange("all")}
                    aria-label={`Remove ${moduleFilter} module filter`}
                    className="inline-flex h-full shrink-0 items-center px-2 text-icon transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-600"
                  >
                    <X className="size-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            {/* Right: Minimal Search + Quiet Reset */}
            <div className="flex min-w-0 items-center gap-2">
              <div className="relative w-[196px] sm:w-[220px]">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-icon"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  role="searchbox"
                  inputMode="search"
                  name="attendance-sheet-search"
                  autoComplete="off"
                  spellCheck={false}
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  aria-label="Search attendance classes, modules, or trainers"
                  placeholder="Search classes…"
                  className="h-8 w-full rounded-[8px] border border-border bg-surface-subtle/60 pr-7 pl-8 text-xs text-text-primary transition-colors duration-150 outline-none placeholder:text-text-supporting hover:border-border-strong focus:border-brand-600 focus:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchQueryChange("")}
                    aria-label="Clear class search"
                    className="absolute top-1/2 right-1.5 flex size-5 -translate-y-1/2 items-center justify-center rounded-[5px] text-icon hover:bg-surface-muted hover:text-ink"
                  >
                    <X className="size-3" strokeWidth={2} />
                  </button>
                )}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex h-8 items-center rounded-[8px] border border-border bg-surface px-2.5 text-xs font-medium text-text-secondary transition-colors hover:border-border-strong hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Filtered Empty vs Editorial Grovio Table & Mobile Cards */}
          {pagination.totalItems === 0 ? (
            <div className="px-5 py-8 sm:px-6">
              <EmptyStateCard
                variant="inset"
                icon={Search}
                title="No classes match these filters"
                description="Clear the active filter chips or search term to view all Section S04 classes."
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onResetFilters}
                  >
                    Reset filters
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              {/* Desktop Editorial Table (>= lg, zero horizontal scrollbar) */}
              <div className="hidden lg:block">
                <Table className="w-full table-fixed">
                  <TableHeader>
                    <TableRow className="border-b border-border bg-surface hover:bg-surface">
                      <TableHead className="h-10 w-[27%] pl-6 font-medium text-text-supporting">
                        <span className="inline-flex items-center gap-1">
                          <span>Class</span>
                          <ArrowDown
                            className="size-3 opacity-50"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                        </span>
                      </TableHead>
                      <TableHead className="h-10 w-[18%] font-medium text-text-supporting">
                        Module
                      </TableHead>
                      <TableHead className="h-10 w-[10%] font-medium text-text-supporting">
                        <span className="inline-flex items-center gap-1">
                          <span>Date</span>
                          <ArrowDown
                            className="size-3 opacity-50"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                        </span>
                      </TableHead>
                      <TableHead className="h-10 w-[16%] font-medium text-text-supporting">
                        Class time
                      </TableHead>
                      <TableHead className="h-10 w-[11%] font-medium text-text-supporting">
                        Check-in
                      </TableHead>
                      <TableHead className="h-10 w-[11%] font-medium text-text-supporting">
                        Delivery
                      </TableHead>
                      <TableHead className="h-10 w-[106px] pr-6 text-right font-medium text-text-supporting">
                        Status
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagination.pageItems.map((item) => {
                      const { session } = item;
                      const isToday = session.date === asOfDayIso;
                      const isSelected = selectedSessionId === session.id;
                      const pill = PASTEL_STATUS_PILLS[item.visualState];
                      const checkIn = formatCheckInShort(item);
                      const isOnline = session.deliveryMode === "online";
                      const canJoinOnline =
                        item.visualState === "future" &&
                        isOnline &&
                        Boolean(session.meetingUrl);

                      return (
                        <TableRow
                          key={session.id}
                          data-state={isSelected ? "selected" : undefined}
                          className={cn(
                            "group h-[52px] border-b border-border-subtle transition-colors duration-150",
                            isSelected
                              ? "bg-brand-050/70 hover:bg-brand-050"
                              : "hover:bg-[#FAFBFD]"
                          )}
                        >
                          {/* 1. Class Title (accessible inspect trigger) */}
                          <TableCell className="py-2.5 pl-6 align-middle">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "size-2 shrink-0 rounded-full",
                                  pill.dotClass
                                )}
                              />
                              <button
                                type="button"
                                onClick={() => onInspectSession(item)}
                                className="min-w-0 truncate text-left text-[13px] leading-5 font-medium text-ink transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                              >
                                {session.title}
                              </button>
                              {isToday && (
                                <span className="shrink-0 rounded-full bg-brand-050 px-1.5 py-0.5 text-[10px] leading-3 font-semibold text-brand-700">
                                  Today
                                </span>
                              )}
                            </div>
                          </TableCell>

                          {/* 2. Module */}
                          <TableCell className="py-2.5 align-middle">
                            <span className="block truncate text-[12.5px] leading-5 text-text-secondary">
                              {item.moduleTitle}
                            </span>
                          </TableCell>

                          {/* 3. Date & Week */}
                          <TableCell className="py-2.5 align-middle tabular-nums">
                            <span className="text-[12.5px] leading-5 text-text-secondary">
                              {formatShortDate(session.date)}
                            </span>
                            <span className="ml-1.5 text-[11px] text-text-supporting">
                              {item.weekShortLabel}
                            </span>
                          </TableCell>

                          {/* 4. Class Time & Duration */}
                          <TableCell className="py-2.5 align-middle tabular-nums">
                            <span className="block truncate text-[12.5px] leading-5 font-medium text-ink">
                              {formatTimeRange(
                                session.startTime,
                                session.endTime
                              )}
                            </span>
                          </TableCell>

                          {/* 5. Check-In */}
                          <TableCell className="py-2.5 align-middle tabular-nums">
                            <span
                              className={cn(
                                "text-[12.5px] leading-5",
                                checkIn.toneClass
                              )}
                            >
                              {checkIn.primary}
                            </span>
                            {checkIn.accent && (
                              <span className="ml-1 text-[11px] text-warning">
                                ({checkIn.accent})
                              </span>
                            )}
                          </TableCell>

                          {/* 6. Delivery or Live Join Link */}
                          <TableCell className="py-2.5 align-middle">
                            {canJoinOnline && session.meetingUrl ? (
                              <a
                                href={session.meetingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Join ${session.title} on ${session.meetingPlatform ?? "Online"} (opens in a new tab)`}
                                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand-600 transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                              >
                                <span>Join live</span>
                                <ExternalLink
                                  className="size-3 shrink-0"
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                              </a>
                            ) : (
                              <span className="inline-flex max-w-full items-center gap-1.5 text-[12.5px] leading-5 text-text-secondary">
                                {isOnline ? (
                                  <Video
                                    className="size-3 shrink-0 text-icon"
                                    strokeWidth={1.8}
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <MapPin
                                    className="size-3 shrink-0 text-icon"
                                    strokeWidth={1.8}
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="truncate">
                                  {isOnline
                                    ? session.meetingPlatform ?? "Online"
                                    : compactVenue(session.venue)}
                                </span>
                              </span>
                            )}
                          </TableCell>

                          {/* 7. Grovio Soft Pastel Status Pill */}
                          <TableCell className="py-2.5 pr-6 text-right align-middle">
                            <button
                              type="button"
                              onClick={() => onInspectSession(item)}
                              aria-label={`Inspect ${session.title} (${pill.label})`}
                              className={cn(
                                "inline-flex h-[22px] items-center rounded-full px-2.5 text-[11.5px] leading-4 font-medium transition-opacity duration-150 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                                pill.pillClass
                              )}
                            >
                              {pill.label}
                            </button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Tablet & Mobile Refined Stacked Cards (< lg) */}
              <ul
                aria-label="Class attendance records"
                className="flex flex-col divide-y divide-border-subtle lg:hidden"
              >
                {pagination.pageItems.map((item) => {
                  const { session } = item;
                  const isToday = session.date === asOfDayIso;
                  const pill = PASTEL_STATUS_PILLS[item.visualState];
                  const checkIn = formatCheckInShort(item);
                  const isOnline = session.deliveryMode === "online";
                  const canJoinOnline =
                    item.visualState === "future" &&
                    isOnline &&
                    Boolean(session.meetingUrl);

                  return (
                    <li
                      key={`mob-${session.id}`}
                      className="flex flex-col gap-2.5 px-4 py-3.5 sm:px-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onInspectSession(item)}
                              className="truncate text-left text-[13.5px] leading-5 font-medium text-ink hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                            >
                              {session.title}
                            </button>
                            {isToday && (
                              <span className="shrink-0 rounded-full bg-brand-050 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">
                                Today
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-text-supporting tabular-nums">
                            {formatShortDate(session.date)} · {item.weekLabel} ·{" "}
                            {item.moduleTitle}
                          </p>
                        </div>

                        <span
                          className={cn(
                            "inline-flex h-[22px] shrink-0 items-center rounded-full px-2.5 text-[11.5px] font-medium",
                            pill.pillClass
                          )}
                        >
                          {pill.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs tabular-nums">
                        <span className="font-medium text-ink">
                          {formatTimeRange(session.startTime, session.endTime)}{" "}
                          <span className="font-normal text-text-supporting">
                            ({formatDuration(session.durationMinutes)})
                          </span>
                        </span>
                        <span className={checkIn.toneClass}>
                          {checkIn.primary}
                          {checkIn.accent ? ` (${checkIn.accent})` : ""}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-0.5 text-xs">
                        <span className="inline-flex min-w-0 items-center gap-1.5 text-text-supporting">
                          {isOnline ? (
                            <Video
                              className="size-3 shrink-0 text-icon"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          ) : (
                            <MapPin
                              className="size-3 shrink-0 text-icon"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate">
                            {session.trainerName} ·{" "}
                            {isOnline
                              ? session.meetingPlatform ?? "Online"
                              : compactVenue(session.venue)}
                          </span>
                        </span>

                        <div className="flex shrink-0 items-center gap-3">
                          {canJoinOnline && session.meetingUrl && (
                            <a
                              href={session.meetingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-brand-600 hover:text-brand-700"
                            >
                              <span>Join</span>
                              <ExternalLink
                                className="size-3"
                                strokeWidth={2}
                                aria-hidden="true"
                              />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onInspectSession(item)}
                            className="inline-flex items-center gap-0.5 font-medium text-text-secondary hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                          >
                            <span>Details</span>
                            <ChevronRight
                              className="size-3.5"
                              strokeWidth={1.9}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {/* Grovio Exact Signature Pagination & Subtle Policy Footer */}
          {pagination.totalItems > 0 && (
            <nav
              aria-label="Attendance sheet pagination"
              className="flex flex-col items-center justify-between gap-3 border-t border-border-subtle bg-surface px-5 py-3 sm:flex-row sm:px-6"
            >
              {/* Left: Discreet S04 Policy & Connected Links */}
              <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11.5px] text-text-supporting sm:justify-start">
                <span className="truncate">{policy.summary}</span>
                <span
                  aria-hidden="true"
                  className="hidden h-3 w-px bg-border sm:inline-block"
                />
                <div className="flex items-center gap-3 font-medium">
                  <Link
                    to="/schedule"
                    className="text-text-secondary transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    Schedule
                  </Link>
                  <Link
                    to="/roadmap/month-1"
                    className="text-text-secondary transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    Roadmap
                  </Link>
                  <Link
                    to="/"
                    className="text-brand-600 transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    Dashboard
                  </Link>
                </div>
              </div>

              {/* Right: Exact Grovio Pagination Cluster (`[ 5 per page ⌄ ]  1–5 of 13  ‹  ›`) */}
              <div className="flex shrink-0 items-center gap-3">
                <Popover
                  open={perPageMenuOpen}
                  onOpenChange={setPerPageMenuOpen}
                >
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      aria-label={`Rows per page: ${pageSize} per page`}
                      aria-expanded={perPageMenuOpen}
                      className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-border bg-surface px-2.5 text-xs font-medium text-ink tabular-nums transition-colors duration-150 hover:border-border-strong hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                    >
                      <span>{pageSize} per page</span>
                      <ChevronDown
                        className="size-3.5 text-icon"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="end"
                    side="top"
                    sideOffset={8}
                    className="w-[152px] gap-0 rounded-[12px] border border-border bg-surface p-1.5 s04-popover-elevation"
                  >
                    <div
                      role="menu"
                      aria-label="Choose classes per page"
                      className="flex flex-col gap-0.5"
                    >
                      {PAGE_SIZE_OPTIONS.map((opt) => {
                        const isChecked = pageSize === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="menuitemcheckbox"
                            aria-checked={isChecked}
                            onClick={() => {
                              onPageSizeChange(opt.value);
                              setPerPageMenuOpen(false);
                            }}
                            className={cn(
                              "flex w-full items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-left text-xs tabular-nums transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-brand-600",
                              isChecked
                                ? "bg-brand-050 font-medium text-ink"
                                : "text-text-secondary hover:bg-surface-subtle hover:text-ink"
                            )}
                          >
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
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </PopoverContent>
                </Popover>

                <p
                  aria-live="polite"
                  className="text-xs text-text-supporting tabular-nums"
                >
                  <strong className="font-semibold text-ink">
                    {pagination.startIndex}–{pagination.endIndex}
                  </strong>{" "}
                  of {pagination.totalItems}
                </p>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={pagination.safePage <= 1}
                    onClick={() => onPageChange(pagination.safePage - 1)}
                    aria-label="Previous page"
                    className="inline-flex size-8 items-center justify-center rounded-[8px] border border-transparent text-text-secondary transition-[background-color,border-color,color,transform] duration-150 hover:border-border hover:bg-surface-subtle hover:text-ink active:scale-[0.96] disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <ChevronLeft
                      className="size-4"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    disabled={pagination.safePage >= pagination.totalPages}
                    onClick={() => onPageChange(pagination.safePage + 1)}
                    aria-label="Next page"
                    className="inline-flex size-8 items-center justify-center rounded-[8px] border border-transparent text-text-secondary transition-[background-color,border-color,color,transform] duration-150 hover:border-border hover:bg-surface-subtle hover:text-ink active:scale-[0.96] disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <ChevronRight
                      className="size-4"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
