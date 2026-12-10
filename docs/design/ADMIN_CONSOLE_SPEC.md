# Platform Console — Specification

> **Status:** v1.0 (2026-12-10). The Platform Console is a **separate product inside the platform**: its own shell, navigation, permission boundary and audit trail. It manages the SaaS platform — tenants, accounts, plans, configuration, operations and security — and **never grants implicit access to tenant inventory data**.
> Implemented in `apps/web/src/console/` at `/console`. Statuses: [PAGE_INVENTORY.md](PAGE_INVENTORY.md) §4.

---

## 1. Principles

1. **Metadata, not tenant data.** The console sees organizations, accounts, memberships, plans, usage *counts* and events. It never lists items, stock, counts, assets or documents of a tenant.
2. **Exceptional access is a workflow, not a permission.** Support access to tenant data requires explicit authorization, a reason, a defined scope, an expiry, and is audited end-to-end (§7.2).
3. **Every console write is audited** with actor, reason, before/after and request id. Destructive actions require typed confirmation; the most sensitive ones require a second administrator (dual control).
4. **No secrets in the UI.** Connection strings, passwords, tokens, keys and SCRAM hashes are never displayed or returned by console APIs. Configuration shows *status* (configured / missing / failing) and non-secret identifiers only.
5. **Real definitions, real data — or none.** Every metric has a definition and a source. Where no backend exists the console shows the designed panel with “Not connected” or “Sample”, never invented production figures.

## 2. Access model

| Aspect | Rule |
|---|---|
| Who | Accounts with `users.is_platform_admin = true` (database, migration 002). Grant/revoke only by another platform admin with dual control, audited |
| Authentication | Same identity system; **MFA required** for console access (Step 1 follow-up; until then the console shows “MFA not yet enforced” in the security center) |
| Session | Shorter idle timeout (15 min) and re-authentication before sensitive actions |
| Tenant data | None by default. Through support-access grants only (§7.2) |
| Separation | Console routes live under `/console`; console API under `/api/v1/console/*` (to be designed) with its own guards; tenant API never trusts a console session |
| UI enforcement | The frontend hides the console from non-admins for clarity only. The API and PostgreSQL enforce the boundary |

## 3. Shell and visual language

- **Ink chrome:** sidebar and top bar use `console-chrome` tokens; content area uses the standard surfaces. Instantly distinguishable from a tenant workspace.
- **Reversed logo + “Console” badge**; environment chip (Development · Staging · Production) colour-coded (neutral · warning · danger outline) so nobody mistakes production.
- Top bar: global console search (organizations, users, audit ids), alerts, admin menu (my admin profile, sign out).
- Navigation groups: **Overview · Tenants · Commercial · Operations · Trust · Configuration**.
- Dense data styling (compact rows by default), 24 h timestamps with UTC offset, ids in mono.

## 4. Global overview `/console`

| # | Spec |
|---|---|
| 1 Purpose | One screen to answer: is the platform healthy, how is it used, is anything risky happening? |
| 2 Users | Platform admins |
| 3 Journey | Open → scan health and alerts → drill into an organization, incident or security event |
| 4 Hierarchy | Service health strip (live) → KPI row (organizations total / active / suspended, users total / active 30 d) → charts (organizations by industry, plan distribution, growth) → security events → system alerts → recent admin actions |
| 5 Layout | 12-col; health strip full width; KPI row 5 tiles; charts 6/6; events 7 + alerts 5 |
| 6 Navigation | Every tile links to a filtered directory; health strip → System health |
| 7 Components | HealthStrip, KpiTile, Chart, EventList, AlertList, AuditExcerpt, AvailabilityBanner |
| 8 Charts | Organizations by industry (horizontal bar: Restaurants, Pharmacies, Universities, Factories, Other); plan distribution (stacked bar, not pie); new organizations per week (column, 12 weeks) |
| 9 Primary | — (overview) |
| 10 Secondary | Time range (7/30/90 d); export snapshot |
| 11–12 | — |
| 13 Loading | Health strip “Checking…”; tiles skeleton |
| 14 Empty | Fresh platform: zero values shown as 0 with “No organizations yet” |
| 15 Error | Per-widget error; health strip shows “API unreachable” in danger |
| 16 Denied | Non-admin: PermissionState “Platform administrators only” (no hint of data) |
| 17 Mobile | Health strip as list, KPIs 2-col, charts stacked |
| 18–19 | Default (UI_UX_BLUEPRINT §5) |
| 20 A11y | Charts with summaries and table views; health status text + icon |

**Metric definitions** (shown in tooltips):

