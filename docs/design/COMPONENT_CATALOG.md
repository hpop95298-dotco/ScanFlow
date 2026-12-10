# Component Catalog

> **Status:** v1.1 (2026-12-10) — reconciled with the implementation; names below are the exported identifiers. Components live in `apps/web/src/ui/` and are demonstrated live at `/design/components`. Behaviour primitives come from **Radix UI** (`radix-ui`); styling uses semantic tokens only (see [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) §2).
> Conventions for every component: logical properties only (RTL-safe) · visible `:focus-visible` ring (`ring-2 ring-focus ring-offset-2`) · `disabled` controls explain why via `disabledReason` (rendered as tooltip + `aria-describedby`) · no hard-coded colours.

Legend: **K** = keyboard behaviour · **A** = accessibility notes.

## 1. Actions

| Component | Variants / props | States | K / A |
|---|---|---|---|
| `Button` | `variant`: primary · secondary · ghost · danger · danger-soft · link; `size`: sm (32) · md (40) · lg (48); `icon`, `iconEnd`, `loading`, `disabledReason`, `asChild` (render a router link) | default · hover · active · focus · disabled · loading (spinner replaces icon, keeps width, `aria-busy`) | Enter/Space. Loading keeps focus. Disabled-with-reason stays focusable (`aria-disabled`) so the reason is reachable |
| `IconButton` | same variants; `label` **required** | as Button | Label → `aria-label` + tooltip |
| `Menu` (Radix DropdownMenu) | trigger + items; separators; danger items; items may be disabled with a reason | open/closed; item highlighted/disabled | Arrow keys, Home/End, typeahead, Esc returns focus (Radix) |
| `SegmentedControl` | options with optional icon/count | selected / hover / focus | Radio-group semantics; arrows move selection |

## 2. Form controls

| Component | Variants | States | K / A |
|---|---|---|---|
| `Field` | wrapper: `label`, `hint`, `error`, `required`, `optionalText` | default · invalid · disabled | Associates label (`htmlFor`), hint and error (`aria-describedby`), sets `aria-invalid`; required marked in text |
| `TextInput` | `size` sm/md/lg; `startIcon`, `endSlot`; `dir` (`ltr` for codes/emails) | default · hover · focus · invalid · disabled · read-only | Native input; 1 px `border-input` (3:1) |
| `PasswordInput` (in `pages/auth/AuthPages.tsx`; move to `ui/` when a second screen needs it) | show/hide toggle | as input | Toggle is a button with pressed state; paste allowed |
| `Textarea` | `rows` (default 4); length limits are shown as hint text by the page | as input | Native textarea |
| `NativeSelect` | styled native `<select>` (chosen over Radix Select for mobile pickers, autofill and form libraries) | default · focus · invalid · disabled | Native keyboard and screen-reader behaviour |
| `Checkbox` | with label/description; indeterminate | checked · unchecked · mixed · disabled | Space toggles |
| `Switch` | label + description | on · off · disabled | Space toggles; `role="switch"` |
| `RadioCards` | Radix RadioGroup in card layout (title + description per option) | selected · focus · disabled | Arrow keys move selection |
| `SearchInput` | labelled search field with clear button (scan entry lives on `/app/scan`) | empty · filled | Esc clears |
| `QuantityStepper` | min/max/step, unit label | default · at-limit · invalid | − / + buttons 44 px on touch; input accepts typing; arrows step |

## 3. Navigation

| Component | Notes |
|---|---|
| `SidebarNav` | Grouped navigation for workspace (light) and console (`tone="console"`, ink chrome); active item uses `aria-current="page"` + 2 px inline-start indicator; collapsed rail shows tooltips; items filtered by role via `visibleItems` |
| Bottom navigation (part of `WorkspaceShell`) | Mobile; 4 destinations + More (opens the navigation drawer); 44 px targets; safe-area padding |
| Top bar (part of each shell) + `SearchButton`, `NotificationsButton`, `OrgSwitcher`, `UserMenu`, `PreviewRoleSelect`, `EnvironmentChip` (console) | Page search, notifications, language, theme, account; the preview-role select is a design-preview control and is labelled as such |
| `Breadcrumbs` | `nav aria-label="Breadcrumb"`, last item `aria-current="page"`; chevrons mirror in RTL |
| `Tabs` | Radix Tabs, line style; URL-synced via `useSearchParams` (`param`, default `tab`) so tabs are linkable | Arrows, Home/End |
| `Stepper` | ordered list; complete / current / upcoming; `aria-current="step"` |

## 4. Data display

