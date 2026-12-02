import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly SegmentedOption<T>[];
  ariaLabel: string;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Reference 2 inspired crisp white-on-pearl segmented control built on Radix ToggleGroup.
 * - Track: #F2F1F8 soft pearl-lavender surface, 1px #EAE8F3 hairline border.
 * - Selected: crisp elevated #FFFFFF surface with refined iris-violet text (#5A41BC).
 * - Replaces harsh solid-black highlight with executive editorial clarity.
 */
export function SegmentedControl<T extends string>({
  value,
  onValueChange,
  options,
  ariaLabel,
  size = "md",
  className,
}: SegmentedControlProps<T>) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => {
        if (next) onValueChange(next as T);
      }}
      spacing={0.5}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex shrink-0 items-center rounded-[10px] border border-border bg-surface-track p-[3px]",
        className
      )}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className={cn(
            "!rounded-[7px] border border-transparent font-medium whitespace-nowrap text-text-secondary transition-[background-color,color,border-color,box-shadow] duration-150",
            "hover:bg-surface/60 hover:text-ink",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
            "active:scale-[0.98]",
            "data-[state=on]:border-border/80 data-[state=on]:bg-surface data-[state=on]:font-semibold data-[state=on]:text-ink data-[state=on]:s04-segment-active data-[state=on]:hover:bg-surface data-[state=on]:hover:text-ink",
            size === "sm"
              ? "h-8 min-w-[62px] px-3 text-xs sm:h-7"
              : "h-9 min-w-[70px] px-3.5 text-[13px] sm:h-8"
          )}
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
