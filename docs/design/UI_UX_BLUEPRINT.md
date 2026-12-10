# UI / UX Blueprint

> **Status:** v1.0 (2026-12-10). The product's information architecture, navigation, journeys, role experience and the specification of every page.
> Statuses per route: [PAGE_INVENTORY.md](PAGE_INVENTORY.md). Visual language: [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). Console: [ADMIN_CONSOLE_SPEC.md](ADMIN_CONSOLE_SPEC.md).

---

## 1. Sitemap

```
Public site (/)
├── Landing  ·  Product  ·  Features
├── Solutions: Restaurants · Pharmacies · Universities · Factories
├── Pricing (planned)  ·  About  ·  About & Credits  ·  Contact
├── Legal: Privacy · Terms
└── Sign in  ·  Sign up

Auth & onboarding
├── Sign in · Sign up · Forgot password · Reset password · Verify email · Accept invitation
└── Onboarding: Organization → Industry → Branch & locations → Invite team → Workspace ready

Workspace (/app)  — organization members
├── Overview
├── Inventory: Items · Item detail (overview, stock, lots, barcodes, history) · Create/Edit
│             Categories · Units & conversions · Barcodes & labels
├── Stock: Movements ledger · Receive · Issue · Transfer · Adjust · Approvals
├── Scan
├── Stocktaking: Sessions · New session · Session → Count · Review · Reconcile
├── Assets: Register · Asset detail · Maintenance (planned)
├── Locations: Branches → location tree
├── Insights: Reports hub · Valuation · Movements · Variance · Expiry · Assets · Activity · Exports
│             Trust & predictions (planned)
├── Notifications: Alerts · Preferences
├── Organization admin: Dashboard · Profile · Members · Invitations · Roles & permissions
│                       Branch access · Industry & templates · Inventory configuration · Units
│                       Notification settings · Audit log · Usage & plan · Import & export
└── Account: Profile · Security · Preferences

Platform Console (/console) — platform administrators only, separate product
├── Overview
├── Tenants: Organizations · Organization detail · Users · User detail
├── Commercial: Plans & entitlements · Subscriptions (planned)
├── Operations: System health · Incidents & maintenance
├── Trust: Audit & security center · Support access · Platform administrators
└── Configuration: Global settings & flags · Industries & templates · Units catalog
                   Locales · Branding · Email delivery · Integrations (planned)

Utility: /design (living style guide) · 404 · legacy redirects
```

## 2. Navigation architecture

### 2.1 Workspace navigation (sidebar, inline-start)

Grouped by the job, not by the database. Order reflects daily frequency.

| Group | Items | Visible to |
|---|---|---|
| — | **Overview** | all |
| Operate | **Scan** · **Stock** (movements, receive, issue, transfer, adjust) · **Stocktaking** | O M S A (Scan/Stock hidden for V; Stock write actions hidden for A) |
| Catalog | **Inventory** · **Assets** · **Locations** | all |
| Analyze | **Insights** | all (S sees operational reports only) |
| Organization | **Admin** (owner area) | O (M and A see the subset they may use: templates/inventory config for M; audit log for A) |

- **Header:** org switcher (sidebar top) · breadcrumbs · global search (`/` or `Ctrl K` opens the command palette) · notifications bell · language · theme · user menu (account, preferences, sign out, About & Credits).
- **Badges in nav** count only real things (pending approvals, unread alerts); never decorative.
- **Collapsed rail** (lg, user choice) shows icons with tooltips; the mark replaces the logo.
- **Tablet (md):** sidebar becomes an overlay drawer opened by a menu button.
- **Mobile:** a **bottom bar** with the 4 most frequent destinations for the role (S: Scan · Stock · Count · More; O/M: Overview · Inventory · Scan · More); “More” opens the full navigation sheet. This is a different structure, not a shrunk sidebar.
- **Focus flows** (counting, receiving on mobile, onboarding) hide all navigation and show an explicit Exit with an unsaved-work guard.

### 2.2 Console navigation

Ink sidebar with a persistent **Console** badge and an environment chip (Development / Staging / Production). Groups: Overview · Tenants · Commercial · Operations · Trust · Configuration. A link “Open my workspace” appears only if the admin also has memberships — leaving the console is explicit. No tenant inventory route exists in the console.

### 2.3 Routing rules

- Every page has a stable URL; filters, sort, tab and pagination live in the query string (shareable, back-button safe).
- Detail panels open as routes (`/app/inventory/:id`) — deep-linkable; on xl+ they may render beside the list.
- Destructive or long flows confirm before leaving with unsaved changes.
- Unknown routes → 404 inside the correct shell; routes the role cannot use → permission state inside the shell (not a 404, not a redirect loop).

## 3. User journeys

### J1 — First run (Owner)
Landing → Sign up (name, email, password, organization name) → verify email → **Onboarding**: organization profile (language, currency, time zone) → **industry** (4 template cards showing their fields and units) → first branch and location tree (suggested by template, editable) → invite team (email + role, skippable) → **Workspace ready** checklist on the Overview (add items or import CSV, print labels, run first stocktake).

### J2 — Receive a delivery (Warehouse Staff, mobile)
Bottom bar **Scan** → scan the first barcode → item card → “Receive” → quantity, lot/expiry (pre-filled from GS1 DataMatrix if present), destination location → keep scanning → review list → submit → receipt reference + undo window (reversal entry, not deletion).

