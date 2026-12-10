# Page Inventory

> **Status:** v1.0 (2026-12-10). Every route of the product: what it is for, who uses it, and its honest implementation status.
> Per-page design specifications: [UI_UX_BLUEPRINT.md](UI_UX_BLUEPRINT.md) §6. Platform Console detail: [ADMIN_CONSOLE_SPEC.md](ADMIN_CONSOLE_SPEC.md).

## Status legend

| Status | Meaning in the running app |
|---|---|
| ✅ **Implemented** | Works end-to-end against the real API (or is purely client-side and complete) |
| 🎨 **Designed — awaiting backend** | The final screen is built in the frontend. It shows a **Preview** banner; any figures are tagged **Sample**; server actions are disabled with the roadmap step that delivers them. Nothing pretends to save |
| 📋 **Planned** | Specified in this package; the route shows a designed “planned” page describing the feature and its phase. Not interactive |

“Step N” refers to `docs/ARCHITECTURE_PLAN.md` §8 (Phase 1). “Phase 2/3” refers to §7 *Postponed*.

**Backend that exists today:** `GET /health`, `GET /health/ready` (database readiness; there is no storage check yet), `GET /api/v1/meta` (product credits). Identity tables exist in the database (migration 002) but there are **no authentication or organization endpoints yet** (Step 1, phases 3–7).

Roles: **O** Owner · **M** Inventory Manager · **S** Warehouse Staff · **A** Auditor · **V** Viewer · **P** Platform administrator · **—** public.

---

## 1. Public website (Site shell)

| Route | Page | Purpose | Roles | Status |
|---|---|---|---|---|
| `/` | Landing | Positioning, the scan → verify → analyze loop, sector proof, call to action | — | 🎨 Implemented as a page; sign-up CTA leads to a registration screen that is awaiting backend |
| `/product` | Product overview | How the system works end-to-end: catalog, ledger, stocktaking, insights | — | 🎨 (static content complete; product screenshots are design previews) |
| `/features` | Features | Capability catalogue grouped by job, each with honesty status | — | 🎨 |
| `/solutions/:sector` | Industry solutions | `restaurants`, `pharmacies`, `universities`, `factories`: terminology, fields, workflows per sector | — | 🎨 |
| `/pricing` | Pricing & plans | Plan structure and entitlements; **no prices or checkout** until billing exists | — | 📋 Phase 3 (billing). Page explains plans are not on sale yet |
| `/about` | About | Mission, product principles, project ownership | — | ✅ (content) |
| `/about/credits` | About & Credits | Official project credits from `GET /api/v1/meta` | all | ✅ **Implemented** (existing page, preserved) |
| `/contact` | Contact | Contact form for sales/support | — | 🎨 Form validates; sending is disabled (“no mail endpoint yet”) |
| `/legal/privacy` | Privacy policy | Data handling, tenant isolation, retention | — | 📋 Content requires owner/legal review — page shows draft structure clearly labelled |
| `/legal/terms` | Terms of service | Terms | — | 📋 Same as above |

## 2. Authentication & onboarding (Auth / Focus shells)

| Route | Page | Purpose | Roles | Status |
|---|---|---|---|---|
| `/sign-in` | Sign in | Email + password sign-in, lockout messaging | — | 🎨 Step 1 (phase 3–4) |
| `/sign-up` | Registration | Create account + organization (atomic, migration 004) | — | 🎨 Step 1 |
| `/forgot-password` | Forgot password | Request reset email (always the same response — no account enumeration) | — | 🎨 Step 1 |
| `/reset-password` | Reset password | Set a new password from an emailed token | — | 🎨 Step 1 |
| `/verify-email` | Email verification | Confirm address; resend | — | 🎨 Step 1 |
| `/invite/:token` | Accept invitation | Join an organization with a role | — | 🎨 Step 1 (migration 004) |
| `/onboarding` | Organization onboarding | 4 steps: organization profile → industry → first branch/locations → invite team | O | 🎨 Steps 1–3 |
| `/onboarding` → step 2 | Industry selection | Choose one of 4 templates; preview of fields and units. Built as step 2 of `/onboarding`, not a separate route | O | 🎨 Step 2 |
| — (menu) | Organization switcher | Switch between memberships | all | 🎨 Step 1 (shown with the current single organization placeholder) |

