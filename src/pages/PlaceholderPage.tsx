import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { Button } from "@/components/ui/button";
import { NAVIGATION_ITEMS } from "@/data/navigation";
import { usePortalData } from "@/app/portal-context";

export interface PlaceholderPageProps {
  routeId: string;
}

/**
 * Clean placeholder route for dedicated student views outside Screen 01
 * while preserving the persistent sidebar, header, search, and notifications shell.
 */
export function PlaceholderPage({ routeId }: PlaceholderPageProps) {
  const data = usePortalData();
  const navItem =
    NAVIGATION_ITEMS.find((item) => item.id === routeId) ?? NAVIGATION_ITEMS[0];

  return (
    <DashboardLayout
      data={data}
      pageTitle={navItem.label}
      pageSubtitle={navItem.subtitle}
    >
      <div className="mx-auto max-w-2xl py-8">
        <EmptyStateCard
          icon={navItem.icon}
          title={`${navItem.label} view is scheduled for the next milestone`}
          description={`Detailed ${navItem.label.toLowerCase()} records and filters will appear on this page once released. Return to the main Dashboard for your current Section ${data.dataset.student.section} training overview.`}
          action={
            <Button asChild variant="default">
              <Link to="/">
                <ArrowLeft data-icon="inline-start" strokeWidth={1.8} />
                <span>Back to Dashboard</span>
              </Link>
            </Button>
          }
        />
      </div>
    </DashboardLayout>
  );
}
