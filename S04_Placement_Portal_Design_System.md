# S04 Placement Training Portal

## Product Design System & UI Standards

**Document type:** UI/UX design-system specification\
**Product:** Student-facing placement training portal\
**Initial audience:** Students in selected section S04\
**Programme structure:** Four months --- Month 1 aptitude; Months 2--4
programming-language training\
**Status:** Proposed design baseline; validate brand identity and
operational rules with the club before production.

------------------------------------------------------------------------

## 1. Product design intent

Create a professional, calm, data-led student portal that makes
placement training progress understandable at a glance. The product is a
training companion and information hub, not a hosted learning-management
or examination platform.

Students use it to: - Understand their four-month training journey and
current phase. - See published class schedules, including variable
evening sessions of approximately one to two hours. - Distinguish online
sessions from offline sessions and open an online meeting link when it
has been published. - Review attendance history and trends. - See
covered, current and upcoming topics. - Open external quiz and
coding-challenge websites. - Review published marks and performance
trends. - See the top ten eligible students, with rank, name and
marks. - Access the club WhatsApp community from the profile/sidebar
footer.

### Product constraints

1.  The first delivery is the **student portal**. Admin workflows are
    out of scope for the first release.
2.  The portal does not host classes or exams. It displays information
    and redirects to external meeting and assessment services.
3.  The programming languages and detailed syllabus for Months 2--4 are
    not yet confirmed. Do not invent or hardcode them.
4.  Schedule times vary. Store and display actual start and end times
    per session; do not assume a fixed timetable.
5.  Dashboard metrics must use published, traceable records. Never
    fabricate data or show a misleading zero when data is unavailable.
6.  Attendance and marks are private student records. Public leaderboard
    data is limited to the fields approved for display.
7.  The future admin portal must be able to supply the student-facing
    data without requiring a redesign.

------------------------------------------------------------------------

## 2. Reference-image analysis and design translation

The three supplied references establish a clear visual direction. They
are not to be copied pixel-for-pixel; their useful patterns should be
adapted to the S04 training context.

### Reference 1 --- Primary dashboard composition

**Observed characteristics** - White content surface against a pale
lavender/grey outer canvas. - Narrow vertical icon rail with a small
brand mark at the top. - Large page title and compact search field in
the header. - Large headline number and a long horizontal progress
indicator. - Thin horizontal dividers separating KPI and lower content
zones. - KPI metrics arranged in a horizontal strip. - Main lower area
split between a ranked learner list and a six-petal learner-trends
graphic. - Small, restrained labels and lightweight iconography.

**Adopt** - The compact left navigation rail. - White dashboard surface,
neutral borders and generous whitespace. - Strong numerical hierarchy
for key metrics. - Horizontal KPI strip. - Two-column lower dashboard:
leaderboard/list on the left, six-petal trends on the right. - Six-petal
geometry, with revised and measurable learning indicators.

**Adapt** - Replace generic platform/instructor metrics with attendance,
assessment average, topics completed and upcoming sessions. - Replace
generic goal progress with four-month programme progress and clearly
label it as *time/phase progress*, not syllabus completion. - Replace
focus time and motivation with measurable learning indicators. - Use an
S04 student context rather than generic learner-platform totals.

### Reference 2 --- Assessment analytics and progress

**Observed characteristics** - Light, restrained admin interface with a
persistent left navigation. - Compact KPI cards. - A central dual-series
line chart with period controls. - Summary values alongside the chart. -
A top-students table and a segmented progress distribution panel.

**Adopt** - Student score versus S04 batch-average comparison. - Top 10
student ranking table. - Segmented course-topic status bar. - Filters
for period and assessment category.

**Adapt** - Remove revenue, sales, subscribers and customers. - Do not
use XP unless a real points model is explicitly introduced. - Use
normalized percentages for comparisons between assessments with
different maximum marks.

### Reference 3 --- Weekly reports and performance

**Observed characteristics** - Blue-and-white analytics interface. -
Four compact KPI cards across the top. - A semicircular performance
gauge. - A weekly analytics plot with visible grid and period
controls. - A weekly activity matrix/heatmap. - A secondary summary
chart.

**Adopt** - Weekly and monthly reporting. - Assessment average gauge. -
Assessment trend chart. - Attendance heatmap and weekly summary.

**Adapt** - Replace screen-time, visits and website activity with actual
attendance sessions and published assessment records. - A heatmap cell
should represent a scheduled session or clearly defined training day. -
Do not infer student focus, time spent studying or motivation from
attendance data.

