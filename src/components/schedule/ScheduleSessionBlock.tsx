import { MapPin, Video } from "lucide-react";
import { formatTimeRange } from "@/lib/formatters";
import type { EnrichedScheduleSession } from "@/lib/schedule";
import { cn } from "@/lib/utils";

export interface ScheduleSessionBlockProps {
  item: EnrichedScheduleSession;
  isSelected?: boolean;
  onSelect: (item: EnrichedScheduleSession) => void;
  compact?: boolean;
  className?: string;
}

/**
 * Redesigned Timetable Session Card:
 * - Online: `#f0f5ff` body, `#e0eafc` top band with dashed `#aec3ec` divider
 * - Offline: `#fff8ea` body, `#fbedcf` top band with dashed `#e3c98a` divider
 * - Dashed outer border when `online_link_pending`
 */
export function ScheduleSessionBlock({
  item,
  isSelected = false,
  onSelect,
  compact = false,
  className,
}: ScheduleSessionBlockProps) {
  const { session } = item;
  const isOnline = session.deliveryMode === "online";
  const isPendingLink =
    isOnline && (session.status === "online_link_pending" || !session.meetingUrl);
  const timeRange = formatTimeRange(session.startTime, session.endTime);

  const cardSurface = item.isCancelled
    ? "border-[#E2E5EC] bg-[#F4F5F8] text-text-secondary"
    : isOnline
      ? cn(
          "border-[#cfdcf6] bg-[#f0f5ff] text-[#2b4a8a]",
          isPendingLink && "border-dashed"
        )
      : "border-[#f0dfb6] bg-[#fff8ea] text-[#8a5a12]";

  const bandSurface = item.isCancelled
    ? "border-[#D6DAE4] bg-[#EAECEF] text-text-secondary"
    : isOnline
      ? "border-[#aec3ec] bg-[#e0eafc] text-[#2b4a8a]"
      : "border-[#e3c98a] bg-[#fbedcf] text-[#8a5a12]";

  const showTodayChip = item.isToday && !item.isCancelled && !item.isPast;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(item)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(item);
        }
      }}
      aria-label={`${session.title}, ${timeRange}, ${session.trainerName}, ${item.platformTag}. Click for details.`}
      className={cn(
        "group flex h-full w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-[12px] border text-left transition-shadow duration-150 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600",
        cardSurface,
        isSelected && "ring-2 ring-brand-600 ring-offset-1 ring-offset-surface",
        className
      )}
    >
      {/* Top Time Band */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 border-b border-dashed px-3 py-2 text-[12px] font-semibold tabular-nums",
          bandSurface
        )}
      >
        <span className="truncate">{timeRange}</span>
        {showTodayChip ? (
          <span className="inline-flex items-center rounded-full bg-brand-600 px-2.5 py-0.5 text-[10.5px] leading-none font-bold text-white">
            Today
          </span>
        ) : isPendingLink && !item.isCancelled ? (
          <span className="inline-flex items-center rounded-full bg-[#fdf0c4] px-2.5 py-0.5 text-[10.5px] leading-none font-bold text-[#8a5a12]">
            Link pending
          </span>
        ) : session.status === "rescheduled" ? (
          <span className="inline-flex items-center rounded-full bg-[#fdf0c4] px-2.5 py-0.5 text-[10.5px] leading-none font-bold text-[#8a5a12]">
            Rescheduled
          </span>
        ) : item.isCancelled ? (
          <span className="inline-flex items-center rounded-full bg-danger-bg px-2.5 py-0.5 text-[10.5px] leading-none font-bold text-danger">
            Cancelled
          </span>
        ) : null}
      </div>

      {/* Card Body */}
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3">
        <p
          className={cn(
            "min-w-0 font-bold leading-[1.3] text-ink",
            compact ? "line-clamp-1 text-[13.5px]" : "line-clamp-2 text-[15px]",
            item.isCancelled && "line-through text-text-secondary"
          )}
        >
          {session.title}
        </p>

        <div className="mt-auto flex flex-col gap-2 text-[13px]">
          <div className="flex min-w-0 items-center gap-2 font-medium text-ink">
            <span
              aria-hidden="true"
              className="grid size-6 shrink-0 place-items-center rounded-full border border-current bg-surface text-[9px] font-bold"
            >
              {item.coordinatorInitials}
            </span>
            <span className="truncate">{session.trainerName}</span>
          </div>

          <div className="flex min-w-0 items-center gap-1.5 text-[12.5px] font-semibold">
            {isOnline ? (
              <>
                <Video
                  className="size-[15px] shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                {session.meetingUrl ? (
                  <a
                    href={session.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="truncate underline underline-offset-2 hover:opacity-80"
                  >
                    Join on {session.meetingPlatform ?? "Google Meet"}
                  </a>
                ) : (
                  <span className="truncate">
                    on {session.meetingPlatform ?? "Google Meet"}
                  </span>
                )}
              </>
            ) : (
              <>
                <MapPin
                  className="size-[15px] shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span className="truncate">
                  {session.venue ?? "Offline venue"}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
