# S04 Placement Training Portal — Engineering & Design System Guide (`AGENTS.md`)

This document is the single authoritative contract for every agent and engineer building the **S04 Placement Training Portal** (Student Dashboard and student-facing views). All specifications are derived from `S04_Placement_Portal_Design_System.md` and calibrated against the three reference compositions (`ref1.jpg`, `ref2.jpg`, `ref3.jpg`).

---

## 1. Product Scope & Integrity Rules

- **Product role:** Calm, data-led student placement training companion and information hub for **Section S04** (4-month programme: Month 1 = **Aptitude**; Months 2–4 = **Programming Phase 1**, **Programming Phase 2**, **Programming Phase 3**).
- **Non-goals:** This portal does **not** host live classes, exams, admin workflows, billing/upgrade plans, or SaaS marketing chrome. It displays authoritative published information and safely redirects students to external meeting/assessment platforms.
- **No fabricated data:**
  - Never invent programming languages or unconfirmed syllabus content for Months 2–4. Keep them labelled `Programming Phase 1`, `Programming Phase 2`, and `Programming Phase 3` until confirmed.
  - Never display `0%` or `0` when records do not exist. Always show honest empty states (`"Attendance records are not available yet."`, `"Your results will appear here after they are published."`, `"Insufficient data"`, `"Not available yet"`).
  - Never infer `"Focus Time"` or `"Motivation"` from attendance or clicks.
  - Never mark an external quiz or coding challenge as attempted/completed simply because the student clicked the external link.
  - Never invent a fake meeting URL or fake WhatsApp community invitation URL.
- **Privacy:**
  - Attendance and marks are private student records.
  - Public Top 10 leaderboard rows show **only approved fields**: Rank, Student display name, and normalized score / marks in context. Never expose phone numbers, registration IDs, answer sheets, or full private histories in public rankings.
  - The student's registered mobile number in the profile popover is private and labelled `"Visible only to you"` with a mask/reveal toggle.

---

## 2. Visual Aesthetic & Anti-AI-Slop Rules (Zero Exceptions)

- **Aesthetic direction:** Neutral-first academic analytics interface. Quiet confidence, editorial clarity, trustworthy metrics. White surfaces (`#FFFFFF`) on a soft cool canvas (`#F5F6F8`), crisp `1px solid #E3E7ED` borders, a crisp royal-blue primary accent (`#2563EB`), a near-black ink anchor (`#111318`) for selected segmented states and hero numerals, and one warm amber counter-series (`#E8930C`).
- **Strictly forbidden:**
  - **NO gradients anywhere** — no gradient backgrounds, gradient buttons, gradient progress bars, gradient badges, gradient petals, or gradient text.
  - **NO glassmorphism** — no translucent backdrop-blur cards or frosted surfaces.
  - **NO neon or harsh saturated fills** — semantic colours are reserved for compact badges, icons, thin indicators, and data-viz series, never full card backgrounds.
  - **NO heavy drop shadows on cards** — cards rely on `1px solid #E3E7ED` borders. Shadows are permitted **only** on floating overlays (dropdowns, popovers, dialogs, sheets).
  - **NO oversized rounded corners** — never use pill-shaped cards or excessive border radii.
  - **NO decorative illustrations, 3D icons, emojis as UI icons, or stock art** in analytics panels.
  - **NO AI-slop template chrome** — no tracked-out ALL-CAPS eyebrows above every heading, no decorative `01 / 02 / 03` markers on non-sequential content, no `"Upgrade plan"` / `"Pro"` badges, no revenue/subscribers/active-instructors template metrics, no gratuitous hover-lift animations on every card.

---

## 3. Design Tokens (Source of Truth: `src/styles/tokens.css`)

### 3.1 Base Neutral Surface & Text Tokens

| Token | CSS Variable | Hex | Usage |
| --- | --- | --- | --- |
| `color.canvas` | `--color-canvas` | `#F5F6F8` | Main app outer background |
| `color.surface` | `--color-surface` | `#FFFFFF` | Cards, sidebar, header, tables |
| `color.surface-subtle` | `--color-surface-subtle` | `#F8F9FB` | Secondary subtle panels, table header strips |
| `color.surface-muted` | `--color-surface-muted` | `#EEF1F5` | Hover fills, quiet button/badge surfaces |
| `color.border` | `--color-border` | `#E3E7ED` | Standard card/shell borders and dividers |
| `color.border-subtle` | `--color-border-subtle` | `#EDF0F3` | Table row horizontal separators |
| `color.border-strong` | `--color-border-strong` | `#CDD4DE` | Inputs, secondary buttons, strong dividers |
| `color.text-primary` | `--color-text-primary` | `#171B24` | Primary headings, body text, KPI numbers |
| `color.text-secondary` | `--color-text-secondary` | `#596273` | Supporting copy, descriptions (contrast >= 6.1:1 on `#FFFFFF`) |
| `color.text-supporting` | `--color-text-supporting` | `#5F697A` | Accessible metadata/subtitles (contrast >= 5.4:1 on `#FFFFFF`, >= 4.9:1 on `#F5F6F8`) |
| `color.text-muted` | `--color-text-muted` | `#788293` | **Strictly disabled states or non-text decorative elements** (~3.85:1 on `#FFFFFF` — do NOT use for readable body/metadata text) |
| `color.icon` | `--color-icon` | `#687386` | Neutral outline icons |