### J3 — Blind stocktake (Manager → Staff → Auditor)
Manager creates session (scope, blind mode, counters, start time) → expected quantities snapshotted at start → Staff open **Count** on phones: location by location, scan or search, enter counted quantity, never see expected quantity → Manager watches progress by location → **Review**: variances sorted by value impact (C++ engine), recount requests to a different counter → **Reconcile**: approver (O/M, or A if allowed) approves → adjustments written to the ledger → variance report.

### J4 — Investigate a discrepancy (Auditor)
Notification “Variance above threshold” → Variance report → item → history tab (movements during the count window highlighted) → audit log entries for the people involved → export evidence.

### J5 — Expiring stock (Pharmacy manager)
Overview attention list “12 lots expire within 30 days” → Expiry report filtered → issue / transfer to a branch that consumes faster → alert cleared automatically when quantity reaches zero.

### J6 — Team administration (Owner)
Admin → Members → Invite (email, role, branch scope) → invitation pending → accepted → member appears; change role (confirm, audited) → last-owner protection explained if trying to demote the only owner.

### J7 — Platform support case (Platform admin)
Console → Organizations → search tenant → detail shows metadata only → “Request support access” → reason, scope (read-only configuration / read-only inventory / …), duration (max 24 h) → approval by tenant Owner (or second platform admin for emergencies, policy-defined) → time-boxed grant, banner in tenant's audit log → automatic expiry; every read is audited.

### J8 — Platform incident (Platform admin)
Console overview shows **Database: not ready** (live) → System health detail → open incident, set status message → tenants see the system banner → resolve → incident timeline kept.

## 4. Role-based experience

The UI adapts to the role **for clarity only**; the API and PostgreSQL row-level security enforce every rule (see `docs/ARCHITECTURE_PLAN.md` §6 and §13). The frontend never assumes it is the security boundary.

| Experience | Owner | Inventory Manager | Warehouse Staff | Auditor | Viewer |
|---|---|---|---|---|---|
| Landing page after sign-in | Overview | Overview | **Scan** (mobile) / Overview | Stocktaking | Overview |
| Overview emphasis | Health, value, setup progress, approvals | Attention list, approvals, movements | My tasks: assigned counts, pending receipts | Variances, sessions, accuracy | Read-only figures |
| Item create/edit | ✔ | ✔ | hidden | hidden | hidden |
| Receive / issue / transfer | ✔ | ✔ | ✔ (own branches) | hidden | hidden |
| Adjustment request | ✔ | ✔ | — | — | — |
| Create stocktake | ✔ | ✔ | — | ✔ | — |
| Count | ✔ | ✔ | ✔ | ✔ | — |
| Approve adjustments | ✔ | ✔ | — | ✔ if org allows | — |
| Reports & export | ✔ | ✔ | operational reports only | ✔ | ✔ (view + export) |
| Audit log | ✔ | — | — | ✔ | — |
| Organization admin | ✔ (all) | templates, inventory config, units | — | audit log only | — |

