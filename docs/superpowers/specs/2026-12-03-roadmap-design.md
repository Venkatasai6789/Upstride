# S04 Placement Training Portal — My Roadmap & Course-Span Roadmap Design Specification

**Date:** 2026-12-03
**Routes:** `/roadmap` (Four-Month Programme Roadmap) · `/roadmap/:courseId` (Individual Course-Span Roadmap)
**Dashboard Touchpoints:** `ProgrammeHero` phase links (`/roadmap/:courseId`), `RoadmapProgress` link (`/roadmap`), `useDashboardData` search deep-linking (`/roadmap/:courseId?scale=weekly&topic=:topicId`)
**Visual Authority:** S04 Design Tokens v4 (`src/styles/tokens.css` — Pure-White & Whisper-Depth System) + Nova Platform timeline geometry + `AGENTS.md` product integrity rules

---

## 1. Intent & Why

Students in **Section S04** follow a four-month placement training programme (**Month 1: Aptitude**; **Months 2–4: Programming Phases 1–3**). While the Dashboard (`/`) answers *"How am I doing today?"* at a glance, students need a dedicated spatial roadmap on `/roadmap` to answer three recurring questions without hunting across screens:

1. **Where am I across the full four-month arc?** Which phases have started, when each phase begins and ends, and what major checkpoints are coming up.
2. **Inside a specific course, what have we covered and what comes next day by day?** Clear separation of completed concepts, today's/active concepts, and upcoming next-day concepts.
3. **What is being explained in upcoming evening classes, and how do I attend or prepare?** Direct visibility of upcoming classes, their topics/concepts, trainer, venue or published meeting link, and linked quizzes.

The **Nova Platform** reference provides an ideal structural model for this: a compact top summary ribbon, a horizontal time-scaled canvas with date-aligned milestone flags and connected span cards, a scale switcher (`Monthly` / `Weekly`), and actionable supporting panels underneath. Our design translates that exact spatial clarity into the live **S04 v4 pure-white & whisper-depth design system** (`src/styles/tokens.css` — `#FFFFFF` gallery canvas, `.s04-card` / `.s04-card-interactive` with `14px` radius, `#ECEEF3` hairlines, silky `--shadow-card` depth, and Royal Indigo `#5B50E5` / Emerald-Teal `#189B7B` / Honey Gold `#F5B427` accents)—preserving 100% component, padding, typography, and behavioral consistency with `DashboardPage.tsx`.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Pixel-consistent S04 v4 visual system:** Reuse live `tokens.css` v4 tokens and surface classes (`.s04-card`, `.s04-card-interactive`, `--color-canvas` `#FFFFFF`, `--color-surface` `#FFFFFF`, `--color-surface-subtle` `#F8F9FB`, `--color-border` `#ECEEF3`, `--color-ink` `#14151A`, `--color-brand-600` `#5B50E5`, `--color-success-viz` `#189B7B`, `--color-warning-viz` `#F5B427`) and shared components (`DashboardLayout`, `PanelCard`, `ProgressRing`, `SegmentedControl`, `StatusBadge`, `MetricInfoTooltip`, `ExternalLinkButton`, `EmptyStateCard`, Radix `Sheet`, Radix `Tooltip`). Zero edits to global v4 color tokens.
- **Two-level roadmap hierarchy:**
  - `/roadmap`: Full 4-month programme roadmap (`Aptitude` + `Programming Phases 1–3`).
  - `/roadmap/:courseId`: Dedicated course-span roadmap for each phase, with smooth zoom-in navigation from the overview and breadcrumb/switcher return.
- **Zoomable Monthly ↔ Weekly scale transition:** Switching between `Monthly` and `Weekly` triggers a crisp GPU-composited optical zoom-in / zoom-out transition (`transform` + `opacity`, cleanly reduced under `prefers-reduced-motion`).
- **Crystal-clear day-by-day concept progression:** Inside a course's `Weekly` view, students see the full flow of concepts day by day—visually separating previously completed concepts, active/today concepts, and next-day concepts—paired with a filterable **Concept Timeline Ledger** and an **Upcoming Classes & Concepts Covered** panel underneath.
- **Rich inspection without clutter:** Clicking any concept card (on the timeline or in the ledger) opens a right-side Radix `Sheet` showing full concept metadata, dates, linked evening class (`Join` or venue), and linked quiz/score.
- **Deep-linked URL state:** Scale (`?scale=monthly|weekly`), ledger status filter (`?status=all|completed|in_progress|upcoming`), and active topic sheet (`?topic=<topicId>`) sync to URL query parameters so links, browser Back/Forward, and `⌘K` search deep-links work reliably.

### Non-Goals
- Hosting live video calls, inline quizzes, or editable student checklists (clicking an external link never marks a topic or assessment completed).
- Drag-and-drop editing, admin timeline authoring, or team workload / corporate risk panels from Nova.
- Inventing programming languages, frameworks, or syllabus topics for Months 2–4 (`Programming Phase 1–3`).

