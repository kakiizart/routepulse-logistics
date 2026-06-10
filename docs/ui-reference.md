# UI Reference — RoutePulse Logistics

Source of truth for the static UI build (web dispatcher app + mobile driver app).

- **Screenshots:** `docs/screenshots/stitch/` (10 locked screens, listed below)
- **Design system:** `docs/design-system/kinetic-precision.md` ("Kinetic Precision")
- **Canonical demo data:** `@routepulse/shared` (`packages/shared/src/`) — see `docs/sample-data.md`

The Stitch screens are **visual** references: layout, hierarchy, components, and styling are
locked. The mock **data** inside them is not — Stitch invented route IDs, truck numbers,
dates, and personas that conflict with each other and with the seed data. The rebuilt
screens must follow the visuals but bind to `@routepulse/shared` sample data and fix every
glitch catalogued here (per-screen "Stitch glitches" sections + the cross-screen table at
the end).

---

## 1. Design system summary — "Kinetic Precision"

Full token sheet lives in the design-system file's YAML frontmatter. Working summary:

### Brand voice

Corporate Modernism + Functional Minimalism for high-velocity logistics. High-density
layouts, "controlled movement": calm, engineered, trustworthy. No gradients, no heavy
shadows, no pill-shaped controls.

### Color

| Role | Usage |
| --- | --- |
| Deep Navy (`primary-container` `#131b2e` family) | Sidebar, primary headers, primary buttons |
| Slate (`secondary` `#505f76`, `outline` `#76777d`) | Icons, borders, metadata |
| Background `#fcf8fa` / Slate-50 `#F8FAFC` | App background (very light tint to reduce eye strain) |
| Pure White `#ffffff` | Cards and tables (maximum "pop" against the tinted background) |
| Emerald | Semantic: Optimized / Delivered / On Time |
| Amber | Semantic: At Risk / Delayed / Minor Delay |
| Rose/Red (`error` `#ba1a1a`) | Semantic: Critical / Failed / High Risk |

The frontmatter palette does not define the emerald/amber/rose hexes — the prose mandates
them semantically. Use the Tailwind `emerald` / `amber` / `rose` families (e.g.
`emerald-600` text on `emerald-50`/10%-opacity tint backgrounds for badges), consistent
with what the screenshots show.

### Typography

**Inter everywhere** (including numerals — enable tabular figures `tnum` for all KPI
numbers, table cells, and timestamps). Scale (from frontmatter): `display-lg` 36/44 700,
`headline-md` 24/32 600, `headline-sm` 20/28 600, `body-lg` 16/24, `body-md` 14/20 (default
body), `body-sm` 13/18 (dense tables), `label-md` 12/16 600 with 0.05em tracking
(uppercase section/KPI labels), `data-mono` 14/20 500 (tracking numbers, timestamps).

### Layout

- Fixed sidebar (260px, Deep Navy) + fluid 12-column content grid, 16px gutters.
- 8px base rhythm; 4px increments for tight internal spacing; 24px container margin;
  20px card padding; 8px between related items, 24px between unrelated sections.
- Breakpoints: ≥1440px full sidebar + split views; 768–1024px icon-only rail; mobile is a
  single-column stack with a bottom tab bar.

### Elevation, shape, components

- Tonal layering, not shadows. Cards: white, 1px Slate-200 border, ambient shadow
  `0 1px 3px rgba(15,23,42,0.08)`. Modals/dropdowns: `0 10px 15px -3px rgba(15,23,42,0.12)`.
  Hover = background → Slate-50, never deeper shadow.
- Radii: 4px standard (inputs, small buttons, badges), 8px primary cards, 2px checkboxes.
- Buttons: primary = Deep Navy/white; success = Emerald; secondary = ghost with Slate border.
- KPI cards: top-aligned uppercase `label-md`, display-size number, sparkline or %-change
  indicator bottom-right.
- Tables: no zebra stripes; 1px Slate-100 row borders; `body-sm` density; `data-mono` for
  IDs/timestamps.
- Status badges: 4px radius, ~10%-opacity semantic tint + high-contrast text.
- Stepper (shipment tracking): vertical, 2px solid lines; completed = Emerald, upcoming = Slate-300.
- Inputs: 1px Slate-300 border, 4px radius, focus = 2px Emerald ring, 0 offset.

---

## 2. Web — Dispatcher app (Next.js)

All web screens (02–06) share an **app shell**:

- **Sidebar** (Deep Navy, fixed left): RoutePulse truck logo + wordmark with "Logistics
  Intelligence" subtitle; nav items with icons — Overview, Shipments, Route Optimization,
  Live Tracking, Drivers, KPI Analytics; Settings pinned at the bottom. Active item gets a
  lighter navy (or light-blue tint) rounded block.