Rules for adapted UI:
- **Hide** navigation destinations a role can never use; **disable with reason** actions a role could use in a different context (e.g. “Approve — requires Inventory Manager or Owner”, “Only branches you are assigned to”).
- A role switch (owner changes someone's role) takes effect on the next request; the UI refreshes permissions on focus.
- **Preview-as-role** (design preview only, not in production builds of the product): the Step-0 frontend has no session yet, so a clearly labelled switcher in the top bar lets reviewers see each role's navigation. It changes presentation only.

## 5. Shared page defaults

To keep every specification complete without repeating boilerplate, each page in §6 defines all 20 fields; where a field says **“Default”**, the following applies exactly.

| # | Field | Default |
|---|---|---|
| 13 | Loading | Skeleton of the final layout (header renders immediately; tables show 8 ledger-row skeleton rows; figures show bar placeholders). After 10 s: “Still loading…” with cancel/retry |
| 14 | Empty | First-use `EmptyState` with the page's purpose and first permitted action; filtered-empty compact state with “Clear filters” |
| 15 | Error | `ErrorState` in the content region (shell stays usable): what failed, retry, reference id; validation errors inline; 409 conflicts show “changed by someone else — review” |
| 16 | Permission denied | `PermissionState` inside the shell: required role(s), current role, “Ask an Owner” (names Owners when the API provides them). Never a blank page or a 404 |
| 17 | Mobile | Single column; tables become stacked record cards with the 3 most important fields + chevron; filters move to a bottom sheet; primary action becomes a sticky bottom button |
| 18 | RTL | Mirror layout via logical properties; sidebar on the right; numeric columns aligned to inline-end (left); codes in `<Ltr>`; time axes right→left; directional icons mirrored |
| 19 | LTR | Sidebar left; numeric columns right-aligned; Latin overline uppercase; dates `d MMM yyyy` |
| 20 | Accessibility | One `h1`; landmarks; skip link; all controls keyboard-operable with visible focus; table semantics with sortable headers announcing state; status by icon + text; live region for async results; 24 px targets (44 px on touch flows) |

Status banner rule (all 🎨 pages): an `AvailabilityBanner` under the page header — “Preview — this page is designed but not yet connected. Figures marked Sample are illustrative. Connects in Step N.” Server actions are disabled with that reason.

---

## 6. Page specifications

Format: **1 Purpose · 2 Users · 3 Journey · 4 Hierarchy · 5 Layout · 6 Navigation · 7 Components · 8 Tables/charts · 9 Primary · 10 Secondary · 11 Fields · 12 Validation · 13 Loading · 14 Empty · 15 Error · 16 Denied · 17 Mobile · 18 RTL · 19 LTR · 20 A11y.**

### 6.1 Public site

#### Landing `/`
1. Explain in 5 seconds what the product does and for whom; convert to sign-up or contact.
2. Prospects (owners/managers of restaurants, pharmacies, universities, factories); returning users looking for Sign in.
3. Arrive → read headline → see product in context (frame-corner hero visual of the count screen) → pick a sector → sign up / contact.
4. Headline + subhead + 2 CTAs → proof strip (sectors, principles — no fake logos or customer counts) → the loop Scan → Verify → Analyze (→ Predict → Optimize marked “next phases”) → sector cards → stocktaking deep dive → trust section (tenant isolation, audit trail, AR/EN) → final CTA → footer with credits.
5. Site shell; 12-col; hero 7/5 split (text / product visual) on lg, stacked on mobile; sections alternate `bg` and `surface`, one ink section for the trust story.
6. Header: Product · Solutions (menu with 4 sectors) · Pricing · About · Sign in · **Get started**. Sticky, gains border after scroll.
7. SiteHeader, Hero with FrameCorners, LoopDiagram, SectorCard ×4, FeatureRow, TrustPanel, CTASection, SiteFooter.
8. None (no fake charts); product visuals are real component renders labelled “Product preview”.
9. Get started → `/sign-up`.
10. Talk to us → `/contact`; Sign in; Explore sector.
11. —  12. —
13. Static; fonts swap without layout shift (font-display swap, size-adjusted fallbacks).
14. —  15. —  16. —
17. Hero stacks (text, CTAs full-width, then visual); sector cards horizontal scroll-snap; header collapses to menu sheet.
18. Headline in Arabic is written, not translated literally; hero visual mirrors its layout (sidebar right) while the mark does not mirror.
19. Default.
20. Hero visual has descriptive alt text; CTAs are links styled as buttons; reduced motion removes the trace animation.

#### Product `/product`, Features `/features`
1. Product: the system end-to-end (catalog → ledger → stocktaking → insights). Features: capability catalogue with honest status chips.
2. Evaluators. 3. From landing “How it works”.
4. Product: 4 chapters with sticky chapter nav. Features: grouped list (Catalog, Stock, Stocktaking, Scanning, Insights, Administration, Platform) — each feature: name, one-line value, status chip (Available / In development / Planned).
5. Site shell; reading width for text, 12-col for visuals; chapter nav as inline-start rail on xl.
6. Chapter nav scroll-spies with `aria-current`.
7. ChapterNav, FeatureGroup, StatusBadge, ProductPreview frames.
8. None. 9. Get started. 10. Contact; sector links.
11–16. — (static content). 17. Chapter nav becomes a horizontal chip scroller at top.
18–19. Default. 20. Status chips have text, not colour only.

#### Industry solutions `/solutions/:sector`
1. Show a sector its own vocabulary: e.g. Pharmacies — lots, expiry, DataMatrix, controlled items; Universities — assets, labs, custody; Restaurants — ingredients, units & conversions, waste; Factories — raw materials, WIP locations, spare parts.
2. Sector prospects. 3. Landing → sector card → here → sign up with industry pre-selected (`/sign-up?industry=pharmacy`).
4. Sector headline → 3 pains → how the template solves them (fields, units, workflows) → sample item form (rendered from the template preview) → CTA.
5. Site shell, 12-col; template preview card 5 cols.
6. Sector switcher tabs at top (links).
7. SectorHero, PainList, TemplatePreview (real component in read-only mode), CTA.
8. None. 9. Start with this template. 10. Other sectors.
11–16. —; unknown sector → 404.  17. Default.  18–19. Default.  20. Tabs are links (`aria-current="page"`).

#### Pricing `/pricing` (📋)
1. Describe how plans will work without selling anything. 2. Evaluators.
3. → Contact for early access.
4. Notice “Plans are not on sale yet — early access is free while billing is built (Phase 3)” → plan structure table (Starter / Team / Organization) with **entitlement types** (branches, users, items, history retention) and no prices → FAQ.
5. Site shell; 3-column comparison on lg; stacked on mobile with sticky plan name.
6. Default. 7. PlanComparison, Notice, FAQ (Accordion).
8. Comparison table with `scope` headers. 9. Request early access → `/contact`. 10. —
11–16. —  17. Plans stack; table becomes per-plan cards.  18–19. Default.  20. Comparison checkmarks have text alternatives (“Included”).

#### About `/about`, About & Credits `/about/credits` (✅)
1. About: mission and principles. Credits: official project credits (existing, preserved byte-for-byte in meaning; `GET /api/v1/meta`).
2. Everyone. 3. Footer link / user menu.
4. Credits: project name, category, tagline, “Original Project Concept and Direction”, contributor list — as provided by the API, with the Arabic official wording in `bdi`.
5. Site shell (public) or workspace shell (signed-in), reading width.
6. Default. 7. CreditsCard (existing), ProjectFacts.
8. None. 9. — 10. Back.
11–12. —  13. Skeleton lines.  14. — 15. API unreachable → local credits fallback from `@scanflow/shared` with notice (existing behaviour).  16. —
17. Default.  18. Official Arabic wording verbatim.  19. Default.  20. Headings structure; `bdi` for names.

#### Contact `/contact` (🎨)
1. Reach the team. 2. Prospects, customers.
3. Fill → validate → *submit disabled*: “Messages can't be sent from the site yet — email us at the address published by the owners” (address is an owner decision; placeholder shows “to be published”).
4. Form (left 7 cols) + what happens next (right 5).
5. Site shell, reading width. 6. Default.
7. Form, TextField, Select, Textarea, Checkbox (consent), Button.
8. None. 9. Send (disabled with reason). 10. —
11. Name*, work email*, organization, sector (select), topic (sales / support / partnership), message* (20–2000), consent to be contacted*.
12. Email format; message length; consent required; errors inline on blur and on submit with error summary.
13. —  14. —  15. Default (future send failure).  16. —
17. Single column.  18–19. Default.  20. Error summary focused on submit; fields linked with `aria-describedby`.

#### Legal `/legal/privacy`, `/legal/terms` (📋)
1. Legal texts. Until owner/legal approval the page shows a clearly labelled **draft outline** (headings only: data we process, tenant isolation, retention, sub-processors, rights) — no invented legal commitments.
2–20. Reading layout, table of contents rail, last-updated date, print stylesheet; otherwise Default.

### 6.2 Authentication & onboarding (Auth shell, 🎨 Step 1)

Shared: split layout — form panel (inline-start, 480 px max) and brand panel (ink, trace pattern, vertical logo, one product statement). Brand panel hidden below lg. Forms never clear input on error; password fields have show/hide; paste allowed; `autocomplete` attributes set (`email`, `current-password`, `new-password`, `one-time-code`). Submit shows inline spinner and disables double-submit. Because the API does not exist yet, submit validates and then shows the `NotConnected` inline notice — never a fake success.

#### Sign in `/sign-in`
1. Access the workspace or console. 2. All users.
3. Email + password → (Step 1) workspace or org chooser if several memberships; platform admins get a choice “Console / Workspace”.
4. Logo → title “Sign in” → form → forgot link → sign-up link.
5. Auth shell. 6. Back to site link.
7. TextField, PasswordField, Checkbox (“Keep me signed in on this device”), Button, InlineNotice.
8. — 9. Sign in. 10. Forgot password; Create account.
11. Email*, Password*, remember device.
12. Email format; password required. Server (Step 1): generic “Email or password is incorrect” (no enumeration); lockout “Too many attempts. Try again in N minutes.”
13. Button spinner.  14. —  15. Network error notice above form; lockout notice with remaining time.  16. Suspended account: “This account is suspended. Contact your organization owner.”
17. Brand panel hidden; logo above form.  18. Form aligned right; email/password inputs `dir="ltr"`.  19. Default.
20. Errors announced; focus moves to first invalid field; no CAPTCHA puzzle (rate limiting server-side).

#### Sign up `/sign-up`
1. Create account and organization in one step (atomic registration, migration 004).
2. New owners. 3. → verify email → onboarding.
4. Title → form in two groups (You / Your organization) → terms consent → submit.
5. Auth shell. 6. Sign-in link.
7. TextField, PasswordField with strength meter (length-based, no composition rules), Select (industry, optional, pre-filled from query), Checkbox.
8. — 9. Create account. 10. Sign in instead.
11. Full name* (2–100), work email*, password* (≥ 12 chars, not equal to email), organization name* (2–120), industry (optional), terms*.
12. As listed; password meter shows “length 12+” requirement live.
13–16. As sign-in.  17. Single column.  18–19. Default.  20. Strength meter has text (“Strong enough”).

#### Forgot / Reset password, Verify email, Accept invitation
- **Forgot** `/forgot-password`: email field → always “If an account exists, we sent a link” (no enumeration). Resend after 60 s countdown (announced politely).
- **Reset** `/reset-password?token=`: new password + confirm; token invalid/expired state with “Request a new link”.
- **Verify** `/verify-email?token=`: auto-verifies; states: verifying (spinner), verified (continue), expired (resend), already verified.
- **Invitation** `/invite/:token`: shows organization name, inviter, role, expiry → sign in or create account to accept → decline option. States: valid, expired, revoked, already a member, signed in as a different email (switch account).
All other fields per the shared auth default; Default for 17–20.

#### Onboarding `/onboarding` (Focus shell, Owner)
1. Turn an empty organization into a working workspace in < 10 minutes.
2. Owner right after sign-up. 3. Steps: **Organization** → **Industry** → **Locations** → **Team** → Ready.
4. Stepper (top) → step title + why it matters → step content → Back / Continue (sticky footer) → “Skip for now” where optional.
5. Focus shell; reading width; industry step uses a 2×2 card grid with a live template preview panel.
6. Stepper steps are links to completed steps only; Exit saves progress (Step 1+).
7. Stepper, RadioCardGroup, TemplatePreview, LocationTreeEditor (add/rename/nest with buttons, no drag required), InviteRows, Button.
8. — 9. Continue / Finish. 10. Back, Skip, Exit.
11. Organization: display name*, legal name, country*, currency*, time zone*, language*, numerals. Industry: template* (Restaurants/Pharmacies/Universities/Factories). Locations: branch name*, location tree (name, type warehouse/zone/shelf/bin). Team: rows of email + role + branch scope.
12. Required as starred; unique location names per parent; valid emails; can't invite yourself; role ≠ Owner (ownership transfer is a separate flow).
13–16. Default. 17. Stepper becomes “Step 2 of 4” text + progress bar; template preview below cards.
18. Stepper flows right→left. 19. Default. 20. Stepper is an ordered list with `aria-current="step"`; card radios are real radio inputs.

### 6.3 Workspace

#### Overview `/app` (🎨 Step 8; system status ✅)
1. Answer “Is my inventory healthy and what needs me now?” in one screen.
2. All roles, content per role (§4). 3. Sign-in → glance → act on attention items → drill down.
4. Page header (greeting-free: “Overview” + scope selector branch/all) → **Attention list** (actionable counts: low stock, expiring ≤ 30 d, open discrepancies, pending approvals) → **KPI strip** (stock value, items below minimum, last stocktake accuracy, movements this week) → **Stock health** chart (stacked bar: in stock / low / out / expired by category) + **Movement trend** (14-day line: receipts vs issues) → **Recent activity** → **System status** card (live) → Quick actions (role-based: Receive, Issue, Start count, Add item).
5. 12-col: KPI strip full width (4 × 3 cols); charts 8 + attention list 4; activity 8 + system/quick actions 4. xl adds more breathing room, not more cards.
6. Each KPI and attention row links to the filtered register/report.
7. PageHeader, ScopeSelect, KpiTile (value, unit, delta vs previous period, definition tooltip, Sample tag), AttentionList, Chart (ECharts), ActivityFeed, SystemStatusCard, QuickActions, AvailabilityBanner.
8. Stock health: horizontal stacked bar per category (semantic colours). Movement trend: two-series line (chart-1 receipts, chart-2 issues) with accessible table toggle.
9. Role's top quick action (e.g. Receive). 10. Change scope; customise (planned).
11–12. —
13. Default; system status shows “Checking…”.
14. New org: “Workspace ready” setup checklist replaces charts (add items, import CSV, locations, invite team, first count).
15. Widget-level errors (one widget failing doesn't break the page).
16. Viewer: no quick actions.
17. Attention list first, then KPIs as 2×2, charts full-width with horizontal scroll disabled (simplified), activity last; bottom bar visible.
18. Time axis right→left; KPI deltas keep arrow semantics (up = increase) with mirrored layout.
19. Default.
20. Each chart has a heading, summary sentence and “View as table”; KPI tiles are links with full accessible names (“Stock value 182,400 EGP, sample data”).

#### Inventory register `/app/inventory` (🎨 Step 3)
1. Find any item fast and see stock health across locations. 2. All (write O M).
3. Search/scan → filter → open item / bulk action.
4. Header (title, item count, Add item, Import) → saved-view tabs (All, Low stock, Expiring, Out of stock, Archived) → filter bar (search, category, location, item type, tracking mode, status) → data grid → pagination.
5. Full-width grid; on 2xl selecting a row opens detail pane at 5 cols.
6. Row click → item detail; `Enter` on focused row; query string keeps filters.
7. Tabs, FilterBar, SearchField (with scan-to-search button), DataTable (TanStack), Badge, StockLevelBar, RowActions (DropdownMenu), BulkActionBar, Pagination.
8. Columns: Item (image, name, SKU in mono) · Category · Type · On hand (tabular, unit) · Min · Health (bar + label) · Locations count · Expiry nearest (lot items) · Updated. Sortable, column visibility, density toggle. Sticky header and first column.
9. Add item. 10. Import CSV, Export view, Print labels (selected), Archive (selected).
11. — 12. —
13. Default (skeleton rows). 14. First use: “Your catalog is empty” + Add item / Import CSV (template download). Filtered: clear filters.
15. Default. 16. Write actions hidden for S A V.
17. Cards: name + SKU, on-hand with unit, health badge; filter bottom sheet; scan FAB.
18. Default; SKU/barcodes `<Ltr>`; numeric columns left-aligned. 19. Default.
20. Grid is a `<table>`; selection checkboxes labelled with item name; bulk bar announced (“3 selected”).

#### Item create / edit `/app/inventory/new`, `/:id/edit` (🎨 Steps 2–3)
1. Capture an item correctly the first time with fields from the industry template.
2. O M. 3. Inventory → Add item → sections → save → item detail.
4. Header (Create item / Edit “Name”) → form sections: **Identity** (name AR/EN, SKU, type, category) · **Tracking** (quantity/lot/serial) · **Units** (base unit, packaging conversions) · **Stock rules** (min, reorder point, expiry warning days) · **Codes** (barcodes, generate internal QR) · **Template fields** (dynamic) · **Media** → sticky action bar.
5. Reading width 720 + section index rail on xl.
6. Unsaved-changes guard; section index jumps.
7. Form (react-hook-form + zod), TextField, Select, Combobox, RadioGroup, NumberField, UnitConversionEditor, BarcodeListEditor, FileDrop, DynamicField renderer, StickyActionBar.
8. Conversion table (unit, factor, barcode).
9. Save item (disabled until Step 3: “Saving items is available after Step 3 — your input stays on this page”). 10. Cancel; Save & add another (same rule).
11. Name (EN)* / Name (AR), SKU* (unique), item type*, category, tracking mode*, base unit*, conversions (unit, factor > 0), min quantity ≥ 0, reorder point ≥ min, expiry warning days (lot only), barcodes (EAN-13/UPC/Code128/QR/DataMatrix, checksum validated), template fields per definition.
12. zod schema per field definition; inline on blur, summary on submit; duplicate barcode in form flagged; tracking mode change warns about implications.
13–16. Default (16: S A V see PermissionState).
17. Sections become an accordion-free long form with sticky bottom Save; section index becomes a “Jump to” select.
18. Arabic name field `dir="rtl"`, English `dir="ltr"`, SKU/barcode `dir="ltr"`. 19. Default.
20. Required fields marked with text “(required)”, not only asterisk; error summary links to fields.

#### Item detail `/app/inventory/:itemId` (🎨 Steps 3–4)
1. Everything about one item: identity, where it is, what happened to it.
2. All. 3. From register/scan/alert → inspect → act (receive/issue/transfer/adjust/print label).
4. **Record header**: image, name, SKU, category, type, health badge, on-hand total with unit, actions → tabs: **Overview** (stock by location table, min/reorder, recent movements) · **Lots & expiry** (lot items) / **Serials** (serial items) · **Codes & labels** · **History** (ledger) · **Details** (all fields).
5. 8/4: tabs content 8, side panel 4 (key facts, rules, last count, created/updated by).
6. Tabs in URL (`?tab=history`). Prev/next item from the list context.
7. RecordHeader, Tabs, DataTable, Timeline (history), BarcodeView (bwip-js render), DescriptionList, ActionMenu.
8. Stock by location; lots (lot, expiry with countdown badge, qty, location); history (date, type, qty ±, location, user, reference). Sparkline of on-hand (30 d).
9. Role primary: Receive (S) / Edit (O M). 10. Issue, Transfer, Adjust, Print label, Archive, Copy link.
11–12. — 13–16. Default; 404 inside shell for unknown/other-tenant ids (same response — no existence leak).
17. Header compact, tabs become scrollable chips, side panel moves under header as a facts list.
18. ± quantities keep sign before number in both directions (`−12` isolated LTR). 19. Default.
20. Tabs keyboard (arrows); history table caption.

#### Categories `/app/inventory/categories`, Units `/app/inventory/units`, Labels `/app/inventory/labels` (🎨)
- **Categories:** tree list with expand/collapse, item counts, Add child / Rename / Move up/down / Move to… (dialog, no drag requirement) / Archive (only when empty). Validation: unique name per parent, max depth 4. Mobile: drill-down list. A11y: `role="tree"` with arrow-key navigation.
- **Units & conversions:** two panels — unit catalogue (name AR/EN, symbol, dimension: count/mass/volume/length) and conversions (from, to, factor). Validation: factor > 0, no cycles with inconsistent factors (warn), symbol unique. Template units are locked (badge “From template”).
- **Barcodes & labels:** choose items (search/selection from register) → label template (size: 50×25 mm, A4 sheets 3×8) → preview rendered with bwip-js → Generate PDF (disabled until Step 5). Fields: copies per item, show price (no), show expiry (lot items).
Other fields: Default.

#### Stock movements `/app/stock` (🎨 Step 4)
1. The immutable ledger: trust comes from seeing every change. 2. All (S scoped to branches).
3. Filter by date/type/item/location/user → open movement → reverse (creates a reversal entry).
4. Header + quick actions (Receive, Issue, Transfer, Adjust) → type segmented filter (All, Receipts, Issues, Transfers, Adjustments, Reversals) → filters → ledger table → per-day grouping.
5. Full width; movement detail in a Drawer (inline-end).
6. Default. 7. SegmentedControl, FilterBar, DataTable with day group rows, Drawer, Badge (type), Ltr (references).
8. Columns: Time · Reference · Type · Item · Qty (± tabular, unit) · From → To · Lot · User · Status (posted / pending approval / reversed).
9. Receive (or role primary). 10. Export, Reverse (O M; reason required; confirm).
11. Reverse dialog: reason* (10–500). 12. Cannot reverse a reversal or a stocktake adjustment (explained).
13–16. Default. 17. Cards grouped by day; type icon + qty prominent.
18. “From → To” arrow mirrors (←). 19. Default. 20. Day group headers are table row headers.

#### Receive / Issue / Transfer / Adjust `/app/stock/{receive|issue|transfer|adjust}` (🎨 Step 4)
1. Record a physical movement quickly and correctly. 2. O M S (adjust: request O M).
3. Choose location → scan/search lines → quantities (lots/expiry/serials as needed) → review → post.
4. Header with movement type and location context → **line builder** (scan field always focused on desktop; search; lines table) → summary panel (lines, total units, warnings) → Post.
5. 8/4 on lg (lines / summary); Focus shell on mobile.
6. Unsaved guard; after post → movement detail with “Record another”.
7. ScanInput (wedge-aware, debounced), Combobox (item search), LineTable (editable cells), LotPicker, SerialPicker, NumberField, Select (reason), Textarea (note), SummaryPanel, Button.
8. Lines: Item · Unit (with conversion) · Qty · Lot/Expiry · Serials · Remove.
9. Post receipt / Post issue / Send transfer / Submit for approval (disabled until Step 4). 10. Save draft (local only, labelled), Clear.
11. Receive: destination*, supplier ref, lines (qty > 0, lot + expiry for lot items, serial per unit for serial items). Issue: source*, reason* (consumption, sale, waste, damage, other + note). Transfer: from*, to* (≠ from), lines. Adjust: location*, item*, counted/new qty or delta*, reason*, evidence (photo), note*.
12. Quantities > 0 and ≤ available for issue/transfer (live check Step 4); expiry ≥ today for receipt (warn if < warning days); unit conversion shows base-unit result; duplicate scans increment quantity (configurable).
13–16. Default; 16 for A V.
17. Focus shell: big scan button, current line card, stepper qty (+/−, 44 px), swipe-free remove button, sticky Post.
18. Default; quantity steppers: “−” at inline-start, “+” at inline-end. 19. Default.
20. Scan results announced (“Added Paracetamol 500 mg, quantity 2”); error beep is optional and never the only signal.

#### Approvals `/app/stock/approvals` (🎨 Steps 4 & 7)
1. Decide pending adjustments and stocktake results. 2. O M (A if allowed).
3. Queue → open request → evidence → approve / reject with comment.
4. Review pattern: list (inline-start 5 cols: request, requester, value impact, age) + detail (7 cols: lines, before/after, evidence, history) + decision bar.
5. Review layout; mobile: list → detail page.
7. ReviewList, DiffTable, EvidenceGallery, DecisionBar, Dialog (reject reason).
8. Before/after table with value impact.
9. Approve. 10. Reject (reason*), Request info.
11–12. Reject reason 10–500; requester cannot approve own request (shown disabled with reason).
13–20. Default.

#### Scan `/app/scan` (🎨 Step 5)
1. Identify anything by its code and act on it. 2. O M S A.
3. Open → camera permission → scan → item/lot/asset card → action.
4. Viewfinder with frame corners (the brand graphic in function) → last result card → recent scans list → input mode switch (Camera / Scanner / Manual).
5. Focus shell on mobile; on desktop a 5/7 split (viewfinder / result).
6. Result card links to item/asset detail.
7. CameraViewfinder, PermissionPrompt, SegmentedControl (mode), ManualCodeInput, ResultCard, RecentList.
8. — 9. Scan (start camera). 10. Torch, switch camera, manual entry.
11. Manual code*. 12. GS1 parsing preview (GTIN, lot, expiry) shown before lookup.
13. Camera initialising state. 14. No scans yet: instructions per mode. 15. Camera blocked: instructions per browser + manual fallback; not found code: “No item with this code — Add item (O M)”.
16. V: PermissionState.
17. Primary layout. 18. Viewfinder not mirrored; result card RTL. 19. Default.
20. Live region announces results; manual mode is fully keyboard-operable; camera is never required.

#### Stocktaking sessions `/app/stocktaking` (🎨 Step 7)
1. Plan, run and track counts. 2. all (create O M A).
3. List → create / open session.
4. Header + New session → status tabs (Active, Scheduled, In review, Completed) → session cards (name, scope, mode blind/visible, progress %, counters avatars, variance count, dates) → completed sessions table with accuracy.
5. Active sessions as 2-column cards (they are few and important); history as table.
7. SessionCard (ProgressBar by locations), Tabs, DataTable, Badge.
8. History: Session · Scope · Items · Accuracy % · Value variance · Completed · By.
9. New session. 10. Export history.
13–20. Default; empty: explain blind counting and snapshot reconciliation in two sentences + New session.

#### New session `/app/stocktaking/new`
1. Define a count precisely. 3. Name → scope → mode → team → schedule → create.
4. Form sections with live **scope summary** panel (locations, estimated items).
7. Form, LocationTreeSelect, CategoryMultiSelect, Switch (blind), MemberMultiSelect, DateTimeField.
9. Create session (disabled until Step 7). 11. Name*, branch*, locations* (≥1), categories (optional), blind mode (default on), allow recount by same counter (off), counters* (≥1), start at, approver role.
12. Start ≥ now; counters must have access to the branch.
Other fields: Default.

#### Session overview `/app/stocktaking/:id`
1. Run the session: progress, who counts where, what's next.
4. Stage rail (Draft → Counting → Review → Reconciled) → progress by location (table with bars) → counters → movements during the count (count since snapshot) → actions for current stage.
7. StageRail, ProgressTable, AvatarList, Callout (movements during count).
9. Stage-dependent: Start counting / Close counting → Review / Reconcile. 10. Add counter, Cancel session (reason).
Other: Default.

#### Count `/app/stocktaking/:id/count` (Focus shell, mobile-first)
1. Count fast and accurately without bias. 2. assigned counters.
3. Pick location → scan item → enter counted qty → next → submit location.
4. Location header with progress (12 / 40 items) → scan/search → current item card (name, SKU, unit; **never expected qty in blind mode**) → qty stepper with keypad → counted list for this location → Submit location.
7. ScanInput, ItemCard, QuantityKeypad, CountList, ConfirmDialog.
9. Save count line (local queue until Step 7 — labelled “Saved on this device only”). 10. Skip item, Mark location empty, Note.
11. Counted qty* (≥ 0, integer unless unit allows decimals). 12. Large deviations from the previous count of the same counter are confirmed (non-blind only).
17. This is the mobile design; desktop centres it at 480 px.
20. Keypad buttons ≥ 44 px; all actions keyboard-operable; announces “Counted 12 boxes”.
Other: Default.

#### Review `/app/stocktaking/:id/review`, Reconcile `/:id/reconcile`
- **Review**: variances sorted by absolute value impact; filters (over/under, location, counter); each row: item, expected (visible here), counted, variance (qty, %, value), counters, movements during count; actions: Accept count, Request recount (assign different counter), Investigate (opens history). Chart: variance distribution by category (bar). Mobile: list → detail.
- **Reconcile**: summary (items counted, accuracy %, net value variance), list of adjustments to be posted, approver decision with comment; after posting: variance report link. Approve disabled with reason when the role/org setting disallows.
Other fields: Default.

#### Assets `/app/assets`, `/app/assets/:id` (🎨 Step 4)
- **Register**: grid columns Asset tag (mono) · Name · Serial · Status (In use / In storage / Under repair / Retired / Lost) · Location · Assigned to · Last verified. Views by status. Primary: Add asset (O M). Mobile cards.
- **Detail**: header with QR/tag, status, location, assignee; tabs Overview · Assignment history · Location history · Verification (counts) · Documents. Actions: Assign/return (dialog: person, location, handover note, condition), Move, Change status (reason), Print tag. Validation: serial unique per item; retired assets can't be assigned.
Other fields: Default.

#### Locations `/app/locations` (🎨 Step 3)
1. Model where stock physically lives. 4. Branch list (cards with address, locations count, members) → selecting a branch shows its **location tree** (warehouse → zone → shelf → bin) with item counts and a detail panel (type, capacity note, barcode label).
7. BranchList, Tree (role="tree"), DetailPanel, Dialog (add/rename), LabelPrint.
9. Add branch / Add location (O M). 12. Unique name per parent; can't delete a location with stock (archive instead, explained).
17. Branch list → tree as drill-down pages. Other: Default.

#### Insights hub `/app/insights` and reports (🎨 Step 8)
- **Hub**: report catalogue grouped (Stock, Counting, Assets, Activity) as list rows with description, last generated, Open. Export center link.
- **Report template** (valuation, movements, variance, expiry, assets, activity): parameters bar (date/range, branch, category, grouping) → summary figures (≤ 4) → primary chart chosen per question (valuation: bar by category + total; movements: stacked bar per week by type; variance: accuracy line across sessions + variance by category; expiry: timeline/heat strip by week with value at risk; assets: stacked bar status × location; activity: line of events by role) → detail table → Export CSV / PDF (disabled until Step 8).
- Every figure on these pages carries a **Sample** tag until connected; definitions in tooltips (e.g. “Stock value = Σ on-hand × current unit cost”).
- **Exports**: table of export jobs (type, parameters, requested by, status queued/running/ready/failed, expires) — empty with explanation until Step 8.
Other fields: Default.

#### Notifications `/app/notifications`, `/preferences` (🎨 Step 8)
- Alerts list: tabs Unread / All; each alert: severity icon + label, title, context (item/location), time, action link; mark read/unread; bulk mark read. Empty: “No alerts yet — alerts are generated from Step 8.”
- Preferences: matrix of alert types (low stock, expiry, discrepancy, approval requested, invitation accepted) × channels (in-app, email) as switches with labels; organization defaults shown.
Other fields: Default.

#### Organization admin `/app/admin/*` (🎨 Step 1+; Owner unless noted)
- **Dashboard** `/app/admin`: setup checklist (profile, industry, locations, members, first count) with completion; members by role (bar); branches; pending invitations; usage vs plan (“Early access — no limits”); recent admin activity (audit excerpt). Cards link to the sections.
- **Profile**: display name*, legal name, logo upload (SVG/PNG ≤ 1 MB), country, currency (ISO 4217; changing warns about valuation), time zone, default language, numerals (Latin / Arabic-Indic). Save disabled until Step 1.
- **Members**: table Name · Email (Ltr) · Role · Branch scope · Status (active/suspended/invited) · Last active. Actions: Change role (dialog with permission diff), Edit branch scope, Suspend/Reactivate, Remove. **Last-owner rule** surfaced: “An organization must keep at least one active Owner” (matches DB trigger).
- **Invitations**: table Email · Role · Invited by · Sent · Expires · Status; Invite (email*, role*, branch scope, message), Resend, Revoke. Validation: not already a member; role ≠ Owner.
- **Roles & permissions**: read-only matrix (5 roles × capabilities, from §6 of the architecture plan — real policy, no Sample tag) + org option “Auditors may approve stocktake adjustments” (switch, Owner). Explains that roles are fixed in Phase 1.
- **Branch access**: matrix members × branches with checkboxes (Owner/Manager rows show “All branches”).
- **Industry & templates** (O M): current template, item types, field definitions (key, label AR/EN, type, required, options), categories defaults; Add field dialog with live preview of the item form.
- **Inventory configuration** (O M): default tracking mode per item type, low-stock rule, expiry warning days, adjustment approval threshold (value/qty), negative stock policy (block/warn).
- **Units**: link to units page with organization defaults.
- **Notification settings**: who receives which alerts (roles/specific members).
- **Audit log** (O A): append-only table Time · Actor · Action · Target · Branch · IP (masked) · Details (diff drawer); filters; export. Notes: entries cannot be edited or deleted (DB-enforced).
- **Usage & plan** (📋): current plan “Early access”, entitlements table showing “Not enforced yet”.
- **Import & export** (O M): CSV import wizard — upload → column mapping → validation report (row-level errors) → import (disabled until Step 3); template downloads per industry; full data export request.
Navigation: secondary vertical nav (inline-start, inside content) on lg; select menu on mobile. Permission: M and A see only their subset; other entries hidden. Other fields: Default.

#### Account `/app/account`, `/security`, `/preferences`
- **Profile**: full name*, avatar, language (✅ client), email (read-only, change via verification).
- **Security**: change password (current*, new* ≥ 12), active sessions list (device, location approx., last active, Sign out), Sign out everywhere — disabled until Step 1.
- **Preferences** (✅ partly): language, theme (light/dark/system), density (compact/default/comfortable 🎨), numerals.
Other fields: Default.

### 6.4 Platform Console
Specified in [ADMIN_CONSOLE_SPEC.md](ADMIN_CONSOLE_SPEC.md) with the same 20-field structure.

### 6.5 Utility
- **Not found**: inside the current shell; “Page not found” + links to Overview / previous page; search field.
- **Design preview** `/design`: tabs Brand · Tokens · Components · Patterns · Pages; theme and language switch to test both directions; not linked from product navigation; labelled “Design system reference”.
