# ScanFlow — Technical Architecture & MVP Plan

**ScanFlow** · Universal Smart Inventory & Asset Management Platform
*Scan Smarter. Manage Better.*
Original Project Concept and Direction: **ScanFlow Project Team**

> Status: **Approved (v0.2, 2026-12-06; re-confirmed 2026-12-09)** — architecture and MVP scope approved by the project owners with the refinements recorded in §0.
> Starting point: the project folder was empty; there is no existing code to preserve.
> Implementation progress is tracked in §12.

---

## 0. Approved refinements (2026-12-06)

These decisions override anything below that conflicts with them.

> **2026-12-09:** the project owners re-issued the same ten refinements unchanged. Every point below was checked against this document and is already reflected in §2–§11; no design change was needed. Step 0 was re-verified on that date (see §12).

1. **Stack confirmed:** React + TypeScript (web), Node.js + TypeScript (API), PostgreSQL (single source of truth), modular monolith, dedicated C++ engine for algorithmic work. Scalable without unnecessary complexity.
2. **Initial industry templates:** Restaurants, Pharmacies, Universities, Factories (§5.2). Each organization customizes its copy independently.
3. **Critical inventory requirements — part of the initial architecture:**
   append-only stock movement history · complete count history · blind stocktaking · reconciliation of movements that happen during an active count · unit conversions · CSV onboarding import · barcode/QR label generation and printing · approval workflows for inventory adjustments · full audit logs.
   **Historical movements are never overwritten. Corrections are new transactions** (reversal + replacement, §5.1).
4. **C++ engine:** limited to real algorithmic needs — hash tables (reconciliation), priority queues (audit prioritization), graphs (future transfer optimization), searching/sorting only where a custom algorithm adds real value. **No LRU cache or other structure without a demonstrated need.** The engine never persists data and is never a second source of truth.
5. **Database security:** organization isolation via PostgreSQL RLS, organization-scoped policies, least-privilege DB roles, and automated tests proving cross-organization access is impossible (§9).
6. **Project direction:** both an **academic project** demonstrating meaningful data structures and a **product designed for future commercial SaaS**. Maintainability and practical function win over showing complexity.
7. **Approach:** MVP first. No AI image recognition, predictive analytics, offline sync or RFID yet — only the architectural hooks for them.
8. **Hosting:** local development environment only for now; deployment-ready design (12-factor config, containerizable services) without choosing a production provider.
9. **Team, contributors and deadlines:** not invented — placeholders until the project owners confirm them.
10. **Credits:** all project credits, ownership attribution, branding and the About & Credits page are preserved (see `docs/CREDITS.md`).

---

## 1. Concept analysis

ScanFlow is a multi-tenant SaaS built on five pillars: **SCAN → VERIFY → ANALYZE → PREDICT → OPTIMIZE**. The real differentiators are not CRUD; they are:

1. **Adaptive Inventory Engine** — one data model that serves a pharmacy, a university and a restaurant without forking the code.
2. **Verification loop** — stocktaking + discrepancy detection + Trust Score + Self-Auditing. This is what turns a stock list into a *trusted* stock list.
3. **Decision support** — predictions and transfer recommendations, built on top of the movement history that steps 1–2 collect.

Consequence for planning: **everything intelligent depends on a clean, append-only movement ledger and on verification history.** If the MVP records those correctly from day one, Phase 2 features become analysis on existing data instead of a rewrite.

---

## 2. Technical challenges

| # | Challenge | Why it is hard | Proposed approach |
|---|-----------|----------------|-------------------|
| 1 | Adaptive fields per industry | Fixed columns don't fit; pure EAV tables are slow and painful to query | Core columns for universal fields + `JSONB attributes` validated against per-tenant **field definitions** (see §5.2) |
| 2 | Bulk stock vs. individual assets | A box of paracetamol and a microscope behave differently | Each item type has a **tracking mode**: `quantity`, `lot` (batch + expiry), or `serial` (one record per physical asset) |
| 3 | Counting while stock moves | Sales/consumption during a stocktake corrupt the comparison | Snapshot expected quantities at session start; reconcile `counted − (snapshot + movements during session)` per location |
| 4 | Multi-tenant data isolation | One bug leaking another organization's data is fatal for a SaaS | `organization_id` on every tenant table + **PostgreSQL Row-Level Security** as a second line of defense behind application checks |
| 5 | Browser camera scanning | `BarcodeDetector` API is missing in Safari/Firefox; camera requires HTTPS | `zxing-wasm` (works everywhere), native API when available, plus USB/Bluetooth "keyboard wedge" scanners and manual entry |
| 6 | Real-world barcodes | Duplicate barcodes, items with no barcode, GS1 codes carrying lot + expiry (pharma DataMatrix) | Barcode→item lookup table allowing multiple codes per item; GS1 Application-Identifier parser; internal QR label generation for unlabeled assets |
| 7 | Visual AI counting | Overlapping/hidden items can't be counted from a photo; each customer's products are unique | Treat AI as *suggestions* with confidence; always routed to human review; never auto-adjusts stock (Phase 2) |
| 8 | Predictions with little data | New tenants have no history | Every prediction returns `data_sufficiency`; below threshold the UI says "insufficient data" instead of a number |
| 9 | Offline sync conflicts | Two devices edit the same record offline | Restrict offline to **append-only** operations (scans, counts) — these merge without conflicts. Client-generated UUIDs + idempotency keys from day one (Phase 3 feature, Phase 1 design) |
| 10 | Arabic + English, RTL/LTR | Layout mirroring, mixed-direction text, localized labels for *custom* fields | CSS logical properties (`ms-*`, `me-*`), `dir` on `<html>`, i18n for UI strings **and** bilingual labels stored on field definitions |
| 11 | C++ engine integration | Native code in a web stack adds build/deploy complexity, especially on Windows | Isolated engine with a narrow JSON interface; PostgreSQL stays the single source of truth (see §4.3) |
| 12 | Trustworthy audit trail | Auditors need tamper-evident history | Append-only `activity_log` and `stock_movements`; no UPDATE/DELETE permissions for the app role on those tables |

