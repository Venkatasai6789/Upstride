import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationResult } from "@/lib/attendance";

/** Compact roadmap variant of the attendance range and previous/next control. */
export function RoadmapPagination<T>({
  pagination,
  onPageChange,
  label,
}: {
  pagination: PaginationResult<T>;
  onPageChange: (page: number) => void;
  label: string;
}) {
  if (pagination.totalItems <= 0) return null;
  return (
    <nav aria-label={`${label} pagination`} className="flex h-12 shrink-0 items-center justify-between gap-3 border-t border-border-subtle px-5 sm:px-6">
      <p aria-live="polite" className="text-xs text-text-supporting tabular-nums">
        <span className="font-semibold text-ink">{pagination.startIndex}–{pagination.endIndex}</span> of {pagination.totalItems}
      </p>
      <div className="flex items-center gap-1">
        <button type="button" disabled={pagination.safePage <= 1} onClick={() => onPageChange(pagination.safePage - 1)} aria-label={`Previous ${label} page`} className="inline-flex size-8 items-center justify-center rounded-[8px] border border-transparent text-text-secondary transition-colors hover:border-border hover:bg-surface-subtle disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"><ChevronLeft className="size-4" aria-hidden="true" /></button>
        <span className="min-w-12 text-center text-xs text-text-supporting tabular-nums">{pagination.safePage} / {pagination.totalPages}</span>
        <button type="button" disabled={pagination.safePage >= pagination.totalPages} onClick={() => onPageChange(pagination.safePage + 1)} aria-label={`Next ${label} page`} className="inline-flex size-8 items-center justify-center rounded-[8px] border border-transparent text-text-secondary transition-colors hover:border-border hover:bg-surface-subtle disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"><ChevronRight className="size-4" aria-hidden="true" /></button>
      </div>
    </nav>
  );
}
