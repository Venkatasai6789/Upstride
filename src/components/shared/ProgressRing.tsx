import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

export interface ProgressRingProps {
  /** Normalized percentage 0..100 */
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  className?: string;
}

/**
 * Compact circular progress ring (Reference 1 Top Learners row indicator).
 * Draws smoothly once on mount and respects prefers-reduced-motion.
 */
export function ProgressRing({
  percent,
  size = 22,
  strokeWidth = 3,
  color = "var(--color-brand-600)",
  trackColor = "var(--color-brand-100)",
  className,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  const ringStyle = {
    "--stroke-len": `${circumference.toFixed(2)}`,
    "--stroke-target": `${dashOffset.toFixed(2)}`,
  } as CSSProperties;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0 -rotate-90", className)}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={trackColor}
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        style={ringStyle}
        className="animate-s04-stroke"
      />
    </svg>
  );
}
