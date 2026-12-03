# S04 Placement Training Portal — Roadmap Implementation Plan

**Goal:** Build the two-level Nova-calibrated student Roadmap experience (`/roadmap` 4-month programme span and `/roadmap/:courseId` individual course-span & day-by-day flow) with exact S04 v4 Dashboard visual parity, smooth GPU-composited zoom transitions, filterable concept ledger, upcoming classes with concepts explained, and a right-side concept inspection `Sheet`.

**Architecture:** A pure, deterministic coordinate & timeline engine (`src/lib/roadmap.ts`) computes date-aligned month/week axes, milestone flag positions, collision-free greedy swim-lane geometry, forward-only orthogonal SVG connector paths, and multi-session topic joins. Modular React components in `src/components/roadmap/` compose existing S04 v4 primitives (`.s04-card`, `DashboardLayout`, `ProgressRing`, `SegmentedControl`, `StatusBadge`, `MetricInfoTooltip`, `ExternalLinkButton`, `EmptyStateCard`, Radix `Sheet`, Radix `Tooltip`) and sync zoom scale, ledger status, and active concept drawer to URL search parameters.

**Tech Stack:** React 19, TypeScript 6, React Router 7, Tailwind CSS v4 (`src/styles/tokens.css` v4), Radix UI / shadcn primitives, Lucide React icons.

**Spec:** `docs/superpowers/specs/2026-12-03-roadmap-design.md`

## Global Constraints
- Follow live `src/styles/tokens.css` (v4 Pure-White & Whisper-Depth System: `#FFFFFF` canvas, `.s04-card` / `.s04-card-interactive`, `14px` outer radius, `#ECEEF3` hairlines, `--shadow-card`, Royal Indigo `#5B50E5`, Emerald-Teal `#189B7B`, Honey Gold `#F5B427`) — do NOT alter existing v4 palette values.
- Zero gradients on progress bars, cards, flags, badges, or text; zero left-side colored accent stripes (`border-l-4`); zero tracked-out ALL-CAPS eyebrows above headings; zero `transition-all`; zero `space-x-*` / `space-y-*`; zero `<div onClick>`.
- Strict data integrity (`AGENTS.md`): never invent languages/topics for Months 2–4 (`Programming Phase 1–3`), never display `0%` when unconfirmed/empty, always distinguish elapsed calendar time from published syllabus progress, never expose active Join links when `meetingUrl === null`.
- All interactive animations use GPU-composited `transform`/`opacity` only, respect `prefers-reduced-motion: reduce`, and gate hover effects behind fine pointer rules.
- Every numeric readout (dates, times, counts, durations, percentages) uses `.tabular-nums`; every flex/grid child containing truncatable text or scroll regions has `min-w-0`.

## Review Focus (Edge Cases Verified by Tests & Audits)
1. **Tight late-month module clustering (`01–03 Dec`, `05 Dec`, `07–08 Dec` → `09 Dec` Phase 1):** Greedy lane packing guarantees zero bounding-box collisions across both `/roadmap` Weekly (`32px/day`) and `/roadmap/month-1` Monthly (`32px/day` with 5-day right buffer), and every card fits inside `canvasWidth`.
2. **Forward-only SVG connectors:** All generated orthogonal paths route cleanly without crossing backwards through source/target cards, and dashed connectors apply strictly to unconfirmed/upcoming transitions.
3. **Unconfirmed phases (`month-2`, `month-3`, `month-4`) & `emptyDashboardDataset`:** Completion percentage resolves to `null` (never `0`), cards render honest upcoming/pending states, and `/roadmap/month-2` renders the confirmed phase window + flags + honest `EmptyStateCard`.
4. **Multi-session topic join (`ses-05` cancelled, `ses-08` revision, `ses-08b` warm-up):** `getTopicRelatedSessions` surfaces all sessions matching `linkedSessionId` OR `topicId` chronologically, preserving cancelled status badges while excluding cancelled sessions from `UpcomingClassesPanel`.
5. **URL state & invalid route safety:** Invalid `:courseId` redirects safely to `/roadmap`; `?scale=`, `?status=`, and `?topic=` preserve valid state and safely ignore invalid query values.

---