- **Top bar** (white/near-white, 1px bottom border): global search input ("Search routes,
  drivers, or active orders…"), notification bell (red unread dot), date or history control,
  and the signed-in dispatcher chip/avatar on the far right.

> Stitch rendered a different dispatcher persona on every screen ("Dispatcher Admin",
> "Alex Rivera / MAIN DISPATCHER", "ERIE ADMIN", "Alex M. / Lead Dispatcher"). Rebuild with
> **one** demo persona: **Alex Rivera — Lead Dispatcher**.

---

### Screen 01 — Login & role selection (`01-login-role-selection.png`)

**Purpose.** Entry point; sign in with credentials or jump straight into one of two demo
roles (dispatcher web vs. driver mobile experience).

**Layout.** Centered two-column arrangement on the Slate-50 page background, no sidebar.
Left: sign-in card. Right: two stacked role cards + a trust/feature row beneath.

**Main sections & components.**
- **Sign-in card** (white, 8px radius, ambient shadow): navy rounded square with white
  truck icon + "RoutePulse" `headline-md`; tagline "Last-mile logistics intelligence for
  dispatchers and drivers." in slate-blue `body-md`; uppercase `label-md` field labels
  ("EMAIL ADDRESS", "PASSWORD"); text input with placeholder `dispatcher@company.com`;
  password input (dots); "Forgot password?" right-aligned on the password label row;
  "Remember me for 30 days" checkbox; full-width Deep Navy primary button
  "SIGN IN TO ROUTEPULSE →" (uppercase, letter-spaced).
- **Role card: Dispatcher / Admin** — light-blue icon tile (shield/admin icon), title,
  description "Manage shipments, optimize routes, monitor drivers, and view high-level
  KPIs.", ghost button "CONTINUE AS DISPATCHER DEMO".
- **Role card: Driver Experience** — grey icon tile (vehicle icon), description "View
  assigned routes, navigate stops, update delivery status, and submit POD.", ghost button
  "CONTINUE AS DRIVER DEMO".
- **Trust row**: three small icon+label pairs — "Secure access", "Real-time visibility",
  "Optimization intelligence".

**Mock data shown.** Placeholder email, masked password.

**Visual style notes.** Generous whitespace (the one low-density screen); ghost buttons use
the uppercase `label-md` treatment; description text in slate.

**Components to build.** `AuthCard`, `TextField` (with uppercase label + inline link slot),
`Checkbox`, `PrimaryButton`, `GhostButton`, `RoleCard` (icon tile + title + body + CTA),
`FeatureBadgeRow`.

**Stitch glitches to fix.** None textual. Note the two demo CTAs must actually route:
dispatcher → web dashboard, driver → driver app (or a "open on mobile" explainer).

---

### Screen 02 — Dispatcher dashboard / Overview (`02-dispatcher-dashboard.png`)

**Purpose.** Landing screen after login: at-a-glance fleet KPIs, live map, per-route fleet
status, risk alerts, and an activity feed.

**Layout.** App shell + content in three bands: (1) 6-card KPI row; (2) split row — Live
Fleet Map (~2/3) + Risk Monitor rail (~1/3); (3) split row — Fleet Status Overview table
(~2/3) + Event Stream (~1/3).

**Main sections & components.**
- **KPI row** (6 white cards): ACTIVE ROUTES `14` (+12% ↑, black sparkline); DELIVERIES
  `312` (+8%, "vs yesterday (289)"); ON-TIME RATE `94.2%` (emerald underline bar); MILES
  SAVED `84.5 mi` ("+15.2mi vs avg"); FUEL SAVED `$142` (emerald sparkline); LATE RISK `7`
  ("-2% vs peak") — this last card is **amber-tinted** (warning state) with amber label and
  warning icon, unlike its white siblings.
- **Live Fleet Map** card: header with map icon + "Live Fleet Map" + "Erie Distribution Hub"
  subtitle; right-aligned segmented control `Street | Satellite | Hybrid` + zoom in/out
  buttons. Map shows a stylized Erie grid ("PRESQUE ISLE BAY" label), colored polylines per
  route (teal/emerald = on schedule, amber = minor delay, purple/blue routes), numbered
  circular stop markers, truck markers with dark labels ("TRUCK 04", "TRUCK 12"), a black
  depot marker labeled "Erie Distribution Center", and a floating "ROUTE STATUS" legend
  (dots: emerald On Schedule, amber Minor Delay, red Critical Issue).
- **Risk Monitor** rail card: header (amber triangle icon, "Risk Monitor", amber pill
  "3 Alerts") and a stack of alert cards with colored left borders:
  1. red — "Precision Tech #120", HIGH RISK badge, "Traffic Delay on I-90 (Eastbound)",
     ETA `11:45 AM (+22m)`, DRIVER `S. Chen`, primary button "Reassign Stop" + chat icon button.
  2. amber — "Lakeview Medical", MEDIUM RISK, "Tight Time Window (Closing 1pm)", ghost
     buttons "Contact Driver" / "Notify Customer".
  3. slate/blue — "Harbor Logistics", LOW RISK, "Minor Weather (Rain)".
- **Fleet Status Overview** table card: header + "Filter" and "Export" ghost buttons.
  Columns: ROUTE ID, DRIVER, TRUCK, PROGRESS (STOPS), EFFICIENCY, STATUS. Rows: RP-902
  Sarah Chen #82 14/22 [emerald bar] 94% ON TIME; RP-905 Marcus Johnson #14 8/15 [amber bar]
  82% AT RISK; RP-912 David Kim #45 4/18 [red bar] 68% DELAYED; RP-910 Elena Rodriguez #33
  20/20 [grey bar] 98% COMPLETED. Efficiency % is color-coded to match status; status is a
  tinted badge.
- **Event Stream** card: vertical timeline, icon-tiled entries with `data-mono` timestamps —
  "Driver Check-in 10:52 AM / Li Wei (Truck #04) started Route RP-918"; "Route Optimized
  10:48 AM / System recalculated RP-905 for traffic"; "Traffic Alert 10:42 AM / Congestion
  detected on I-90 EB" (alert text in amber/red).

**Mock data shown.** See above (all Stitch-invented; rebind to seed).

**Visual style notes.** This is the densest screen; KPI numbers are display-weight with
tabular figures; the map is a custom-styled light Mapbox canvas; alert cards use 3–4px
colored left borders; only the Late Risk KPI card breaks the white-card pattern (amber tint).

**Components to build.** `AppShell` (Sidebar + TopBar), `KpiCard` (label, value, delta,
sparkline, optional warning variant), `MapCard` + `MapLegend` + `SegmentedControl`,
`TruckMarker`/`StopMarker`/`DepotMarker`, `AlertCard` (severity variants + action slots),
`DataTable`, `ProgressBar` (semantic colors), `StatusBadge`, `EventStream`/`TimelineItem`.

**Stitch glitches to fix.**
- Route IDs `RP-902/905/912/910/918` → use seed codes `ERP-104/112/118/121/127`.
- Truck `#82/#14/#45/#33` → seed labels `Truck 04/12/18/21/27`.
- Event stream driver **"Li Wei (Truck #04)"** conflicts with Marcus Johnson driving
  Truck 04 → use a seed driver.
- Top-bar date "Oct 24, 2023" → demo operating date **June 8, 2026** (`SEED_OPERATING_DATE`).
- KPI values (312 deliveries, 84.5 mi, $142, late risk "7 −2% vs peak") contradict screen 04
  and the locked KPI targets → bind to `SAMPLE_KPI_SNAPSHOT`: **124 deliveries, 94.2% can
  stay within the locked 91–94% band only if changed to 92.6% (point value) — use the seed
  value — 42.8 mi saved, $68.40 fuel saved, 22% late-risk reduction**.
- "-2% vs peak" mixes a count KPI with a percent delta — replace with the 22% late-risk
  reduction framing.
- Giant ghost letters "E R I / P A" Stitch painted across the map are watermark artifacts —
  don't reproduce.
- "Precision Tech #120" / "Lakeview Medical" aren't seed customers → use seed customers
  (e.g. Lakeview Clinic, Harbor Logistics is already correct).

---

### Screen 03 — Shipment import (`03-shipment-import.png`)

**Purpose.** Upload a CSV/Excel delivery manifest, validate rows, triage exceptions, and
hand off to route optimization.

**Layout.** App shell + page header row (title block left; "Download CSV Template" ghost
button and "Import History" link right). Content: full-width dashed dropzone; a 4-stat
validation strip; then a split — Stops Preview table (~2/3) left, right rail with "Import
Rules" (navy card) and "Exceptions (5)" card. Sticky footer bar: auto-save status left,
actions right.

**Main sections & components.**
- **Page header**: "Import Delivery Stops" `headline-md`; subtitle "Upload shipments,
  validate addresses, and prepare routes for optimization with precision geospatial mapping."
- **Dropzone** (dashed 1px border, light tint): upload icon tile, "Upload Manifest" title,
  "Drag and drop your CSV or Excel files here, or click to browse files from your computer.",
  Deep Navy "Choose File" button, fine print "SUPPORTED FORMATS: .CSV, .XLSX, .TSV".
- **Validation strip** (4 inline stat tiles with icon + number + uppercase label):
  `124 TOTAL STOPS` (spinner/refresh icon), `119 VALID ADDRESSES` (emerald check),
  `5 NEED REVIEW` (red triangle), `3 HIGH PRIORITY` (slate exclamation tile).
- **Stops Preview** table card: header "Stops Preview" + filter/settings icon buttons.
  Columns: CUSTOMER, ADDRESS, TIME WINDOW, WEIGHT, PRIORITY, STATUS. Sample rows:
  - Erie Insurance — 100 Erie Insurance Pl, Erie, PA 16530 — 08:00–10:00 — 12 kg — NORMAL — ● VALID
  - Hamot Medical Center — 201 State St, Erie, PA 16550 — 09:00–11:30 — 45 kg — HIGH — ● VALID
  - Gannon University — 109 University Square, Erie, PA 16541 — 10:00–12:00 — 120 kg — NORMAL — NEEDS REVIEW (red)
  - Wegmans Erie — 6143 Peach St, Erie, PA 16509 — 13:00–15:00 — 210 kg — HIGH — ● VALID
  - Presque Isle State Park — 301 Peninsula Dr, Erie, PA 16505 — 14:00–16:00 — 5 kg — LOW — MISSING WINDOW (red)

  Footer: "Showing 5 of 124 stops" + prev/next icon-button pagination.
- **Import Rules** card (Deep Navy, white text): info icon + "Import Rules"; "Ensure your
  CSV contains these specific headers for automatic mapping."; checklist — emerald checks on
  Customer Name, Address, City/State/ZIP; hollow circles on Time Window, Weight (kg/lb),
  Priority; ellipsis row "Special Instructions".
- **Exceptions (5)** card (red header text + alert icon): stacked exception rows, each with
  bold row label, red reason line, and EDIT / REMOVE icon-text actions:
  Row #42: Gannon University — "Invalid ZIP code format detected."; Row #87: Millcreek
  Mall — "Missing required Time Window."; Row #102: Erie Maritime Museum — "Duplicate
  customer record."; Row #115: Bayfront Convention Center — (reason truncated). Footer
  link-button "View All Exceptions".
- **Sticky footer**: emerald cloud-check icon + "All changes auto-saved to cloud draft at
  14:32"; right side: "SAVE DRAFT" (text), "VALIDATE ADDRESSES" (ghost), "CONTINUE TO ROUTE
  OPTIMIZATION" (Deep Navy primary, uppercase).

**Mock data shown.** 124 stops (matches seed `deliveriesToday`), 119 valid / 5 exceptions /
3 high priority; real-ish Erie landmarks as customers.

**Visual style notes.** Dropzone is the only dashed-border element; navy Import Rules card
is the one inverted card on the web app; statuses use dot+text instead of badges in this
table; weights right-aligned.

**Components to build.** `PageHeader` (title + actions), `FileDropzone`, `StatTile`,
`DataTable` (with pagination footer), `PriorityBadge`, `ValidationStatus` (dot + colored
text), `RulesChecklist` (inverted card), `ExceptionListItem`, `StickyActionBar`.

**Stitch glitches to fix.**
- **kg vs lb**: table shows `kg`, Import Rules says "Weight (kg/lb)", but the seed and the
  driver app (screen 08: "86 lb") use **lb**. Standardize on **lb**.
- Customers here (Erie Insurance, Hamot Medical Center, Gannon University, Wegmans Erie,
  Presque Isle State Park) aren't seed customers — fine as *imported manifest* rows
  conceptually, but for the static UI bind to seed customers so cross-screen data agrees.
- Row #115 reason text is cut off mid-render in the mock — supply a complete reason
  ("Address could not be geocoded.").
- "100 Erie Insurance Pl" / "16530" etc. are invented; keep plausible Erie ZIPs (165xx).
- Auto-save time "14:32" — keep style, but times across the app should fit the demo-day
  morning timeline; use a consistent timestamp.

---

### Screen 04 — Route optimization (`04-route-optimization.png`)

**Purpose.** Configure and run the optimizer (OR-Tools), compare baseline vs. optimized
mileage, review per-route results, and publish routes to drivers.

**Layout.** App shell + page header ("Route Optimization" — "Assign shipments to trucks
using distance, capacity, traffic, and delivery time-window constraints."). Three-column
content: left rail = Setup panel + Solver Status (navy card); center = Baseline-vs-Optimized
stat + 4 KPI cards strip, large dark map, Fleet Constraints table; right rail = "Optimized
Routes" list. Sticky footer with savings summary + actions.

**Main sections & components.**
- **Setup panel** (white card): sliders icon + "Setup"; Depot select = "Erie Distribution
  Center"; numeric fields Vehicles `8` and Stops `124`; "Optimization Objective" select =
  "Minimize distance"; checkboxes (all checked): "Respect time windows", "Balance workload",
  "Avoid overloaded vehicles", "Prioritize high-priority deliveries"; Deep Navy button
  "▷ Run Optimization".
- **Solver Status** card (Deep Navy, `data-mono` feel): rows `Solver: Google OR-Tools`,
  `Matrix: Generated`, `Constraints: Applied`, `Status: ● Completed`.
- **Comparison + KPI strip**: small card "Baseline vs Optimized" `238.4 → 195.6 mi`
  with delta badge `-18.2%`*(see glitches)*; KPI cards — "Miles Saved `42.8 mi`",
  "Fuel Saved `$68.40` Daily Est.", "Time Saved `1h 34m` Total Fleet", "Late Risk `22%`
  ↓ Reduction" (red/emerald accents).
- **Map** (dark/satellite style, rounded card): optimized polylines (emerald/teal = on
  time, amber = at risk), depot marker "Erie DC", floating legend chips
  `● On Time ● At Risk ● Delayed ● Completed`, zoom/layers controls top-right.
- **Fleet Constraints** table card: header + "ACTIVE CONSTRAINTS APPLIED" `label-md` right.
  Columns: TRUCK ID, DRIVER, CAPACITY, LOAD, SHIFT, STATUS. Visible row: `T-04 — Marcus
  Johnson — 2,500 lbs — 88% — 8:00–17:00 — Available (emerald badge)`.
- **Optimized Routes** rail: filterable list of route result cards — each has route code,
  driver + truck, stop count, mileage, efficiency line (⚡ icon, emerald/amber %), status
  badge, and "Details" (ghost) + "Assign" (navy) buttons:
  - **ERP-104** — Marcus Johnson • Truck 04 — `OPTIMIZED` (emerald) — 18 Stops, 40.2 mi — ⚡ 94% Efficiency
  - **ERP-112** — Sarah Chen • Truck 12 — `AT RISK` (amber) — 24 Stops, 56.1 mi — ⚡ 88% Efficiency
  - **ERP-118** — David Kim • Truck 18 — `READY TO PUBLISH` (blue) — 12 Stops, 22.8 mi — ⚡ 91% Efficiency
- **Sticky footer**: "Estimated Daily Savings `$482.50`" (emerald) | "Optimized result
  generated 2m ago. All 124 shipments successfully allocated to 8 vehicles." | buttons:
  "Save Optimization" (ghost), "Review Routes" (ghost), "Publish Routes to Drivers"
  (Deep Navy primary).

**Mock data shown.** The KPI strip **matches the locked targets**: 42.8 mi saved, $68.40
fuel saved, 22% late-risk reduction. Baseline 238.4 → optimized 195.6 mi (difference is
exactly 42.8 mi ✓).

**Visual style notes.** Only screen with a dark map canvas; navy Solver Status card mirrors
the Import Rules card; results list uses status-badge color language consistently.

**Components to build.** `SetupPanel` (`Select`, `NumberField`, `CheckboxGroup`),
`SolverStatusCard`, `ComparisonStat`, `KpiCard` (compact variant), `DarkMapCard` +
`LegendChips`, `ConstraintsTable`, `RouteResultCard`, `StickyActionBar` (3-zone),
`EfficiencyIndicator`.

**Stitch glitches to fix.**
- Delta badge `-18.2%`: 42.8 / 238.4 = **17.95% → "−18.0%"** (or recompute from data);
  Stitch's `-18.2` doesn't match its own numbers.
- "8 vehicles / 124 stops": seed fleet has **5 vehicles** — either bind Vehicles to 5 or
  extend seed; for static UI use 5 to agree with screens 02/05/06.
- Truck ID `T-04` vs `Truck 04` elsewhere — standardize on `Truck 04` (table column can
  stay "TRUCK").
- Capacity "2,500 lbs" conflicts with seed Truck 04 capacity (3,500 lb) — bind to seed.
- Header duplicates the brand: "RoutePulse" appears in both sidebar and top bar — keep it
  in the sidebar only, like screens 02/05.
- Top-bar persona "ERIE ADMIN" → Alex Rivera (see shared shell note).
- Missing routes in rail (only 3 visible) — render all seed routes (ERP-104/112/118/121/127).

---

### Screen 05 — Live fleet tracking (`05-live-fleet-tracking.png`)

**Purpose.** Real-time monitor: where every truck is, per-driver progress, ETA risk, and an
actionable alert center, with a live event feed.

**Layout.** App shell (top bar titled "Dispatch Console") + page header ("Live Fleet
Tracking" — "Monitor active drivers, delivery progress, route deviations, and real-time ETA
risk."). Bands: (1) 6 KPI cards; (2) three-column split — Active Routes driver list (left,
~1/4), map (center, ~1/2), Alert Center (right, ~1/4); (3) bottom split — "T-04 Route
Sequence" horizontal stepper (left ~2/3) + "Live Event Stream" (right ~1/3).

**Main sections & components.**
- **KPI row**: ACTIVE DRIVERS `8` (↑2 emerald); STOPS COMPLETED `67 /124 54%`; AVG DELAY
  `12 min` (amber); ROUTES ON TIME `6` (emerald); AT-RISK ROUTES `2` (red); LIVE GPS
  UPDATES `98%` (emerald status dot).
- **Active Routes** list — driver cards with colored left border matching status:
  - Marcus Johnson — Truck 04 • Erie North — `On Time` (emerald badge) — 12/18 Stops — 66% — emerald progress bar
  - Sarah Chen — Truck 12 • Downtown — `At Risk` (amber) — 15/24 Stops — 62% — amber bar
  - David Kim — Truck 18 • West Suburbs — `On Time` — 8/12 Stops — 75%*(see glitches)* — emerald bar
  - Elena Rodriguez — Truck 21 • South Industrial — `Delayed` (red) — 19/22 Stops — 86% — red bar
- **Map card**: header "Erie, PA Area" + segmented `All Routes | Live Traffic`; truck
  markers with white circular icons + labels ("Truck 04", "Truck 12", "Truck 21"), numbered
  stop pins, checkmark pins for completed stops, "Erie Distribution Center" depot marker,
  status legend (On Time / At Risk / Delayed / Completed), +/− zoom controls.
- **Alert Center** (header + red pill "3 Active"), severity-bordered cards with action
  buttons:
  1. red — "Route Deviation" — "Truck 21 is off prescribed path by 2.4 miles. High
     Severity." — [Message Driver] [View Details]
  2. amber — "Time Window Risk" — "Sarah Chen projected to miss delivery window. Medium
     Severity." — [Notify Customer] [Reassign Stop]
  3. yellow/low — "Driver Stopped" — "Truck 18 stationary for >15 mins. Low Severity." —
     [Message Driver] [Mark Exception]
- **T-04 Route Sequence** card: horizontal stepper of stops — completed steps as emerald
  checks with `data-mono` times (10:15, 10:42), current step "In Progress" (filled ring),
  upcoming steps hollow with "Est 11:30", "Est 12:15"; right-aligned "Est. Completion: 16:45".
- **Live Event Stream** card: `data-mono` timestamped rows — `10:42:15 T-04 Completed Stop
  #12 (Signature captured)`; `10:40:02 T-18 Location ping received`; `10:38:45 T-21 Alert
  created: Route deviation`.

**Mock data shown.** 67/124 stops complete (54%); per-driver progress above; persona
"Alex M. — Lead Dispatcher".

**Visual style notes.** Driver cards' left borders + badges + progress bars all share one
semantic color; the stepper uses the design system's emerald-completed/slate-upcoming
language horizontally.

**Components to build.** `KpiCard` (compact), `DriverRouteCard` (border/badge/bar variants),
`LiveMap` (markers, legend, segmented control), `AlertCard` (reused from 02 with action
pairs), `RouteStepper` (horizontal), `EventStream` (mono variant), `StatusDot`.

**Stitch glitches to fix.**
- **David Kim 8/12 stops shown as "75%"** — 8/12 is **67%**. Recompute all percentages from
  the bound data.
- ACTIVE DRIVERS `8` vs seed fleet of **5** drivers — use 5 (and "↑2" delta becomes
  data-driven or is dropped).
- "T-04 / T-18 / T-21" prefix style vs "Truck 04" — standardize.
- Elena Rodriguez "Delayed" at 86% with a red bar reads oddly but is intentional semantics
  (status ≠ progress); keep, but ensure color comes from status.
- Stops-completed counts (12/18, 15/24, 8/12, 19/22 = 124-stop day total only if other
  routes exist) — bind to seed routes/stops so the math reconciles with `67/124`.

---

### Screen 06 — Fleet performance analytics (`06-fleet-performance-analytics.png`)

**Purpose.** Historical KPI analytics: trends, weekly savings, driver leaderboard, per-route
performance, and insight callouts; export/reporting actions.

**Layout.** App shell ("Dispatch Console" top bar) + page header ("Fleet Performance
Analytics" — "Measure route efficiency, fuel savings, delivery reliability, and driver
performance across fleet operations") with a "Last 30 Days ▾" date-range select on the
right. Bands: (1) 6 KPI cards; (2) charts row — "On-Time Delivery Rate" line chart (left,
with Daily/Weekly/Monthly segmented control) + "Miles Saved by Week" bar chart (right);
(3) tables row — "Driver Efficiency Leaderboard" (left) + "Route Performance" (right);
(4) four insight callout cards; (5) footer action bar.

**Main sections & components.**
- **KPI row**: Total Deliveries `2,486` (+5.2% vs last week); On-Time Rate `93.2%` (+1.4%);
  Avg Route Efficiency `87%` (+3.8% vs last month); Miles Saved `1,284 mi` (+12.1%); Fuel
  Cost Saved `$2,186` (+9.6%); Late Risk Reduced `22%` (−8.4% late risk).
- **On-Time Delivery Rate** chart card: "Current Avg 93.2%", line/area chart, y-axis
  85–100%, x-axis Oct 1 → Oct 29, segmented Daily/Weekly/Monthly (Daily active).
- **Miles Saved by Week** chart card: "Total Saved 1,284 mi" left, "Fuel Savings $2,186"
  right; 4 bars (Week 1–4), Week 3 highlighted with value label `420`.
- **Driver Efficiency Leaderboard** table: Rank, Driver, Routes Completed, Avg On-Time
  Rate, Miles Saved, Efficiency Score (badge), Status. Rows:
  | # | Driver | Routes | On-time | Miles | Score | Status |
  |---|--------|--------|---------|-------|-------|--------|
  | 1 | Sarah Chen | 42 | 96% | 284 mi | 94 (blue badge) | ● Excellent |
  | 2 | Marcus Johnson | 38 | 94% | 251 mi | 91 | ● Strong |
  | 3 | David Kim | 41 | 91% | 198 mi | 88 | ● On Track |
  | 4 | Elena Rodriguez | 35 | 89% | 176 mi | 84 (amber) | ● Watch |
  | 5 | James Carter | 39 | 87% | 142 mi | 81 (red) | Needs Review |
  Header link "View All".
- **Route Performance** table: Route ID, Date, Driver, Planned/Actual (mi) — planned shown
  struck-through with actual in emerald — Stops, Late Stops (0 emerald / 1 amber / 2 red),
  Efficiency. Rows: ERP-104 Oct 24 Marcus ~~46.4~~ 40.2, 18, 0, 94%; ERP-112 Oct 24 Sarah
  ~~68.5~~ 56.1, 24, 1, 88%; ERP-118 Oct 23 David ~~26.9~~ 22.8, 12, 0, 91%; ERP-121
  Oct 23 Elena ~~58.4~~ 51.7, 22, 2, 84%. Header "Filter" link.
- **Insight callouts** (4 tinted cards, icon + uppercase title + body with bold keywords):
  - blue — BEST PERFORMING ROUTE — "**ERP-104** saved 6.2 miles and completed all stops on time."
  - red — MOST COMMON DELAY REASON — "**Traffic congestion** caused 41% of late-risk alerts this month."
  - indigo — HIGHEST FUEL SAVINGS DAY — "**Oct 18** saved an estimated $312 in fuel costs."
  - grey — SUGGESTED OPTIMIZATION — "Rebalance downtown routes between **Truck 12** and **Truck 21** to reduce time-window risk."
- **Footer actions**: "Export CSV" (ghost), "Generate Monthly Report" (ghost),
  "Share with Operations Team" (Deep Navy primary).

**Mock data shown.** 30-day aggregates (consistent with, but larger than, the single-day
KPI snapshot); route performance rows reuse the ERP codes and the 4 active seed drivers ✓.

**Visual style notes (and biggest glitch).** Stitch rendered this **entire screen in a
serif font** — it must be rebuilt in **Inter** per the design system. Struck-through
planned mileage + emerald actual is a nice pattern to keep; leaderboard score badges use
blue/amber/red tiers.

**Components to build.** `DateRangeSelect`, `KpiCard` (trend variant), `LineChartCard`,
`BarChartCard` (e.g. Recharts), `LeaderboardTable` (rank + score badge + status dot),
`RoutePerformanceTable` (strikethrough planned/actual cell), `InsightCard` (4 tint
variants), `FooterActionBar`.

**Stitch glitches to fix.**
- **Serif font throughout** → Inter.
- `284mi`, `251mi`, … missing space → `284 mi`.
- Leaderboard "Avg On-Time Rate" header wraps awkwardly (3 lines) — allow two-line max or
  shorten to "On-Time".
- Dates "Oct 1–29 / Oct 18 / Oct 23–24" (2023-era) → align to the demo timeline (e.g.
  "May 11 – Jun 8" range ending at `SEED_OPERATING_DATE` 2026-06-08, with route rows on
  Jun 7–8).
- ERP-118 shows **12 stops** here and in screen 04, but seed ERP-118 has 5 sample stops —
  static UI binds counts from seed (or keeps aggregate numbers clearly as 30-day stats).
- James Carter ranks #5 with 39 routes vs David Kim #3 with 41 — ranking is by efficiency
  score, not routes; keep, but make column order make that obvious (Score near Rank).
- Sidebar shows the *user avatar photo* in the logo slot — restore the standard truck
  logo + wordmark.

---

## 3. Mobile — Driver app (Expo / React Native)

Shared mobile chrome (screens 07–10):

- **Header bar**: truck icon (or back arrow) + "RoutePulse Driver" bold title; right side
  contextual (truck icon, bell with unread dot).
- **Bottom tab bar** (4 tabs): Route (route/branch icon), Map, Messages (unread dot on 08),
  Profile. Active tab = light-blue rounded tile (07/08) or navy tile (10) — **standardize
  on one active-tab treatment** (recommend the light-blue tint per screens 07/08).
- White cards on Slate-50 background, 8–12px radii, large touch targets, Deep Navy primary
  buttons, semantic badges identical to web.

> The four mocks were exported at different device widths (492/342/706 px) so absolute
> sizes differ between screenshots; treat 09/10 as the proportional reference.

---

### Screen 07 — Driver home / route overview (`07-driver-home.png`)

**Purpose.** Driver's day at a glance: shift/route progress, next stop card with primary
actions, risk banner, and the ordered stop sequence.

**Layout.** Header → greeting row → route progress card → "Next Stop" highlight card →
amber risk banner → "Stop Sequence" list → bottom tabs.

**Main sections & components.**
- **Greeting row**: "Good morning," + "Marcus • Truck 04" (`headline-sm`), with a navy
  pill control on the right *(unlabeled in the mock — see glitches)*.
- **Route progress card**: "Route ID: ERP-104" + right-aligned "ETA 4:35 PM"; divider;
  3-column stat row — `18 Total Stops`, `6 Completed`, `12 Remaining`; footer row
  "33% Complete" + "42.3 mi remaining" over a black progress bar.
- **Next Stop card** (bold 2px dark border + black "Next Stop" tag overlapping the top-right
  corner): pin icon + "Bayfront Medical Supply", address "120 W 12th St, Erie, PA"; inset
  grey panel: `WINDOW 11:00 AM – 12:00 PM` | `ETA **11:18 AM**`; red-tinted badge
  "! High Priority"; full-width black "⌖ Navigate" button (+ a second button cropped in the
  mock — "Stop Details" ghost button, linking to screen 08).
- **Risk banner** (amber tint, rounded): "⚠ 1 STOP AT RISK" + "View Risk" underlined link;
  body "Lakeview Clinic time window may be missed by 8 minutes".
- **Stop Sequence** list (numbered-list icon + title): rows as cards —
  - ✓ `6. Erie Dental Group` — strikethrough — "Done"
  - ▶ `7. Bayfront Medical Supply` — bold, dark left bar, truck icon tile, right `11:18 AM` (current)
  - `8` Presque Isle Pharmacy — "Pending"
  - `9. Lakeview Clinic` — amber tile + "At Risk" (amber text, tinted row)
  - `10` Harbor Logistics — "Pending"

**Mock data shown.** Marcus Johnson / Truck 04 / ERP-104; stops 6–10 are all seed customers ✓.

**Visual style notes.** The Next Stop card's offset black tag is the signature element;
current stop row uses a 3px dark left border; completed rows strike through.

**Components to build.** `DriverHeader`, `GreetingRow` + `DutyToggle`, `RouteProgressCard`
(`StatTriple`, `ProgressBar`), `NextStopCard` (tag + window/ETA inset + `PriorityBadge` +
CTA), `RiskBanner`, `StopListItem` (done/current/pending/at-risk variants), `BottomTabBar`.

**Stitch glitches to fix.**
- The navy pill next to the greeting is **an empty/unlabeled button** — implement as an
  "On Duty" status toggle (label it).
- Stop numbering punctuation is inconsistent ("6. / 7. / 9." with periods inside the row
  title vs bare "8 / 10" in circles) — use number-in-circle + unpunctuated name for all rows.
- "ETA 4:35 PM" (route finish) vs stop ETA 11:18 AM both labeled "ETA" — label route-level
  one "Est. Finish 4:35 PM" (as screen 10 does).
- Second action button under Navigate is cropped in the mock — include "Stop Details" ghost
  button.

---

### Screen 08 — Driver stop details (`08-driver-stop-details.png`)

**Purpose.** Everything about one stop: contact, delivery details, special instructions,
embedded map, status actions, and notes.

**Layout.** Black header bar → title row ("← Stop Details", "Stop 7 of 18", blue "● Next
Stop" chip) → customer card → Delivery Details list card → Special Instructions card →
map preview card → 2×2 action grid → Notes card → bottom tabs.

**Main sections & components.**
- **Customer card**: "Bayfront Medical Supply" `headline-sm`; pin + "120 W 12th St, Erie,
  PA"; inset grey CONTACT panel — "Sarah Mitchell / (814) 555-0198"; side-by-side ghost
  buttons "📞 Call" and "💬 Message".
- **Delivery Details** card (grey header band): label/value rows with 1px dividers —
  Delivery Window `11:00 AM – 12:00 PM`; ETA `11:18 AM`; Package Count `4`; Total Weight
  `86 lb`; Priority `High` (red-tinted badge); Route ID `ERP-104`; Truck `Truck 04`.
- **Special Instructions** card (red-tinted, red title + alert icon): "Use rear loading
  dock. Ask for receiving department." + italic "Access note: Loading dock entrance is
  behind the building."
- **Map preview** card: static map thumbnail with centered black pill button
  "⌖ Open Navigation".
- **Action grid** (2×2): **Arrived** (filled black, pin icon — primary/active), Delivered
  (ghost, check), Failed Attempt (ghost, ⊗), Report Delay (ghost, clock).
- **Notes** card: "Notes" title, textarea placeholder "Add delivery note…", grey
  "Save Note" button.

**Mock data shown.** Stop 7 = Bayfront Medical Supply on ERP-104/Truck 04; 4 packages,
86 lb, High priority — keep consistent with seed shipment for Bayfront (bind values from
`SAMPLE_SHIPMENTS`).

**Visual style notes.** Solid black header is unique to this mock *(see glitches)*; the
action grid is the interaction centerpiece — exactly one action highlighted at a time.

**Components to build.** `StopHeader` (back + subtitle + status chip), `ContactCard`,
`KeyValueList`, `InstructionsCard` (alert variant), `MapPreview`, `StatusActionGrid`,
`NotesField`, `BottomTabBar`.

**Stitch glitches to fix.**
- **Solid black header bar** conflicts with the light headers on 07/09/10 — standardize on
  the light header (Deep Navy reserved for buttons/accents).
- Contact "Sarah Mitchell" vs seed Bayfront contact — bind to seed customer contact.
- Package count 4 / 86 lb vs seed Bayfront shipment (3 parcels, 22 lb) — bind to seed.
- Phone format "(814) 555-0198" vs seed `+1-814-555-XXXX` — pick one display format
  (recommend `(814) 555-XXXX` for UI, formatted from seed E.164).

---

### Screen 09 — Proof of delivery (`09-proof-of-delivery.png`)

**Purpose.** Capture delivery evidence (photo) and submit POD, marking the stop delivered
and notifying dispatch.

**Layout.** Header row ("←" + "Proof of Delivery" `headline-md`, subtitle "Stop 7 of 18 •
[● On Time]") → delivery summary card → Photo Proof card → info banner → primary/secondary
actions → bottom tabs.

**Main sections & components.**
- **Summary card**: storefront icon tile + "Bayfront Medical Supply" + address; divider;
  2×2 uppercase-label grid — DELIVERED AT `11:22 AM` | WINDOW `11:00 AM – 12:00 PM` |
  STATUS `On Time` (emerald text) | ROUTE ID `ERP-104`.
- **Photo Proof card**: "Photo Proof" title + right-aligned `REQUIRED` `label-md`; large
  dashed-border capture zone — camera icon tile, "Tap to capture photo" `body-lg`,
  "Capture package location or receiving area" slate caption.
- **Info banner** (full-bleed light strip, ⓘ icon): "Ready to submit. This will mark
  Stop 7 as delivered and notify dispatch."
- **Actions**: full-width Deep Navy "✓ Submit Proof of Delivery"; full-width ghost
  "Save Draft".

**Mock data shown.** Stop 7, delivered 11:22 AM (inside the 11:00–12:00 window → On Time ✓).

**Visual style notes.** Calmest mobile screen; dashed capture zone mirrors the web
dropzone; status uses plain emerald text (not a badge) inside the grid.

**Components to build.** `PodSummaryCard` (label/value grid), `PhotoCaptureZone`
(+ REQUIRED flag), `InfoBanner`, `PrimaryButton` / `GhostButton` (full-width), reuse
`BottomTabBar`.

**Stitch glitches to fix.**
- No signature capture despite web event stream referencing "(Signature captured)"
  (screen 05) — either add an optional "Signature" section here or reword the web event to
  "Photo captured". Decide once; recommend **adding a signature pad section** (matches the
  shared `RouteStop` POD flow and the role-card copy "submit POD").
- Tab bar icons here have no active state visible — Route should be active.

---

### Screen 10 — Driver route map (`10-driver-route-map.png`)

**Purpose.** Full-screen live map for the driver: route line, numbered stops, next-stop
card, and a progress bottom sheet.

**Layout.** Header (truck icon + "RoutePulse Driver", subtitle row "ERP-104" `data-mono` +
grey "In Progress" chip; bell right) → floating Next Stop card over the map → map canvas →
right-side floating control stack → bottom sheet → bottom tabs (Map active).

**Main sections & components.**
- **Next Stop card** (floating, white, prominent shadow): `NEXT STOP` `label-md` (slate
  blue) + right-aligned `11:18 AM / ETA`; "Bayfront Medical Supply" `headline-md`; pin +
  "120 W 12th St, Erie, PA"; "Window: 11:00 AM – 12:00 PM" + grey chip "🕐 On Time";
  full-width black "⌖ Navigate" button.
- **Map canvas**: light street grid; solid navy/indigo polyline for the remaining path;
  dashed grey polyline for the completed segment; markers — grey check-chip (completed
  stops), blue dot = current truck position, black rounded-square `7` (next stop), white
  square `8`, orange square `9` (at-risk stop), red-tinted marker partially visible (risk
  flag); label tag "Bayfront Medical Supply" near marker 7.
- **Floating controls** (right stack of white squares): locate/center, layers, traffic.
- **Bottom sheet** (white, rounded top): "6 of 18 stops" `headline-md` + right amber-tinted
  chip "⚠ 1 stop at risk"; segmented progress bar (black completed segment + small amber
  at-risk tick); divider; 3-column stats — Remaining `42.3 mi` | Est. Finish `4:35 PM` |
  Efficiency `89%` (blue).

**Mock data shown.** ERP-104 in progress, 6/18 done, next stop #7 Bayfront, stop #9 at
risk (Lakeview Clinic per screen 07) — all consistent with screens 07/08 ✓.

**Visual style notes.** Best reference for marker design language (squares with rounded
corners, semantic fills) and for the bottom-sheet pattern; tab bar here shows the navy
active tile variant.

**Components to build.** `DriverMapScreen` (Mapbox RN), `NextStopOverlayCard`,
`StopMarker` (completed/current/next/pending/at-risk variants), `RoutePolyline`
(solid/dashed segments), `MapControlStack`, `RouteBottomSheet` (progress + stat triple),
`BottomTabBar` (active=Map).

**Stitch glitches to fix.**
- "Bayfront Medical Supply" label tag is clipped by the marker ("Supply" partially overlaps) —
  give labels proper offset/collision handling.
- Active-tab style (navy tile) differs from 07/08 (light-blue tile) — standardize.
- Efficiency `89%` here vs 33%-complete card math elsewhere is fine (different metric), but
  ensure the value comes from one source.

---

## 4. Cross-screen glitch & consistency checklist

Fix all of these in code; never reproduce them from the mocks:

| # | Issue | Resolution |
|---|-------|------------|
| 1 | Route IDs `RP-9XX` (screen 02) vs `ERP-1XX` (04, 06, 07–10) | Always `ERP-104/112/118/121/127` from `SEED_ROUTE_IDS` |
| 2 | Truck refs `#82`, `T-04`, `Truck 04` | Always `Truck 04` style from seed `Vehicle.label` |
| 3 | Driver "Li Wei" on Truck 04 (02 event stream) | Seed drivers only; Truck 04 = Marcus Johnson |
| 4 | Dates Oct 2023 (02, 06) | Demo day = `SEED_OPERATING_DATE` 2026-06-08; analytics range ends on it |
| 5 | Dispatcher persona varies per screen | One persona: Alex Rivera — Lead Dispatcher |
| 6 | KPI conflicts (02: 312 deliveries/$142/84.5 mi vs locked targets) | Bind to `SAMPLE_KPI_SNAPSHOT`: 124 deliveries, 92.6% (91–94%), 42.8 mi, $68.40, 22% |
| 7 | Weights in `kg` (03) vs `lb` (08, seed) | `lb` everywhere |
| 8 | David Kim 8/12 = "75%" (05) | Compute percentages from data (67%) |
| 9 | `-18.2%` baseline delta (04) | Compute: 42.8/238.4 ≈ 18.0% |
| 10 | Serif font on screen 06 | Inter everywhere |
| 11 | `284mi` missing space (06) | `284 mi` |
| 12 | 8 vehicles/drivers (04, 05) vs 5 in seed | 5 (seed fleet) |
| 13 | Unlabeled navy pill on driver home (07) | Labeled "On Duty" toggle |
| 14 | Mixed stop-number punctuation (07) | Number-in-circle, no periods |
| 15 | Black header bar (08) vs light headers (07/09/10) | Light header everywhere |
| 16 | Mixed active-tab styles (07/08 vs 10) | Light-blue active tile |
| 17 | Phone formats `(814) 555-0198` vs `+1-814-555-XXXX` | Store E.164 (seed), display `(814) 555-XXXX` |
| 18 | Truncated copy (03 exception #115, 07 second CTA) | Complete the copy as specified per screen |
| 19 | Map watermark letters "E R I / P A" (02) | Stitch artifact — omit |
| 20 | Non-seed customers/contacts (Precision Tech, Erie Insurance, Sarah Mitchell…) | Bind to `SAMPLE_CUSTOMERS` |

## 5. Component inventory (rebuild shopping list)

**Web shared:** `AppShell` (Sidebar, TopBar, persona chip), `KpiCard` (default / warning /
trend / compact variants), `DataTable`, `StatusBadge`, `PriorityBadge`, `ProgressBar`,
`AlertCard`, `EventStream`, `MapCard` (light + dark) with `TruckMarker` / `StopMarker` /
`DepotMarker` / `MapLegend` / `SegmentedControl`, `StickyActionBar`, `PageHeader`,
`GhostButton` / `PrimaryButton`, `StatTile`, `InsightCard`, chart cards (line + bar),
`RouteStepper`, `FileDropzone`, `RulesChecklist`, `ExceptionListItem`, `RouteResultCard`,
`SolverStatusCard`, `ComparisonStat`.

**Mobile shared:** `DriverHeader`, `BottomTabBar`, `NextStopCard` / `NextStopOverlayCard`,
`RouteProgressCard`, `StopListItem`, `RiskBanner`, `KeyValueList`, `ContactCard`,
`InstructionsCard`, `StatusActionGrid`, `PhotoCaptureZone`, `InfoBanner`, `NotesField`,
`RouteBottomSheet`, map markers/polylines (Mapbox RN).

All numeric UI text uses tabular figures; all timestamps/IDs use the `data-mono` style.