### Reference hierarchy

  -----------------------------------------------------------------------
  Reference                           Role in this product
  ----------------------------------- -----------------------------------
  Reference 1                         Primary dashboard layout, sidebar,
                                      KPI hierarchy, leaderboard and
                                      six-petal chart

  Reference 2                         Assessment comparisons, ranked
                                      table and course progress
                                      distribution

  Reference 3                         Weekly reports, performance gauge
                                      and attendance heatmap
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 3. Design principles

1.  **Clarity before decoration.** Every colour, line, icon and chart
    must have a functional reason.
2.  **Neutral-first surfaces.** White and cool neutral greys form the
    majority of the interface.
3.  **One primary accent.** Use a restrained cobalt/royal blue for
    primary actions and active navigation.
4.  **No gradients.** Do not use gradient backgrounds, gradient buttons,
    gradient progress bars or gradient text.
5.  **No harsh saturation.** Reserve semantic colours for meaningful
    states and keep large surface areas neutral.
6.  **Consistent density.** Use compact tables where comparison matters
    and generous spacing around major sections.
7.  **Honest analytics.** Every metric must have a defined formula, data
    source, date range and empty state.
8.  **Progressive disclosure.** Dashboard shows summaries; dedicated
    pages show detailed records.
9.  **Responsive by design.** Recompose layouts for mobile rather than
    shrinking desktop tables.
10. **Accessible by default.** Do not rely on colour alone; support
    keyboard focus, readable contrast and text alternatives.

------------------------------------------------------------------------

## 4. Brand and visual direction

### Working visual identity

**Positioning:** Premium, professional, academic, structured and
motivating.

**Mood:** Quiet confidence; editorial clarity; trustworthy analytics.

**Avoid:** Neon colours, glassmorphism, excessive blur, glossy
gradients, large decorative illustrations, oversized rounded cards,
random accent colours, heavy shadows and gamified visual clutter.

### Base colour tokens

  Token                    Hex         Use
  ------------------------ ----------- -------------------------------
  `color.canvas`           `#F5F6F8`   Main app background
  `color.surface`          `#FFFFFF`   Cards, panels, tables
  `color.surface-subtle`   `#F8F9FB`   Secondary panels
  `color.surface-muted`    `#EEF1F5`   Hover/quiet fills
  `color.border`           `#E3E7ED`   Standard borders and dividers
  `color.border-strong`    `#CDD4DE`   Stronger separation
  `color.text-primary`     `#171B24`   Main text
  `color.text-secondary`   `#596273`   Supporting text
  `color.text-muted`       `#788293`   Metadata, disabled labels
  `color.icon`             `#687386`   Neutral icons

### Brand accent & ink anchor (v2)

  Token               Hex         Use
  ------------------- ----------- --------------------------------------
  `color.brand-700`   `#1D4ED8`   Hover/pressed primary
  `color.brand-600`   `#2563EB`   Primary action and active state (white contrast 5.17:1)
  `color.brand-500`   `#3B6FF0`   Charts and selected data
  `color.brand-300`   `#9DB8F6`   Light-blue duotone segments (non-text)
  `color.brand-100`   `#E6EEFD`   Selected navigation, ring tracks, subtle fills
  `color.brand-050`   `#F3F7FF`   Very subtle brand-tinted surface / own-row fill
  `color.ink`         `#111318`   Selected segmented pills, hero numeral, "now" marker, chart cursor

Use `#2563EB` as the default primary action colour and `#111318` as the dark editorial anchor. Verify contrast for each foreground/background pairing before implementation.

### Semantic colours

  -----------------------------------------------------------------------
  Token             Foreground        Subtle background Meaning
  ----------------- ----------------- ----------------- -----------------
  `color.success`   `#18794E`         `#EAF5EF`         Present,
                                                        completed,
                                                        published
                                                        successfully

  `color.warning`   `#946200`         `#FFF5DF`         Late, pending,
                                                        deadline
                                                        approaching

  `color.danger`    `#B42332`         `#FCEDEF`         Absent,
                                                        cancelled, failed

  `color.info`      `#2457A6`         `#EDF3FC`         Information,
                                                        online session

  `color.purple`    `#6941A5`         `#F2EDFA`         Coding challenge
                                                        or secondary
                                                        category
  -----------------------------------------------------------------------

Semantic colours are used for labels, icons, small indicators and chart
series---not as large card backgrounds.

### Data visualization palette

Use a restrained, colour-blind-conscious categorical set. Keep the same
series colour consistent across pages.

  Series             Hex         Use
  ------------------ ----------- --------------------------
  Student score      `#2563EB`   Primary student line/bar
  S04 average        `#E8930C`   Warm amber batch comparison (lines/swatches only)
  Aptitude           `#526B9B`   Aptitude phase
  Programming        `#6B5AA6`   Programming phase
  Attendance         `#23835D`   Attendance series
  Reference/target   `#929BA8`   Benchmark or target
  Medal gold/silver/bronze `#F2B544` / `#C3CAD4` / `#DE9B6C` Top 3 rank shields
  Bloom strong/steady/focus/base `#9FDCB2` / `#F6D58C` / `#F4B2A4` / `#EEF1F6` Learner Trends centre-out solid fills

