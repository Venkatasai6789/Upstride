import { MapPin, Video } from "lucide-react";
import { ScheduleStatusPill } from "@/components/schedule/ScheduleStatusPill";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatDuration, formatTimeRange } from "@/lib/formatters";
import type { EnrichedScheduleSession } from "@/lib/schedule";
import { cn } from "@/lib/utils";

export interface ScheduleSessionBlockProps {
  item: EnrichedScheduleSession;
  isSelected?: boolean;
  onSelect: (item: EnrichedScheduleSession) => void;
  compact?: boolean;
  className?: string;
}

function getCardToneClasses(item: EnrichedScheduleSession): {
  surface: string;
  avatar: string;
  tag: string;
} {
  if (item.isCancelled) {
    return {
      surface:
        "border-[#E2E5EC] bg-[#F4F5F8] text-text-secondary hover:border-border-strong hover:bg-[#ECEFF4]",
      avatar: "border-border-strong bg-surface text-text-supporting",
      tag: "text-text-supporting",
    };
  }

  if (item.session.deliveryMode === "online") {
    return {
      surface:
        item.session.status === "online_link_pending"
          ? "border-dashed border-[#B7CFF4] bg-[#EEF5FE] hover:border-[#8DB4EE] hover:bg-[#E7F0FD]"
          : "border-[#D3E3FA] bg-[#EEF5FE] hover:border-[#A9C7F5] hover:bg-[#E7F0FD]",
      avatar: "border-[#C5DAF8] bg-surface text-[#1D62A8]",
      tag: "text-[#1D62A8]",
    };
  }

  // Offline / In-Person warm sandstone card matching reference workshop surface + S04 palette
  return {
    surface:
      item.session.status === "rescheduled"
        ? "border-[#ECCB87] bg-[#FEF7E8] hover:border-[#DFAF4F] hover:bg-[#FDF1D6]"
        : "border-[#F3DFBE] bg-[#FDF6EC] hover:border-[#E5C48F] hover:bg-[#FCF0DF]",
    avatar: "border-[#EED5AD] bg-surface text-[#965E06]",
    tag: "text-[#965E06]",
  };
}

/**
 * Reference-calibrated Timetable Session Card:
 * - Clean soft-tinted card surface (`#EEF5FE` sky for Online, `#FDF6EC` warm sand for Offline)
 * - Crisp title + tabular evening time range (`6:30 PM – 8:00 PM`)
 * - Strictly replaces the reference's multi-avatar `+7` cluster with:
 *   1) Single Course Coordinator initials badge + name
 *   2) Platform tag (`on Google Meet`) for Online OR room/hall tag (`Room 204`) for Offline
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
  const tone = getCardToneClasses(item);
  const timeRange = formatTimeRange(session.startTime, session.endTime);

  const showTopStatusPill =
    item.isCancelled ||
    session.status === "rescheduled" ||
    session.status === "online_link_pending" ||
    (item.isToday && !item.isPast);

  const buttonNode = (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-label={`${session.title}, ${timeRange}, ${session.trainerName}, ${item.platformTag}. Click for details.`}
      className={cn(
        "group flex h-full w-full min-w-0 flex-col overflow-hidden rounded-[9px] border px-2.5 py-2 text-left transition-[background-color,border-color,box-shadow,transform] duration-150 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600 active:scale-[0.99]",
        tone.surface,
        isSelected && "ring-2 ring-brand-600 ring-offset-1 ring-offset-surface",
        className
      )}
    >
      {/* Title */}
      <p
        className={cn(
          "min-w-0 font-semibold tracking-[-0.01em] text-ink",
          compact
            ? "line-clamp-1 text-[12px] leading-4"
            : "line-clamp-2 text-[12.5px] leading-[16.5px]",
          item.isCancelled && "line-through text-text-secondary"
        )}
      >
        {session.title}
      </p>

      {/* Time Window (Tabular Numerals) */}
      <p className="mt-0.5 truncate text-[11px] leading-[15px] text-text-secondary tabular-nums">
        {timeRange}
      </p>

      {/* Compact Status Badge only when notable (Cancelled / Rescheduled / Link pending / Today) */}
      {showTopStatusPill && !compact && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {item.isToday && !item.isCancelled && !item.isPast ? (
            <span className="inline-flex h-[18px] items-center rounded-full bg-brand-600 px-2 text-[10px] leading-none font-semibold text-white">
              Today
            </span>
          ) : (
            <ScheduleStatusPill status={session.status} compact />
          )}
        </div>
      )}

      {/* Pinned Bottom Metadata: Coordinator + Platform/Room Tag (Zero multi-avatar +7) */}
      <div className="mt-auto flex min-w-0 flex-col gap-1 pt-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex size-[18px] shrink-0 items-center justify-center rounded-full border text-[9px] font-bold tracking-[-0.02em]",
              tone.avatar
            )}
          >
            {item.coordinatorInitials}
          </span>
          <span className="min-w-0 truncate text-[11.5px] leading-4 font-medium text-text-primary">
            {session.trainerName}
          </span>
        </div>

        <div
          className={cn(
            "flex min-w-0 items-center gap-1 text-[11px] leading-4 font-medium",
            tone.tag
          )}
        >
          {isOnline ? (
            <Video
              className="size-3 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
          ) : (
            <MapPin
              className="size-3 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
          )}
          <span className="truncate">{item.platformTag}</span>
        </div>
      </div>
    </button>
  );

  return (
    <Tooltip>
      <TooltipTrigger asChild>{buttonNode}</TooltipTrigger>
      <TooltipContent
        side="top"
        collisionPadding={12}
        className="max-w-[260px] flex-col items-start gap-1 rounded-[10px] border border-border bg-surface p-3 text-left text-text-primary s04-popover-elevation [&>svg]:bg-surface [&>svg]:fill-surface"
      >
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-text-supporting tabular-nums">
            {timeRange} · {formatDuration(session.durationMinutes)}
          </span>
          <ScheduleStatusPill status={session.status} compact />
        </div>
        <p className="text-xs leading-4 font-semibold text-ink">
          {session.title}
        </p>
        <p className="text-[11px] leading-4 text-text-secondary">
          Coordinator: {session.trainerName}
        </p>
        <p className="text-[11px] leading-4 text-text-supporting">
          {isOnline
            ? `${session.meetingPlatform ?? "Google Meet"} (${session.meetingUrl ? "Link ready" : "Link pending"})`
            : session.venue ?? "Offline venue"}
        </p>
      </TooltipContent>
    </Tooltip>
  );
}
