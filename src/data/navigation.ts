import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardList,
  FileChartColumn,
  LayoutDashboard,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  subtitle: string;
  children?: { label: string; path: string }[];
}

/**
 * Exact 7 student portal navigation routes (Design System §9).
 * Note: WhatsApp Community is NOT a navigation item — it lives in the sidebar footer.
 */
export const NAVIGATION_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
    subtitle: "Your placement training overview",
  },
  {
    id: "roadmap",
    label: "Courses",
    path: "/roadmap",
    icon: BookOpen,
    subtitle: "S04 programme roadmap and monthly courses",
    children: [
      { label: "Programme roadmap", path: "/roadmap" },
      { label: "Month 1 · Aptitude", path: "/roadmap/month-1" },
      { label: "Month 2 · Programming Phase 1", path: "/roadmap/month-2" },
      { label: "Month 3 · Programming Phase 2", path: "/roadmap/month-3" },
      { label: "Month 4 · Programming Phase 3", path: "/roadmap/month-4" },
    ],
  },
  {
    id: "schedule",
    label: "Schedule",
    path: "/schedule",
    icon: CalendarDays,
    subtitle: "Variable evening sessions, venues, and online links",
  },
  {
    id: "attendance",
    label: "Attendance",
    path: "/attendance",
    icon: CalendarCheck,
    subtitle: "Session attendance history and weekly summaries",
  },
  {
    id: "assessments",
    label: "Assessments",
    path: "/assessments",
    icon: ClipboardList,
    subtitle: "External quizzes, coding challenges, and deadlines",
  },
  {
    id: "performance",
    label: "Performance",
    path: "/performance",
    icon: ChartNoAxesCombined,
    subtitle: "Published marks, batch comparison, and S04 standings",
  },
  {
    id: "weekly-reports",
    label: "Weekly Reports",
    path: "/weekly-reports",
    icon: FileChartColumn,
    subtitle: "Weekly participation and published score summaries",
  },
];
