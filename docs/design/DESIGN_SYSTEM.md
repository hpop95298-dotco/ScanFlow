# Design System

> **Status:** v1.0 (2026-12-10). Implemented in `apps/web` — tokens in `src/styles/tokens.css` (generated), components in `src/ui/`, living documentation at `/design` in the running app.
> Companion documents: [DESIGN_TOKENS.json](DESIGN_TOKENS.json) (values) · [COMPONENT_CATALOG.md](COMPONENT_CATALOG.md) (components) · [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md) (identity) · [DESIGN_QA_CHECKLIST.md](DESIGN_QA_CHECKLIST.md) (acceptance).

---

## 1. Principles

1. **Truth over decoration.** Every number has a source, a unit and a status. Nothing on screen pretends to be live when it is not (§9).
2. **Density where people work, space where they decide.** Tables, counts and registers are compact; approvals, onboarding and destructive confirmations are calm and spacious.
3. **One system, many sectors.** Layout, components and behaviour never change per industry; only terminology, fields and default dashboards do.
4. **Arabic and English are equals.** Both directions are designed and tested; neither is a mirrored afterthought (§6).
5. **Accessible by construction.** Radix primitives for behaviour, tokens tested for contrast, keyboard paths designed before visuals (§8).

---

## 2. Tokens in code

| Layer | Where | Rule |
|---|---|---|
| Palette | `--sf-primary-600`, `--sf-neutral-200`, … | Only tokens.css and charts read the palette |
| **Semantic roles** | `--sf-surface`, `--sf-text-muted`, `--sf-danger-soft`, … → Tailwind `bg-surface`, `text-fg-muted`… | **Components use only semantic roles** |
| Theme | `:root` (light), `[data-theme=dark]`, `prefers-color-scheme` | Never branch on theme in components |
| Locale | `html[lang=ar]` switches font stack, line-heights, tracking | Never branch on locale for spacing |

Tailwind's default palette, font sizes, radii and shadows are **removed** (`--color-*: initial` etc.), so an off-system value fails to compile instead of slipping through review.

Tailwind classes available for colour roles (the role names from `theme.light` in the token file): `bg`, `surface`, `surface-raised`, `surface-sunken`, `surface-hover`, `surface-selected`, `surface-inverse`, `border`, `border-strong`, `border-input`, `text`, `text-muted`, `text-subtle`, `text-inverse`, `primary`(-hover/-active/-soft/-soft-fg), `on-primary`, `accent`(-soft/-soft-fg), `success|warning|danger`(-solid/-soft/-soft-fg), `info`(-soft), `focus`, `overlay`, `console-chrome`(-fg/-muted/-hover/-active), `chart-1…6`, `brand-ink`.
Examples: `bg-surface`, `text-text-muted`, `border-border`, `ring-focus`, `bg-danger-soft text-danger-soft-fg`.

Typography utilities: `text-display-lg`, `text-display`, `text-h1`, `text-h2`, `text-h3`, `text-body-lg`, `text-body`, `text-body-sm`, `text-caption`, `text-overline` (each sets size, line-height, weight and tracking; line-height and tracking switch automatically for Arabic). Numbers: `.tabular` utility.

Regenerate after editing the JSON: `pnpm --filter @scanflow/web tokens` (the test suite fails if you forget).

---

## 3. Foundations

### 3.1 Colour usage

- **Surfaces:** page `bg` → cards/panels `surface` (elevation 1) → popovers `surface-raised`. Sunken areas (table headers, code, inputs in read-only state) use `surface-sunken`.
- **Interactive:** cobalt only. Hover darkens one step, active two steps; selected rows/items use `surface-selected` with a 2 px cobalt inline-start indicator.
- **Status:** soft background + soft-fg text for badges and banners; solid colour for dots and progress; never colour alone — always with an icon or label (WCAG 1.4.1).
- **Console:** the Platform Console uses `console-chrome` for its sidebar and top bar, cobalt for interaction — same components, different chrome.

### 3.2 Typography scale