### 3.2 Brand Accent & Ink Anchor (v2)

| Token | CSS Variable | Hex | Usage |
| --- | --- | --- | --- |
| `color.brand-700` | `--color-brand-700` | `#1D4ED8` | Primary hover / pressed state |
| `color.brand-600` | `--color-brand-600` | `#2563EB` | Primary action fill, active nav icon/text, focus ring (white contrast 5.17:1) |
| `color.brand-500` | `--color-brand-500` | `#3B6FF0` | Selected chart highlights |
| `color.brand-300` | `--color-brand-300` | `#9DB8F6` | Light-blue duotone segments (non-text) |
| `color.brand-100` | `--color-brand-100` | `#E6EEFD` | Active navigation fill, ring tracks, subtle brand surface |
| `color.brand-050` | `--color-brand-050` | `#F3F7FF` | Very subtle brand-tinted hover/own-row highlight |
| `color.ink` | `--color-ink` | `#111318` | Selected segmented pills, hero numeral, "now" marker, chart cursor |

### 3.3 Semantic Colours (Compact Indicators Only)

| Token | Foreground | Subtle Background | Usage |
| --- | --- | --- | --- |
| `color.success` | `#18794E` | `#EAF5EF` | Present, Completed, Published, WhatsApp footer accent (border `#CDE7D8`) |
| `color.warning` | `#946200` | `#FFF5DF` | Late, Pending, Deadline approaching |
| `color.danger` | `#B42332` | `#FCEDEF` | Absent, Cancelled, Closed, Failed |
| `color.info` | `#1D4ED8` | `#EDF3FC` | Online session, Informational callouts |
| `color.purple` | `#6941A5` | `#F2EDFA` | Coding challenge, Secondary category |

### 3.4 Data Visualization, Medals & Bloom Palette (Consistent Across All Pages)

| Series | CSS Variable | Hex | Usage |
| --- | --- | --- | --- |
| Student score | `--color-chart-student` | `#2563EB` | Primary student line/bar |
| S04 batch average | `--color-chart-batch` | `#E8930C` | Warm amber batch comparison line/swatch (non-text) |
| Aptitude | `--color-chart-aptitude` | `#526B9B` | Aptitude phase / category |
| Programming | `--color-chart-programming` | `#6B5AA6` | Programming phase / category |
| Attendance | `--color-chart-attendance` | `#23835D` | Attendance series |
| Reference / target | `--color-chart-reference` | `#929BA8` | Benchmark / target line |
| Grid line | `--color-chart-grid` | `#E8EBF0` | Subtle neutral chart grid lines |
| Rank 1 / 2 / 3 shields | `--color-medal-gold` / `silver` / `bronze` | `#F2B544` / `#C3CAD4` / `#DE9B6C` | Top 3 rank medal shields paired with accessible text numerals |
| Bloom strong / steady / focus / base | `--color-bloom-*` | `#9FDCB2` / `#F6D58C` / `#F4B2A4` / `#EEF1F6` | Solid centre-out value-bloom fills in Learner Trends (zero gradients) |

---

## 4. Typography & Numerical Formatting

