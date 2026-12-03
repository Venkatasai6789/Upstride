import { useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { NAVIGATION_ITEMS } from "@/data/navigation";
import type { UseDashboardDataReturn } from "@/hooks/useDashboardData";
import { AppSidebar } from "./AppSidebar";
import { DashboardHeader } from "./DashboardHeader";

export interface DashboardLayoutProps {
  data: UseDashboardDataReturn;
  children: ReactNode;
  pageTitle?: string;
  pageSubtitle?: string;
}

/**
 * Primary S04 student portal shell composing:
 * - Reference 1 narrow icon rail (`76px` collapsed default, expandable to `232px`)
 * - Mobile Sheet drawer (< 768px)
 * - Sticky `68px` white header (`#FFFFFF`, `1px solid #E3E7ED`)
 * - Responsive fluid main canvas (`#F5F6F8`, max-width `1440px`, strict `min-w-0` overflow safety)
 */
export function DashboardLayout({
  data,
  children,
  pageTitle,
  pageSubtitle,
}: DashboardLayoutProps) {
  const location = useLocation();
  // Collapsed icon rail (76px) by default on desktop per Design System §6 & §16
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeNav =
    NAVIGATION_ITEMS.find((item) =>
      item.path === "/"
        ? location.pathname === "/"
        : location.pathname.startsWith(item.path)
    ) ?? NAVIGATION_ITEMS[0];

  const resolvedTitle = pageTitle ?? activeNav.label;
  const resolvedSubtitle =
    pageSubtitle === undefined ? activeNav.subtitle : pageSubtitle || undefined;

  return (
    <div
      className={`flex min-h-screen w-full bg-canvas text-text-primary ${
        location.pathname.startsWith("/roadmap") ? "roadmap-layout" : ""
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[8px] focus:border focus:border-brand-600 focus:bg-surface focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-brand-600 s04-popover-elevation"
      >
        Skip to main content
      </a>
      <AppSidebar
        expanded={sidebarExpanded}
        onToggleExpand={() => setSidebarExpanded((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onMobileOpenChange={setMobileMenuOpen}
        student={data.dataset.student}
        whatsapp={data.dataset.whatsapp}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          title={resolvedTitle}
          subtitle={resolvedSubtitle}
          student={data.dataset.student}
          attendancePolicy={data.dataset.attendancePolicy}
          asOfDate={data.dataset.asOfDate}
          notifications={data.notifications}
          unreadCount={data.unreadCount}
          onMarkNotificationRead={data.markNotificationRead}
          onMarkAllNotificationsRead={data.markAllNotificationsRead}
          searchPortal={data.searchPortal}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main
          id="main-content"
          className={`mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-4 py-6 sm:px-6 xl:px-8 xl:py-7 ${
            location.pathname.startsWith("/roadmap") ? "bg-[#F5F6F8]" : ""
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
