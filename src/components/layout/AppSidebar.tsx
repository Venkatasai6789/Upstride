import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { NAVIGATION_ITEMS } from "@/data/navigation";
import { cn } from "@/lib/utils";
import type { StudentProfile, WhatsAppConfig } from "@/types/student";
import { SidebarProfile } from "./SidebarProfile";
import { WhatsAppLink } from "./WhatsAppLink";

export interface AppSidebarProps {
  expanded: boolean;
  onToggleExpand: () => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  student: StudentProfile;
  whatsapp: WhatsAppConfig;
}

function BrandMark({ expanded }: { expanded: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 overflow-hidden",
        expanded ? "justify-start" : "justify-center"
      )}
    >
      <div
        aria-hidden="true"
        className="s04-primary-depth flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-brand-600 text-[13px] font-semibold tracking-[-0.02em] text-white select-none"
      >
        S04
      </div>
      {expanded && (
        <div className="min-w-0">
          <p className="truncate text-[14px] leading-5 font-semibold tracking-[-0.01em] text-text-primary whitespace-nowrap">
            S04 Portal
          </p>
          <p className="truncate text-[11px] leading-4 text-text-supporting whitespace-nowrap">
            Placement Training
          </p>
        </div>
      )}
    </div>
  );
}

function SidebarNavList({
  expanded,
  inDrawer = false,
  onNavigate,
  onExpand,
}: {
  expanded: boolean;
  inDrawer?: boolean;
  onNavigate?: () => void;
  onExpand?: () => void;
}) {
  const { pathname } = useLocation();
  const [coursesOpen, setCoursesOpen] = useState(pathname.startsWith("/roadmap"));

  useEffect(() => {
    if (pathname.startsWith("/roadmap")) setCoursesOpen(true);
  }, [pathname]);

  return (
    <nav
      aria-label="Primary student navigation"
      className="flex flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto px-3 py-4"
    >
      {NAVIGATION_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.path === "/"
            ? pathname === "/"
            : pathname === item.path || pathname.startsWith(`${item.path}/`);

        if (item.children?.length) {
          const coursesTrigger = (
            <CollapsibleTrigger asChild>
              <button
                type="button"
                onClick={(event) => {
                  if (!expanded && !inDrawer) {
                    event.preventDefault();
                    onExpand?.();
                    setCoursesOpen(true);
                  }
                }}
                aria-expanded={expanded && coursesOpen}
                aria-controls={
                  expanded
                    ? `courses-navigation-list-${inDrawer ? "mobile" : "desktop"}`
                    : undefined
                }
                className={cn(
                  "group flex items-center rounded-[10px] text-[13.5px] leading-5 transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                  expanded
                    ? "h-10 w-full gap-3 px-3"
                    : "mx-auto size-10 justify-center p-0",
                  isActive
                    ? "bg-surface-muted font-medium text-ink"
                    : "font-normal text-text-secondary hover:bg-surface-subtle hover:text-ink"
                )}
              >
                <Icon
                  className={cn(
                    "size-[19px] shrink-0 transition-colors duration-150",
                    isActive ? "text-ink" : "text-icon group-hover:text-ink"
                  )}
                  strokeWidth={isActive ? 2.1 : 1.75}
                  aria-hidden="true"
                />
                {expanded ? (
                  <>
                    <span className="min-w-0 flex-1 truncate text-left whitespace-nowrap">
                      {item.label}
                    </span>
                    <ChevronDown
                      className={cn(
                        "size-4 shrink-0 text-icon transition-transform duration-150",
                        coursesOpen && "rotate-180"
                      )}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <span className="sr-only">{item.label}</span>
                )}
              </button>
            </CollapsibleTrigger>
          );

          return (
            <Collapsible
              key={item.id}
              open={coursesOpen}
              onOpenChange={setCoursesOpen}
              className="flex flex-col"
            >
              {!expanded && !inDrawer ? (
                <Tooltip>
                  <TooltipTrigger asChild>{coursesTrigger}</TooltipTrigger>
                  <TooltipContent side="right">
                    <span>Courses</span>
                  </TooltipContent>
                </Tooltip>
              ) : coursesTrigger}
              {expanded && (
                <CollapsibleContent
                  id={`courses-navigation-list-${inDrawer ? "mobile" : "desktop"}`}
                  className="courses-navigation-content overflow-hidden"
                >
                  <div className="ml-[21px] mt-1 flex flex-col gap-0.5 border-l border-border-subtle pl-2.5">
                    {item.children.map((child) => {
                      const isChildActive =
                        child.path === "/roadmap"
                          ? pathname === child.path
                          : pathname === child.path || pathname.startsWith(`${child.path}/`);

                      return (
                        <NavLink
                          key={child.path}
                          to={child.path}
                          onClick={onNavigate}
                          aria-current={isChildActive ? "page" : undefined}
                          className={cn(
                            "flex min-h-9 items-center rounded-[7px] px-2.5 text-[12px] leading-4 transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                            isChildActive
                              ? "bg-[#F3F7FF] font-semibold text-[#1D4ED8]"
                              : "text-text-secondary hover:bg-surface-subtle hover:text-ink"
                          )}
                        >
                          <span className="truncate">{child.label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                </CollapsibleContent>
              )}
            </Collapsible>
          );
        }

        // Always pass a resolved static className string (never a function)
        // so Radix TooltipTrigger asChild Slot merges attributes cleanly.
        const linkNode = (
          <NavLink
            key={item.id}
            to={item.path}
            end={item.path === "/"}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "group flex items-center rounded-[10px] text-[13.5px] leading-5 transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
              expanded
                ? "h-10 w-full gap-3 px-3"
                : "mx-auto size-10 justify-center p-0",
              isActive
                ? "bg-surface-muted font-medium text-ink"
                : "font-normal text-text-secondary hover:bg-surface-subtle hover:text-ink"
            )}
          >
            <Icon
              className={cn(
                "size-[19px] shrink-0 transition-colors duration-150",
                isActive
                  ? "text-ink"
                  : "text-icon group-hover:text-ink"
              )}
              strokeWidth={isActive ? 2.1 : 1.75}
              aria-hidden="true"
            />
            {expanded && (
              <span className="truncate whitespace-nowrap">{item.label}</span>
            )}
            {!expanded && <span className="sr-only">{item.label}</span>}
          </NavLink>
        );

        if (!expanded && !inDrawer) {
          return (
            <Tooltip key={item.id}>
              <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
              <TooltipContent side="right">
                <span>{item.label}</span>
              </TooltipContent>
            </Tooltip>
          );
        }

        return linkNode;
      })}
    </nav>
  );
}

/**
 * Reference 1 narrow icon rail (`76px` collapsed default, `232px` expanded)
 * plus mobile `< 768px` Radix Sheet drawer.
 * - White `#FFFFFF` surface, `1px solid #E3E7ED` border, NO dark pills, NO gradients.
 * - Footer cleanly anchors `SidebarProfile` + restrained `WhatsAppLink` (never a nav item).
 */
export function AppSidebar({
  expanded,
  onToggleExpand,
  mobileOpen,
  onMobileOpenChange,
  student,
  whatsapp,
}: AppSidebarProps) {
  return (
    <>
      {/* Desktop & Tablet Persistent Sidebar Rail (>= 768px) */}
      <aside
        aria-label="Application sidebar"
        data-expanded={expanded}
        className={cn(
          "sticky top-0 z-20 hidden h-screen shrink-0 flex-col border-r border-border-subtle bg-surface transition-[width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] md:flex",
          expanded ? "w-[232px]" : "w-[72px]"
        )}
      >
        {/* Brand Header aligned precisely to 64px header bar */}
        <div
          className={cn(
            "flex h-[64px] shrink-0 items-center",
            expanded ? "px-4" : "justify-center px-3"
          )}
        >
          <BrandMark expanded={expanded} />
        </div>

        {/* Accessible Collapse/Expand Toggle anchored cleanly at the header-rail intersection */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onToggleExpand}
              aria-expanded={expanded}
              aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
              className="s04-control-depth absolute top-[50px] -right-3.5 z-30 flex size-7 items-center justify-center rounded-full border border-border bg-surface text-icon transition-[background-color,color,border-color,transform] duration-150 hover:border-border-strong hover:bg-surface-subtle hover:text-ink active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              {expanded ? (
                <ChevronLeft className="size-3.5" strokeWidth={2} aria-hidden="true" />
              ) : (
                <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <span>{expanded ? "Collapse sidebar" : "Expand sidebar"}</span>
          </TooltipContent>
        </Tooltip>

        {/* Primary 7 Navigation Items */}
        <SidebarNavList expanded={expanded} onExpand={onToggleExpand} />

        {/* Anchored Footer: Profile Card + Separate WhatsApp Action */}
        <div className="mt-auto flex shrink-0 flex-col gap-2 border-t border-border-subtle p-3">
          <SidebarProfile student={student} expanded={expanded} />
          <WhatsAppLink config={whatsapp} expanded={expanded} />
        </div>
      </aside>

      {/* Mobile Navigation Drawer (< 768px) */}
      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          className="flex w-[280px] flex-col gap-0 border-r border-border-subtle bg-surface p-0 md:hidden"
        >
          <SheetHeader className="flex h-[64px] shrink-0 flex-row items-center border-b border-border-subtle px-4 py-0">
            <BrandMark expanded={true} />
            <SheetTitle className="sr-only">
              S04 Placement Training Portal Navigation
            </SheetTitle>
            <SheetDescription className="sr-only">
              Navigate between student portal sections, view your profile, or access the WhatsApp community.
            </SheetDescription>
          </SheetHeader>

          <SidebarNavList
            expanded={true}
            inDrawer={true}
            onNavigate={() => onMobileOpenChange(false)}
          />

          <div className="mt-auto flex shrink-0 flex-col gap-2 border-t border-border p-3">
            <SidebarProfile student={student} expanded={true} inDrawer={true} />
            <WhatsAppLink config={whatsapp} expanded={true} inDrawer={true} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