- **Font family:** Locally bundled **Inter** (`@fontsource-variable/inter`), fallback stack:
  `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
- **Tabular numerals:** Apply `.tabular-nums` (`font-variant-numeric: tabular-nums;`) to **every** score, percentage, rank, date, time, duration, count, and table numeric cell.
- **Type scale:**

| Token | Size / Line Height | Weight | Tracking | Usage |
| --- | --- | --- | --- | --- |
| `type.hero` | `64px / 64px` | `700` | `-0.04em` | Hero display numeral (`Week 4`) |
| `type.display` | `32px / 40px` | `650–700` | `-0.02em` | Headline dashboard metric |
| `type.h1` | `28px / 36px` | `650` | `-0.5px` | Page title (`Dashboard`) |
| `type.h2` | `20px / 28px` | `600` | `-0.015em` | Major section heading |
| `type.h3` | `16px / 24px` | `600` | `-0.01em` | Card title |
| `type.body` | `14px / 22px` | `400` | `0` | Main body & table text |
| `type.body-medium` | `14px / 20px` | `500` | `0` | Emphasized body & nav labels |
| `type.small` | `12px / 18px` | `400` | `0` | Metadata & helper text (use `#5F697A` / `#596273`) |
| `type.meta-strong` | `12px / 16px` | `500` | `0` | Row subtitles & axis ticks |
| `type.label` | `12px / 16px` | `600` | `0` | Form labels & table headers (sentence case, not shouted ALL-CAPS) |
| `type.kpi` | `32–36px / 40px` | `700` | `-0.025em` | KPI strip & chart rail values |

- **Formatting conventions (`src/lib/formatters.ts`):**
  - Dates: consistent `DD MMM YYYY` (e.g., `01 Dec 2026`).
  - Times: consistent 12-hour local format with AM/PM (e.g., `6:30 PM – 8:00 PM`).
  - Percentages: `86%` or `86.4%` (`tabular-nums`).
  - Performance Growth: **percentage points** (`+6 pp`, `-2 pp`), never disguised as a 0–100 score.

---

## 5. Spacing, Radii, Elevation & Layout Architecture

### 5.1 4px Spacing Scale (8px Layout Rhythm)
- `--space-1`: `4px`, `--space-2`: `8px`, `--space-3`: `12px`, `--space-4`: `16px`, `--space-5`: `20px`, `--space-6`: `24px`, `--space-8`: `32px`, `--space-10`: `40px`, `--space-12`: `48px`, `--space-16`: `64px`.
- Dashboard section gap: `24px`. Card internal padding: `20px–24px`. Main page padding: `20px–24px` desktop, `28px–32px` wide desktop (`>= 1440px`), `16px` mobile.

### 5.2 Border Radii
- `--radius-sm`: `6px` — badges, small controls, keyboard hints.
- `--radius-md`: `8px` — buttons, inputs, nav items.
- `--radius-lg`: `12px` — KPI cards, content cards, dropdowns, popovers.
- `--radius-xl`: `14px` — large analytics panels, modal dialogs.
- `--radius-pill`: `999px` — avatars, status dots, compact pill indicators only.

### 5.3 Elevation & Borders
- **Cards/panels:** `border: 1px solid #E3E7ED; box-shadow: none;`
- **Floating dropdowns/popovers:** `border: 1px solid #E3E7ED; box-shadow: 0 8px 24px rgba(20, 30, 50, 0.10);`
- **Modal dialogs/sheets:** `box-shadow: 0 16px 48px rgba(20, 30, 50, 0.16);`
- Avoid nesting bordered cards inside bordered cards unless hierarchy strictly requires an inner inset container (`#F8F9FB` subtle fill).

### 5.4 Shell Dimensions & CSS Grid / Flexbox Safety
- **Sidebar:** Collapsed `76px` by default on desktop (`>= 768px` rail), expandable to `232px`. Hidden below `768px` where header menu opens a Radix `Sheet` drawer.
- **Header:** `68px` height, `1px solid #E3E7ED` bottom border, `#FFFFFF` surface, `sticky top-0`.
- **Main content area:** Flexible width, capped comfortably at `max-w-[1440px]` with preserved canvas whitespace on ultra-wide viewports.
- **CRITICAL CSS Grid & Flexbox overflow prevention:**
  - Always use `minmax(0, 1fr)` in CSS Grid tracks (`grid-cols-[minmax(0,1fr)]`, `lg:grid-cols-12` with `min-w-0` on every grid child) so charts, tables, and long strings never cause horizontal overflow.
  - Always place `min-w-0` on flex children containing truncatable text, tables, or `ResponsiveContainer`.
  - Never use `space-x-*` or `space-y-*`; prefer `flex flex-col gap-*` or `grid gap-*`.