| Metric | Definition | Source | Status |
|---|---|---|---|
| Total organizations | Rows in `organizations` not deleted | console API | 🎨 awaiting console API |
| Active organizations | Status `active` and ≥ 1 sign-in by a member in last 30 days | console API + auth events | 🎨 |
| Suspended organizations | Status `suspended` | console API | 🎨 |
| Total users | Rows in `users` | console API | 🎨 |
| Active users (30 d) | Distinct users with a successful sign-in in last 30 days | auth events (Step 1 phase 5) | 🎨 |
| Organizations by industry | Count by selected template | Step 2 | 🎨 |
| Subscription distribution | Count by plan | Phase 3 | 📋 |
| Platform usage | Stock movements and count lines per day (counts only) | Step 4/7 | 🎨 |
| **API health** | `GET /health` | live | ✅ |
| **Service readiness** | `GET /health/ready` → database check with latency (no storage check exists yet) | live | ✅ |
| Security events | Failed sign-in bursts, lockouts, admin grants, support access | Step 1 phase 5 | 🎨 |

## 5. Tenants

### 5.1 Organization directory `/console/organizations`
- **Table:** Organization (name, slug in mono) · Industry · Plan · Status (Active / Suspended / Pending deletion) · Members · Branches · Created · Last activity. Filters: status, industry, plan, created range, activity; search by name/slug/id/owner email.
- **Row actions:** Open, Copy id. Bulk actions: none (deliberately — suspensions are individual decisions).
- Empty: “No organizations yet.” Mobile: cards.

### 5.2 Organization detail `/console/organizations/:id`
- **Header:** name, slug, status badge, industry, plan, created, id (copy).
- **Tabs:**
  - **Summary** — owners (names + emails), member counts by role, branches count, usage counts (items, movements 30 d, sessions) — *counts only*, last activity.
  - **Members** — name, email, role, status (metadata; no tenant content).
  - **Subscription** — plan, entitlements, limits vs usage, history (Phase 3: billing).
  - **Configuration** — template, locale, feature flags overrides.
  - **Activity** — console-visible events (sign-ins count, admin changes, suspensions).
  - **Support access** — grants for this organization (history and active).
- **Actions:**
  - **Suspend** (danger): reason* (category + text), effective now / at date, notify owners (switch), typed confirmation of the slug. Effect explained: members cannot sign in to this organization; data retained; reversible.
  - **Reactivate**: reason*, confirmation.
  - **Change plan** (Phase 3 entitlements): plan, effective date, reason.
  - **Request support access** (§7.2).
  - Deletion is **not** a console button in Phase 1 (data retention/legal process — owner decision).

### 5.3 User directory `/console/users` and detail `/console/users/:id`
- **Directory:** Name · Email · Status (Active / Locked / Suspended / Unverified) · Memberships count · MFA · Last sign-in · Created. Filters: status, MFA, platform admin, last sign-in.
- **Detail:** profile (name, email, locale, verified), **memberships across organizations** (organization, role, status), **security state** (MFA, failed attempts, lockout until, password last changed), **sessions** (device, approx. location, created, last seen; Revoke / Revoke all), **auth events** (sign-ins, failures, resets).
- **Actions:** Suspend account (reason*, typed email confirmation), Reactivate, Unlock (clears temporary lockout, reason*), Force password reset (sends reset email; never sets a password), Revoke sessions. **Never:** view or set a password, impersonate a user.

## 6. Commercial

### 6.1 Plans & entitlements `/console/plans`
- Plan list (Early access, Starter, Team, Organization) with status (draft / active / retired).
- Plan editor: name (AR/EN), description, **entitlements** (max branches, max members, max items, history retention days, features: assets, scanning, insights, API access), visibility.
- Changes to an active plan show the number of organizations affected and require reason + confirmation.
- Status: definitions 🎨 (stored config, awaiting console API); enforcement 📋.

### 6.2 Subscriptions `/console/subscriptions` (📋 Phase 3)
- Designed panel: subscriptions table (organization, plan, status trialing/active/past due/cancelled, period, seats), upgrade/downgrade workflow (preview of entitlement changes, effective date), billing overview (MRR, invoices).
- **Banner:** “Billing is planned for Phase 3. No payment provider is connected and no payments are processed or simulated.” All actions disabled; no monetary figures shown.

## 7. Trust

### 7.1 Audit & security center `/console/audit`
- **Streams (tabs):** All events · Admin actions · Authentication · Permission changes · Organization status · Security events · Support access.
- **Event row:** time (UTC) · actor (user, or system) · action · target (org/user/plan) · result · request id · IP (partially masked) → Drawer with full JSON diff (before/after), user agent, correlated events.
- **Filters:** time range, actor, organization, action type, result; saved searches; export (CSV) — export itself is audited.
- **Security events:** failed sign-in bursts, lockouts, MFA changes, platform-admin grants, support-access usage, suspicious IP changes — each with severity and status (open / acknowledged / resolved, assignee).
- Integrity: audit storage is append-only (same DB guarantees as `activity_log`); the UI has no edit/delete controls.

### 7.2 Support access `/console/support-access`
The only path from the console to tenant data.