### Anti-Goals (What Would Make This Feel AI-Generated or Broken)
- Copying Nova's lime-green accents, dark slate browser chrome, avatar clusters, or SaaS project-management blocks (`Team Allocation`, `Active Risks & Blockers`).
- Using gradients on progress bars, cards, flags, or buttons, or adding heavy drop shadows or gratuitous hover-lift (`hover:-translate-y-1`) on cards.
- Showing `0%` or fabricated topic lists for unconfirmed phases (`Programming Phases 1–3`) or in `emptyDashboardDataset`.
- Conflating **elapsed calendar time** (`19%` / `Day 23 of 119`) with **published syllabus completion** (`50%` / `6 of 12 topics`).
- Rendering `<div onClick>` cards, missing focus rings, `transition-all`, or horizontal page overflow.

---

## 3. Architectural Approaches Considered

| Approach | Summary | Trade-offs | Decision |
| --- | --- | --- | --- |
| **1. Coordinate-Driven Timeline Engine (`src/lib/roadmap.ts`) + Accessible DOM Cards + Aligned SVG Overlay** | Pure date-to-coordinate engine maps phases, modules, days, milestone flags, and `Today` line onto proportional horizontal tracks with greedy collision-free swim-lane packing. Real `<Link>`/`<button>` DOM cards sit over subtle column dividers, with an aligned SVG layer drawing orthogonal rounded connectors and flag pins. CSS `transform`/`opacity` zoom choreography between Monthly & Weekly. | Zero new dependencies; 100% WCAG 2.2 AA keyboard/screen-reader fidelity; exact live S04 v4 token styling; true cross-month date alignment (`09 Nov – 08 Dec`). Requires deterministic coordinate geometry in `src/lib/roadmap.ts` (unit-testable). | **Selected** |
| **2. Discrete Calendar-Snapped CSS Grid (Single-Week Paged)** | Cards snap strictly to 4 equal month columns or 7 single-week columns paginated via `<` `>`. | Simpler CSS, no horizontal scroll in weekly view, **but** loses Nova's cross-month span accuracy, cannot place flags on true dates, and breaks continuous multi-week day-by-day flow. | Rejected |
| **3. Third-Party Graph/Gantt Library (`@xyflow/react` / Gantt)** | Use an external canvas/node library for zoom, pan, and edge routing. | Heavy bundle overhead, fights S04 v4 editorial styling, fragile keyboard/screen-reader accessibility, feels like an engineering flowchart tool rather than Nova's academic timeline. | Rejected |

---

## 4. Visual System & Craft Standards (Operate Mode)

- **Tokens (Live S04 v4 Parity — zero drift against `DashboardPage.tsx`):** Exclusively consume CSS variables / utility classes from `src/styles/tokens.css` (v4):
  - Outer page canvas: `bg-canvas` (`#FFFFFF`) inside `DashboardLayout` (`max-w-[1440px] px-4 py-6 sm:px-6 xl:px-8 xl:py-7`, vertical stack `flex min-w-0 flex-col gap-6`).
  - Outer major containers: `.s04-card` / `PanelCard` (`rounded-[14px]`, `1px solid var(--color-border)` `#ECEEF3`, `--shadow-card` whisper studio depth, `px-5 pt-5 sm:px-6 sm:pt-6` header rhythm, clean pure-white `h-[44px] border-t border-border-subtle bg-surface` footer rows matching `DashboardKpiCard`, `RoadmapProgress`, and `UpNextCard`).
  - Inner timeline span & concept cards: `rounded-[12px] border border-border bg-surface p-4` with subtle inner depth (`box-shadow: var(--shadow-control)`). Interactive cards transition only explicit properties (`transition-[border-color,background-color,box-shadow,transform] duration-150 ease-[var(--ease-out-snappy)]`), with border emphasis `hover:border-brand-300` and `hover:shadow-[var(--shadow-card-hover)]` gated cleanly inside `@media (hover: hover) and (pointer: fine)`, plus press feedback `active:scale-[0.985]`.
  - **Semantic encoding (never color alone — always paired with icon + text):**
    - `Completed`: `--color-success-viz` (`#189B7B`) checkmark badge / progress fill + `StatusBadge tone="success"`.
    - `In progress` / `Active`: `--color-brand-600` (`#5B50E5`) card highlight / `--color-warning-viz` (`#F5B427`) dot & `StatusBadge tone="warning"`.
    - `Upcoming`: `--color-chart-upcoming` (`#22B89A`) / `--color-brand-100` soft accent + `StatusBadge tone="info"` or `tone="purple"`.
    - `Not started` / `Pending release`: `--color-border-strong` (`#DCE0E8`) dashed border/connector + `StatusBadge tone="neutral"`.
  - **Typography:** Locally bundled Inter (`--font-sans`), sentence-case labels (never shouted ALL-CAPS eyebrows), `text-balance` on section headings, `tabular-nums` on every date, duration, week number, topic count, and percentage. Proper Unicode `–` for ranges and `…` for truncation/loading.
  - **Solid fills only:** Progress bars inside course/module cards use crisp solid rounded tracks (`bg-surface-track` + solid `bg-brand-500` or `bg-success-viz` fill, height `6px`). Zero gradients.

---

## 5. Information Architecture & Detailed Component Specification