### Task 1: Enrich Month 1 Topic Metadata, Add Zoom Keyframes & Build Pure Coordinate Engine (`src/lib/roadmap.ts`)
- **Modify:** `src/types/dashboard.ts` (add optional `conceptsCovered?: string[]` to `RoadmapTopic`)
- **Modify:** `src/data/mock-dashboard.ts` (add grounded 2–3 item `conceptsCovered` strictly to Month 1 Aptitude published topics; leave Months 2–4 untouched)
- **Modify:** `src/styles/tokens.css` (add `@keyframes s04-roadmap-zoom-in`, `@keyframes s04-roadmap-zoom-out`, `.animate-s04-zoom-in`, `.animate-s04-zoom-out`, and subtle `.s04-timeline-scroll` scrollbar styling)
- **Create:** `src/lib/roadmap.ts` exporting:
  - `RoadmapScale`, `RoadmapLedgerFilter`, `TimelineFlag`, `TimelineAxisColumn`, `TimelineCardPlacement`, `TimelineConnector`, `PhaseSummary`, `CourseModuleSpan`, `DayConceptSlot`, `WeekDayFlowGroup`, `UpcomingClassWithConcepts`
  - `packTimelineLanes`, `buildOrthogonalConnectorPath`, `computePhaseSummaries`, `buildProgrammeMonthlyLayout`, `buildProgrammeWeeklyLayout`, `buildCourseModules`, `buildCourseMonthlyLayout`, `buildCourseWeeklyDayFlow`, `getTopicRelatedSessions`, `getUpcomingCourseClasses`
- **Verify:** Pure logic assertions script confirming zero card collisions, exact widths/bounds, null percents for unconfirmed & empty datasets, and full `ses-05`/`ses-08`/`ses-08b` topic joins.

### Task 2: Build Shared Ribbon, Milestone Rail & Zoomable Timeline Canvases
- **Create:** `src/components/roadmap/RoadmapSummaryRibbon.tsx` (Nova-calibrated 5-zone `.s04-card` ribbon reusing `ProgressRing`, `MetricInfoTooltip`, `StatusBadge`)
- **Create:** `src/components/roadmap/TimelineMilestoneRail.tsx` (date-aligned horizontal flag pin bar with collision-safe right-edge label anchoring and vertical `Today` badge)
- **Create:** `src/components/roadmap/ProgrammeTimelineCanvas.tsx` (`/roadmap` Monthly & Weekly zoomable horizontal timeline with `<` `>` / `Today` toolbar, `SegmentedControl`, staggered `.s04-card` span links, and aligned orthogonal SVG connectors)
- **Create:** `src/components/roadmap/CourseTimelineCanvas.tsx` (`/roadmap/:courseId` Monthly module span timeline + Weekly day-by-day concept flow with week jumper chips `W1`–`W5`, past/today/upcoming visual states, honest unconfirmed phase view, and zoom transitions)

### Task 3: Build Supporting Panels & Right-Side Concept Inspection Sheet
- **Create:** `src/components/roadmap/ConceptTimelineLedger.tsx` (7-col `.s04-card`: filterable `All / Completed / In progress / Upcoming` ledger grouped into Previously covered, Active now, Next days)
- **Create:** `src/components/roadmap/UpcomingClassesPanel.tsx` (5-col `.s04-card`: mirrors `UpNextCard` date tiles + safe `ExternalLinkButton`/venue + rescheduled notes + explicit "Concepts to be explained" preview opening `ConceptDetailSheet`)
- **Create:** `src/components/roadmap/ConceptDetailSheet.tsx` (right-side Radix `Sheet` showing sub-concepts, dates, all linked sessions via `getTopicRelatedSessions` including revision/cancelled badges, linked assessment/result, and Previous/Next concept navigation)

### Task 4: Wire Pages, Router, Search Deep-Links & Dashboard Phase Links
- **Create:** `src/pages/RoadmapPage.tsx` (`/roadmap`)
- **Create:** `src/pages/CourseRoadmapPage.tsx` (`/roadmap/:courseId` with breadcrumb, course switcher pills, URL query sync `?scale=&status=&topic=`, and invalid-route fallback)
- **Modify:** `src/app/router.tsx` (mount `RoadmapPage` and `CourseRoadmapPage`)
- **Modify:** `src/components/dashboard/ProgrammeHero.tsx` (link each of the 4 phase anchors directly to `/roadmap/${phase.id}`)
- **Modify:** `src/hooks/useDashboardData.ts` (update topic search result `href` to `/roadmap/${t.phaseId}?scale=weekly&topic=${t.id}`)

### Task 5: Full Verification & Visual Craft Audit
- Run `npm run lint` and `npm run build` (`tsc -b && vite build`) — zero errors or warnings.
- Run deterministic Node verification tests on `src/lib/roadmap.ts` covering all 5 Review Focus cases (both populated and `emptyDashboardDataset`).
- Start Vite dev server and visually inspect `/`, `/roadmap` (Monthly & Weekly), `/roadmap/month-1` (Weekly day-by-day, Monthly modules, open `ConceptDetailSheet`), `/roadmap/month-2` (unreleased phase honest state), and responsive viewports (`1440px`, `1280px`, `768px`, `390px`), verifying alignment, contrast, zero overlap, zero horizontal overflow, and keyboard focus.