### 5.5 Responsive Breakpoints
- **`< 640px` (Mobile):** Single-column content, header mobile menu -> `Sheet` drawer, collapsible search bar below header, stacked card lists instead of wide tables, >= 44px touch targets.
- **`640px – 767px` (Large mobile):** Drawer navigation, 2-column KPI cards where legible, single-column analytics.
- **`768px – 1023px` (Tablet):** Collapsed `76px` sidebar rail, 2-column KPI grid, stacked or 2-column analytics panels.
- **`1024px – 1279px` (Compact desktop):** Sidebar rail (collapsible/expandable), adaptive 12-col grid.
- **`1280px+` (Desktop & Wide):** Collapsed `76px` sidebar by default (expandable to `232px`), 5-row hierarchy: Hero (`ProgrammeHero`), 4-column KPI strip (`DashboardKpiGrid` with micro-charts & footer strips), 8/4 split (`AssessmentPerformanceChart` with attached stat rail + `UpNextCard`), 7/5 split (`TopLearners` top 5 + pinned "You" + `LearnerTrends` six-segment hex bloom), and 7/5 split (`WeeklyAttendance` tile strip + `RoadmapProgress` tick-bar), content capped at `1440px`.

---

## 6. Component Library & Engineering Rules

- **UI Primitives:** shadcn/ui backed strictly by **Radix UI** primitives (`asChild` composition, `SelectGroup`, `DropdownMenuGroup`, `ToggleGroup type="single"`, `DialogTitle`/`SheetTitle` always present, `Avatar` always paired with `AvatarFallback`).
- **Icons:** Strictly **Lucide React** outline icons.
  - Sidebar nav icons: `19–20px`, `strokeWidth={1.8}`.
  - Inline UI icons: `16px`, `strokeWidth={1.8}`.
  - Never mix outline, filled, 3D, or emoji icons.
- **Charts:** **Recharts** for line/bar/area analytics; custom accessible SVG strictly for the signature **Six-Segment Learner Trends** hex bloom (solid centre-out value-bloom fills, NO gradients, with an `sr-only` text list equivalent and per-segment Radix tooltips; no visible filter or table toggle) and compact axis-free KPI micro-charts.
- **Pure metrics separation (`src/lib/metrics.ts`):**
  - Keep all calculations pure, deterministic, and unit-testable outside JSX:
    - Attendance excludes `cancelled` sessions from denominator; `late` treatment is explicitly documented and surfaced.
    - Assessment averages normalize every published assessment to `0–100%` before averaging; unpublished/upcoming/open records are excluded.
    - Six-petal formulas follow `S04_Placement_Portal_Design_System.md §11.1`, returning `null` / `"Insufficient data"` when prerequisites are unmet.
    - Top 10 leaderboard tie-break order: (1) higher normalized %, (2) higher completed eligible count, (3) higher most recent comparable score, (4) alphabetical display name fallback.
- **Conditional Dashboard Visibility:**
  - Zero published results -> hide Top 10 leaderboard & assessment score-trend chart (or display clear non-zero empty notice on dedicated analytics sections).
  - Zero attendance records -> `"Attendance records are not available yet."`, never `0%`.
  - Unreleased syllabus -> show 4-month phase frame + explanation.
  - Pending online meeting link -> `"Meeting link not yet available"`, no active Join button.

---

## 7. Interaction, Motion & Accessibility (WCAG 2.2 AA)

- **Motion durations & easing:**
  - Custom easing: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`.
  - Hover/focus colour shifts: `120–160ms ease`.
  - Button active feedback: `active:scale-[0.98]` (`120–160ms var(--ease-out)`), gated cleanly without layout shift.
  - Dropdowns/popovers: `160–200ms var(--ease-out)` starting from `scale(0.96)` + `opacity: 0` (never `scale(0)`), origin-aware via Radix `--radix-popper-transform-origin`.
  - Sidebar width expansion: `200ms var(--ease-out)`.
  - Tooltips: `TooltipProvider` with `delayDuration={250}` and `skipDelayDuration={300}` for instant subsequent hover handoff across icon rail items.
  - **No animation on keyboard shortcuts** (e.g., `⌘K` / `/` focusing search must respond instantaneously).
  - **Respect `prefers-reduced-motion: reduce`:** disable movement/transform animations while preserving subtle opacity/colour cues.
- **WCAG 2.2 AA checklist:**
  - Normal text contrast `>= 4.5:1`; large text & UI control borders `>= 3:1`.
  - Visible `2px solid #2563EB` focus-visible ring with `2px` offset on every interactive control.
  - Proper landmark structure (`<aside>`, `<header>`, `<nav aria-label="...">`, `<main>`), single `<h1>` per page, logical heading hierarchy (`h1` -> `h2` -> `h3`).
  - Accessible names (`aria-label`) on every icon-only button, search input, and dialog/sheet (`SheetTitle` / `DialogTitle`).
  - Never convey status by colour alone — every badge and indicator pairs semantic colour with clear text (and/or icon).
  - Every external link uses `target="_blank" rel="noopener noreferrer"` and signals leaving the portal (`ExternalLink` icon + screen-reader hint).