| Token | Size / line (Latin) | Arabic line | Weight | Use |
|---|---|---|---|---|
| display-lg | 48 / 56 | 64 | 600 | Marketing hero |
| display | 36 / 44 | 52 | 600 | Marketing sections, auth hero |
| h1 | 24 / 32 | 38 | 600 | Page title (one per page) |
| h2 | 18 / 26 | 30 | 600 | Section / card title |
| h3 | 15 / 22 | 26 | 600 | Sub-section, dialog section, table group |
| body-lg | 16 / 24 | 28 | 400 | Marketing body, empty-state body |
| **body** | **14 / 20** | **24** | 400 | **Default application text** |
| body-sm | 13 / 18 | 22 | 400 | Table cells (compact), secondary lines |
| caption | 12 / 16 | 20 | 500 | Labels under figures, timestamps, helper text |
| overline | 11 / 16 | 18 | 600 | Section eyebrow — uppercase + tracking in Latin only |

KPI figures use h1/display with `tabular` and weight 600.

### 3.3 Spacing and grid

- **4 px base**; Tailwind spacing (`p-4` = 16 px) maps 1:1 to tokens.
- Component internal padding: controls 12 horizontal / 8 vertical (default density); cards 20 (desktop) / 16 (mobile); page gutters 32 / 24 / 16.
- **12-column grid** on desktop (gap 24), 8 on tablet (gap 20), 4 on mobile (gap 16). Content max width 1440 px; reading width 720 px for forms and documents.
- Vertical rhythm between page sections: 24 (related) / 32 (separate).

### 3.4 Radius, borders, elevation

- Radius: controls `md` (6), cards/panels/tables `lg` (8), dialogs/popovers/drawers `xl` (12), badges `full`. **No radius above 12.**
- Borders: 1 px `border` for containers; inputs use `border-input` (meets 3:1); 2 px only for focus and selection indicators.
- Elevation 0–4 (see token file). Cards are **flat with a 1 px border and `xs` shadow** — not floating tiles.

### 3.5 Motion

| Duration | Use |
|---|---|
| 80 ms | Hover/press colour changes |
| 120 ms | Tooltips, small popovers, toggles |
| 180 ms | Dropdowns, dialogs, toasts (enter) |
| 260 ms | Drawers, page-level panels |

Easing `standard` for movement, `enter`/`exit` for appearance. Motion explains a state change (something opened, something saved, progress advanced) and is removed entirely under `prefers-reduced-motion`. No parallax, no looping decoration, no animated counters.

### 3.6 Breakpoints and density

| Name | Min width | Layout |
|---|---|---|
| base | 0 | Mobile: bottom navigation for counting flows, drawer navigation elsewhere, single column, cards instead of tables |
| sm | 640 | Large phone / small tablet: two-column forms |
| md | 768 | Tablet: drawer sidebar, tables with priority columns |
| lg | 1024 | Laptop: persistent sidebar (collapsible to 64 px rail) |
| xl | 1280 | Desktop: full sidebar, side panels open beside lists |
| 2xl | 1536 | Wide: master–detail with persistent detail pane |

Row density: compact 32 · default 40 · comfortable 48; touch targets ≥ 44 × 44 on touch layouts (WCAG 2.5.8 minimum is 24; we use 44 for counting screens).

---

## 4. Layout system

### 4.1 Shells

| Shell | Used by | Structure |
|---|---|---|
| **Workspace shell** | Organization users | Sidebar (org switcher, grouped navigation, user menu) · top bar (breadcrumbs, global search, notifications, language, theme) · content |
| **Console shell** | Platform administrators | Ink sidebar + “Console” badge · top bar with environment indicator · content. Never shows tenant navigation |
| **Focus shell** | Scanning / counting / onboarding steps | Minimal top bar with exit, progress and session context; no sidebar; mobile-first |
| **Auth shell** | Sign-in, registration, password, invitation | Split layout: form panel + brand panel (trace pattern); single column on mobile |
| **Site shell** | Public marketing site | Header with navigation and sign-in, footer with credits and legal links |

Every shell renders the **Credits attribution** in its footer or about area (required by the attribution policy).

### 4.2 Page anatomy (workspace)

1. **Page header:** breadcrumbs → title (h1) + status badge when not fully implemented → description (one line) → primary action at inline-end, secondary actions in an overflow menu.
2. **Context bar** (optional): branch/location scope, date range, saved views.
3. **Body:** one of the page patterns below.
4. **Page-level banners** sit between header and body (system status, preview/sample data notice, permission notices).

