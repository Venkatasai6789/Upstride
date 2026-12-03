import { ChevronLeft, ChevronRight } from "lucide-react";

export interface RoadmapPagerProps {
  pageIndex: number;
  pageCount: number;
  rangeStart: number;
  rangeEnd: number;
  total: number;
  onPageChange: (pageIndex: number) => void;
  label: string;
}

/**
 * Compact prev / range / next control for roadmap lists that must stay
 * on one screen instead of growing with every row.
 */
export function RoadmapPager({
  pageIndex,
  pageCount,
  rangeStart,
  rangeEnd,
  total,
  onPageChange,
  label,
}: RoadmapPagerProps) {
  if (total <= 0) return null;

  const buttonClass =
    "inline-flex size-7 items-center justify-center rounded-[7px] border border-border bg-surface text-text-secondary transition-[background-color,color] duration-150 hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <span className="mr-1 text-xs text-text-supporting tabular-nums">
        {rangeStart}–{rangeEnd} of {total}
      </span>
      <button
        type="button"
        aria-label={`Previous ${label} page`}
        disabled={pageIndex <= 0}
        onClick={() => onPageChange(pageIndex - 1)}
        className={buttonClass}
      >
        <ChevronLeft className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
      </button>
      <span className="min-w-[2.25rem] text-center text-[11.5px] font-medium text-text-secondary tabular-nums">
        {pageIndex + 1}/{pageCount}
      </span>
      <button
        type="button"
        aria-label={`Next ${label} page`}
        disabled={pageIndex >= pageCount - 1}
        onClick={() => onPageChange(pageIndex + 1)}
        className={buttonClass}
      >
        <ChevronRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
      </button>
    </div>
  );
}
