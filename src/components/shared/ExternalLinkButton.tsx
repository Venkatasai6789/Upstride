import { ExternalLink } from "lucide-react";
import { Button, type buttonVariants } from "@/components/ui/button";
import type { VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export interface ExternalLinkButtonProps
  extends VariantProps<typeof buttonVariants> {
  href: string | null;
  label: string;
  unavailableLabel?: string;
  platformName?: string;
  className?: string;
}

/**
 * Safe external redirect button (Design System §14).
 * - Always opens in a new tab with rel="noopener noreferrer".
 * - Clearly communicates leaving the portal via ExternalLink icon + accessible hint.
 * - Never renders an active join/attempt button if the URL is unpublished (null).
 */
export function ExternalLinkButton({
  href,
  label,
  unavailableLabel = "Link not yet available",
  platformName,
  variant = "default",
  size = "default",
  className,
}: ExternalLinkButtonProps) {
  if (!href) {
    return (
      <Button
        type="button"
        variant="secondary"
        size={size}
        disabled
        className={cn("cursor-not-allowed", className)}
      >
        <span>{unavailableLabel}</span>
      </Button>
    );
  }

  return (
    <Button
      asChild
      variant={variant}
      size={size}
      className={className}
    >
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={
          platformName
            ? `${label} on ${platformName} (opens in a new tab)`
            : `${label} (opens external site in a new tab)`
        }
      >
        <span>{label}</span>
        <ExternalLink data-icon="inline-end" strokeWidth={1.8} aria-hidden="true" />
      </a>
    </Button>
  );
}