Use neutral grid lines (`#E8EBF0`). Avoid decorative chart backgrounds
and unnecessary gradients. Do not encode more categories by adding
arbitrary colours; use labels, shapes or small multiples when needed.

------------------------------------------------------------------------

## 5. Typography

### Typeface

Preferred: **Inter**. Use a locally hosted/licensed font package or a
reliable system fallback. Avoid loading multiple decorative font
families.

Fallback stack:

``` css
font-family: Inter, ui-sans-serif, system-ui, -apple-system,
  BlinkMacSystemFont, "Segoe UI", sans-serif;
```

### Type scale

  --------------------------------------------------------------------------
  Token                Size / line       Weight            Use
                       height                              
  -------------------- ----------------- ----------------- -----------------
  `type.display`       32 / 40 px        650--700          Main dashboard
                                                           headline metric

  `type.h1`            28 / 36 px        650               Page title

  `type.h2`            20 / 28 px        600               Major section
                                                           heading

  `type.h3`            16 / 24 px        600               Card title

  `type.body`          14 / 22 px        400               Main body and
                                                           table content

  `type.body-medium`   14 / 20 px        500               Emphasized body

  `type.small`         12 / 18 px        400               Metadata and
                                                           helper text

  `type.label`         12 / 16 px        600               Form labels and
                                                           table headers

  `type.kpi`           30--36 / 40 px    650--700          KPI values
  --------------------------------------------------------------------------

Use tabular numerals for marks, percentages, ranks, dates and counts. Do
not use tiny text for essential status information.

------------------------------------------------------------------------

## 6. Spacing, grid and layout

Use a consistent 4px-based spacing scale, with common layout decisions
aligned to an 8px rhythm.

  Token          Value
  ------------ -------
  `space-1`        4px
  `space-2`        8px
  `space-3`       12px
  `space-4`       16px
  `space-5`       20px
  `space-6`       24px
  `space-8`       32px
  `space-10`      40px
  `space-12`      48px
  `space-16`      64px

### Desktop layout

-   App canvas: `#F5F6F8`.
-   Sidebar: 72--80px collapsed; approximately 232px expanded.
-   Main content: flexible width with a maximum comfortable content
    width around 1440px.
-   Main page padding: 28--32px on wide screens; 20--24px on standard
    desktop.
-   Header height: 64--72px.
-   Dashboard section gap: 24px.
-   Card internal padding: 20--24px.
-   Use a 12-column grid for page composition.
-   Keep dashboard cards aligned to a consistent baseline.

### Dashboard grid recommendation

-   Header: full width.
-   Programme progress: full width.
-   KPI strip: four equal columns where space allows.
-   Main analytics row: leaderboard 7 columns, learner trends 5 columns.
-   Assessment trend: 7 columns; roadmap progress or summary 5 columns.
-   Weekly attendance/report: full width or split into balanced panels.

Do not force this exact grid at narrower widths. Collapse into two
columns and then one column based on available width.

### Breakpoints

  Breakpoint      Layout behaviour
  --------------- ---------------------------------------------------------
  `< 640px`       Mobile; one-column content, drawer navigation
  `640–767px`     Large mobile; compact two-column KPI cards
  `768–1023px`    Tablet; collapsed sidebar, mostly two-column cards
  `1024–1279px`   Compact desktop; sidebar rail and adaptive grid
  `1280–1439px`   Standard desktop dashboard
  `1440px+`       Wide desktop; cap content width and preserve whitespace

------------------------------------------------------------------------

## 7. Shape, borders and elevation

### Radius

  Token             Value Use
  --------------- ------- ------------------------
  `radius-sm`         6px Badges, small controls
  `radius-md`         8px Inputs, buttons
  `radius-lg`        12px KPI and content cards
  `radius-xl`        14px Large analytics panels
  `radius-pill`     999px Pills and avatars

Keep cards mostly rectangular with modest rounding. Do not use large
pill-shaped cards.

### Borders

-   Standard card border: `1px solid #E3E7ED`.
-   Table row divider: `1px solid #EDF0F3`.
-   Strong divider: `1px solid #CDD4DE`.
-   Avoid multiple nested borders around the same content.

### Shadows