### 5.1 Route Map & Navigation
- `/roadmap` → `<RoadmapPage />` (Four-Month Programme Roadmap)
- `/roadmap/:courseId` → `<CourseRoadmapPage />` (Course-Span Roadmap for `month-1` | `month-2` | `month-3` | `month-4`; invalid `:courseId` redirects safely to `/roadmap`)
- Active sidebar nav item (`My Roadmap`) remains highlighted on both `/roadmap` and `/roadmap/:courseId` (already supported by `location.pathname.startsWith(item.path)` in `DashboardLayout.tsx`).
- **Dashboard (`/`) Integration:**
  - `ProgrammeHero.tsx`: Update each of the 4 under-bar phase `<Link>` targets from `to="/roadmap"` to `to={`/roadmap/${phase.id}`}` so tapping `Aptitude` or `Programming Phase 1–3` on the Dashboard jumps directly into that course's roadmap.
  - `RoadmapProgress.tsx`: Keep `"View roadmap"` linking to `/roadmap`.
  - `useDashboardData.ts`: Update `searchPortal` topic results from `href: "/roadmap"` to `href: `/roadmap/${t.phaseId}?scale=weekly&topic=${t.id}`` so selecting a topic from `⌘K` search opens its course roadmap and detail Sheet directly.

### 5.2 Shared Top Summary Ribbon (`RoadmapSummaryRibbon.tsx`)
Adapts Nova's top horizontal KPI ribbon into a single unified S04 `.s04-card` strip divided cleanly by hairline vertical separators on desktop (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 divide-y sm:divide-y-0 xl:divide-x divide-border-subtle`), reusing S04 primitives:

1. **Status / Pace Block:** Compact icon badge (`Compass` / `BookOpenCheck`) + Phase title (`Month 1 · Aptitude` on `/roadmap`, or `In progress` / `Pending release` on `/roadmap/:courseId`) + supporting subtitle (`Week 4 of 17` or trainer/window info).
2. **Published Syllabus Progress Block:** Existing `<ProgressRing size={44} strokeWidth={4.5} />` paired with bold tabular percentage (`50%`) and `6 of 12 topics` + `<MetricInfoTooltip />` explaining scope (for unconfirmed Phases 2–4 or empty data: shows `—` / `"Not released yet"`, never `0%`).
3. **Active & Upcoming Work Block:** Tabular count of active/remaining topics (`2 in progress · 4 upcoming` on published phases; `"Awaiting syllabus"` on unreleased phases) + concise next action note.
4. **Next Milestone Flag Block:** Flag icon (`Flag` inside soft `bg-brand-050 border-brand-200 text-brand-700` square) + Next milestone title (`Aptitude Wrap-up` or `Programming Phase 1 Kickoff`) + exact date (`08 Dec 2026` / `09 Dec 2026`).
5. **Programme / Course Calendar Window Block:** Calendar icon + `09 Nov 2026 → 08 Mar 2027` (or `09 Nov → 08 Dec 2026` in course view) + `"4 months · 19% elapsed"` + thin solid calendar-time bar (`bg-ink` fill on `bg-surface-track`) + `<MetricInfoTooltip />` distinguishing elapsed time from syllabus completion.

### 5.3 Route 1: Programme Roadmap (`/roadmap`)

