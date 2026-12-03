import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ClipboardList, Info, Search } from "lucide-react";
import { usePortalData } from "@/app/portal-context";
import { AssessmentCard } from "@/components/assessments/AssessmentCard";
import { AssessmentDetailSheet } from "@/components/assessments/AssessmentDetailSheet";
import { AssessmentToolbar } from "@/components/assessments/AssessmentToolbar";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { Button } from "@/components/ui/button";
import {
  buildEnrichedAssessments,
  computeAssessmentPageSummary,
  filterAndSortAssessments,
  type AssessmentCategoryFilter,
  type AssessmentSortOrder,
  type AssessmentStatusFilter,
  type EnrichedAssessment,
} from "@/lib/assessments";

const VALID_CATEGORIES = new Set<AssessmentCategoryFilter>([
  "all",
  "quiz",
  "coding_challenge",
]);

const VALID_STATUSES = new Set<AssessmentStatusFilter>([
  "all",
  "open",
  "upcoming",
  "result_published",
  "submitted",
  "closed",
]);

const VALID_SORTS = new Set<AssessmentSortOrder>([
  "priority",
  "deadline",
  "newest",
  "score",
]);

function parseCategoryParam(raw: string | null): AssessmentCategoryFilter {
  if (raw && VALID_CATEGORIES.has(raw as AssessmentCategoryFilter)) {
    return raw as AssessmentCategoryFilter;
  }
  return "all";
}

function parseStatusParam(raw: string | null): AssessmentStatusFilter {
  if (raw && VALID_STATUSES.has(raw as AssessmentStatusFilter)) {
    return raw as AssessmentStatusFilter;
  }
  return "all";
}

function parseSortParam(raw: string | null): AssessmentSortOrder {
  if (raw && VALID_SORTS.has(raw as AssessmentSortOrder)) {
    return raw as AssessmentSortOrder;
  }
  return "priority";
}

/**
 * S04 Student Assessments Page (`/assessments`):
 * - Follows the reference UI structure pixel-for-pixel (section title row,
 *   left search bar + right Exam status & Sort controls, 3-column card grid
 *   with inset 3D studio illustrations, title + status pill, hairline-divided
 *   metadata, calendar date row, and full-width bottom Attempt Exam / View CTA).
 * - Built strictly on the live S04 v4 pure-white & whisper-depth design system
 *   with zero modifications to Dashboard, Attendance, or Roadmap files.
 * - URL-synced filters & detail sheet state while preserving `?mode=empty`.
 */
