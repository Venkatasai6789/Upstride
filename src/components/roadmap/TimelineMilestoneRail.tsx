import { Flag } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatDate } from "@/lib/formatters";
import type { MilestoneTone, TimelineFlag } from "@/lib/roadmap";
import { cn } from "@/lib/utils";

export interface TimelineMilestoneRailProps {
  flags: readonly TimelineFlag[];
  canvasWidth: number;
  todayX: number | null;
  todayLabel?: string | null;
}

const FLAG_PIN_STYLES: Record<MilestoneTone, string> = {
  completed: "bg-success-bg text-success",
  active: "bg-brand-100 text-brand-700",
  upcoming: "bg-surface-muted text-text-secondary",
};

/**
 * Date-pinned milestone rail. Soft filled pins sit on a hairline stem,
 * with labels anchored beside the pin so they stay clear of the canvas edge.
 */
export function TimelineMilestoneRail({
  flags,
  canvasWidth,
  todayX,
  todayLabel,
}: TimelineMilestoneRailProps) {
  return (
    <div
      aria-label="Timeline milestones"
      style={{ width: `${canvasWidth}px` }}
      className="relative h-[60px] border-b border-border-subtle bg-surface select-none"
    >
      {todayX !== null && (
        <span
          aria-hidden="true"
          style={{ left: `${todayX}px` }}
          className="pointer-events-none absolute inset-y-0 z-[1] w-px -translate-x-1/2 bg-ink/55"
        />
      )}

      {todayX !== null && todayLabel && (
        <span
          style={{ left: `${todayX}px` }}
          className="absolute top-2 z-[4] -translate-x-1/2 rounded-full bg-ink px-2 py-0.5 text-[10.5px] leading-4 font-semibold whitespace-nowrap text-white tabular-nums"
        >
          {todayLabel}
        </span>
      )}

      {flags.map((flag) => {
        const isRightAligned = flag.align === "right";

        return (
          <div
            key={flag.id}
            style={{ left: `${flag.x}px` }}
            className="absolute inset-y-0 z-[2]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-11 bottom-0 left-0 w-px -translate-x-1/2 bg-border-strong"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[3px] left-0 size-[6px] -translate-x-1/2 rounded-full bg-border-strong ring-2 ring-surface"
            />

            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  tabIndex={0}
                  aria-label={`${flag.label}, ${formatDate(flag.dateIso)}`}
                  className={cn(
                    "absolute top-2.5 flex items-center gap-1.5 rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                    isRightAligned
                      ? "right-0 translate-x-4 flex-row-reverse text-right"
                      : "left-0 -translate-x-4 text-left"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full",
                      FLAG_PIN_STYLES[flag.tone]
                    )}
                  >
                    <Flag className="size-3" strokeWidth={2} />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="max-w-[124px] truncate text-[11.5px] leading-4 font-semibold whitespace-nowrap text-ink">
                      {flag.label}
                    </p>
                    <p className="whitespace-nowrap text-[10.5px] leading-3 text-text-supporting tabular-nums">
                      {flag.dateLabel}
                    </p>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                className="rounded-[10px] border border-border bg-surface px-3 py-2 text-xs text-text-primary s04-popover-elevation [&>svg]:bg-surface [&>svg]:fill-surface"
              >
                <p className="font-semibold text-ink">{flag.label}</p>
                <p className="mt-0.5 text-text-supporting tabular-nums">
                  {formatDate(flag.dateIso)}
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
        );
      })}
    </div>
  );
}
