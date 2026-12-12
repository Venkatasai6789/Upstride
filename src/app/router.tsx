import { createBrowserRouter, Navigate } from "react-router-dom";
import { RequireAuth } from "@/app/AuthProvider";
import { AssessmentsPage } from "@/pages/AssessmentsPage";
import { AttendancePage } from "@/pages/AttendancePage";
import { CourseRoadmapPage } from "@/pages/CourseRoadmapPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { SchedulePage } from "@/pages/SchedulePage";

export const router = createBrowserRouter([
  {
    // No sign-in page any more: sign-in is a popup on the landing page ("/").
    path: "/login",
    element: <Navigate to="/" replace />,
  },
  {
    // Every portal page needs a signed-in student.
    element: <RequireAuth />,
    children: [
      {
        path: "/",
        element: <DashboardPage />,
      },
      {
        path: "/roadmap",
        element: <Navigate to="/roadmap/month-1" replace />,
      },
      {
        path: "/roadmap/:courseId",
        element: <CourseRoadmapPage />,
      },
      {
        path: "/schedule",
        element: <SchedulePage />,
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
        path: "*",
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);