**Vertical layout (`flex min-w-0 flex-col gap-6`):**
1. **`RoadmapSummaryRibbon`** (Programme-wide metrics).
2. **`ProgrammeTimelineCanvas`** (`.s04-card overflow-hidden`):
   - **Toolbar row (`border-b border-border-subtle bg-surface-subtle/60 px-5 py-3.5 sm:px-6`):**
     - Left cluster: `<` and `>` horizontal scroll/step icon buttons (40×40px desktop / 44×44px touch, `aria-label="Scroll timeline earlier"` / `"Scroll timeline later"`) + `"Today"` quick-scroll pill button (focuses the `01 Dec` marker) + active range readout (`Nov 2026 – Mar 2027 · 4 phases`).
     - Right cluster: Existing `<SegmentedControl />` with options `[{ value: "monthly", label: "Monthly" }, { value: "weekly", label: "Weekly" }]` synced to `?scale=`.
   - **Scrollable Horizontal Timeline Viewport (`overflow-x-auto` with subtle edge fade indicators when scrollable):**
     - **Axis Header Row & Exact Collision-Free Coordinate Scale:**
       - `Monthly` scale: Proportional axis spanning `01 Nov 2026 – 15 Mar 2027` (`135 days` at `8px/day` → `canvasWidth = 1080px`, fitting cleanly across desktop `>= 1280px` with horizontal scroll on narrower viewports). Month column widths are exact: `Nov 2026` (`240px`), `Dec 2026` (`248px`), `Jan 2027` (`248px`), `Feb 2027` (`224px`), `Mar 2027` (`120px`, plenty of room for both `"Mar 2027"` and the right-aligned `"Cohort Wrap-up · 08 Mar"` flag). Every 29–31 day phase naturally spans `232–248px` with zero clamping overshoot and zero backwards arrows.
       - `Weekly` scale: Proportional axis spanning 17 training weeks (`09 Nov 2026 – 08 Mar 2027` + 4-day right breathing pad, `weekWidth = 224px` = `32px/day`, `canvasWidth = 3936px`). Approximately 5 full weeks (~1 full month) fit cleanly across a `1280px+` viewport, auto-scrolled on zoom-in so `Today` (`Week 4`) and Month 1's active span are immediately framed.
     - **Milestone Flag Rail (height `64px`, hairline baseline `border-b border-border-subtle`):**
       - Five date-pinned milestone flags positioned via exact `dateToX(isoDate)` coordinates:
         1. `09 Nov 2026` — `Aptitude Kickoff` (completed/emerald flag pin)
         2. `09 Dec 2026` — `Programming Phase 1` (upcoming/indigo flag pin)
         3. `09 Jan 2027` — `Programming Phase 2` (neutral upcoming flag pin)
         4. `08 Feb 2027` — `Programming Phase 3` (neutral upcoming flag pin)
         5. `08 Mar 2027` — `Cohort Wrap-up` (neutral upcoming flag pin)
       - Each flag renders a circular `24px` pin badge (`Flag` icon) + vertical stem + bottom anchor dot on the baseline, plus concise title & tabular date (`09 Dec`), with collision-safe label anchoring (left-aligned normally, right-anchored within `140px` of the right edge so it never clips).
     - **Vertical `Today` Hairline:** Crisp `1.5px` `--color-brand-600` line spanning from the flag rail through the swim-lane body at `dateToX(asOfDate)` with a compact pill badge (`Today · 01 Dec`) at the top.
     - **Swim-Lane Track Body + Aligned SVG Connector Layer (Greedy Collision-Free Packing):**
       - `Monthly` scale: 2 alternating horizontal swim-lanes (`lane 0` and `lane 1`, card height `132px`, vertical gap `28px`, total track height `336px`).
         - **4 Phase Cards** (`Aptitude` `x: 64→304` lane 0, `Programming Phase 1` `x: 304→552` lane 1, `Programming Phase 2` `x: 552→792` lane 0, `Programming Phase 3` `x: 792→1024` lane 1), each rendered as an accessible `<Link to={`/roadmap/${phase.id}`}>` at exact `dateToX(startDate)` → `dateToX(endDate)`.
         - **Card Anatomy (Nova-calibrated, S04 v4 styled):**
           - Top row: Phase badge (`Month 1` … `Month 4`), Lucide phase icon (`Calculator` for Aptitude, `Code2` / `Terminal` / `Cpu` for Programming Phases 1–3), Title (`Aptitude`), right-aligned status indicator (`StatusBadge` or compact completed/active/locked icon).
           - Subtitle line: Confirmed date range (`09 Nov – 08 Dec 2026`) + scope count (`12 topics · 6 modules` for Aptitude; `"Syllabus pending release"` for Phases 2–4).
           - Bottom progress row:
             - Confirmed phase (`Aptitude`): solid `6px` progress bar (`bg-brand-500` on `bg-surface-track`) + right-aligned `50%` (`tabular-nums`).
             - Unconfirmed phases (`Programming Phases 1–3`): clean quiet dashed track + `"Upcoming"` text (never `0%`).
           - Clear hover/focus affordance: subtle trailing `"Open roadmap"` hint / chevron that sharpens on hover/focus.
         - **SVG Connector Overlay (`pointer-events-none`):** Orthogonal rounded elbow paths (`1.5px` stroke, `8px` corner radius, small triangular arrowhead) routing cleanly from card `i`'s right edge (or bottom-center when target starts near the same `x`) to card `i+1`'s left edge — solid `--color-border-strong` after active phase, dashed (`strokeDasharray="4 4"`) between unconfirmed future phases, guaranteeing zero backwards or card-crossing paths.
       - `Weekly` scale: Smooth zoom-in expands Month 1 (`Aptitude`) into its **6 Module Span Cards** (`width = max(212px, proportionalSpan)`) across `W1`–`W5`, placed by **greedy collision-free alternating lane packing** (`minHorizontalGap = 16px`, preferring alternating Lanes 0 & 1 and dynamically allocating Lane 2 only for dense end-of-month clusters such as `Aptitude Review` `07–08 Dec`, so zero cards ever overlap — `Programming Phase 1` fits cleanly into Lane 1 at `x = 960px` with `44px` clearance past `Logical & Analytical`), each linking directly to `/roadmap/month-1?scale=weekly` (scrolled to that module's week), connected by solid orthogonal arrows and continuing via dashed arrows into `Programming Phase 1–3` across `W5`–`W17`.
   - **Mobile Fallback (`< 640px`):** Below `640px`, keeps the timeline scrollable horizontally with a clear swipe/step cue AND ensures cards remain readable at `min-w-[212px]` with full keyboard/button navigation via `<` `>` controls (honoring WCAG dragging/scrolling alternatives).
   - **Footer Strip (`h-[44px] border-t border-border-subtle bg-surface px-5 sm:px-6`):** Compact status legend (`Completed`, `In progress`, `Upcoming`, `Pending release`) on the left + `"Select any course to inspect its day-by-day syllabus"` helper text on the right.
3. **Bottom 2-Column Supporting Row (`grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-12`):**
   - **Left (`lg:col-span-7`): `ConceptTimelineLedger`** — Full published syllabus ledger across the programme (currently Month 1 Aptitude's 12 published topics), filterable via `<SegmentedControl size="sm" />` (`All`, `Completed`, `In progress`, `Upcoming`), grouped cleanly into **Previously Covered**, **Active Now**, and **Next Days** sections with planned/completed dates, linked session/assessment metadata, and clickable rows opening `ConceptDetailSheet`.
   - **Right (`lg:col-span-5`): `UpcomingClassesPanel`** — Upcoming evening classes across the programme (`ses-09`, `ses-10`, `ses-11`, `ses-12`), reusing `UpNextCard`'s crisp `48×52px` date tiles (`01 DEC`, `03 DEC`, `05 DEC`, `07 DEC`), time range, trainer, online `ExternalLinkButton` (or `"Meeting link not yet available"` warning badge) / offline venue badge, rescheduled note when applicable, AND a clearly formatted **"Concepts covered"** callout line showing the exact topic & sub-concepts to be explained in that class, with a direct click action to open that topic's `ConceptDetailSheet`.

---

### 5.4 Route 2: Course-Span Roadmap (`/roadmap/:courseId`)

**Top Navigation & Orientation Bar:**
- Compact breadcrumb row above the summary ribbon:
  - Left: `<Link to="/roadmap">` back link (`My Roadmap`) `/` current course title (`Aptitude`), rendered using semantic `<nav aria-label="Breadcrumb">`.
  - Right: Compact course switcher pills (`Month 1 · Aptitude`, `Month 2 · Phase 1`, `Month 3 · Phase 2`, `Month 4 · Phase 3`) as real `<Link to={`/roadmap/${p.id}`}>` links so students can switch courses directly without returning to `/roadmap` first.

**Vertical layout (`flex min-w-0 flex-col gap-6`):**
1. **`RoadmapSummaryRibbon`** (Scoped to the selected course: e.g., Aptitude's `50%` ring, `6 of 12 topics`, `2 active · 4 upcoming`, `Next flag: Logical & DI Quiz · 03 Dec`, `09 Nov → 08 Dec 2026`).
2. **`CourseTimelineCanvas`** (`.s04-card overflow-hidden`):
   - **Toolbar row:** `<` `>` scroll/week stepper buttons + `"Today"` button (when `asOfDate` falls inside the course window) + course date window readout + `<SegmentedControl />` (`Monthly` | `Weekly`).
   - **Default scale on `/roadmap/:courseId`:** Defaults to `Weekly` (day-by-day flow) when `?scale=` is not specified, since the primary reason a student opens an individual course is to see day-by-day concepts (previously done vs. next days), while keeping `Monthly` one click away for the course's module overview!
   - **Confirmed Phase (`Aptitude`, `syllabusConfirmed: true`):**
     - **`Monthly` scale (Course Module Flow):**
       - Uses the exact same `32px/day` proportional coordinate basis (`09 Nov` through `13 Dec` — 5 trailing buffer days so every week column is a full `224px` wide and the final `Aptitude Review` card `x: 896→1108` fits cleanly inside `canvasWidth = 1120px` with zero right-edge overflow!).
       - Horizontal columns: `Week 1 (09–15 Nov)`, `Week 2 (16–22 Nov)`, `Week 3 (23–29 Nov)`, `Week 4 (30 Nov–06 Dec)`, `Week 5 (07–08 Dec)`, each `224px` wide.
       - Top Milestone Flag Rail: Course checkpoints pinned to exact dates (`Kickoff · 09 Nov`, `Quiz 1 · 14 Nov`, `Quiz 2 · 21 Nov`, `Quiz 3 · 26 Nov`, `Today · 01 Dec` hairline, `Aptitude Wrap-up · 08 Dec`), with right-edge anchoring on `08 Dec`.
       - **Greedy collision-free swim-lane packing** (alternating Lanes 0 & 1 first, dynamically allocating Lane 2 for `Aptitude Review` so zero module cards overlap) showing the **6 Module Cards** (`Quantitative Foundations` `100%`, `Arithmetic Problem Solving` `100%`, `Counting & Probability` `100%`, `Logical & Analytical Reasoning` `In progress`, `Verbal & Analytical` `Upcoming`, `Aptitude Review` `Upcoming`) linked by smart forward-only orthogonal SVG connectors. Clicking any module card zooms into `Weekly` view scrolled directly to that module's week!
     - **`Weekly` scale (Day-by-Day Concept Flow — Topic-Driven Columns):**
       - Continuous horizontal day-by-day strip built strictly from published `RoadmapTopic.plannedDate` entries grouped under crisp week header bands (`Week 1 · 09–15 Nov`, `Week 2 · 16–22 Nov`, `Week 3 · 23–29 Nov`, `Week 4 · 30 Nov–06 Dec`, `Week 5 · 07–08 Dec`), displaying every concept day column (`min-w-[228px]` per day slot; multiple topics on the same date such as `08 Dec` stack cleanly inside that day's column) with clear temporal progression:
         - **Past / Completed days (`< asOfDate`, e.g., 10 Nov – 26 Nov):** Subtle soft-emerald top rail indicator, checkmark icon, completed date stamp, concept title, 2–3 concise concept bullets, and linked session/quiz status chip (e.g., `Quiz 1 · 76%`).
         - **Today / Active window (`01 Dec` – `03 Dec`):** Highlighted with crisp `border-brand-300 bg-brand-050/40` framing, `"Today"` pill on `Tue, 01 Dec`, honey-gold `In progress` badge, live session chip (`Online · 6:30 PM`), and explicit `"Explained tonight"` / `"Next class"` tag.
         - **Next Days / Upcoming (`05 Dec` – `08 Dec`):** Clean crisp white/dashed upcoming frame (`border-dashed border-border-strong`), planned date stamp, concept bullets, and linked upcoming class/assessment indicator (`Online · link pending`, `Offline · Seminar Hall 1`).
       - Thin horizontal progression connectors join consecutive day columns left-to-right (`Completed` solid emerald/neutral line → `Active` indigo connector → `Upcoming` dashed neutral line).
       - Every concept card is a `<button type="button">` that opens **`ConceptDetailSheet`** for that topic (where all primary, revision, warm-up, and cancelled sessions linked via `linkedSessionId` or `topicId` are visible).
       - On initial mount / zoom into `Weekly`, the horizontal viewport auto-positions so **Today (`Week 4`) and the preceding completed week (`Week 3`)** are immediately visible without manual hunting, while `<` `>` and week quick-jump chips (`W1` `W2` `W3` `W4` `W5`) let students sweep back to Day 1 or ahead to Wrap-up effortlessly.
   - **Unconfirmed Phases (`month-2`, `month-3`, `month-4`, `syllabusConfirmed: false`):**
     - Still renders the authentic course date-span header (`09 Dec 2026 – 08 Jan 2027`, etc.) and the Milestone Flag Rail (`Phase Kickoff` + `Phase Wrap-up`) so the spatial grammar never breaks.
     - Inside the canvas body, renders `<EmptyStateCard variant="inset" />` stating:
       - Title: `"Detailed syllabus for {phase.title} is not published yet"`
       - Description: `"Confirmed topic breakdown, day-by-day concepts, and evening sessions for {dateRange} will appear here once released by your training coordinator."`
       - Action: Button to return to `Aptitude (Active Month)` or `Full 4-Month Roadmap`.
     - Bottom 2-column panels show matching honest inset empty states (no fabricated topics, no fake `0%`, no fabricated classes).
3. **Bottom 2-Column Supporting Row (`lg:grid-cols-12`, 7 / 5):**
   - **Left (`lg:col-span-7`): `ConceptTimelineLedger`** scoped to `:courseId`, showing clear chronological grouping: **Previously Covered** (completed topics with completion dates & scores), **In Progress Now**, and **Coming Up Next** (upcoming & not-started topics with planned dates).
   - **Right (`lg:col-span-5`): `UpcomingClassesPanel`** scoped to `:courseId`, listing upcoming classes with date tiles, time, trainer, safe external Join button or venue badge, and the exact concepts to be explained in each session.

---

### 5.5 Concept Inspection Drawer (`ConceptDetailSheet.tsx`)
Uses existing Radix `Sheet` (`side="right"`, `sm:max-w-[440px]`, `overscroll-contain`) synced with `?topic=<topicId>`:
- **Header (`SheetHeader`):** Module badge + `StatusBadge` (Completed / In progress / Upcoming / Not started) + `SheetTitle` (Concept title) + `SheetDescription` (Phase name + planned/completed date).
- **Body (`flex flex-col gap-5 overflow-y-auto px-5 pb-6`):**
  1. **What's Covered:** Clean bulleted list of the concept's key sub-topics (`conceptsCovered` from topic metadata) so students immediately know what was taught or what will be explained.
  2. **Schedule & Dates Metadata Grid:** 2-column subtle inset card (`bg-surface-subtle rounded-[10px] border border-border p-3.5`) showing `Planned date`, `Completed date` (or `"Not completed yet"`), `Phase`, and `Module`.
  3. **Linked Evening Classes Section (all sessions where `session.id === topic.linkedSessionId || session.topicId === topic.id`, sorted chronologically):** Lists the primary scheduled class first plus any additional revision, warm-up (`ses-08`, `ses-08b`), or cancelled (`ses-05`) sessions tied to that topic. Each class card shows session title, date & 12-hour time range (`formatDayDate`, `formatTimeRange`, `formatDuration`), trainer name, delivery mode (`Online` / `Offline`), and status outcome:
     - Cancelled session: explicit `StatusBadge tone="danger" label="Cancelled · excluded from attendance"`.
     - Past conducted session: attendance badge (`Present` / `Late` / `Absent`).
     - Upcoming online session: safe `<ExternalLinkButton />` when `meetingUrl` is published, or `<StatusBadge tone="warning" label="Meeting link not yet available" />` when `null`.
     - Upcoming offline session: venue badge & address (`Academic Block B · Room 204`) plus `rescheduledNote` if rescheduled.
  4. **Linked Assessment & Result Card (if `linkedAssessmentId` exists):** Shows quiz/challenge title, platform (`Google Forms` / `HackerRank`), duration, deadline, and either:
     - Published result: student score (`19/25 · 76%`) compared cleanly with S04 batch average (`70%`), OR
     - Open assessment: `<ExternalLinkButton label="Attempt" />` + honest disclaimer (`"External links open in a new tab. Attempts count only after official results are published."`), OR
     - Upcoming assessment: open date & `StatusBadge tone="purple" label="Upcoming"`.
- **Footer (`SheetFooter`):** Previous concept / Next concept quick-step buttons (`<button>` with `ChevronLeft` / `ChevronRight`) so students can step chronologically through consecutive concepts without closing and reopening the drawer!

---

## 6. Motion & Zoom Choreography Specification

Honoring Emil Kowalski's design-engineering discipline & `web-design-guidelines`:

| Transition | Trigger | Mechanism | Duration & Easing | Reduced Motion |
| --- | --- | --- | --- | --- |
| **Zoom-In** (Monthly → Weekly, or Programme → Course) | User switches to Weekly or opens a course | Dedicated CSS keyframe on the timeline canvas wrapper (`scale(0.955) -> scale(1)`, `opacity: 0 -> 1`, micro `filter: blur(1.5px) -> blur(0)` in first 90ms) | `220ms cubic-bezier(0.23, 1, 0.32, 1)` | Instant `opacity: 0 -> 1` (`120ms ease`), zero scale/blur |
| **Zoom-Out** (Weekly → Monthly, or Course → Programme) | User switches to Monthly or returns to Programme | Dedicated CSS keyframe (`scale(1.035) -> scale(1)`, `opacity: 0 -> 1`, micro `filter: blur(1.5px) -> blur(0)`) | `190ms cubic-bezier(0.23, 1, 0.32, 1)` (asymmetric faster zoom-out) | Instant `opacity: 0 -> 1` (`120ms ease`), zero scale/blur |
| **Interactive Card / Button Press** | Pointer active press | `active:scale-[0.985]` on cards, `active:scale-[0.98]` on buttons | `150ms cubic-bezier(0.23, 1, 0.32, 1)` | Disabled via `@media (prefers-reduced-motion: reduce)` |
| **Concept Detail Sheet** | Clicking a concept card or ledger row | Existing Radix `SheetContent` slide-in from right | `200ms cubic-bezier(0.23, 1, 0.32, 1)` | Instant opacity |
| **Keyboard Week/Scroll Stepping** | `[` / `]` or Tab focus | Zero decorative animation; crisp smooth scroll (`behavior: "auto"` under reduced motion) | `0ms` trigger lag | `0ms` |

- **Strictly forbidden:** `transition-all`, animating from `scale(0)`, animating layout properties (`width`, `height`, `padding`, `margin`), or animating page-load hero choreography that delays interaction.

---

## 7. Pure Data & Layout Module Architecture

### 7.1 Minor Non-Breaking Type & Data Enrichment
- In `src/types/dashboard.ts`: Add optional `conceptsCovered?: string[]` to `RoadmapTopic` (strictly optional so existing data & `emptyDashboardDataset` remain 100% compatible).
- In `src/data/mock-dashboard.ts`: Populate concise 2–3 item `conceptsCovered` arrays **strictly on Month 1 (`Aptitude`) published topics** (grounded directly in each existing topic title — zero changes to Months 2–4, which remain `syllabusConfirmed: false` with zero topics).

### 7.2 Pure Coordinate & Roadmap Engine (`src/lib/roadmap.ts`)
Keep all timeline geometry, module aggregation, day-by-day grouping, and SVG connector path calculation pure and deterministic outside JSX:

- `computePhaseSummaries(dataset: DashboardDataset)`: Computes per-phase topic counts, completion percent (`null` when `!syllabusConfirmed` or `0` published topics — never `0%`), module count, upcoming session count, and next milestone.
- `packTimelineLanes(items, minHorizontalGap = 16)`: Greedy alternating collision-free swim-lane packer (prefers alternating Lanes 0 & 1; allocates Lane 2+ only when dense date clusters would otherwise collide horizontally) returning `{ lane, totalLanes }` per item.
- `buildProgrammeMonthlyLayout(dataset)`: Uses fixed `8px/day` across `01 Nov 2026 – 15 Mar 2027` (`canvasWidth = 1080px`) and returns month axis ticks (`Nov 2026` – `Mar 2027`), exact date-aligned milestone flags, `todayX`, 4 staggered phase card rectangles (`x`, `y`, `width`, `height`, `lane`), and forward-only orthogonal SVG connector path strings (`d`, `dashed`, `tone`).
- `buildProgrammeWeeklyLayout(dataset)`: Uses `32px/day` (`224px/week`) across 17 training weeks (`canvasWidth = 3936px`), returning week columns (`W1`–`W17`), milestone flags, `todayX`, Month 1's 6 module span cards + Months 2–4 upcoming phase blocks placed via `packTimelineLanes`, and SVG connector paths.
- `buildCourseModules(phase, topics, sessions, assessments)`: Groups a phase's published topics in chronological order into module spans (`startDate`, `endDate`, `completedCount`, `totalCount`, `progressPercent`, `status`, `weekNumbers`, `topics`).
- `buildCourseMonthlyLayout(phase, modules, assessments, asOfDate)`: Uses `32px/day` (`224px/week` with 5-day trailing buffer so `Week 5` is full-width and final cards never overflow), computing week columns, course milestone flags (start, published quiz/milestone dates, wrap-up), `todayX`, collision-free packed module cards, and orthogonal SVG connectors.
- `buildCourseWeeklyDayFlow(phase, topics, sessions, assessments, publishedResults, asOfDate)`: Builds week-grouped topic day columns (`Week 1` … `Week 5`) strictly from published `RoadmapTopic.plannedDate`, classifying every day & concept card into `past_completed` | `active_today` | `upcoming_next`, pairing each topic with ALL related sessions (`s.id === topic.linkedSessionId || s.topicId === topic.id` sorted chronologically), its linked `AssessmentRecord`, and its `PublishedAssessmentResult`.
- `getTopicRelatedSessions(topic, sessions)`: Deterministic chronological join returning primary + revision/warm-up/cancelled sessions linked to a topic for `ConceptDetailSheet`.
- `getUpcomingCourseClasses(dataset, phaseId?)`: Returns chronological future non-cancelled sessions enriched with their linked `RoadmapTopic` (and `conceptsCovered`) so the Upcoming Classes panel always explains *what* is being taught.
- `buildOrthogonalConnectorPath(fromRect, toRect)`: Pure SVG path generator producing clean forward-only rounded-elbow connectors (`M ... L ... Q ...`) with exact arrowhead orientation (routing from source right-center or bottom-center when target starts near the same `x`).

### 7.3 File Structure

```text
src/
  lib/
    roadmap.ts                         # Pure date-coordinate engine, module grouping, SVG connector paths
  components/
    roadmap/
      RoadmapSummaryRibbon.tsx         # Nova-calibrated 5-slot summary strip reusing ProgressRing & MetricInfoTooltip
      ProgrammeTimelineCanvas.tsx      # /roadmap Monthly & Weekly zoomable timeline + flags + SVG connectors
      CourseTimelineCanvas.tsx         # /roadmap/:courseId Monthly (modules) & Weekly (day-by-day) zoomable canvas
      TimelineMilestoneRail.tsx        # Shared date-aligned horizontal milestone flag bar + Today pill
      ConceptTimelineLedger.tsx        # Left bottom panel (7 cols): filterable Past / Active / Next Days concept list
      UpcomingClassesPanel.tsx         # Right bottom panel (5 cols): upcoming sessions + concepts explained + Join/Venue
      ConceptDetailSheet.tsx           # Right-side Radix Sheet with full concept, class, assessment & prev/next stepper
  pages/
    RoadmapPage.tsx                    # /roadmap route
    CourseRoadmapPage.tsx              # /roadmap/:courseId route
```

**Modified existing files:**
- `src/types/dashboard.ts` (optional `conceptsCovered?: string[]` on `RoadmapTopic`)
- `src/data/mock-dashboard.ts` (`conceptsCovered` on Month 1 Aptitude published topics only)
- `src/styles/tokens.css` (GPU-only zoom-in / zoom-out keyframes `@keyframes s04-zoom-in`, `@keyframes s04-zoom-out` + reduced-motion safety)
- `src/app/router.tsx` (wire `/roadmap` to `RoadmapPage` and add `/roadmap/:courseId` to `CourseRoadmapPage`)
- `src/components/dashboard/ProgrammeHero.tsx` (link phase items directly to `/roadmap/${phase.id}`)
- `src/hooks/useDashboardData.ts` (deep-link topic search results to `/roadmap/${t.phaseId}?scale=weekly&topic=${t.id}`)

---

## 8. Accessibility, Responsive & Edge-Case Matrix

- **WCAG 2.2 AA:**
  - Single `<h1>` in `DashboardHeader` (`My Roadmap` on `/roadmap`; `<Phase Title> Roadmap` on `/roadmap/:courseId`), logical `<h2>` section headings and `<h3>` card titles.
  - Visible `2px solid var(--color-brand-600)` focus rings with `2px` offset on every card link, concept button, segmented option, stepper button, and sheet control.
  - Every SVG connector layer & decorative icon carries `aria-hidden="true"`. Screen readers traverse clean semantic `<ol>` / `<ul>` structures with `<Link>` and `<button>` elements.
  - `aria-live="polite"` status announcement when toggling between `Monthly` and `Weekly` scale or changing ledger filters.
  - Touch targets `>= 44×44px` on coarse pointers / `< 640px`.
- **Responsive Breakpoints:**
  - `>= 1280px`: Full 5-slot summary ribbon, full-width Monthly timeline without forced horizontal scroll, 7/5 bottom panel grid.
  - `768px – 1279px`: Summary ribbon wraps cleanly (`sm:grid-cols-2` / `lg:grid-cols-3`), timeline scrolls smoothly inside its bordered viewport with `<` `>` step buttons, bottom panels stack or split cleanly at `lg`.
  - `< 640px`: Single-column summary cards, touch-friendly horizontal timeline with `<` `>` + `Today` controls, stacked Concept Ledger + Upcoming Classes cards, full-width slide-over `Sheet`.
- **Empty & Edge States:**
  - `emptyDashboardDataset`: 4-month phase skeleton renders with date windows and kickoff/end flags; KPI ribbon shows `"Not released yet"` (never `0%`); bottom ledger & upcoming classes render clean inset `EmptyStateCard` components.
  - Unconfirmed Months 2–4 (`/roadmap/month-2`, `/roadmap/month-3`, `/roadmap/month-4`): Shows confirmed window, kickoff/wrap-up flags, and honest unreleased notice with quick return to `Aptitude`.
  - Online session with `meetingUrl: null` (`ses-11`): Displays `StatusBadge tone="warning" label="Meeting link not yet available"`, never a clickable Join link.
  - Rescheduled session (`ses-12`): Clearly displays the `rescheduledNote` (`"Moved from 06 Dec to 07 Dec at 6:30 PM"`).
  - Cancelled session (`ses-05`): Excluded from upcoming classes list; if viewed historically, clearly labelled `"Cancelled"`.

---

## 9. Left to the Builder

- Exact SVG path curvature tuning (e.g., `8px` vs `10px` elbow radius) and exact scroll-centering offsets when jumping to `Today` or a clicked module's week.
- Exact micro-copy phrasing for helper subtitles and screen-reader `aria-label` descriptions, provided all integrity rules and sentence-case tone are respected.
- Verification scripts / browser visual audit at desktop (`1440px`), laptop (`1280px`), tablet (`768px`), and mobile (`390px`) plus empty-dataset verification.
