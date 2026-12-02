import { useState } from "react";
import {
  ChevronsUpDown,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatDate, maskMobileNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { StudentProfile } from "@/types/student";

export interface SidebarProfileProps {
  student: StudentProfile;
  expanded: boolean;
  /** Render inside mobile drawer where popover should open upward cleanly. */
  inDrawer?: boolean;
}

/**
 * Student profile footer card & interactive Radix Popover (Design System §9 & §15).
 * Displays registered mobile number with explicit privacy label ("Visible only to you")
 * and an accessible mask/reveal toggle.
 */
export function SidebarProfile({
  student,
  expanded,
  inDrawer = false,
}: SidebarProfileProps) {
  const [showMobile, setShowMobile] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const triggerButton = (
    <button
      type="button"
      aria-label={`Student profile: ${student.fullName}, Section ${student.section}`}
      className={cn(
        "group flex items-center rounded-[10px] border border-transparent text-left transition-colors duration-150 hover:border-border hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
        expanded
          ? "h-12 w-full gap-2.5 px-2"
          : "mx-auto size-10 justify-center p-0"
      )}
    >
      <Avatar className="size-8 shrink-0 border border-brand-200">
        {student.avatarUrl && (
          <AvatarImage src={student.avatarUrl} alt={student.fullName} />
        )}
        <AvatarFallback className="bg-brand-100 text-xs font-semibold text-brand-700">
          {student.initials}
        </AvatarFallback>
      </Avatar>

      {expanded && (
        <>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] leading-[18px] font-medium text-text-primary">
              {student.fullName}
            </p>
            <p className="truncate text-[12px] leading-[16px] text-text-supporting">
              Section {student.section}
            </p>
          </div>
          <ChevronsUpDown
            className="size-4 shrink-0 text-icon transition-colors group-hover:text-text-primary"
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </>
      )}
    </button>
  );

  return (
    <Popover
      open={popoverOpen}
      onOpenChange={(open) => {
        setPopoverOpen(open);
        if (!open) setShowMobile(false);
      }}
    >
      {!expanded && !inDrawer ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="right">
            <span>
              {student.fullName} · Section {student.section}
            </span>
          </TooltipContent>
        </Tooltip>
      ) : (
        <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
      )}

      <PopoverContent
        side={inDrawer ? "top" : "right"}
        align="end"
        sideOffset={10}
        collisionPadding={12}
        className="w-[min(296px,calc(100vw-24px))] gap-3 p-4"
      >
        <div className="flex items-center gap-3">
          <Avatar className="size-10 shrink-0 border border-brand-200">
            {student.avatarUrl && (
              <AvatarImage src={student.avatarUrl} alt={student.fullName} />
            )}
            <AvatarFallback className="bg-brand-100 text-sm font-semibold text-brand-700">
              {student.initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-text-primary">
              {student.fullName}
            </p>
            <p className="truncate text-xs text-text-supporting">
              {student.batchLabel}
            </p>
          </div>
        </div>

        <Separator />

        <div className="flex flex-col gap-2.5 text-xs">
          <div className="flex items-center gap-2 text-text-secondary">
            <Mail className="size-3.5 shrink-0 text-icon" strokeWidth={1.8} />
            <span className="truncate">{student.email}</span>
          </div>

          <div className="rounded-[8px] border border-border bg-surface-subtle p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-text-secondary">
                <Phone className="size-3 shrink-0 text-icon" strokeWidth={1.8} />
                Registered mobile
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-text-supporting">
                <Lock className="size-3 shrink-0 text-icon" strokeWidth={1.8} />
                Visible only to you
              </span>
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-text-primary tabular-nums">
                {showMobile
                  ? student.registeredMobile
                  : maskMobileNumber(student.registeredMobile)}
              </span>
              <button
                type="button"
                onClick={() => setShowMobile((prev) => !prev)}
                aria-pressed={showMobile}
                aria-label={
                  showMobile
                    ? "Mask registered mobile number"
                    : "Reveal registered mobile number"
                }
                className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-border bg-surface px-2 text-[11px] font-medium text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                {showMobile ? (
                  <>
                    <EyeOff className="size-3" strokeWidth={1.8} />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye className="size-3" strokeWidth={1.8} />
                    <span>Show</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-text-supporting">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="size-3.5 text-icon" strokeWidth={1.8} />
              Enrolled {formatDate(student.enrollmentDate)}
            </span>
            <span className="tabular-nums">Section {student.section}</span>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
