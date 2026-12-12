import { createBrowserRouter, Navigate } from "react-router-dom";
import { RequireAuth } from "@/app/AuthProvider";
import { AssessmentsPage } from "@/pages/AssessmentsPage";
import { AttendancePage } from "@/pages/AttendancePage";
import { CourseRoadmapPage } from "@/pages/CourseRoadmapPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LoginPage } from "@/pages/LoginPage";
import { SchedulePage } from "@/pages/SchedulePage";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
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