Use borders as the primary separation method. Reserve shadows for
floating layers only: - Dropdown/popover:
`0 8px 24px rgba(20, 30, 50, 0.10)`. - Modal:
`0 16px 48px rgba(20, 30, 50, 0.16)`. - Regular cards: no shadow or a
barely perceptible shadow.

------------------------------------------------------------------------

## 8. Iconography and imagery

-   Use one consistent outline icon family, preferably Lucide.
-   Standard sidebar icon: 18--20px.
-   Inline icon: 16px.
-   Icon-only button: minimum 40px target on desktop; larger touch
    target on mobile.
-   Use filled icons only for selected/active states where the icon
    family supports them.
-   Avoid mixing outline, filled, 3D and emoji icon styles.
-   Student avatars should be small and consistent; initials are an
    acceptable fallback.
-   Do not use decorative stock illustrations in analytics panels.

------------------------------------------------------------------------

## 9. Navigation system

### Student sidebar

1.  Dashboard
2.  My Roadmap
3.  Schedule
4.  Attendance
5.  Assessments
6.  Performance
7.  Weekly Reports

### Sidebar footer

The bottom area contains: - Student avatar/profile card. - Student name
and section. - Student mobile number in the profile details. - WhatsApp
Community action.

**WhatsApp is not a sidebar navigation item.** It is a persistent footer
action beside/below the profile card, opening the configured group
invitation externally.

### Navigation states

-   Default: neutral icon and label.
-   Hover: subtle neutral fill.
-   Active: pale blue background, brand-coloured icon and medium-weight
    label.
-   Focus: visible keyboard focus ring.
-   Collapsed: icon rail with accessible tooltip/label.
-   Mobile: drawer with full labels and clear close control.

------------------------------------------------------------------------

## 10. Component specifications

### 10.1 Buttons

  -----------------------------------------------------------------------
  Variant                 Appearance              Use
  ----------------------- ----------------------- -----------------------
  Primary                 Solid brand blue, white Main action, Join
                          text                    session, Attempt quiz

  Secondary               White, neutral border   View details, filters

  Tertiary                Transparent, text/icon  Low-priority actions

  Destructive             Restrained red          Only destructive
                          treatment               actions

  Disabled                Muted fill/text, no     Unavailable action
                          hover                   
  -----------------------------------------------------------------------

Button height: 40px standard; 44--48px for prominent/mobile actions. Use
8px radius. Do not use gradients.

### 10.2 Inputs and filters

-   Height: 40--44px.
-   Border: `#CDD4DE`.
-   Focus: 2px visible brand focus ring with adequate offset.
-   Placeholder: secondary text, never the only label.
-   Search fields should have a visible label or accessible name.
-   Date filters should show the selected period explicitly.
-   Filters should preserve selected state when navigating within a
    report.

### 10.3 KPI cards

Structure (Reference 3 anatomy): 1. Clear metric label + info tooltip. 2. Large `36px` tabular numeric value (`type.kpi`). 3. Context line + optional comparative delta chip. 4. Axis-free micro-chart (`SparkBars`, `Sparkline`, `MiniDonut`, or rank bar trio) pinned to the right. 5. Subtle `#F8F9FB` footer strip (`44px`) linking via `See details ->`.

Student dashboard KPI strip: - Attendance rate. - Published assessment average. - Topics completed. - Section rank (replaces upcoming sessions count, which moves into Up next).

Do not show "active instructors", "revenue", "subscribers" or other
reference-template metrics that are not relevant to the student portal.

### 10.4 Status badges

Use compact text badges with a subtle semantic background: - Present /
Completed / Published --- green. - Late / Pending --- amber. - Absent /
Cancelled / Closed --- red. - Online / Information --- blue. - Coding
challenge --- purple. - Offline --- neutral.

Always include text. Colour alone must not convey status.

### 10.5 Data tables

-   Header height: 40--44px.
-   Row height: 52--60px depending on content.
-   Left-align names and descriptive text.
-   Right-align numeric marks and percentages.
-   Use tabular numerals.
-   Keep row separators subtle.
-   On mobile, convert rows to compact stacked list cards or allow
    controlled horizontal scrolling with clear cues.
-   Support empty, loading, error and populated states.

### 10.6 Cards and panels

-   White surface.
-   1px neutral border.
-   12--14px radius.
-   20--24px padding.
-   Consistent heading and action alignment.
-   Avoid nesting cards inside cards unless the hierarchy genuinely
    requires it.

### 10.7 Tooltips

Use for: - Explaining metric definitions. - Showing chart values and
dates. - Clarifying abbreviated labels. - Explaining why a metric is
unavailable.

Do not hide essential instructions exclusively inside hover tooltips.

------------------------------------------------------------------------

## 11. Chart and analytics standards

### General chart rules

