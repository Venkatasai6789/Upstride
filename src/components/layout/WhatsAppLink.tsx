import { ExternalLink, MessageCircle } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { WhatsAppConfig } from "@/types/student";

export interface WhatsAppLinkProps {
  config: WhatsAppConfig;
  expanded: boolean;
  inDrawer?: boolean;
}

/**
 * Persistent WhatsApp Community action in the sidebar footer (Design System §9 & §15).
 * Explicitly NOT a sidebar navigation item.
 * - Opens configured invite URL safely in a new tab when published.
 * - Opens an honest Radix Popover when the official invite URL has not yet been published
 *   (never invents a fake WhatsApp invite URL).
 */
export function WhatsAppLink({
  config,
  expanded,
  inDrawer = false,
}: WhatsAppLinkProps) {
  const baseClasses = cn(
    "inline-flex items-center rounded-[10px] border border-success-border bg-success-bg text-success transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#DCF3EB] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
    expanded
      ? "h-10 w-full justify-center gap-1.5 px-2.5 text-[12px] font-medium tracking-[-0.01em]"
      : "mx-auto size-10 justify-center p-0"
  );

  // Case 1: Official WhatsApp invitation URL is configured -> direct safe external link
  if (config.inviteUrl) {
    const linkEl = (
      <a
        href={config.inviteUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Join WhatsApp Community (opens in a new tab)"
        className={baseClasses}
      >
        <MessageCircle
          className={cn("shrink-0", expanded ? "size-4" : "size-[18px]")}
          strokeWidth={1.8}
          aria-hidden="true"
        />
        {expanded && (
          <span className="whitespace-nowrap">Join WhatsApp Community</span>
        )}
        {expanded && (
          <ExternalLink
            className="size-3 shrink-0 opacity-80"
            strokeWidth={1.8}
            aria-hidden="true"
          />
        )}
      </a>
    );

    if (!expanded && !inDrawer) {
      return (
        <Tooltip>
          <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
          <TooltipContent side="right">
            <span>Join WhatsApp Community</span>
          </TooltipContent>
        </Tooltip>
      );
    }

    return linkEl;
  }

  // Case 2: Invite URL not yet published -> honest Radix Popover explaining status
  const triggerBtn = (
    <button
      type="button"
      aria-label="Join WhatsApp Community"
      className={baseClasses}
    >
      <MessageCircle
        className={cn("shrink-0", expanded ? "size-4" : "size-[18px]")}
        strokeWidth={1.8}
        aria-hidden="true"
      />
      {expanded && (
        <span className="whitespace-nowrap">Join WhatsApp Community</span>
      )}
    </button>
  );

  return (
    <Popover>
      {!expanded && !inDrawer ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>{triggerBtn}</PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="right">
            <span>Join WhatsApp Community</span>
          </TooltipContent>
        </Tooltip>
      ) : (
        <PopoverTrigger asChild>{triggerBtn}</PopoverTrigger>
      )}

      <PopoverContent
        side={inDrawer ? "top" : "right"}
        align="end"
        sideOffset={10}
        collisionPadding={12}
        className="w-[min(280px,calc(100vw-24px))] gap-2 p-4"
      >
        <div className="flex items-center gap-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-[6px] border border-success-border bg-success-bg text-success">
            <MessageCircle className="size-4" strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-text-primary">
              {config.communityName}
            </p>
            <p className="text-[11px] font-medium text-warning">
              Invite link pending publication
            </p>
          </div>
        </div>
        <p className="text-xs leading-[18px] text-text-secondary">
          {config.pendingNotice}
        </p>
        <p className="border-t border-border pt-2 text-[11px] text-text-supporting">
          Managed by {config.clubCoordinatorLabel}
        </p>
      </PopoverContent>
    </Popover>
  );
}
