import { createContext, useContext } from "react";
import type { UseDashboardDataReturn } from "@/hooks/useDashboardData";

export const DashboardDataContext = createContext<UseDashboardDataReturn | null>(
  null
);

export function usePortalData(): UseDashboardDataReturn {
  const ctx = useContext(DashboardDataContext);
  if (!ctx) {
    throw new Error("usePortalData must be used inside AppProviders");
  }
  return ctx;
}
