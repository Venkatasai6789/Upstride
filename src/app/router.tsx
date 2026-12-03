import { createBrowserRouter, Navigate } from "react-router-dom";
import { AssessmentsPage } from "@/pages/AssessmentsPage";
import { AttendancePage } from "@/pages/AttendancePage";
import { DashboardPage } from "@/pages/DashboardPage";
import { PlaceholderPage } from "@/pages/PlaceholderPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <DashboardPage />,
  },
  {
    path: "/roadmap",
    element: <PlaceholderPage routeId="roadmap" />,
  },
  {
    path: "/schedule",
    element: <PlaceholderPage routeId="schedule" />,
  },
  {
    path: "/attendance",
    element: <AttendancePage />,
  },
  {
    path: "/assessments",
    element: <AssessmentsPage />,
  },
  {
    path: "/performance",
    element: <PlaceholderPage routeId="performance" />,
  },
  {
    path: "/weekly-reports",
    element: <PlaceholderPage routeId="weekly-reports" />,
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);
