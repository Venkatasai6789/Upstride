import { useState } from "react";
import { Check, ChevronDown, Layers, RotateCcw } from "lucide-react";
import { ScheduleStatusPill } from "@/components/schedule/ScheduleStatusPill";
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
  ScheduleDeliveryFilter,
  SchedulePageSummary,
  SchedulePhaseFilter,
  ScheduleStatusFilter,
} from "@/lib/schedule";
import { cn } from "@/lib/utils";
import type { ProgrammePhase } from "@/types/dashboard";

export interface ScheduleToolbarProps {
  summary: SchedulePageSummary;
  filteredCount: number;
  phases: readonly ProgrammePhase[];
  deliveryFilter: ScheduleDeliveryFilter;
  statusFilter: ScheduleStatusFilter;
  phaseFilter: SchedulePhaseFilter;
  onDeliveryChange: (next: ScheduleDeliveryFilter) => void;
  onStatusChange: (next: ScheduleStatusFilter) => void;
  onPhaseChange: (next: SchedulePhaseFilter) => void;
  onResetFilters: () => void;
}

const DELIVERY_OPTIONS: readonly {
  value: ScheduleDeliveryFilter;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "online", label: "Online" },
  { value: "offline", label: "Offline" },
] as const;

const STATUS_OPTIONS: readonly {
  value: ScheduleStatusFilter;
  label: string;
}[] = [
  { value: "all", label: "All statuses" },
  { value: "online_link_available", label: "Link available" },
  { value: "online_link_pending", label: "Link pending" },
  { value: "offline_venue_published", label: "Venue published" },
  { value: "rescheduled", label: "Rescheduled" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
] as const;

/**
 * S04 Schedule Filter Strip positioned cleanly above the timetable card:
 * - Preserves S04 Attendance/Assessments/Roadmap filter continuity
 *   (All/Online/Offline SegmentedControl, pastel-pill Session status Popover, Phase Select).
 * - Deliberately omits search bar, "All events / Teams / Public" tabs,
 *   and "+ Add event / Schedule" actions per product design brief.
 */
export function ScheduleToolbar({
  summary,
  filteredCount,
  phases,
  deliveryFilter,
  statusFilter,
  phaseFilter,
  onDeliveryChange,
  onStatusChange,
  onPhaseChange,
  onResetFilters,
}: ScheduleToolbarProps) {
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);

  const hasActiveFilters =
    deliveryFilter !== "all" ||
    statusFilter !== "all" ||
    phaseFilter !== "all";

  const summaryBits: string[] = [];
  if (summary.totalCount > 0) {
    summaryBits.push(
      `${summary.totalCount} ${summary.totalCount === 1 ? "session" : "sessions"}`
    );
    if (summary.upcomingCount > 0) {
      summaryBits.push(`${summary.upcomingCount} upcoming`);
    }
    summaryBits.push(`${summary.onlineCount} online`);
    summaryBits.push(`${summary.offlineCount} offline`);
  }

  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Left: Section Heading & Concise S04 Session Breakdown */}
      <div className="min-w-0">
        <h2 className="text-[20px] leading-[28px] font-semibold tracking-[-0.02em] text-ink">
          Class Timetable
        </h2>
        {summaryBits.length > 0 && (
          <p className="mt-0.5 text-xs leading-[18px] text-text-supporting tabular-nums">
            {summaryBits.join(" · ")}
          </p>
        )}
      </div>

      {/* Right: S04 Consistent Mode, Status & Phase Filters */}
      {summary.totalCount > 0 && (
        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl
            value={deliveryFilter}
            onValueChange={onDeliveryChange}
            options={DELIVERY_OPTIONS}
            ariaLabel="Filter classes by delivery mode"
            size="sm"
          />

          <Popover open={statusMenuOpen} onOpenChange={setStatusMenuOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Filter by session status"
                className="s04-control-depth inline-flex h-9 min-w-[144px] items-center justify-between gap-2 rounded-[8px] border border-border bg-surface px-3 text-[13px] font-medium text-ink transition-colors duration-150 hover:border-border-strong hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                {statusFilter === "all" ? (
                  <span className="truncate">Session status</span>
                ) : (
                  <ScheduleStatusPill status={statusFilter} />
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
              className="w-[238px] gap-0 rounded-[12px] border border-border bg-surface p-1.5 s04-popover-elevation"
            >
              <p className="px-2 py-1 text-[11px] font-medium text-text-supporting">
                Session status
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
                          <ScheduleStatusPill status={opt.value} />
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
            value={phaseFilter}
            onValueChange={(value) =>
              onPhaseChange(value as SchedulePhaseFilter)
            }
          >
            <SelectTrigger
              aria-label="Filter by programme phase"
              className="s04-control-depth h-9 min-w-[156px] rounded-[8px] border-border bg-surface px-3 text-[13px] font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Layers
                  className="size-3.5 shrink-0 text-icon"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              <SelectGroup>
                <SelectItem value="all" className="text-[13px]">
                  All phases
                </SelectItem>
                {phases.map((phase) => (
                  <SelectItem
                    key={phase.id}
                    value={phase.id}
                    className="text-[13px]"
                  >
                    M{phase.monthNumber} · {phase.title}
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
              className="h-9 gap-1.5 px-2.5 text-[13px] text-text-secondary hover:text-ink"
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
      )}

      <p className="sr-only" aria-live="polite">
        Showing {filteredCount} of {summary.totalCount} scheduled sessions
      </p>
    </div>
  );
}