| Component | Notes |
|---|---|
| `Card` | `Card`, `CardHeader` (title, description, actions), `CardBody`, `CardFooter`; flat 1 px border + `xs` shadow; `tone` default / sunken |
| `PageHeader` | breadcrumbs, title (h1), status badge, description, actions; actions wrap under title on mobile |
| `Badge` | `tone`: neutral · primary · accent · success · warning · danger; `variant` soft / outline / solid; optional icon/dot. Never colour-only meaning |
| `StatusBadge` | Feature honesty status: implemented · limited · preview · planned · inProgress · simulated (existing, restyled) |
| `SampleTag` | “Sample” chip with tooltip “Illustrative data — not from your organization” |
| `KpiTile` | label, value (tabular), unit, delta (direction + text), definition tooltip, `sample` flag, link |
| `DataTable` | TanStack Table v9 wrapper: sortable headers (`aria-sort`), sticky header, row click (`onRowClick`), `empty` and `loading` slots, `mobileCard` renderer for small screens; scrolls horizontally inside its card. Row selection, column visibility and density arrive with bulk actions |
| `DescriptionList` | label/value pairs; 2-column on md+ |
| `ProgressBar` | value + label text; semantic tone thresholds (used for stock level and count progress) |
| `Avatar` | initials fallback; name in `title` and alt |
| `Ltr` | `<bdi dir="ltr">` wrapper for codes, SKUs, emails, ids |
| `Kbd` | keyboard hint |
| `BarcodeView` | bwip-js (lazy) SVG render of Code128 / EAN-13 / QR / DataMatrix with human-readable text and `role="img"` label |
| `Chart` | ECharts (lazy, SVG renderer, aria enabled) with token theme, locale formatting, RTL axes, `summary` prop rendered for screen readers, “View as table” toggle, `sample` tag |
| `HealthBadge` / `MovementBadge` | Domain badges: stock health (ok · low · out · expiring) and movement type; always icon + text |
| `InfoTip` / `Tip` | Definition tooltip on an info icon (KPI definitions) / tooltip wrapper for any trigger (Radix Tooltip, 400 ms delay; never the only place for essential information) |

## 5. Feedback

| Component | Notes |
|---|---|
| `AvailabilityBanner` | Page-level honesty banner: `status` preview/planned/limited, `step` (“Connects in Step 4”), short explanation |
| `Notice` | Inline message: info · success · warning · danger; title, body, action; `role="status"` or `alert` for danger |
| `NotConnectedNotice` | Specialised Notice shown after a validated submit when the API does not exist yet |
| `Skeleton` / `SkeletonRows` | Ledger-row shaped placeholders; `aria-hidden`, parent `aria-busy` |
| `EmptyState` | `variant` first-use / filtered; frame-corner illustration; title, body, actions |
| `ErrorState` | title, explanation, optional retry action |
| `PlannedPage` | Whole-page state for modules outside the current roadmap: what it will do, phase, nothing interactive pretends to work |
| `PermissionState` | required roles, current role, who to ask |

## 6. Overlays

| Component | Notes |
|---|---|
| `Dialog` | Radix Dialog; sizes sm/md/lg; title required; focus trap; Esc and close button; returns focus |
| `ConfirmDialog` | destructive confirmation: consequence text, optional typed confirmation, reason field |
| `Drawer` | Dialog variant sliding from inline-end (detail) or inline-start (navigation); full-screen on mobile |

## 7. Brand

| Component | Notes |
|---|---|
| `BrandMark` / `Wordmark` | Trace Frame mark and wordmark from `src/brand/geometry.ts` (same source as `public/brand/*.svg`); `tone` auto (theme) / reversed / mono; never mirrored in RTL |
| `BrandLogo` | Horizontal or vertical lockup; never re-typeset |
| `FrameCorners` | The graphic device: corner brackets around any child (hero visuals, viewfinder, empty states) |

## 8. Layout

| Component | Notes |
|---|---|
| `WorkspaceShell`, `ConsoleShell`, `FocusShell`, `AuthShell`, `SiteShell` | See DESIGN_SYSTEM §4.1; each renders the credits attribution (`CreditsLine`) and a `SkipLink` |
| `RootLayout` | Applies `lang`/`dir`, theme and route-change focus management for every shell |
| `ShellSection` | Page container with the content max-width and responsive padding |

## 9. Specified, not built yet

Designed in this catalog's first version but not needed by any screen so far. Build them when a screen needs them, to the same conventions; do not hand-roll substitutes.

| Component | Built when |
|---|---|
| `CommandPalette` | Global search API (planned with search) |
| `Toast` (Radix Toast) | First real mutation that needs a non-blocking confirmation (Step 1) |
| `SystemBanner` | Maintenance / incident messages reach the workspace (Platform Console incidents API) |
| `Popover`, `Sheet` | Filter pickers that outgrow inline controls |
| `Timeline`, `AvatarStack` | Activity feeds with real data (Steps 1 and 8) |
| `TemplatePreview` | Industry template editor (Step 2) |
| `TracePattern` | Marketing art direction is approved |
| `PageSection`, `SplitLayout`, `StickyActionBar` | Current screens use `Card` + grid layouts; extract if a third screen repeats the pattern |
| `Spinner` | Exists only inside `Button` (`loading`) by design |