### 4.3 Page patterns

| Pattern | Structure | Examples |
|---|---|---|
| **Overview** | KPI strip (≤ 5 figures) → 8/4 split: primary chart + attention list → activity | Dashboard, console overview |
| **Register** | Filters bar + saved views → data grid → bulk-action bar → pagination | Inventory list, assets, members, organizations |
| **Record** | Summary header (identity, status, key figures) → tabs (details, stock, history, …) → side panel (actions, metadata) | Item detail, asset detail, organization detail |
| **Form** | Reading-width sections with titles and help → sticky action bar | Create item, settings |
| **Workflow** | Stepper or stage rail → focused step content → next/back | Stocktaking session, onboarding, receiving |
| **Review** | Split list of exceptions → detail with evidence → decision bar | Count review, approvals, support-access requests |
| **Report** | Parameters → summary figures → chart → table → export | Valuation, variance, expiry |
| **Settings** | Secondary navigation (vertical tabs) → sections | Org settings, console configuration |

Pages must use the pattern that fits their job — **not** “a table with a different title”.

---

## 5. Components

Implemented in `apps/web/src/ui/` on Radix primitives; catalogue with variants, states and keyboard behaviour in [COMPONENT_CATALOG.md](COMPONENT_CATALOG.md); live examples at `/design/components`.

Every interactive component supports: sizes `sm | md | lg` where meaningful; `disabled` (with reason via tooltip where the action is unavailable); `invalid` with message bound by `aria-describedby`; visible focus (2 px `focus` ring, 2 px offset); RTL by logical properties.

---

## 6. Arabic / English, RTL / LTR

### 6.1 Mechanics

- `<html lang dir>` is set from the locale (`apps/web/src/i18n`). All layout uses **logical properties** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `border-s`, `rounded-s-*`). Physical `left/right` utilities are not used (lint rule in the QA checklist).
- Sidebars sit on the **inline-start** side (left in English, right in Arabic). Drawers open from inline-start for navigation and from inline-end for detail panels.
- Directional icons mirror via the `rtl:-scale-x-100` utility on `<Icon directional>`; non-directional icons never mirror.

### 6.2 Mixed content

- Codes (SKU, barcode, lot, serial, email, URL, numbers with units in data) render inside `<Ltr>` (`<bdi dir="ltr">`) so that `ABC-123` never becomes `123-ABC`.
- User-entered names use `dir="auto"` so an English product name in an Arabic UI aligns correctly.
- The product name stays Latin and LTR-isolated in Arabic text.

### 6.3 Numbers, dates, units

- All formatting through `Intl` helpers in `src/lib/format.ts` — never string concatenation.
- Digits: Latin by default (`ar-u-nu-latn`), Arabic-Indic optional per organization.
- Dates: `ar` uses Gregorian calendar with Arabic month names by default; format `d MMM yyyy`; times 24 h in console, locale default in workspace.
- Units follow the number in both languages (`24 kg`, `٢٤ كجم` in Arabic-Indic mode).
- Tables: numeric columns align to **inline-end** (right in LTR, left in RTL), text to inline-start.
- Charts: time axes run in reading direction (right-to-left in Arabic); value axes sit on the inline-start side; legends and tooltips use the UI font and locale formatting.

### 6.4 Typography per script

See Brand Guidelines §5: Arabic gets taller line-heights and no tracking/uppercase/italics. Labels are written for each language — never machine-mirrored word order.

---

## 7. States

Every data view designs all of these; components exist for each:

| State | Component | Content rule |
|---|---|---|
| Loading | `Skeleton` shaped like the final content (ledger-row bars) | Never a full-page spinner for partial loads; spinner only inside buttons |
| Empty — first use | `EmptyState` with frame-corner illustration | Says what the page is for and the first action (if the user may take it) |
| Empty — filtered | `EmptyState` compact | “No items match these filters” + clear filters |
| Error | `ErrorState` | What failed, whether data is safe, retry; technical detail collapsed |
| Permission denied | `PermissionState` | Which role is needed and who to ask; never a blank page |
| Unavailable / planned | `AvailabilityBanner`, disabled actions with reason | Which roadmap step delivers it |
| Offline / API down | System banner | What still works |
| Success | Toast (non-blocking) or inline confirmation | Specific: what happened, undo where possible |