---

## 3. Additional requirements

These were not in the original brief. Status after the 2026-12-06 review:

- **Units of measure & conversions** (kg/g, box → unit) — ✅ **approved, MVP**.
- **CSV import for onboarding** — ✅ **approved, MVP** (Excel later).
- **Barcode/QR label generation & printing** — ✅ **approved, MVP** (printable PDF label sheets).
- **Item tracking modes** (quantity / lot / serial) — **MVP** (see challenge #2).
- **Valuation method** — MVP uses weighted average cost; FIFO later.
- **Approval workflows for inventory adjustments** — ✅ **approved, MVP**: manual adjustments and stocktake results go through `approval_requests` (configurable thresholds per organization); nothing changes stock until approved.
- **Blind counting** — ✅ **approved, MVP** option per session.
- **Movements during active counts** — ✅ **approved, MVP** (challenge #3).
- **Assets lifecycle** (check-out/check-in to employees, disposal, depreciation) — Phase 2.
- **Suppliers & purchase orders** — only supplier records in MVP; POs later.
- **Notifications channels** (in-app, email; SMS/WhatsApp later).
- **Subscription/billing & plan limits** — postponed; design `organizations.plan` field now.
- **Regulatory scope** (controlled drugs, medical device traceability) — explicitly **out of scope**; ScanFlow is not a certified pharmacy/medical system. Should be stated in the product.
- **Data retention, backups, export-all-my-data** — needed before any real customer.
- **Non-functional targets** — expected tenants, items per tenant, concurrent counters, browser/device support. *Placeholder — to be provided by the project owners.*
- **Context** — ✅ decided: academic project + foundation for a future commercial SaaS.
- **Team size, contributors, timeline** — *Placeholder — to be confirmed by the project owners. Not to be invented.*

---

## 4. System architecture

### 4.1 Overview — modular monolith (not microservices)

```
                ┌──────────────────────────── Clients ────────────────────────────┐
                │  Web app (React PWA, desktop + mobile, AR/EN, RTL/LTR)          │
                │  Camera scanner · USB/BT scanner · offline count queue (Ph.3)   │
                └───────────────────────────────┬─────────────────────────────────┘
                                                │ HTTPS · REST/JSON · JWT
┌───────────────────────────────────────────────▼───────────────────────────────────────────┐
│ API — Node.js + TypeScript (modular monolith)                                             │
│  auth · orgs · rbac · templates/fields · catalog · locations · stock ledger · scanning   │
│  stocktaking · alerts · reports · audit-log      [Ph.2] trust · self-audit · predictions  │
│        │ shared Zod schemas (packages/shared) — same validation on client & server        │
│        ├── Job queue (pg-boss on PostgreSQL): alerts, scheduled audits, report exports    │
│        └── Engine adapter ──► C++ ScanFlow Engine (reconciliation, ranking, graph opt.)   │
└───────┬───────────────────────────────┬───────────────────────────────┬──────────────────┘
        │                               │                               │ (Phase 2)
 ┌──────▼──────┐               ┌────────▼────────┐             ┌─────────▼─────────┐
 │ PostgreSQL  │               │ Object storage  │             │ AI service        │
 │ (RLS, JSONB)│               │ S3 / SeaweedFS  │             │ Python + FastAPI  │
 │ source of   │               │ images, exports │             │ vision, forecasts │
 │ truth       │               └─────────────────┘             └───────────────────┘
 └─────────────┘
```

**Why a modular monolith:** one deployable, one database, clear module boundaries enforced by folder structure and import rules. Modules can be extracted later if load demands it. Microservices at MVP stage would multiply cost without benefit.

### 4.2 Recommended stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Frontend | React 18 + TypeScript + Vite | Requested; fast tooling |
| Styling / UI | Tailwind CSS + Radix UI primitives + own design tokens | Accessible components, RTL via logical utilities |
| Data fetching | TanStack Query + React Router | Caching, optimistic updates, offline-friendly |
| Tables / charts | TanStack Table · Apache ECharts | Enterprise tables; charts with RTL support |
| i18n | react-i18next + `Intl` formatters | AR/EN, number/date formatting |
| Scanning | `zxing-wasm` + native `BarcodeDetector` fallback | Cross-browser barcode/QR/DataMatrix |
| PWA / offline | Workbox + IndexedDB (Dexie) | Phase 3, but service worker scaffold in MVP |
| API | Node.js 22 + Fastify + TypeScript | Fast, schema-first, shares types with frontend |
| Validation | Zod (shared package) | One schema → client form validation + server validation + API docs |
| DB access | Drizzle ORM (or Kysely) + SQL migrations | Full control over Postgres features (RLS, JSONB, partial indexes) |
| Database | PostgreSQL 16 | Requested; JSONB + RLS are key to the design |
| Auth | Own implementation: Argon2id, short-lived JWT access token + rotating httpOnly refresh cookie | No vendor lock-in; standard, auditable |
| Jobs | pg-boss | Queue on Postgres → no Redis needed in MVP |
| Files | S3-compatible (SeaweedFS locally; any S3 provider in production — code uses the S3 API only) | Item photos, shelf images, exports |
| Reports | CSV streaming; PDF via server-side HTML→PDF (Playwright) | AR/EN fonts and RTL render correctly in PDF |
| C++ engine | C++20, CMake, nlohmann/json, GoogleTest | See §4.3 |
| AI (Phase 2) | Python + FastAPI; detection model and/or vision-LLM API | Python is where the CV/ML ecosystem lives |
| Dev/ops | pnpm monorepo, Docker Compose, GitHub Actions, Vitest, Playwright | Reproducible setup, tests in CI |

### 4.3 The C++ engine — where it earns its place

C++ is used **only for compute-heavy, well-bounded algorithms**, never for CRUD or database access. The API sends a JSON batch, the engine returns JSON. Initial integration: a CLI process (`scanflow-engine reconcile < input.json`) — simplest and cross-platform; can later become a Node N-API addon if latency matters.

Rules for the engine (approved 2026-12-06):

- **Stateless.** Input in, result out. It never connects to PostgreSQL and never stores data — the API persists results.
- **Only real algorithmic needs.** A data structure is added only when a concrete operation needs it. No LRU cache or other structure without a demonstrated performance or functional need.
- **Standard library first.** `std::unordered_map`, `std::priority_queue`, `std::sort` are used by default; a custom implementation is written only when a benchmark or a functional requirement justifies it, and that justification is documented next to the code.
- **Academic value through documentation, not decoration.** Each component documents its complexity (time/space), why the structure was chosen, and has tests + a benchmark.
- **Verifiable.** Engine results are cross-checked against a simple TypeScript reference implementation in tests.

| Data structure / algorithm | Real use in ScanFlow | Phase |
|---|---|---|
| **Hash table** | Stocktake reconciliation: index expected stock by `(item, lot, location)`, apply movements that happened during the count, stream counted entries → O(n + m) detection of missing / surplus / unexpected / duplicate entries | 1 |
| **Sorting** | Discrepancy report ordered by absolute value impact, so reviewers see the costliest variances first | 1 |
| **Priority queue (heap)** | Self-Auditing Engine: top-K highest-risk items/locations to audit first, under a time budget | 2 |
| **Searching** (binary search on time-sorted series) | Only if profiling shows SQL window queries are insufficient for consumption analysis; otherwise PostgreSQL does it | 2 (conditional) |
| **Graph** (branches = nodes, transport cost/time = edges) | Multi-branch transfer recommendations: shortest paths + min-cost flow vs. purchase cost | 3 |
| **File handling** | Engine JSON I/O; CSV import/export lives in the API (streaming) | 1 |

> Note: the TypeScript API also uses maps/sets/sorting in ordinary code — that's normal. The table above lists where these structures are a *design decision*, not decoration.

### 4.4 Repository layout (proposed)

```
scanflow/
├─ apps/
│  ├─ web/            React PWA
│  └─ api/            Fastify API (src/modules/<module>/{routes,service,repo,schemas}.ts)
├─ packages/
│  └─ shared/         Zod schemas, types, permission constants, industry template definitions
├─ engine/            C++ engine (CMake, src/, tests/)
├─ services/ai/       (Phase 2) Python FastAPI
├─ db/migrations/     SQL migrations + RLS policies + seed templates
├─ docs/              Architecture, ADRs, API docs, CREDITS.md
└─ docker-compose.yml Postgres, SeaweedFS (S3), Mailpit
```

---

## 5. Database design

### 5.1 Principles

- **Every tenant table has `organization_id`** + RLS policy `organization_id = current_setting('app.org_id')`.
- **UUID v7 primary keys** (sortable, client-generatable → offline-ready).
- **Stock is never edited directly.** Quantities change only by inserting a row in `stock_movements` (append-only ledger). `stock_levels` is a cached projection updated in the same transaction, and can be rebuilt from the ledger at any time.
- **Corrections are new transactions.** A wrong movement is never updated or deleted: a `reversal` movement (`reverses_movement_id` → original, opposite quantity) is inserted, followed by the corrected movement. Enforced by DB privileges (the app role has no UPDATE/DELETE on ledger tables) and by a trigger that rejects UPDATE/DELETE even for privileged roles.
- **Quantities are stored in the item's base unit** (`numeric(18,4)`); the entered unit and quantity are kept on the movement for traceability; conversions come from `unit_conversions`.
- **Soft delete** for master data (`archived_at`), never for ledger/audit rows.
- `created_at / updated_at / created_by` on all master data.

### 5.2 Adaptive Inventory Engine — how it works

```
industry_templates ──(copied at onboarding)──► item_types ──► field_definitions
                                                   │
                                                 items  (core columns + attributes JSONB)
```

1. Platform ships **industry templates**. Initial set (approved):
   - **Restaurants** — ingredients, quantities, units (kg/g/L/ml/box), storage location, expiry dates; tracking mode `lot` for perishables.
   - **Pharmacies** — medicines, barcode (GS1), batches, expiry dates, manufacturer; tracking mode `lot`.
   - **Universities** — equipment, serial numbers, departments, building/room, assigned employee, condition; tracking mode `serial`.
   - **Factories** — raw materials, spare parts, production inventory (WIP/finished goods), warehouses, product codes, min stock, suppliers; mixed `quantity`/`lot`/`serial`.

   Templates are versioned seed data containing item types, field definitions, default alerts, dashboard widgets, terminology (e.g., "Ingredient" vs "Asset").
2. When an organization picks an industry, the template is **copied** into its own `item_types` + `field_definitions`. From then on, the org's admin can add/rename/hide fields and create new item types — without affecting other tenants or the template.
3. A field definition has: `key`, `label_en`, `label_ar`, `data_type` (text, number, decimal, date, boolean, select, multi-select, user, location, url), `required`, `unique`, `options`, `validation` (min/max/regex), `show_in_list`, `searchable`, `sort_order`.
4. Item custom values are stored in `items.attributes` (JSONB) and validated server-side by a Zod schema **built dynamically** from the field definitions. GIN index on `attributes` for filtering.
5. Universal concepts that drive logic are **not** custom fields: name, SKU, barcodes, unit, tracking mode, min/max stock, cost, expiry (on lots), serial (on assets), location. This keeps alerts/reports/AI working identically across industries.

### 5.3 Core tables (Phase 1)

**Identity & tenancy**

| Table | Key columns |
|---|---|
| `users` | id, email (unique), password_hash, full_name, locale, is_platform_admin, last_login_at |
| `organizations` | id, name, slug, industry_code, default_locale, currency, timezone, plan, settings JSONB |
| `memberships` | id, organization_id, user_id, role (`owner`, `inventory_manager`, `warehouse_staff`, `auditor`, `viewer`), status, branch_scope UUID[] (null = all) |
| `refresh_tokens` | id, user_id, token_hash, expires_at, revoked_at, device_info |
| `invitations` | id, organization_id, email, role, token_hash, expires_at, accepted_at |

**Adaptive catalog**

| Table | Key columns |
|---|---|
| `industry_templates` | code, version, name_en, name_ar, definition JSONB (platform-level, not tenant) |
| `item_types` | id, organization_id, name_en, name_ar, tracking_mode (`quantity`/`lot`/`serial`), icon, template_code |
| `field_definitions` | id, organization_id, item_type_id (null = all types), key, label_en, label_ar, data_type, required, is_unique, options JSONB, validation JSONB, sort_order, archived_at |
| `categories` | id, organization_id, parent_id (tree), name_en, name_ar |
| `units` | id, organization_id, code, name_en, name_ar, dimension (`mass`, `volume`, `count`, `length`) |
| `unit_conversions` | id, organization_id, item_id (null = global, e.g. kg→g), from_unit_id, to_unit_id, factor — item-specific rows cover packaging (1 box = 24 units) |
| `suppliers` | id, organization_id, name, contact JSONB |
| `items` | id, organization_id, item_type_id, category_id, name, sku, base_unit_id, min_stock, max_stock, reorder_qty, unit_cost, image_key, attributes JSONB, archived_at |
| `item_barcodes` | id, organization_id, item_id, code, symbology, unit_id (pack size), is_primary — unique (org, code) |

**Locations & stock**

| Table | Key columns |
|---|---|
| `branches` | id, organization_id, name, address, geo |
| `locations` | id, organization_id, branch_id, parent_id (tree: warehouse → zone → shelf/bin, building → room), type, code, name |
| `lots` | id, organization_id, item_id, lot_number, expiry_date, manufactured_at — unique (item, lot_number) |
| `assets` | id, organization_id, item_id, serial_number, asset_tag (QR), location_id, assigned_user_id, condition, status, purchase_date, warranty_until, attributes JSONB |
| `stock_levels` | organization_id, item_id, lot_id, location_id, quantity, last_counted_at, last_movement_at — PK (item, lot, location) |
| `stock_movements` | id, organization_id, item_id, lot_id, asset_id, from_location_id, to_location_id, quantity (base unit), entered_quantity, entered_unit_id, unit_cost, type (`receipt`, `issue`, `transfer`, `adjustment`, `count_adjustment`, `waste`, `return`, `reversal`), reverses_movement_id, reason, approval_request_id, reference_type/id, performed_by, occurred_at, recorded_at, client_op_id (idempotency) — **append-only** |
| `approval_requests` | id, organization_id, kind (`stock_adjustment`, `stocktake_result`), payload JSONB, value_impact, status (`pending`, `approved`, `rejected`, `cancelled`), requested_by, decided_by, decided_at, decision_note — requester cannot approve their own request |
| `label_print_jobs` | id, organization_id, template (size/layout), entity_type, entity_ids, symbology (`qr`, `code128`, `datamatrix`), file_id, created_by |

**Stocktaking**

| Table | Key columns |
|---|---|
| `stocktake_sessions` | id, organization_id, branch_id, name, scope JSONB (locations/categories), status (`draft`→`in_progress`→`review`→`pending_approval`→`approved`/`rejected`/`cancelled`), blind boolean (counters never receive expected quantities from the API), started_at, snapshot_at, created_by, approval_request_id |
| `stocktake_expected` | session_id, item_id, lot_id, location_id, expected_qty (snapshot) |
| `stocktake_counts` | id, session_id, item_id, lot_id, asset_id, location_id, counted_qty, method (`scan`, `manual`, `ai_suggestion`), counted_by, device_id, counted_at, client_op_id — **append-only** |
| `stocktake_lines` *(computed at review; recomputable from snapshot + counts + ledger)* | session_id, item_id, lot_id, location_id, expected_qty, movements_during, counted_qty, variance, variance_value, status (`match`, `missing`, `surplus`, `unexpected`, `duplicate_scan`), resolution (`accept`, `recount`, `ignore`), resolved_by |

**Alerts, audit, files**

| Table | Key columns |
|---|---|
| `alert_rules` | id, organization_id, type (`low_stock`, `expiry`, `discrepancy`, …), config JSONB, enabled |
| `alerts` | id, organization_id, rule_id, type, severity, entity_type/id, message_key, data JSONB, status (`open`, `acknowledged`, `resolved`), created_at |
| `activity_log` | id, organization_id, user_id, action, entity_type, entity_id, before JSONB, after JSONB, ip, user_agent, created_at — **append-only** |
| `files` | id, organization_id, storage_key, mime, size, uploaded_by, purpose |

**Phase 2+ (designed now, built later):** `trust_scores` (item/location, score, factors JSONB, computed_at), `audit_recommendations`, `consumption_stats` (daily aggregates), `forecasts`, `vision_jobs` / `vision_detections` (image, bbox, label, confidence, review_status), `maintenance_schedules`, `transfer_recommendations`, `branch_routes` (graph edges), `sync_batches`.

### 5.4 Counting while stock moves (reconciliation rule)

Business doesn't stop during a stocktake, so the comparison must account for it:

1. At session start, `stocktake_expected` stores the **snapshot** of `stock_levels` for the session scope, with `snapshot_at`.
2. Each count entry records `counted_at` per `(item, lot, location)`.
3. At review time, for each key: `expected_at_count_time = snapshot_qty + Σ movements in that location with snapshot_at < occurred_at ≤ last counted_at for that key`.
4. `variance = counted_qty − expected_at_count_time`. Movements recorded *after* the last count of a key don't affect its variance.
5. Lines where movements happened during counting are flagged `moved_during_count` so reviewers can request a recount if timing is doubtful.
6. Approved variances become `count_adjustment` movements via `approval_requests` — never by editing levels.

The C++ engine performs steps 3–5 with hash tables: O(E + M + C) for E expected rows, M movements, C counts.

### 5.5 Key indexes

- `items (organization_id, sku)` unique, `item_barcodes (organization_id, code)` unique, `items USING GIN (attributes)`, trigram index on `items.name` for search.
- `stock_movements (organization_id, item_id, occurred_at)`, `lots (organization_id, expiry_date)` for expiry alerts.
- Partial index `stock_levels WHERE quantity <= min_stock` via a view for low-stock queries.

---

## 6. Modules and relationships

```
            ┌────────┐   ┌──────────────┐
            │  Auth  │──►│ Orgs & RBAC  │──────────────► Activity Log (every write)
            └────────┘   └──────┬───────┘
                                │ industry selection
                       ┌────────▼──────────┐
                       │ Adaptive Templates│ (item types, fields, units)
                       └────────┬──────────┘
          ┌─────────────────────┼─────────────────────┐
   ┌──────▼─────┐        ┌──────▼──────┐       ┌──────▼──────┐
   │ Locations  │◄──────►│   Catalog   │◄─────►│  Scanning   │ (barcode → item/lot/asset)
   └──────┬─────┘        └──────┬──────┘       └──────┬──────┘
          └──────────┬──────────┘                     │
              ┌──────▼──────────┐                     │
              │  Stock Ledger   │◄──────────┐         │
              │ (movements)     │           │         │
              └──────┬──────────┘   adjustments on    │
                     │              approval          │
          ┌──────────▼───────────┐  ┌───────┴─────────▼───┐
          │ Alerts / Reports /   │  │    Stocktaking      │──► C++ Engine (reconcile)
          │ Dashboard            │  │ sessions · counts   │
          └──────────┬───────────┘  └─────────┬───────────┘
                     │  Phase 2: reads ledger + count history
          ┌──────────▼────────────────────────▼──────────┐
          │ Trust Score → Self-Auditing → Predictions     │──► AI service (vision, forecasts)
          └───────────────────────┬───────────────────────┘
                                  │  Phase 3
                        Multi-branch optimization (graph) · Offline sync · RFID
```

Rules: modules talk through service interfaces, never through each other's tables; only the Stock Ledger module writes `stock_movements` / `stock_levels`.

### RBAC matrix (MVP)

| Capability | Owner | Inv. Manager | Warehouse Staff | Auditor | Viewer |
|---|:-:|:-:|:-:|:-:|:-:|
| Org settings, billing, users | ✅ | — | — | — | — |
| Templates & custom fields | ✅ | ✅ | — | — | — |
| Items / locations CRUD | ✅ | ✅ | view | view | view |
| Receive / issue / transfer stock | ✅ | ✅ | ✅ | — | — |
| Create stocktake session | ✅ | ✅ | — | ✅ | — |
| Count in session | ✅ | ✅ | ✅ | ✅ | — |
| Approve stocktake adjustments | ✅ | ✅ | — | ✅ (if org allows) | — |
| Reports & export | ✅ | ✅ | limited | ✅ | ✅ |
| Activity log | ✅ | — | — | ✅ | — |

Platform Administrator is a separate flag (`users.is_platform_admin`) with its own admin console, and **no** implicit access to tenant data without an audited support-access action.

---

## 7. MVP scope

### In the MVP (Phase 1)

- Auth: register, login, logout, refresh, password reset, invitations.
- Organization creation + **industry selection** (4 templates: Restaurants, Pharmacies, Universities, Factories — others added as seed data later).
- Units of measure + unit conversions (global and per-item packaging).
- Approval workflow for manual stock adjustments and stocktake results.
- Template editor: item types, custom fields (AR/EN labels), categories, units.
- Branches + location tree.
- Items CRUD with dynamic forms, multiple barcodes, images, **CSV import/export**.
- Lots & expiry; serialized assets with QR asset tags; label sheet PDF.
- Stock movements: receive, issue, transfer, adjust (with reasons) + full history per item.
- Scanning: camera (barcode/QR/DataMatrix incl. GS1 parsing), USB scanner, manual.
- Stocktaking: sessions, scope, blind mode, multi-user counting, snapshot, **C++ reconciliation**, discrepancy review, recount, approval → count adjustments in ledger.
- Alerts: low stock, upcoming expiry, discrepancy (in-app; email optional).
- Dashboard: stock value, low stock, expiring soon, recent movements, last stocktake accuracy.
- Reports: inventory valuation, movement history, stocktake discrepancy report, expiry report — CSV + PDF.
- RBAC + activity log.
- Arabic/English, RTL/LTR, responsive (mobile-first for scanning screens).
- About & Credits page.

### Postponed

| Feature | Phase | Reason |
|---|---|---|
| Inventory Trust Score | 2 | Needs verification history the MVP will start collecting |
| Self-Auditing Engine | 2 | Depends on Trust Score |
| AI image recognition / visual stocktaking | 2 | Needs image data, model choice, human-review UI; high cost/uncertainty |
| Consumption analytics, predictions, replenishment, waste prediction | 2 | Needs ≥ 8–12 weeks of movement data per tenant |
| Maintenance scheduling for assets | 2 | Needs asset lifecycle module |
| Unusual-movement detection | 2 | Needs baseline statistics |
| Multi-branch transfer optimization (graph) | 3 | Needs transfer costs + stable data |
| Offline sync | 3 | Designed-for in MVP (UUIDs, idempotency), built later |
| RFID, third-party integrations (ERP/POS), AI assistant | 3 | External dependencies |
| Billing/subscriptions | 3 | Not needed until paying customers |

---

## 8. Implementation order (Phase 1)

Each step ends with working, tested, demoable functionality.

| Step | Deliverable | Done when |
|---|---|---|
| **0. Foundation** | Monorepo, Docker Compose (Postgres, SeaweedFS (S3), Mailpit), lint/format, CI, test runners, design tokens, app shell with AR/EN + RTL switch, About & Credits page, C++ engine skeleton | `pnpm dev` runs web + API; lint, typecheck and tests pass |
| **1. Identity & tenancy** | Users, orgs, memberships, RBAC guards, **RLS policies + least-privilege DB roles**, activity log, invitations | Integration tests prove tenant A cannot read or write tenant B's rows, even with a forged ID |
| **2. Adaptive engine** | Industry templates (4), item types, field definitions, dynamic Zod validation, dynamic form renderer | Pharmacy org and University org show different item forms from the same code |
| **3. Catalog & locations** | Branches, location tree, categories, units + conversions, items CRUD, barcodes, images, CSV import/export | 1,000-row CSV import with row-level error report |
| **4. Stock ledger & approvals** | Movements (receive/issue/transfer/adjust/reversal), stock levels, lots/expiry, assets, history, approval requests for adjustments | Ledger replay equals `stock_levels`; UPDATE/DELETE on ledger rejected by DB |
| **5. Scanning & labels** | Camera scanner component, GS1 parser, USB-wedge input, scan-to-lookup, barcode/QR label PDF | Tested on Android Chrome + iOS Safari + desktop |
| **6. C++ engine v1** | Reconciliation algorithm (§5.4), discrepancy sorting, GoogleTest suite, CLI JSON adapter, complexity docs + benchmark | Engine output matches TS reference on randomized tests |
| **7. Stocktaking** | Sessions, snapshot, blind counting UI (mobile), movements-during-count handling, review, recount, approval → ledger | End-to-end test: count → discrepancy → approve → stock corrected; blind mode never leaks expected qty |
| **8. Alerts, dashboard, reports** | pg-boss jobs, alert rules, dashboard widgets, CSV/PDF reports | Reports render correctly in Arabic and English |
| **9. Hardening** | Security review (OWASP checklist, rate limiting, headers), performance test, docs, demo seed data | Documented known limitations |

---

## 9. Security baseline

- Argon2id password hashing; rate-limited login; account lockout; refresh-token rotation with reuse detection.
- **Row-Level Security design:**
  - `scanflow_owner` — owns schema, runs migrations only.
  - `scanflow_app` — role the API connects as: `NOBYPASSRLS`, not table owner, granted only the privileges each table needs (no UPDATE/DELETE on `stock_movements`, `stocktake_counts`, `activity_log`).
  - Every tenant table: `ENABLE` + `FORCE ROW LEVEL SECURITY`, policy `USING (organization_id = current_setting('app.org_id', true)::uuid)` with matching `WITH CHECK`.
  - The API runs each request in a transaction and sets `SET LOCAL app.org_id` from the **verified membership**, never from client input. Without it set, policies return zero rows (fail closed).
  - Automated tests: tenant A cannot SELECT/UPDATE/DELETE/INSERT tenant B rows through the API *and* directly as `scanflow_app` at the SQL level.
- Application-level authorization (RBAC) on every endpoint in addition to RLS.
- Zod validation on every request body/query/param; parameterized SQL only.
- Signed, expiring URLs for files; MIME/size checks on upload.
- Security headers (CSP, HSTS), CORS allow-list, CSRF protection on cookie endpoints.
- Secrets via environment, never committed; `.env.example` only.
- Append-only audit log; DB role for the app cannot UPDATE/DELETE ledger or log tables.

---

## 10. Honesty rules for features

Each feature in the UI and docs is labelled as one of: **Implemented & tested**, **Implemented (limited)**, **Simulated/demo data**, or **Planned**. AI outputs always show confidence and the data they are based on; "insufficient data" is a valid answer.

---

## 11. Decisions & placeholders

| Topic | Status |
|---|---|
| API language | ✅ Node.js + TypeScript |
| C++ engine scope | ✅ Algorithmic modules only, stateless, never a source of truth |
| Initial industry templates | ✅ Restaurants, Pharmacies, Universities, Factories |
| Project context | ✅ Academic project + future commercial SaaS |
| Hosting | ✅ Local development now; production provider not selected |
| Team size / contributors | ⏳ *Placeholder — to be confirmed by the project owners* |
| Deadlines / milestones | ⏳ *Placeholder — to be confirmed by the project owners* |
| Non-functional targets | ⏳ *Placeholder — to be confirmed by the project owners* |

---

## 12. Progress log

Each entry states only what is actually implemented and tested.

| Step | Status | Notes |
|---|---|---|
| 0. Foundation | ✅ **Complete** (2026-12-09) — implemented & tested 2026-12-06, re-verified 2026-12-09; live PostgreSQL and S3 (SeaweedFS) verified; first GitHub Actions run green: [run 48400351473](https://github.com/hpop95298-dotco/ScanFlow/actions/runs/48400351473) | See details below |
| 1–9 | ⏳ Not started | — |

### Step 0 — what is actually implemented and verified

| Area | Implemented | Verified by |
|---|---|---|
| Monorepo | pnpm workspaces (`apps/web`, `apps/api`, `packages/shared`), strict TypeScript 6.0, ESLint, Prettier, EditorConfig, Git | `pnpm check` passes |
| Local services | `docker-compose.yml`: PostgreSQL 16, SeaweedFS 4.55 (S3), Mailpit (all bound to 127.0.0.1), `.env.example` | ✅ `pnpm db:up` starts all three, all report healthy (2026-12-09). PostgreSQL 16.16 reachable from the API; S3 round-trip verified (see below) |
| API | Fastify 5: validated env config (fails fast), `/health`, `/health/ready` (DB ping, 503 without leaking details), `/api/v1/meta`, Helmet headers, CORS allow-list, JSON error/404 handlers, graceful shutdown, production build | 9 Vitest tests; manually observed 503 when DB is down |
| Shared | Credits (single source of truth, frozen), locale/direction helpers, health Zod schemas | 5 Vitest tests |
| Web | React 19 + Vite 8 + Tailwind 4; design tokens (light/dark/system); app shell with sidebar + mobile drawer; AR/EN with full RTL mirroring; type-checked translation keys; dashboard with live API/DB status and honest roadmap; "Planned" placeholders for unbuilt modules; 404; **About & Credits page** | 9 Vitest + Testing Library tests; browser check at desktop and 375 px in both languages (fixed a 14 px mobile overflow and a bidi-ordering bug found during the check) |
| C++ engine | CMake + C++20, stateless JSON stdin/stdout protocol v1, `version` command, error codes, pinned dependencies (nlohmann/json, GoogleTest, SHA-256), `build.ps1`, zero warnings at `/W4` | 7 GoogleTest tests; CLI run end-to-end (exit 0 / 1) |
| CI | GitHub Actions workflow (web/API checks + Linux engine build/tests) | ✅ First run green on 2026-12-09 (see re-verification below) |

**Re-verification on 2026-12-09**

| Check | Result |
|---|---|
| `pnpm check` (Prettier, ESLint, `tsc` ×3, Vitest) | ✅ Passed — shared 5, API 9, web 9 tests |
| Credits | ✅ `PROJECT_CREDITS` unchanged; About & Credits page, footer and `/api/v1/meta` still read from it; credit tests pass; contributors/team size/institution/milestones remain placeholders |
| C++ engine on Windows (MSVC) | ⚠️ Compiles, but **Smart App Control blocked every test binary** (Code Integrity log confirms) → 0/7 run |
| C++ engine on Linux (WSL Ubuntu 24.04, GCC 13, `-Wall -Wextra -Wpedantic -Wconversion -Werror`, compiled by hand because CMake is not installed in WSL) | ✅ 7/7 GoogleTest tests pass; CLI `version` → exit 0, invalid JSON / missing `protocolVersion` → structured error, exit 1 |
| Docker / PostgreSQL | ✅ (later that day) Docker Desktop 4.83.0 restarted cleanly (engine 29.6.2, `hello-world` OK); the 3 stale sockets in `%LOCALAPPDATA%\Docker\run` were already removed by Docker's clean shutdown, so nothing was deleted. `docker compose up -d postgres` → `pg_isready` accepting connections; `pnpm --filter @scanflow/api dev` → `GET /health/ready` **200** `{"database":{"status":"up"}}` |
| MinIO | ❌ `docker compose up -d` failed: `pull access denied for minio/minio` (image no longer on Docker Hub). No code depended on MinIO (no SDK, no API usage) → replaced by SeaweedFS |
| Object storage (SeaweedFS `chrislusf/seaweedfs:4.55`, `weed mini`) | ✅ Tested from the host with `amazon/aws-cli:2.42.0` against `http://localhost:8333` (path-style): startup bucket `scanflow-dev` present; anonymous request → 403; wrong secret → `SignatureDoesNotMatch`; create bucket `scanflow-smoke` ✅; upload 256 KiB random object ✅; download, SHA-256 identical ✅; container force-recreated → object still downloadable, SHA-256 identical (named volume `seaweedfsdata` persists) ✅; delete object ✅ then HEAD → 404; delete bucket ✅ |
| Migrations / RLS | ⏳ Not implemented yet (Step 1) — nothing run against the database beyond the readiness ping |
| Local engine CI-command validation | ✅ PASS — the exact `engine` job commands from `.github/workflows/ci.yml`, run locally on Linux (CMake 3.31.6, GCC 13.3): configure and build successful (no warnings in ScanFlow code), CTest 7/7 passed, pinned dependency SHA-256 hashes verified. This is a local run, **not** a GitHub Actions run |
| GitHub Actions CI | ✅ PASS — [run 48400351473](https://github.com/hpop95298-dotco/ScanFlow/actions/runs/48400351473) on 2026-12-09, commit `c769f1b` (private repository `hpop95298-dotco/ScanFlow`). `web-and-api` (Node 22.23.5): frozen install, format, lint, typecheck, tests (shared 5, API 9, web 9), build — all passed. `engine` (runner image ubuntu-26.04, GCC 15.2.0): configure, build (no compiler warnings), CTest 7/7 — all passed |

**Known limitations after Step 0**
- Object storage is a local service only: the API has no S3 client yet (arrives with the first file feature). The `S3_*` values in `.env.example` describe the service; existing `.env` files still carry unused `MINIO_*` lines and can be refreshed from `.env.example`.
- SeaweedFS dev setup: one S3 admin identity from `S3_ACCESS_KEY_ID`/`S3_SECRET_ACCESS_KEY`; its admin UI and the filer's IAM gRPC endpoint are unauthenticated but not published outside the container network. Telemetry is disabled (`-master.telemetry=false`). Not a production configuration.
- The API still connects as the owner role `scanflow_owner`; the least-privilege `scanflow_app` role arrives with RLS in Step 1.
- Windows Smart App Control blocks freshly built engine binaries (see `engine/README.md`); on 2026-12-09 it blocked all of them. Workaround in use: build and test the engine on Linux (WSL / CI). Decision needed before Step 6 — also because the API will spawn the engine binary on this machine.
- The project folder is inside OneDrive; syncing `node_modules` and build output is slow and can lock files. Moving the repository outside OneDrive is recommended.
- Arabic UI texts are working translations pending review by the project owners.
- The `mailpit` image uses the `latest` tag (local dev only); pin before any shared environment. SeaweedFS is pinned to 4.55.
- GitHub Actions warns that `actions/checkout@v4`, `actions/setup-node@v4` and `pnpm/action-setup@v4` target the deprecated Node.js 20 runtime (currently forced onto Node.js 24). Not a failure; update the action versions in a later maintenance change.
- `ubuntu-latest` now resolves to Ubuntu 26.04 (GCC 15.2), while local Linux validation used Ubuntu 24.04 (GCC 13.3); both passed.

---

*ScanFlow — Scan Smarter. Manage Better. · Original Project Concept and Direction: ScanFlow Project Team*