## 3. Workspace (Workspace shell, `/app`)

### Overview

| Route | Page | Purpose | Roles | Status |
|---|---|---|---|---|
| `/app` | Overview dashboard | Stock health, attention list (low stock, expiring, discrepancies), movement trend, recent activity, quick actions. **System status card is live** (`/health/ready`) | all | 🎨 Step 8 (sample data); system status ✅ |

### Inventory

| Route | Page | Purpose | Roles | Status |
|---|---|---|---|---|
| `/app/inventory` | Inventory register | Search/filter/sort items, stock by location, saved views, bulk actions | all (write: O M) | 🎨 Step 3 |
| `/app/inventory/new` | Create item | Dynamic form from the industry template; units; barcodes | O M | 🎨 Steps 2–3 (validates locally, cannot save) |
| `/app/inventory/:itemId` | Item detail | Summary, stock by location, lots & expiry, barcodes, history | all | 🎨 Steps 3–4 |
| `/app/inventory/:itemId/edit` | Edit item | Same form as create, with change summary | O M | 🎨 Step 3 |
| `/app/inventory/:itemId/history` | Item history | Ledger movements for one item (tab of detail) | all | 🎨 Step 4 |
| `/app/inventory/categories` | Categories | Category tree with drag-free reordering (move up/down) | O M (view: all) | 🎨 Step 3 |
| `/app/inventory/units` | Units & conversions | Units of measure, global conversions, per-item packaging | O M | 🎨 Step 3 |
| `/app/inventory/labels` | Barcodes & labels | Barcode/QR assignment, label sheet PDF | O M | 🎨 Step 5 |

### Stock operations

| Route | Page | Purpose | Roles | Status |
|---|---|---|---|---|
| `/app/stock` | Stock movements | Immutable ledger: every receipt, issue, transfer, adjustment, reversal | all (S: own branches) | 🎨 Step 4 |
| `/app/stock/receive` | Receive stock | Scan or pick items, quantities, lots/expiry, destination | O M S | 🎨 Step 4 |
| `/app/stock/issue` | Issue stock | Consume/dispatch with reason | O M S | 🎨 Step 4 |
| `/app/stock/transfer` | Transfer | Between locations/branches, two-stage (sent/received) | O M S | 🎨 Step 4 |
| `/app/stock/adjust` | Adjustment request | Manual correction with reason and evidence → approval | O M (request), approvers | 🎨 Step 4 |
| `/app/stock/approvals` | Approvals & reconciliation | Pending adjustment / stocktake approvals | O M A | 🎨 Steps 4 & 7 |

### Scanning & stocktaking

| Route | Page | Purpose | Roles | Status |
|---|---|---|---|---|
| `/app/scan` | Scan | Camera / USB / manual lookup → item card with actions | O M S A | 🎨 Step 5 (camera permission flow designed; decoding not wired) |
| `/app/stocktaking` | Stocktaking sessions | Sessions by status, accuracy of last counts | all (create: O M A) | 🎨 Step 7 |
| `/app/stocktaking/new` | Create session | Scope (branch, locations, categories), blind mode, counters, schedule | O M A | 🎨 Step 7 |
| `/app/stocktaking/:sessionId` | Session overview | Progress by location, counters, timeline, actions by stage | O M A (S: assigned) | 🎨 Step 7 |
| `/app/stocktaking/:sessionId/count` | Count (Focus shell) | Mobile-first blind/manual/scan counting per location | O M S A | 🎨 Step 7 |
| `/app/stocktaking/:sessionId/review` | Review discrepancies | Variance list, evidence, recount requests, resolution | O M A | 🎨 Steps 6–7 |
| `/app/stocktaking/:sessionId/reconcile` | Final reconciliation | Approve adjustments into the ledger, summary report | O M A* | 🎨 Step 7 |

\* Auditor approval only if the organization setting allows it (RBAC matrix).

### Assets