-   Use a clear chart title and date range.
-   Label axes and units.
-   Use a restrained palette and consistent series colours.
-   Keep grid lines light.
-   Avoid 3D charts, decorative gradients and unnecessary animation.
-   Show tooltips with exact values and context.
-   Provide a text/table alternative for important chart information.
-   Do not compare incompatible values on one axis without clear
    explanation.
-   Do not show a chart until sufficient data exists.

### 11.1 Six-petal Learner Trends

Retain the six-petal flower geometry from Reference 1. This is a
signature visualization, not a radar chart.

Recommended indicators: 1. Attendance Rate. 2. Assessment Engagement. 3.
Learning Consistency. 4. Knowledge Retention. 5. Roadmap Completion. 6.
Performance Growth.

Each petal should show: - Short metric label. - Value or "---" when
insufficient data. - Hover/tap detail with definition and calculation
period. - Accessible equivalent in a text list or table.

**Do not use "Focus Time" or "Motivation" as measured metrics.** The
portal does not track study time or psychological motivation. Do not
imply that attendance alone measures either.

Metric definitions: - Attendance rate = attended sessions / conducted
sessions × 100. Define how late attendance is treated; exclude cancelled
and unscheduled sessions. - Assessment engagement = completed eligible
assessments / assessments due to the student × 100. Exclude future and
optional assessments. - Learning consistency = a documented weekly
participation measure. Define the qualifying activity threshold before
implementation. - Knowledge retention = performance on repeated
assessments mapped to previously covered topics. If there are no
comparable repeated topic assessments, show "Insufficient data". -
Roadmap completion = completed published topics / published topics
currently in scope × 100. Unreleased topics are excluded. - Performance
growth = change in average score across comparable assessment sets,
expressed in percentage points. Do not disguise a percentage-point
change as a 0--100 score.

The six-segment rounded hexagon bloom uses solid value-driven fills blooming outward from the central hub (strong `#9FDCB2`, steady `#F6D58C`, needs focus `#F4B2A4`, base `#EEF1F6`) with zero gradients. Do not render a filter control or visible table toggle; provide per-segment hover/focus tooltips and an `sr-only` structured summary list for full WCAG 2.2 AA accessibility. Avoid relying on colour alone; every segment displays its numeric value and label upright.

### 11.2 Assessment performance line chart

Series: - Student score: royal blue (`#2563EB`). - S04 batch average: warm amber (`#E8930C`).

Requirements: - Normalize marks to percentages before comparison. - Show
assessment name/date. - Allow filters for aptitude, programming, quiz,
coding challenge and date range. - Only include published results. -
Display a clear empty state before the first result is published. - Do
not compare different cohorts or assessment populations without
explaining the comparison group.

### 11.3 Performance gauge

Use a restrained semicircular gauge only if it adds value beyond a large
percentage. Label the metric precisely, e.g. "Average across published
assessments". Do not use a generic "performance score" unless its
formula is approved and documented.

### 11.4 Course progress distribution

Use four statuses: - Completed. - In progress. - Upcoming. - Not
started.

Calculate from published roadmap topics, not elapsed programme time.
Show counts and percentages. Keep the legend visible.

### 11.5 Attendance heatmap

Statuses: - Present. - Absent. - Late. - No session. - Future scheduled
session. - Attendance not yet recorded.

Use a legend and date labels. Distinguish "no session" from "attendance
not recorded". If multiple sessions occur in one day, represent sessions
separately or clearly aggregate them.

------------------------------------------------------------------------

## 12. Page-level design specifications

### 12.1 Dashboard

Recommended 5-row hierarchy (8 compact blocks):
1. **Hero (`ProgrammeHero`)**: Greeting + large `Week N` numeral beside a thick segmented 4-month progress bar with an ink "now" marker.
2. **KPI strip (`DashboardKpiGrid`)**: Attendance, Assessment average, Topics completed, Section rank — each with micro-chart and `See details ->` footer strip.
3. **Assessment performance (8 cols) + Up next (4 cols)**: Smooth monotone chart with attached summary rail alongside one merged timeline card (max 3 upcoming sessions/assessments).
4. **Top learners (7 cols, conditional) + Learner trends (5 cols)**: Reference 1 list rows (top 5 + pinned "You" row, rank medals 1st/2nd/3rd, latest assessed date, progress ring + %, overflow menu) beside the six-segment hex bloom (no filter, no visible table).
5. **This week attendance (7 cols) + Course progress (5 cols)**: Compact 7-day Reference 3 tile strip beside Reference 2 tick-bar distribution (one tick per real topic).

The dashboard should prioritize the next useful student action. Do not
overcrowd the first viewport.

