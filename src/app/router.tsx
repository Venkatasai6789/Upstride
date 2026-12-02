import { createBrowserRouter, Navigate } from "react-router-dom";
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
    element: <PlaceholderPage routeId="attendance" />,
  },
  {
    path: "/assessments",
    element: <PlaceholderPage routeId="assessments" />,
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