| Element | Rule |
|---|---|
| **Request** | Organization*, **reason*** (ticket reference + text, ≥ 20 chars), **scope*** (one or more: read configuration · read inventory catalog · read stock ledger · read stocktake sessions — *never write by default*; write scope requires dual control and Owner approval), **duration*** (15 min – 24 h, default 1 h), requested by (self) |
| **Authorization** | Tenant **Owner approves** in their workspace (notification + admin page). Emergency path: a **second platform admin** approves with an incident id; the tenant Owner is notified immediately |
| **Grant** | Time-boxed token bound to admin + organization + scope; visible to the tenant in their audit log and an in-app banner (“Platform support has read access until 14:30”) |
| **Expiry** | Automatic at end time; early revoke by requester, approver, or tenant Owner; no extension — a new request is required |
| **Audit** | Request, approval/denial, each access (endpoint, records count), revoke and expiry are logged in both the platform audit and the tenant's activity log |

- **Tabs:** Requests (pending/denied) · Active grants (countdown, scope, revoke) · History.
- **Request dialog** validates all fields; submit disabled until the console API exists (“Support access workflow connects with the console API (to be scheduled after Step 1)”).

### 7.3 Platform administrators `/console/admins`
List of admins (name, email, MFA, granted by, granted at, last console activity). Grant (search user → reason → second admin approval) / Revoke (reason, cannot revoke the last admin). All audited.

## 8. Operations

### 8.1 System health `/console/health`
| Panel | Source | Status |
|---|---|---|
| API | `GET /health` — status, version/uptime if exposed | ✅ live |
| Database | `GET /health/ready` → `checks.database` (status, latency ms) | ✅ live |
| Object storage | Not monitored — the API has no storage readiness check yet | 📋 add `checks.storage` with the storage step |
| Background jobs (pg-boss) | queue depth, failed jobs, oldest waiting | 📋 Step 8 (no job system yet) |
| Error trends | 5xx rate per hour, top error codes | 📋 needs metrics pipeline |
| Performance | p50/p95 latency per route group | 📋 needs metrics pipeline |
| Email delivery | last send status, bounce rate | 📋 |
- Auto-refresh every 30 s (pausable; announces changes politely). Timestamp “Checked 12:04:31”. Shows only status and latency — never hostnames with credentials, connection strings or environment values.

### 8.2 Incidents & maintenance `/console/incidents`
- Incident list (title, severity SEV1–3, status investigating/identified/monitoring/resolved, started, duration, affected services) → detail with timeline updates.
- Scheduled maintenance (window, services, message AR/EN, notify tenants).
- Status message composer → shows as system banner in workspaces (AR/EN required).

## 9. Configuration `/console/config`

Secondary navigation: **Global settings · Feature flags · Industries & templates · Units catalog · Notifications · Email delivery · Integrations (📋) · Branding · Locales.**

| Section | Content | Rules |
|---|---|---|
| Global settings | Registration open/invite-only, default locale, session timeouts, password policy (min length — **not decided**; the field ships empty and sign-up shows 12 characters labelled as a proposal until the owner decides) | Reason required for each change |
| Feature flags | Flag key (mono), description, default, per-organization overrides, rollout % | Changes audited; kill switch flags highlighted |
| Industries & templates | The 4 templates: item types, field definitions (AR/EN), default units, categories; version history | Publishing a template version affects new organizations only (existing ones opt in) |
| Units catalog | Global units and standard conversions | Factor changes don't rewrite history |
| Notifications | Global alert types and default channels | — |
| Email delivery | Provider (dev: Mailpit), sender address, domain verification status, **Send test email** to own address | Secrets shown as “Configured ✓ / Missing” only |
| Branding | Platform name and logo (pending naming decision), support email, legal links | Locked to Credits policy: attribution cannot be removed |
| Locales | Enabled languages (ar, en), default numerals, date formats | — |

## 10. Console-wide states

- **Loading / empty / error / denied:** per UI_UX_BLUEPRINT §5 defaults, with console wording.
- **Not connected:** panels whose backend does not exist show `AvailabilityBanner` with the step that delivers them; tables render column headers and an explanation instead of sample rows, except the Overview where charts may show **Sample**-tagged illustrations.
- **Confirmations:** destructive actions use `ConfirmDialog` with typed confirmation (slug/email) and reason; dual-control actions show “Requires approval by another administrator”.

## 11. Backend contract (to be designed — not implemented)

The console requires a dedicated API surface. Proposed (for the backend design review, not built in this change):

| Endpoint | Purpose |
|---|---|
| `GET /api/v1/console/overview` | Aggregated counts with definitions |
| `GET /api/v1/console/organizations` · `/:id` | Directory and metadata |
| `POST /api/v1/console/organizations/:id/suspend` · `/reactivate` | Status changes with reason |
| `GET /api/v1/console/users` · `/:id` · `POST …/suspend` · `/unlock` · `/revoke-sessions` | Accounts |
| `GET|POST /api/v1/console/support-access` · `POST …/:id/approve` · `/revoke` | Support access workflow |
| `GET /api/v1/console/audit` | Audit streams |
| `GET|PUT /api/v1/console/config/*` | Configuration |

Implementation requires a database role/policy design for platform-level reads that does **not** bypass tenant RLS for tenant tables (owner decision, Step 1 follow-up).