**Conditional visibility** - Before any published assessment result:
hide the Top 10 section and score-trend chart. - Before attendance data
exists: show "Attendance records are not available yet", not 0%. -
Before syllabus topics are published: show the four-month phase
structure and explain that detailed topics will appear when released. -
Before a session link is published: show the schedule and "Meeting link
not yet available"; do not show an active join action.

### 12.2 My Roadmap

-   Four-month timeline.
-   Month 1 labelled Aptitude.
-   Months 2--4 labelled Programming Phase 1/2/3 until the language and
    syllabus are confirmed.
-   Expandable modules and topic lists.
-   Topic statuses: Upcoming, In progress, Completed.
-   Planned date and completed date.
-   Linked session, quiz, coding challenge and resources where
    available.
-   Clearly distinguish elapsed programme time from completed syllabus
    percentage.

### 12.3 Schedule

Provide: - Agenda/list view as the default. - Week and month calendar
views. - Filters for all, online and offline. - Actual session date,
start/end time and duration. - Topic, trainer, delivery mode and
status. - Offline venue details. - Online meeting URL only when
published.

Session states: - Scheduled. - Online link pending. - Online link
available. - Offline venue published. - Rescheduled. - Cancelled. -
Completed.

External links should open safely in a new tab/window with clear
indication that the student is leaving the portal.

### 12.4 Attendance

-   Summary KPIs.
-   Monthly calendar/heatmap.
-   Weekly attendance trend.
-   Daily session history.
-   Present, absent, late, no session and unrecorded states.
-   Explain the attendance formula and treatment of late records.
-   Exclude cancelled sessions from the denominator.

### 12.5 Assessments

Separate the sequence into: 1. Quizzes. 2. Programming/coding
challenges.

Assessment card fields: - Title and category. - Related topic/module. -
Available date and deadline. - Duration, if supplied. - External
platform name. - Status. - External attempt URL. - Result publication
status.

Statuses: - Upcoming. - Open. - Submitted/attempted (only if confirmed
by an external integration or authorized record). - Closed. - Result
published.

A link click alone must not be interpreted as proof of an attempt or
completion.

### 12.6 Performance

-   Overall average across eligible published assessments.
-   Aptitude and programming breakdowns.
-   Quiz and coding challenge breakdowns.
-   Assessment history table.
-   Student score versus S04 average.
-   Highest score and improvement over comparable assessments.
-   Current rank and leaderboard filters.

Do not show programming average as zero before programming assessments
exist. Show "Not available yet".

### 12.7 Weekly Reports

-   Period selector.
-   KPI cards: sessions attended, assessments completed, average score,
    topics completed.
-   Assessment performance chart.
-   Attendance heatmap.
-   Weekly comparison with previous eligible week.
-   Monthly summary.
-   Clear date range and definitions for every comparison.

------------------------------------------------------------------------

## 13. Leaderboard rules

The leaderboard displays the top ten eligible students with: - Rank. -
Student display name. - Marks or normalized percentage, with the
selected assessment context clearly identified.

Recommended views: - Individual assessment. - Monthly. - Overall
programme.

For an overall score across assessments with different maximum marks,
normalize each result to a percentage before aggregation. The club must
approve whether each assessment is equally weighted or weighted by
category/importance.

Tie-break rules must be explicit and deterministic. A possible order
is: 1. Higher overall normalized score. 2. Higher number of eligible
assessments completed. 3. Higher score on the most recent comparable
assessment.

Only display the fields approved for public leaderboard visibility. Do
not expose phone numbers, registration identifiers, individual answer
sheets or full private result histories.

If no published results exist, hide the leaderboard on the dashboard.

------------------------------------------------------------------------

## 14. Schedule and external-link interaction rules

### Online class

-   Show online badge.
-   Show published start/end time.
-   If URL exists and session is joinable, show "Join session".
-   If URL is missing, show "Meeting link not yet available".
-   Do not invent a meeting URL.

### Offline class

-   Show offline badge.
-   Show venue and location details.
-   Do not show a join button.

### External assessment

-   Clearly identify the external platform.
-   Show deadline and attempt instructions.
-   Open the URL in a safe new tab/window.
-   Return to the portal without losing the student's current page.
-   Do not assume that opening the link means the assessment was
    attempted.

------------------------------------------------------------------------

## 15. WhatsApp and profile footer

The WhatsApp Community action belongs at the bottom of the sidebar,
associated with the student profile area. It is not a navigation
destination.

Footer contents: - Student avatar or initials. - Student name. -
Section/batch label. - Profile disclosure control. - Mobile number in
profile details. - "Join WhatsApp Community" action.

The WhatsApp invitation URL and club contact number should be
configurable. Do not expose the student's personal mobile number to
other students. Clarify whether the displayed phone number is the
student's registered number or the club contact number before
implementation.