| Route | Page | Purpose | Roles | Status |
|---|---|---|---|---|
| `/app/assets` | Asset register | Serialized assets: status, location, assignee | all | 🎨 Step 4 |
| `/app/assets/:assetId` | Asset detail | Identity, serial/QR, assignment, location, status history | all (write: O M) | 🎨 Step 4 |
| — (dialog) | Assign / move asset | Assign to person/location with handover note | O M S | 🎨 Step 4 |
| `/app/assets/maintenance` | Maintenance | Schedules and service history | — | 📋 Phase 2 |

### Organization operations

| Route | Page | Purpose | Roles | Status |
|---|---|---|---|---|
| `/app/locations` | Branches & locations | Branch list → location tree (warehouse → zone → shelf/bin) | all (write: O M) | 🎨 Step 3 |
| `/app/suppliers` | Suppliers | Supplier directory | — | 📋 Not in the approved Phase 1 roadmap |
| `/app/purchasing` | Purchase workflows | Requests and orders | — | 📋 Not in the approved roadmap (would need an owner decision) |

### Insights & reports

| Route | Page | Purpose | Roles | Status |
|---|---|---|---|---|
| `/app/insights` | Reports hub | Report catalogue with descriptions, last run, export | all (S limited) | 🎨 Step 8 |
| `/app/insights/valuation` | Inventory valuation | Value by category/location at a date | O M A V | 🎨 Step 8 |
| `/app/insights/movements` | Movement report | Movements by type, period, location | all | 🎨 Step 8 |
| `/app/insights/variance` | Variance report | Stocktake discrepancies and accuracy over sessions | O M A V | 🎨 Steps 7–8 |
| `/app/insights/expiry` | Expiry report | Lots by expiry window and value at risk | all | 🎨 Step 8 |
| `/app/insights/assets` | Asset report | Assets by status, location, assignee | all | 🎨 Step 8 |
| `/app/insights/activity` | Activity analytics | Who did what, volume over time | O A | 🎨 Step 8 |
| `/app/insights/exports` | Export center | Requested exports with status and download | O M A V | 🎨 Step 8 |
| `/app/insights/trust` | Trust score & predictions | Inventory trust score, forecasts | — | 📋 Phase 2 |

### Notifications

| Route | Page | Purpose | Roles | Status |
|---|---|---|---|---|
| — (panel) | Notification panel | Recent alerts from the top bar | all | 🎨 Step 8 (shows “No notifications — alerts arrive in Step 8”) |
| `/app/notifications` | Alerts & history | All alerts with filters, read state | all | 🎨 Step 8 |
| `/app/notifications/preferences` | Notification preferences | Per-alert channel choices (in-app, email) | all | 🎨 Step 8 |

### Organization administration (`/app/admin`)

| Route | Page | Purpose | Roles | Status |
|---|---|---|---|---|
| `/app/admin` | Organization dashboard | Setup completeness, members by role, branches, usage vs plan, recent admin activity | O | 🎨 Steps 1–3 |
| `/app/admin/profile` | Organization profile | Name, logo, legal name, locale, time zone, currency, numerals | O | 🎨 Step 1 |
| `/app/admin/members` | Members | Members, roles, status, branch scope; suspend/remove | O | 🎨 Step 1 |
| `/app/admin/invitations` | Invitations | Pending/expired invitations; invite, resend, revoke | O | 🎨 Step 1 |
| `/app/admin/roles` | Roles & permissions | Read-only permission matrix for the 5 fixed roles + org options (auditor approval) | O (view: M A) | 🎨 Step 1 (matrix is real product policy, not sample data) |
| `/app/admin/branches` | Branch access | Branch list and which members can act in which branch | O | 🎨 Steps 1 & 3 |
| `/app/admin/industry` | Industry & templates | Template, item types, custom fields (AR/EN labels) | O M | 🎨 Step 2 |
| `/app/admin/inventory` | Inventory configuration | Tracking defaults, adjustment approval rules, low-stock and expiry thresholds | O M | 🎨 Steps 3–4 |
| `/app/admin/units` | Unit configuration | Shortcut to units & conversions | O M | 🎨 Step 3 |
| `/app/admin/notifications` | Organization notification settings | Which alerts exist and who receives them | O | 🎨 Step 8 |
| `/app/admin/audit` | Audit log | Append-only activity log (migration 005) with filters | O A | 🎨 Step 1 (phase 5+) |
| `/app/admin/plan` | Usage & plan | Current plan, entitlements, usage vs limits | O | 📋 Phase 3 (billing) — shows “Early access: no plan limits apply” |
| `/app/admin/data` | Import & export | CSV import with row-level error report; data export | O M | 🎨 Step 3 |

