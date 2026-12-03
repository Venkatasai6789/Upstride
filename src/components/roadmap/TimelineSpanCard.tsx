import type { LucideIcon } from "lucide-react";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export type TimelineSpanStatus =
  | "completed"
  | "in_progress"
  | "upcoming"
  | "pending_release";

export interface TimelineSpanCardProps {
  sequenceTag: string;
  title: string;
  dateRangeLabel: string;
  metaLabel: string;
  /** Null when the syllabus is unconfirmed — the card shows an empty track, never 0%. */
  progressPercent: number | null;
  status: TimelineSpanStatus;
  icon: LucideIcon;
  ariaLabel: string;
  href?: string;
  onClick?: () => void;
}

function formatSequenceBadge(tag: string): string {
  const moduleIndex = tag.match(/\.(\d+)$/);
  if (moduleIndex) return moduleIndex[1].padStart(2, "0");
  const trailing = tag.match(/(\d+)$/);
  if (trailing) return trailing[1].padStart(2, "0");
  return tag.slice(0, 3);
}

/**
 * Nova-calibrated span card: numbered badge, title, date, scope, and a solid
 * progress track. Pending phases keep an empty track labelled Upcoming.
 */
export function TimelineSpanCard({
  sequenceTag,
  title,
  dateRangeLabel,
  metaLabel,
  progressPercent,
  status,
  icon: Icon,
  ariaLabel,
  href,
  onClick,
}: TimelineSpanCardProps) {
  const isCompleted = status === "completed";
  const isActive = status === "in_progress";
  const hasProgress = progressPercent !== null;

  const body = (
    <>
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-[30px] shrink-0 items-center justify-center rounded-[8px] text-[12px] font-semibold tabular-nums",
            isCompleted
              ? "bg-success-bg text-success"
              : isActive
                ? "bg-brand-100 text-brand-700"
                : "bg-surface-muted text-text-secondary"
          )}
        >
          {formatSequenceBadge(sequenceTag)}
        </span>
        <Icon
          className={cn(
            "size-3.5 shrink-0",
            isCompleted
              ? "text-success"
              : isActive
                ? "text-brand-600"
                : "text-icon"
          )}
          strokeWidth={1.8}
          aria-hidden="true"
        />
        <h3 className="min-w-0 flex-1 truncate text-[13.5px] leading-5 font-semibold tracking-[-0.01em] text-ink transition-colors duration-150 group-hover:text-brand-700">
          {title}
        </h3>
        <span
          aria-hidden="true"
          className="flex size-5 shrink-0 items-center justify-center"
        >
          {isCompleted ? (
            <span className="flex size-5 items-center justify-center rounded-full bg-success-bg text-success">
              <Check className="size-3" strokeWidth={2.5} />
            </span>
          ) : isActive ? (
            <span className="size-2 rounded-full bg-brand-600 ring-[3px] ring-brand-100" />
          ) : (
            <span className="size-2 rounded-full border border-border-strong bg-surface" />
          )}
        </span>
      </div>

      <p className="mt-2.5 truncate text-[12px] leading-4 font-medium text-text-secondary tabular-nums">
        {dateRangeLabel}
      </p>
      <p className="mt-0.5 truncate text-[12px] leading-4 text-text-supporting tabular-nums">
        {metaLabel}
      </p>

      <div className="mt-auto flex items-center gap-2.5 pt-3">
        <div
          className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-track"
          role="presentation"
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out-snappy)]",
              isCompleted ? "bg-success-viz" : "bg-brand-600"
            )}
            style={{
              width: hasProgress ? `${Math.max(0, Math.min(100, progressPercent))}%` : "0%",
            }}
          />
        </div>
        <span
          className={cn(
            "w-16 shrink-0 text-right text-[12px] leading-4 font-semibold tabular-nums",
            hasProgress ? "text-ink" : "font-medium text-text-supporting"
          )}
        >
          {hasProgress ? `${progressPercent}%` : "Upcoming"}
        </span>
      </div>
    </>
  );

  const className = cn(
    "s04-timeline-card group flex h-full w-full flex-col px-3.5 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
    isActive && "border-brand-300"
  );

  if (href) {
    return (
      <Link to={href} aria-label={ariaLabel} className={className}>
        {body}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} aria-label={ariaLabel} className={className}>
      {body}
    </button>
  );
}