------------------------------------------------------------------------

## 16. Responsive behaviour

### Desktop (1280px+)

-   Collapsed icon rail by default.
-   Optional expanded sidebar.
-   Four-column KPI strip.
-   Two-column analytics layout.
-   Full tables and charts.

### Tablet (768--1279px)

-   Compact sidebar or drawer.
-   Two-column KPI grid.
-   Stack analytics panels where needed.
-   Keep chart labels legible.

### Mobile (\<768px)

-   Drawer navigation.
-   Compact top bar.
-   Two-column KPI cards where readable; one column if labels become
    cramped.
-   Single-column dashboard sections.
-   Convert leaderboard rows into compact ranked cards.
-   Use an agenda list for schedules.
-   Use a scrollable or simplified attendance calendar.
-   Keep chart tooltips accessible by tap.
-   Minimum comfortable touch targets; avoid tiny icon-only controls.

------------------------------------------------------------------------

## 17. Interaction, motion and feedback

Use subtle, purposeful motion only: - 120--180ms for hover/focus
transitions. - 160--220ms for dropdowns and popovers. - 180--240ms for
sidebar expansion. - No animated gradient effects. - No continuously
moving chart elements. - Respect `prefers-reduced-motion`. - Avoid
animation that delays access to data.

Every interactive control needs: - Default state. - Hover state. - Focus
state. - Active/pressed state. - Disabled state. - Loading state where
relevant. - Error feedback where relevant.

Use clear confirmation messages for important changes and concise inline
errors for invalid states.

------------------------------------------------------------------------

## 18. Accessibility and quality standards

Target **WCAG 2.2 AA**.

Minimum design checks: - Normal text contrast at least 4.5:1. - Large
text contrast at least 3:1. - Important UI boundaries and graphical
objects should have sufficient contrast. - Keyboard-operable navigation
and controls. - Visible focus indicators. - Proper heading hierarchy. -
Labels for form controls. - Accessible names for icon-only buttons. -
Status not communicated by colour alone. - Text/table alternatives for
charts. - Reduced-motion support. - Responsive zoom and reflow. -
Meaningful empty states and error messages.

Run contrast checks on actual foreground/background combinations; do not
assume a palette token is accessible in every pairing.

------------------------------------------------------------------------

## 19. Content and microcopy standards

Tone: professional, supportive, concise and factual.

Prefer: - "Your attendance" - "Upcoming session" - "Meeting link not yet
available" - "Results published" - "No assessment results yet" - "Topic
completed" - "Your score improved by 6 percentage points"

Avoid: - "You are failing" - "You are lazy" - "Motivation score" -
"Focus time" when not measured - "Completed" when only a link was
opened - Unexplained abbreviations or internal administrative terms

Dates should use one consistent format across the product,
e.g. `01 Dec 2026`. Times should use the user's local time zone and a
consistent 12-hour or 24-hour format selected for the product.

------------------------------------------------------------------------

## 20. Data integrity and empty states

Every metric must have: - A documented formula. - A source record. - An
eligibility rule. - A date range. - A refresh/update rule. - An empty or
insufficient-data state.

Examples: - No assessment results: "Your results will appear here after
they are published." - No attendance data: "Attendance records are not
available yet." - No roadmap syllabus: "Detailed topics will appear when
the training plan is released." - No online link: "Meeting link not yet
available." - No leaderboard eligibility: hide it or explain that
rankings appear after results are published.

Do not treat missing data as zero, absence, failure or
non-participation.

------------------------------------------------------------------------

## 21. Design tokens implementation example

The following CSS is a starting point for implementation. Treat it as
the single source of truth and map component styles to tokens rather
than scattering literal values through the codebase.

``` css
:root {
  color-scheme: light;

  --color-canvas: #F5F6F8;
  --color-surface: #FFFFFF;
  --color-surface-subtle: #F8F9FB;
  --color-surface-muted: #EEF1F5;

  --color-border: #E3E7ED;
  --color-border-strong: #CDD4DE;

  --color-text-primary: #171B24;
  --color-text-secondary: #596273;
  --color-text-muted: #788293;

  --color-brand-700: #244DB8;
  --color-brand-600: #315FCB;
  --color-brand-500: #4774D8;
  --color-brand-100: #EAF0FC;
  --color-brand-050: #F4F7FE;

  --color-success: #18794E;
  --color-success-bg: #EAF5EF;
  --color-warning: #946200;
  --color-warning-bg: #FFF5DF;
  --color-danger: #B42332;
  --color-danger-bg: #FCEDEF;
  --color-info: #2457A6;
  --color-info-bg: #EDF3FC;

  --font-sans: Inter, ui-sans-serif, system-ui, sans-serif;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-16: 64px;

  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 14px;
  --radius-pill: 999px;

  --shadow-popover: 0 8px 24px rgba(20, 30, 50, 0.10);
  --shadow-modal: 0 16px 48px rgba(20, 30, 50, 0.16);

  --sidebar-collapsed: 76px;
  --sidebar-expanded: 232px;
  --header-height: 68px;
}

body {
  margin: 0;
  background: var(--color-canvas);
  color: var(--color-text-primary);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.5;
}

.card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
}

:focus-visible {
  outline: 2px solid var(--color-brand-600);
  outline-offset: 2px;
}
```