### Personal

| Route | Page | Purpose | Roles | Status |
|---|---|---|---|---|
| `/app/account` | Profile | Name, language, avatar | all | 🎨 Step 1 (language/theme preferences ✅ client-side) |
| `/app/account/security` | Security | Password change, sessions, sign-out everywhere | all | 🎨 Step 1 |
| `/app/account/preferences` | Preferences | Language, theme, density, numerals | all | ✅ Language & theme (localStorage); density 🎨 |

## 4. Platform Console (Console shell, `/console`)

All require **P**. No route shows tenant inventory data. Full specification: [ADMIN_CONSOLE_SPEC.md](ADMIN_CONSOLE_SPEC.md).

| Route | Page | Purpose | Status |
|---|---|---|---|
| `/console` | Platform overview | Organizations, users, industry & plan distribution, service health, security events, alerts | 🎨 (service health ✅ live from `/health/ready`) |
| `/console/organizations` | Organization directory | Search/filter all tenants (metadata only) | 🎨 Step 1+ (console API not designed in backend yet) |
| `/console/organizations/:orgId` | Organization detail | Status, industry, plan, usage counts, members count, activity summary, configuration; suspend/reactivate | 🎨 |
| `/console/users` | User directory | All accounts, status, security state | 🎨 |
| `/console/users/:userId` | User detail | Memberships, sessions, auth events, suspend/recover | 🎨 |
| `/console/plans` | Plans & entitlements | Plan definitions, limits, features | 🎨 (definitions) / 📋 billing Phase 3 |
| `/console/subscriptions` | Subscriptions | Per-organization subscription status, changes; billing overview | 📋 Phase 3 — **no payments are simulated** |
| `/console/config` | Platform configuration | Global settings, feature flags, industries & templates, unit catalogs, locales, branding | 🎨 |
| `/console/config/email` | Email delivery | Provider status, sender identities, test send — **secrets never shown** | 🎨 (Mailpit in dev) |
| `/console/config/integrations` | Integrations | Integration registry | 📋 Phase 3 |
| `/console/health` | System health | API and database (live readiness), storage, jobs, error trends, performance | ✅ API + database live · 📋 storage (no readiness check yet) · 📋 jobs/metrics (no monitoring backend yet) |
| `/console/incidents` | Incidents & maintenance | Incident log, scheduled maintenance, status messages | 🎨 |
| `/console/audit` | Audit & security center | Global audit events, admin actions, auth events, permission changes | 🎨 |
| `/console/support-access` | Support access | Requests, approvals, active grants with scope and expiry | 🎨 |
| `/console/admins` | Platform administrators | Who holds the flag; MFA state; grant/revoke (dual control) | 🎨 |

## 5. System & utility routes

| Route | Page | Purpose | Status |
|---|---|---|---|
| `/design` | Design system preview | Living style guide: brand, tokens, components, patterns, page gallery | ✅ (internal reference; not linked from the product navigation) |
| `/design/brand` · `/design/tokens` · `/design/components` · `/design/patterns` | Preview sections | | ✅ |
| `*` | Not found | Helpful 404 with navigation | ✅ |
| — | Permission denied | Rendered in place when a role lacks access | ✅ component |
| — | Offline / API unreachable | System banner | ✅ (driven by `/health/ready`) |
| Legacy `/inventory`, `/scanning`, `/stocktaking`, `/reports`, `/settings` | Redirects | Old Step-0 routes redirect to their `/app/...` equivalents | ✅ |

## 6. Summary

- **Implemented and working today:** About & Credits, live system/readiness status (workspace overview card, console health), language and theme preferences, design-system preview, 404 and legacy redirects.
- **Designed and built, awaiting backend:** every authentication, onboarding, workspace and console screen listed as 🎨 — each names the roadmap step that will connect it.
- **Planned:** billing/subscriptions and pricing (Phase 3), integrations (Phase 3), trust score and predictions (Phase 2), asset maintenance (Phase 2), suppliers and purchasing (not in the approved roadmap), final legal texts (owner/legal review).
