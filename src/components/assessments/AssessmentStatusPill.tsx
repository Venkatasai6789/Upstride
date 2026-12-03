import { getAssessmentStatusMeta } from "@/lib/assessments";
import { cn } from "@/lib/utils";
import type { AssessmentStatus } from "@/types/assessment";

export interface AssessmentStatusPillProps {
  status: AssessmentStatus;
  className?: string;
}

/**
 * Soft pastel borderless capsule status pill matched 1:1 to AttendanceSheet.tsx
 * (h-[22px], rounded-full, px-2.5, 11.5px medium text, zero harsh border)
 * so status indicators remain visually identical across Attendance and Assessments.
 */
export function AssessmentStatusPill({
  status,
  className,
}: AssessmentStatusPillProps) {
  const meta = getAssessmentStatusMeta(status);

  return (
    <span
      className={cn(
        "inline-flex h-[22px] shrink-0 items-center justify-center rounded-full px-2.5 text-[11.5px] leading-4 font-medium whitespace-nowrap",
        meta.pillClass,
        className
      )}
    >
      {meta.label}
    </span>
  );
}