---

## 8. Accessibility (target WCAG 2.2 AA)

- Contrast: all token pairs tested (4.5:1 text, 3:1 UI). Status never by colour alone.
- Keyboard: every action reachable; logical tab order; `Escape` closes overlays and returns focus to the trigger; roving focus in menus, tabs, radio groups and toolbars (Radix).
- Focus: always visible (`:focus-visible` ring), never removed; focus not obscured by sticky headers (scroll-padding).
- Names: icon buttons have `aria-label` + tooltip; inputs have visible labels; errors are announced (`aria-live="polite"`) and linked with `aria-describedby`.
- Structure: one `h1` per page, landmark regions (`banner`, `navigation`, `main`, `contentinfo`), skip link.
- Tables: real `<table>` semantics with `scope`, sortable headers announce sort state; charts have a text summary and an accessible data table.
- Targets ≥ 24 px everywhere, 44 px on touch-first screens. Drag interactions have a non-drag alternative (WCAG 2.5.7).
- Motion respects `prefers-reduced-motion`; no flashing content.
- Authentication screens allow paste and password managers (WCAG 3.3.8).

---

## 9. Honesty states (product rule)

Per `docs/ARCHITECTURE_PLAN.md` §10, every feature is labelled. The design system makes the label part of the UI:

| Status | Badge | Behaviour |
|---|---|---|
| **Implemented & tested** | none (default) | Real data, real actions |
| **Implemented (limited)** | `Limited` (warning-soft) | Limitation explained in a tooltip or banner |
| **Preview — awaiting backend** | `Preview` (accent-soft) + page banner | Designed screen. Any figures are **sample data**, tagged “Sample” on every card, chart and table. Actions that need the server are disabled with the roadmap step that delivers them; forms validate locally and then say “Not saved — the server feature is not available yet” |
| **Planned** | `Planned` (neutral) | Future phase; described, not interactive |

Sample data is never mixed with real data in the same view and is never shown without the “Sample” tag.

---

## 10. Data visualisation

- Library: Apache ECharts (approved stack, §4.2 of the architecture plan) via `src/ui/charts/`, SVG renderer, theme built from tokens, locale-aware formatting, RTL-aware axes.
- Choose the chart by the question: trend → line/area; composition → stacked bar (not pie, except ≤ 4 parts); distribution of stock health → stacked horizontal bar; ranking → horizontal bar; schedule/expiry → timeline/heat strip.
- Categorical colours `chart-1…6` in order; status data uses semantic colours (ok = success, low = warning, out/expired = danger).
- Every chart: title stating the question, unit, time range, data source/as-of, text summary for screen readers, “Sample” tag when not real.
- No 3D, no dual axes without labels, no more than 6 series.

---

## 11. Frontend libraries — decision report

Evaluated against: fit with the approved stack (`docs/ARCHITECTURE_PLAN.md` §4.2), accessibility, RTL support, bundle cost, maintenance health, and lock-in. Versions as installed on 2026-12-10.

### Adopted

