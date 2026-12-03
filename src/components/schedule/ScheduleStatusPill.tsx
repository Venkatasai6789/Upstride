import { getSessionStatusMeta } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import type { SessionStatus } from "@/types/dashboard";

export interface ScheduleStatusPillProps {
  status: SessionStatus;
  compact?: boolean;
  className?: string;
}

/**
 * Soft pastel borderless capsule status pill aligned 1:1 with
 * AttendanceSheet.tsx and AssessmentStatusPill.tsx.
 */
export function ScheduleStatusPill({
  status,
  compact = false,
  className,
}: ScheduleStatusPillProps) {
  const meta = getSessionStatusMeta(status);

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-medium whitespace-nowrap",
        compact
          ? "h-[19px] px-2 text-[10.5px] leading-3.5"
          : "h-[22px] px-2.5 text-[11.5px] leading-4",
        meta.pillClass,
        className
      )}
    >
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}