export function AssessmentsPage() {
  const data = usePortalData();
  const { dataset } = data;
  const [searchParams, setSearchParams] = useSearchParams();

  const enrichedItems = useMemo(
    () => buildEnrichedAssessments(dataset),
    [dataset]
  );

  const summary = useMemo(
    () => computeAssessmentPageSummary(enrichedItems),
    [enrichedItems]
  );

  const categoryFilter = parseCategoryParam(searchParams.get("category"));
  const statusFilter = parseStatusParam(searchParams.get("status"));
  const searchQuery = searchParams.get("q") ?? "";
  const sortOrder = parseSortParam(searchParams.get("sort"));
  const selectedAssessmentId = searchParams.get("assessment");

  const updateParams = useCallback(
    (updates: Record<string, string | null>, replace = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(updates)) {
            if (
              value === null ||
              value === "" ||
              value === "all" ||
              (key === "sort" && value === "priority")
            ) {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          }
          return next;
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  const filteredItems = useMemo(
    () =>
      filterAndSortAssessments(enrichedItems, {
        category: categoryFilter,
        status: statusFilter,
        searchQuery,
        sortOrder,
      }),
    [enrichedItems, categoryFilter, statusFilter, searchQuery, sortOrder]
  );

  const inspectedItem = useMemo<EnrichedAssessment | null>(() => {
    if (!selectedAssessmentId) return null;
    return (
      enrichedItems.find(
        (entry) => entry.assessment.id === selectedAssessmentId
      ) ?? null
    );
  }, [enrichedItems, selectedAssessmentId]);

  const handleInspectAssessment = useCallback(
    (item: EnrichedAssessment) => {
      updateParams({ assessment: item.assessment.id }, false);
    },
    [updateParams]
  );

  const handleCloseSheet = useCallback(() => {
    updateParams({ assessment: null }, true);
  }, [updateParams]);

  const handleResetFilters = useCallback(() => {
    updateParams({
      category: null,
      status: null,
      q: null,
      sort: null,
    });
  }, [updateParams]);

  const hasOpenOrUpcoming = filteredItems.some(
    (item) =>
      item.assessment.status === "open" || item.assessment.status === "upcoming"
  );

  return (
    <DashboardLayout
      data={data}
      pageTitle="Assessments"
      pageSubtitle="External quizzes, coding challenges, and deadlines"
    >
      <div className="flex min-w-0 flex-col gap-5">
        {/* Reference-Calibrated Section Header & Filter Toolbar */}
        <AssessmentToolbar
          summary={summary}
          filteredCount={filteredItems.length}
          categoryFilter={categoryFilter}
          statusFilter={statusFilter}
          searchQuery={searchQuery}
          sortOrder={sortOrder}
          onCategoryChange={(next) => updateParams({ category: next })}
          onStatusChange={(next) => updateParams({ status: next })}
          onSearchChange={(next) => updateParams({ q: next })}
          onSortChange={(next) => updateParams({ sort: next })}
          onResetFilters={handleResetFilters}
        />

        {/* Assessment Cards Grid or Honest Empty States */}
        {summary.totalCount === 0 ? (
          <EmptyStateCard
            icon={ClipboardList}
            title="No assessments published yet"
            description={`Scheduled quizzes, coding challenges, deadlines, and verified marks for Section ${dataset.student.section} will appear here once published by your training coordinator.`}
            className="min-h-[260px]"
          />
        ) : filteredItems.length === 0 ? (
          <EmptyStateCard
            icon={Search}
            title="No assessments match these filters"
            description="Clear the search text or switch the exam status and category filters to view all published Section S04 assessments."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
              >
                Reset filters
              </Button>
            }
            className="min-h-[240px]"
          />
        ) : (
          <section
            aria-label="Published assessments list"
            className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
          >
            {filteredItems.map((item) => (
              <AssessmentCard
                key={item.assessment.id}
                item={item}
                isSelected={selectedAssessmentId === item.assessment.id}
                onInspect={handleInspectAssessment}
              />
            ))}
          </section>
        )}

        {/* Honest Programme Context for Coding Filter (Zero Invented Languages) */}
        {summary.totalCount > 0 && categoryFilter === "coding_challenge" && (
          <p className="text-xs leading-[18px] text-text-supporting">
            Additional programming-track challenges will be scheduled as
            Programming Phases 1–3 open across Months 2–4.
          </p>
        )}

        {/* Calm External Platform Integrity Notice */}
        {summary.totalCount > 0 && hasOpenOrUpcoming && (
          <div className="flex items-start gap-2 rounded-[10px] border border-border-subtle bg-surface-subtle px-4 py-3 text-xs leading-[18px] text-text-supporting">
            <Info
              className="mt-0.5 size-3.5 shrink-0 text-icon"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <p>
              External exams open safely in a new tab on Google Forms or
              HackerRank. Clicking an attempt link does not mark an assessment
              as submitted — official status and marks update after coordinator
              verification and publication.
            </p>
          </div>
        )}
      </div>

      {/* Right-Side Assessment Detail & Published Score Inspection Sheet */}
      <AssessmentDetailSheet
        item={inspectedItem}
        allItems={filteredItems.length > 0 ? filteredItems : enrichedItems}
        onClose={handleCloseSheet}
        onSelectAssessment={handleInspectAssessment}
      />
    </DashboardLayout>
  );
}