| Library | Version | Purpose | Why this one | Cost control |
|---|---|---|---|---|
| `radix-ui` | 1.8 | Behaviour primitives: Dialog, DropdownMenu, Popover, Select, Tabs, Tooltip, Switch, Checkbox, RadioGroup, Toast, Separator | Approved stack. Unstyled, WAI-ARIA patterns, focus management, `dir` support through `DirectionProvider`; we own the visual layer completely | Tree-shaken per primitive |
| `@tanstack/react-query` | 5 | Server state: caching, retries, loading/error states | Approved stack; replaces ad-hoc `useEffect` fetching (existing `fetchReadiness` moved onto it) | ~13 kB gz |
| `@tanstack/react-table` | 9 | Headless data grid (sorting, selection, visibility) | Approved stack; headless so tables keep our semantics and RTL alignment | Headless, small |
| `react-hook-form` + `@hookform/resolvers` | 7 / 7 | Forms with **zod** schemas | Uncontrolled inputs (fast on large item forms), first-class zod 4 resolver; schemas shareable with the API via `@scanflow/shared` | ~10 kB gz |
| `zod` | 4.6 | Validation schemas | Already the shared contract library (`packages/shared`) | shared |
| `echarts` | 6 | Charts | Approved stack; strongest RTL/i18n and accessibility (`aria` decal and descriptions), SVG renderer, handles large series | Imported from `echarts/core` with only the used charts/components, **lazy-loaded** with the charts chunk |
| `bwip-js` | 4.11 | Barcode / QR / DataMatrix rendering (labels, item detail) | Covers every symbology we need (incl. GS1 DataMatrix) in one dependency, renders SVG | Lazy-loaded |
| `clsx` + `tailwind-merge` | 2 / 3 | `cn()` class composition with conflict resolution | Standard, tiny | < 3 kB |
| `@fontsource-variable/ibm-plex-sans`, `@fontsource/ibm-plex-sans-arabic`, `@fontsource/ibm-plex-mono` | 5 | Self-hosted fonts (no third-party font CDN → privacy, offline) | Matched bilingual superfamily (Brand Guidelines §5) | Only weights 400/500/600 (+700 Arabic) and needed subsets imported |
| `lucide-react` (existing) | 1.88 | Icons | Single icon library; stroke style matches the mark | Per-icon imports |

**Removed:** `@fontsource-variable/inter` (replaced by IBM Plex Sans, which pairs with the Arabic face).

### Evaluated and not adopted (now)

| Candidate | Decision | Reason |
|---|---|---|
| shadcn/ui | Not adopted as a dependency | It is a code generator over Radix + Tailwind; we use the same foundation but own a smaller, token-strict component set. Patterns borrowed where useful |
| MUI / Ant Design / Mantine | Rejected | Heavy runtime theming that fights Tailwind tokens; visual identity would read as the library's; weaker RTL ergonomics in Tailwind projects |
| Recharts | Rejected | Approved stack names ECharts; Recharts has weaker RTL axis control and accessibility for complex charts |
| Motion (Framer Motion) | Deferred | Every motion we need is CSS transitions + Radix `data-state` keyframes; adds ~30 kB for no user value now. Revisit for the scanning UI if needed |
| Storybook 11 | Deferred | The in-app `/design` living style guide covers documentation with zero extra toolchain; revisit when the team grows or visual regression snapshots are automated |
| Playwright | Deferred | Browser binaries are a large download; verification in this phase uses the built-in browser preview and Testing Library. Recommended for Step 9 (hardening) |
| date-fns / dayjs | Not needed | `Intl.DateTimeFormat` / `Intl.RelativeTimeFormat` cover formatting in both locales |
| zxing-wasm | Planned (Step 5) | Approved for camera scanning; not installed until the scanner is implemented |

### Bundle policy

- Route-level code splitting (`apps/web/src/app/routes.tsx`): the public site and the shells load eagerly; authentication, every workspace module, organization admin, the Platform Console and the design preview load on demand (route `lazy`). ECharts and bwip-js are separate chunks loaded only by screens that draw charts or barcodes.
- Fonts: `woff2` only, `font-display: swap`.
- Budget (gzip): initial route ≤ 200 kB JS; charts chunk loaded on demand.
- **Measured (2026-12-10, `vite build`):** initial chunk 238 kB gzip, **over budget by ~38 kB**. Largest contributors: `react-dom`, `react-router`, and `zod` — pulled in eagerly by the shared health schemas (`@scanflow/shared`) that validate `/health` responses shown in every shell. Remedy to decide with the API owner: switch the shared schemas to `zod/mini`, or validate health responses without zod in the web client. Per-module chunks are 4–52 kB gzip.

### Layout guards (RTL)

Two base rules in `src/styles.css` prevent horizontal page scroll, found during the 375 px RTL sweep:

- `:where(.grid) > * { min-width: 0 }` — a wide table or scrolling tab list no longer widens its grid column.
- `:where(.overflow-x-auto, .overflow-auto) { position: relative }` — absolutely positioned descendants (sr-only labels in table row actions) stay inside the scroll container; in RTL they otherwise extend the page to the left.
- Radix's hidden form input after radios/checkboxes/switches is kept over its control (`transform: none`), for the same reason.