------------------------------------------------------------------------

## 22. Delivery checklist

### Foundations

-   [ ] Confirm product name and logo.
-   [ ] Confirm final brand blue.
-   [ ] Add colour, typography, spacing and radius tokens.
-   [ ] Create icon and status conventions.
-   [ ] Verify contrast.

### Navigation and shell

-   [ ] Collapsed/expanded sidebar.
-   [ ] Active, hover and keyboard-focus states.
-   [ ] Header and notification dropdown.
-   [ ] Student profile footer.
-   [ ] WhatsApp footer action.

### Dashboard

-   [ ] Programme progress.
-   [ ] Four KPI cards.
-   [ ] Next session.
-   [ ] Upcoming assessments.
-   [ ] Conditional Top 10 leaderboard.
-   [ ] Six-petal learner trends.
-   [ ] Assessment score comparison.
-   [ ] Roadmap progress.
-   [ ] Attendance summary.

### Student pages

-   [ ] Roadmap.
-   [ ] Schedule.
-   [ ] Attendance.
-   [ ] Assessments.
-   [ ] Performance.
-   [ ] Weekly Reports.

### Data and behaviour

-   [ ] Published-only result calculations.
-   [ ] Attendance denominator rules.
-   [ ] External-link safety.
-   [ ] No fake data in production.
-   [ ] Empty/loading/error states.
-   [ ] Responsive layouts.
-   [ ] Accessibility testing.

------------------------------------------------------------------------

## 23. External design references

These are the public design-system references used to inform the
recommendations. The proposed S04 tokens and layouts are original
product decisions, not copied wholesale from these systems.

1.  **Atlassian Design System --- Foundations**\
    https://atlassian.design/resources/\
    Useful for design tokens, typography, spacing, borders, radius,
    elevation and accessibility foundations.

2.  **Atlassian --- Design tokens**\
    https://atlassian.design/foundations/design-tokens\
    Useful for treating design decisions as named, reusable tokens
    rather than hardcoded one-off values.

3.  **Atlassian --- Typography**\
    https://atlassian.design/foundations/typography\
    Useful for readable text hierarchy, rem-based sizing and consistent
    type styles.

4.  **Atlassian --- Spacing**\
    https://atlassian.design/foundations/spacing/\
    Useful for spacing scales, grouping, proximity and visual rhythm.

5.  **IBM Carbon Design System --- Overview**\
    https://www.carbondesignsystem.com/getting-started/designing/overview\
    Useful for reusable components, patterns and data-visualization
    principles.

6.  **IBM Carbon --- Data visualization color palettes**\
    https://www.carbondesignsystem.com/building-blocks/data-visualization/color-palettes\
    Useful for deliberate categorical chart palettes and distinguishing
    data series.

7.  **IBM Design Language --- Data visualization basics**\
    https://www.ibm.com/design/language/data-visualization/design/basics/\
    Useful for chart clarity, restraint and purposeful use of colour.

8.  **W3C --- Web Content Accessibility Guidelines (WCAG) 2.2**\
    https://www.w3.org/TR/WCAG22/\
    Accessibility reference for contrast, keyboard operation, focus,
    reflow and interaction requirements.

------------------------------------------------------------------------

## 24. Decisions to confirm before production

The design system can be used to begin wireframes and frontend
foundations. The following operational details still need confirmation:

1.  Final product/club name, logo and brand assets.
2.  Programme start and end dates.
3.  Detailed aptitude syllabus and eventual programming languages.
4.  Whether late attendance counts as present, partial or a separate
    category.
5.  Whether assessment results arrive manually, through CSV or through
    an external API.
6.  Whether overall leaderboard scores weight all assessments equally.
7.  Whether the mobile number shown in the footer is the student's
    registered number or the club's contact number.
8.  Official WhatsApp community invitation URL.
9.  Which external meeting and assessment services will be used.

**Design-system decision:** Use the neutral-first light interface,
restrained cobalt accent, no gradients, modest borders, clear typography
and data-led layouts as the default visual standard for every
student-facing page.
