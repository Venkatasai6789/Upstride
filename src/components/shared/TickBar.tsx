import { cn } from "@/lib/utils";

export interface TickBarItem {
  key: string;
  label: string;
  color: string;
}

export interface TickBarProps {
  items: readonly TickBarItem[];
  ariaLabel: string;
  className?: string;
}

/**
 * Reference 2 "Students Progress" vertical tick-bar distribution.
 * Each tick represents one real unit (e.g., one published syllabus topic).
 */
export function TickBar({ items, ariaLabel, className }: TickBarProps) {
  if (items.length === 0) return null;

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={cn("flex h-9 w-full items-stretch gap-[4px]", className)}
    >
      {items.map((item, idx) => (
        <span
          key={item.key}
          title={item.label}
          className="animate-s04-bar h-full min-w-[5px] max-w-[16px] flex-1 rounded-[3px]"
          style={{
            backgroundColor: item.color,
            animationDelay: `${Math.min(idx * 22, 260)}ms`,
          }}
        />
      ))}
    </div>
  );
}
