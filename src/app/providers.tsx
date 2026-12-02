import type { ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useDashboardData } from "@/hooks/useDashboardData";
import { DashboardDataContext } from "./portal-context";

function getInitialMode(): "populated" | "empty" {
  if (typeof window === "undefined") return "populated";
  const params = new URLSearchParams(window.location.search);
  return params.get("mode") === "empty" ? "empty" : "populated";
}

export function AppProviders({ children }: { children: ReactNode }) {
  const dashboardData = useDashboardData(getInitialMode());

  return (
    <TooltipProvider delayDuration={220} skipDelayDuration={300}>
      <DashboardDataContext.Provider value={dashboardData}>
        {children}
      </DashboardDataContext.Provider>
    </TooltipProvider>
  );
}
