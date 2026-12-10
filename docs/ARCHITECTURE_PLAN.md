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
  - `scanflow_bootstrap` — privileged provisioning role (database and role creation only); never used by the API. _(Added 2026-12-09, see §13.2.)_
  - `scanflow_owner` — owns schema, runs migrations only. **Not a superuser** _(clarified 2026-12-09, §13.2)_.
  - `scanflow_auth_fn` — `NOLOGIN`, non-superuser, `BYPASSRLS`; owns only the narrowly scoped `SECURITY DEFINER` authentication functions; owns no tables. _(Added 2026-12-09, §13.2.)_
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
| DB access library | ✅ Kysely + hand-written SQL migrations in `db/migrations/` (2026-12-09, §13.1 D2) |
| Step 1 identity, auth and tenancy design | ✅ Approved 2026-12-09 — see §13 |

---

## 12. Progress log

Each entry states only what is actually implemented and tested.

| Step | Status | Notes |
|---|---|---|
| 0. Foundation | ✅ **Complete** (2026-12-09) — implemented & tested 2026-12-06, re-verified 2026-12-09; live PostgreSQL and S3 (SeaweedFS) verified; first GitHub Actions run green: [run 48400351473](https://github.com/hpop95298-dotco/ScanFlow/actions/runs/48400351473) | See details below |
| 1. Identity & tenancy | ⏳ Design approved 2026-12-09 (§13). Phase 1 of 7 committed 2026-12-10 (`3f97460`, GitHub Actions green; database integration tests run locally only until Phase 7). Phase 2: migration 002 approved 2026-12-10 and applied to the local development database only — not committed, not deployed. Phases 3–7 not started | See "Step 1 — Phase 1" and "Step 1 — Phase 2" below |
| 2–9 | ⏳ Not started | — |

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

### Step 1 — Phase 1 (roles, bootstrap, migration runner, migration 001)

| Area | Implemented | Verified by (local PostgreSQL 16.16, 2026-12-10) |
|---|---|---|
| Roles (`pnpm db:bootstrap`, `apps/api/src/db/bootstrap.ts`) | Creates/re-asserts `scanflow_owner`, `scanflow_auth_fn`, `scanflow_app` with the §13.2 attributes (all three `NOINHERIT`); passwords sent as client-computed SCRAM-SHA-256 verifiers (plaintext never reaches the server); only membership: `scanflow_auth_fn` → `scanflow_owner` with `INHERIT FALSE, SET TRUE, ADMIN FALSE`; creates the database if missing; database owned by `scanflow_owner`; `PUBLIC` loses `CONNECT`/`TEMP` and all rights on `public`; schema `scanflow` owned by `scanflow_owner` (`USAGE` for `scanflow_app`, `scanflow_auth_fn`); `search_path = scanflow` for owner and app; default privileges revoke `EXECUTE` on new functions from `PUBLIC`. Ends with a verification that fails on any deviating attribute or extra membership | Run twice on `scanflow` (second run: no changes, verification passed); 5 integration tests |
| Migration runner (`pnpm db:migrate`, `apps/api/src/db/migrations.ts`) | Kysely; `db/migrations/NNN_name.sql`; one transaction per file including its bookkeeping row; session advisory lock (concurrent run fails fast); SHA-256 of the normalized file (CRLF/BOM-insensitive) re-validated for every applied migration before anything runs; refuses renamed/missing/out-of-order files; refuses superuser/`BYPASSRLS` connections and roles that do not own the schema | Run twice on `scanflow` (1 applied, then 0); 8 unit tests (plus 4 for the SCRAM verifier); 7 integration tests (tampered checksum, failing migration fully rolled back, held lock, superuser refused, concurrent runs) |
| Migration 001 (`db/migrations/001_foundations.sql`) | `scanflow.schema_migrations` (no grants); `app_current_user_id()` / `app_current_org_id()` (fail-closed, schema-qualified SQL-standard bodies, `EXECUTE` only for `scanflow_app`); `reject_modification()` trigger function (no `PUBLIC` execute). No tenant tables | 10 integration tests: ownership, `scanflow_app` owns nothing / has no DDL / cannot `SET ROLE`, no `PUBLIC` grants, context NULL when unset or empty, error when malformed, no leak between transactions on one connection, append-only trigger |

`pnpm test:db` runs the integration tests in a separate `scanflow_test` database that the tests drop and re-provision on every run; it is not part of `pnpm check`. 22/22 passed locally; not yet run in GitHub Actions (that is Phase 7).

**Known limitations after Phase 1**
- ✅ **API now connects as `scanflow_app`** (2026-12-10, owner-approved): persistent owner/app passwords generated locally and applied with `pnpm db:bootstrap` (run twice); `DATABASE_URL` switched to `scanflow_app`. Verified: `/health/ready` → 200; PostgreSQL shows the API session as `scanflow_app` (not superuser, no `BYPASSRLS`, owns 0 objects).
- ⏳ **Required for Phase 3 — not implemented yet:** the API startup guard that refuses to start if its database role is a superuser, has `BYPASSRLS` or owns any object (§13.2). Until then this is enforced only by the role attributes that `db:bootstrap` sets and verifies.
- `scanflow_owner` can `SET ROLE scanflow_auth_fn` (and so bypass RLS) — required to give SECURITY DEFINER functions to that role in migration 003. It never inherits it; its credentials are used only by `pnpm db:migrate`.
- `PUBLIC` can still connect to the maintenance database `postgres` (cluster default; it holds no ScanFlow data).
- Local `scanflow_bootstrap` password rotated on 2026-12-10 (role password changed in PostgreSQL with a client-computed SCRAM verifier; `.env` updated). `docker-compose.yml` no longer has a default for `POSTGRES_PASSWORD` and refuses to start without it.
- Roles are cluster-wide: `pnpm test:db` works only in `scanflow_test`, but its bootstrap step re-applies the role attributes and the passwords from the environment to the shared roles (same values when run with the local `.env`).
- The PostgreSQL integration suite is **not part of GitHub Actions yet**; the dedicated `db-integration` job is Phase 7 (§13.7).

### Step 1 — Phase 2 (migration 002: identity core) — approved, applied locally, not committed

Verified on PostgreSQL 16.16 in `scanflow_test` (66/66), then approved and **applied to the local development database `scanflow`** on 2026-12-10 with `pnpm db:migrate` as `scanflow_owner` (SHA-256 `99773c10d508fbdeac72d1d387408904831d49beb211504f54fa2026c40ed74f`, identical to the tested file; the database held no user or organization data). **Not committed and not deployed anywhere.** After applying: versions 1 and 2 recorded with matching checksums, a re-run is a no-op, all four identity tables have ENABLE + FORCE RLS, grants and column privileges match the reviewed SQL, the last-owner trigger is installed, `scanflow_app` is NOSUPERUSER/NOBYPASSRLS and owns nothing, the API connects as `scanflow_app` and `/health/ready` returns 200, SeaweedFS and Mailpit are healthy. Because the file is now recorded by checksum, any further change to 002 needs a new migration (or a reset of the local database).

| Area | Implemented |
|---|---|
| Tables | `users` (unique `lower(email)`, Argon2id-only `password_hash`, locale `ar`/`en`, `is_platform_admin`, `last_login_at`, temporary-lockout columns `failed_login_count`/`locked_until` per §13.5), `organizations` (unique slug, nullable `industry_code`, locale, currency, validated time zone, plan), `organization_settings` (one row per organization, `settings` JSON object; separate table so it can be owner-only), `memberships` (5 roles, `active`/`suspended`, `branch_scope uuid[]` with NULL = all, `UNIQUE (organization_id, user_id)`, `UNIQUE (organization_id, id)` for composite FKs). UUID v7 enforced by CHECK; `ON DELETE RESTRICT`; `id`, `created_at`, `organization_id`, `user_id` immutable (trigger, applies to every role); `updated_at` maintained by trigger |
| Indexes | `lower(email)` (unique), slug (unique), memberships by `user_id`, `(organization_id, user_id)` (unique, also serves `organization_id`), active `(user_id, organization_id)`, active owners per organization |
| RLS | `ENABLE` + `FORCE` on all four tables, created in the same transaction; policies only for `scanflow_app` (`scanflow_owner` has none). users: display profile (`id`, `full_name`, `locale`) of the own row in any context, plus **active** members of the active organization context (suspended members are hidden). organizations: metadata of the active context and of organizations with an **active** own membership (switcher). organization_settings: read **and** write only for an **active owner of the active context**. memberships: own rows in every organization, plus all rows of the active context. Updates: own `full_name`/`locale`; organization metadata, settings and membership `role`/`status`/`branch_scope`/DELETE only for an active owner of the active context (`app_has_org_role()`, SECURITY INVOKER). Every policy requires a user context; missing context → no rows. `is_platform_admin` grants nothing |
| Grants | Column lists only (later columns are never exposed implicitly). No `INSERT` or `TRUNCATE` for `scanflow_app` anywhere (creation is reserved for the functions of migrations 003/004). On `users` only `id`, `full_name`, `locale` are readable (`full_name`, `locale` writable) — `email`, `is_platform_admin`, `last_login_at`, `password_hash`, `failed_login_count`, `locked_until` and timestamps are not, not even for the own row; authentication will read them only through narrowly scoped functions (migration 003). `organizations.plan` is not readable either. `DELETE` only on `memberships`; nothing for `PUBLIC` |
| Last-owner invariant | Trigger on `memberships`: removing, demoting or suspending an active owner locks the organization row, then the remaining active owners `FOR UPDATE`; rejects (`23514`) if none remain; fails closed if the caller cannot lock the organization row. Covers every row-level `UPDATE`/`DELETE` by any role, including RLS-bypassing roles (future SECURITY DEFINER functions) and ordinary DML by the owner role or a superuser. **Not** covered: `TRUNCATE`, `ALTER TABLE … DISABLE TRIGGER`, `session_replication_role = replica` — available only to the table owner (`scanflow_owner`, migrations) and superusers, never to `scanflow_app` |

Tests (`pnpm test:db`): 44 new integration tests in `apps/api/src/db/identity.dbtest.ts` (authorization assertions as `scanflow_app`; fixtures written by the bootstrap superuser because `scanflow_owner` is subject to FORCE RLS without policies) — tenant isolation, forged inserts, immutable keys, own memberships across organizations, no B data through an own B membership, suspended memberships, platform admin, column privileges, fail-closed contexts, owner-only writes, owner-only organization settings (viewer, suspended owner, owner without context, owner of another organization, member of B in A; no other view or function reads settings), profile privacy (active members see display profiles of active members, suspended members hidden, own profile always readable, sensitive columns denied in SELECT lists, filters, ordering and whole-row expressions, no view/function/SECURITY DEFINER exposes them), no app privilege on sensitive user columns or `plan`, composite-FK cross-tenant rejection, unique/check constraints, last-owner invariant including concurrent READ COMMITTED (`23514`) and REPEATABLE READ (`40001`) cases, ENABLE + FORCE RLS on every table, migration 002 rollback on a failing grant and checksum protection. 66/66 with the Phase 1 suite. A deliberate mutation (removing the trigger's row locks) makes both concurrency tests fail.

Known points for review:
- The organization context (`app.org_id`) is trusted as verified, as designed in §13.3; membership rows cannot re-check it inside their own SELECT policy (PostgreSQL rejects self-referencing policies). The API data-access helper (Phase 3) must set it only after verifying an active membership.
- Organization settings are in a separate table because PostgreSQL column privileges cannot differ per row; members see only switcher metadata of their active organizations, never settings, plan, members or other tenant data.
- ⏳ Phase 3 API startup guard still **not implemented**.

---

## 13. Step 1 — approved implementation design (2026-12-09)

Approved by the project owners on 2026-12-09 after the Step 1 audit. Scope and "Done when" remain exactly as in §8. This section records the decisions and the corrected role and test design; it adds detail to §5.3 and §9 and does not replace them.

### 13.1 Decisions

| # | Decision |
|---|---|
| D1 | Step 1 includes register, login, logout, refresh, invitations **and password reset**. Reset tokens are random, stored hashed, expiring and single-use; responses are generic (no email enumeration); local mail goes to Mailpit. |
| D2 | **Kysely** for typed queries + hand-written SQL migrations in `db/migrations/`. Migration runner: one transaction per migration, PostgreSQL advisory lock, checksums of applied files, safe re-runs. No Drizzle. |
| D3 | Four database roles — see §13.2 (owner correction applied). |
| D4 | `jose`, HS256, secret ≥ 32 random bytes. Access token 15 min, validated for `iss`, `aud`, `sub`, `iat`, `exp`, `jti`; kept in memory on the client (never `localStorage`). Refresh tokens are opaque, random, stored as hashes, rotated on every use. Refresh cookie: `HttpOnly`, `Secure` in production, `SameSite=Strict`, path-scoped to the auth routes. Origin validation and explicit CSRF protection on cookie endpoints. |
| D5 | Argon2id via `@node-rs/argon2`, after verifying Node 22 compatibility and a successful install in CI. |
| D6 | Organization-scoped routes use `/api/v1/orgs/:orgId/...`. |
| D7 | Minimal bilingual (AR/EN, RTL/LTR) screens: login, registration, invitation acceptance, password reset, organization switching — using the existing design system. |
| D8 | UUID v7 generated in the application (`uuid` package). |
| D9 | Fail-closed context helpers using `nullif(current_setting(..., true), '')`, and an additional `app.user_id` context. Both set only with parameterized `set_config(..., true)` inside a transaction: user context from the verified JWT, then organization context from a verified **active membership**. A client-supplied organization ID is never treated as authorization. |
| D10 | `activity_log` stays organization-scoped. Failed-login tracking belongs to the authentication rate-limiting mechanism. |
| D11 | Rate limiting and **temporary** account lockout in Step 1 (security baseline, §9). No permanent lockout; no account-enumeration responses. Advanced risk analytics deferred. |
| D12 | Membership status: `active`, `suspended`. |
| D13 | Self-service registration: user, organization and initial `owner` membership are created atomically. `organizations.industry_code` stays nullable until Step 2. |

### 13.2 Database roles

| Role | Attributes | Owns | Used for |
|---|---|---|---|
| `scanflow_bootstrap` | `LOGIN SUPERUSER` (the cluster's bootstrap user) | — | Provisioning only: creating roles and the database. Never used by the API or migrations. |
| `scanflow_owner` | `LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEROLE` | Database, schema, tables, sequences, non-definer functions | Running migrations only. Never used by the API at runtime. |
| `scanflow_auth_fn` | `NOLOGIN NOSUPERUSER BYPASSRLS` | Only the `SECURITY DEFINER` authentication functions; **no tables** | Executing those functions. Granted only the minimum table/column privileges each function needs. |
| `scanflow_app` | `LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE` | Nothing | The API at runtime. No DDL, no role management, no RLS bypass. |

Rules:

- Every tenant table keeps `ENABLE` + `FORCE ROW LEVEL SECURITY` (§9).
- Every `SECURITY DEFINER` function: fixed `search_path` (`pg_catalog`, then the application schema), schema-qualified references, no dynamic SQL built from input, `REVOKE EXECUTE ... FROM PUBLIC`, `GRANT EXECUTE` only to `scanflow_app`. Because its owner bypasses RLS, each function restricts its own reads and writes to the single row(s) its arguments identify.
- The API refuses to start if its database role is a superuser, has `BYPASSRLS`, or owns any object.
- Views (if any) use `security_invoker = true`.
- **Environment consequence (verified 2026-12-09 on PostgreSQL 16):** the bootstrap superuser created by the Docker image (`POSTGRES_USER`) cannot lose `SUPERUSER` ("The bootstrap user must have the SUPERUSER attribute"). The Compose bootstrap user therefore becomes `scanflow_bootstrap`, and `scanflow_owner` is created afterwards as a normal role. Existing local databases need their volume recreated. ✅ _Applied 2026-12-09 with owner approval: Compose bootstrap user is `scanflow_bootstrap`; the empty local `scanflow_pgdata` volume was recreated._

### 13.3 Tenant context and data access

- `app_current_user_id()` / `app_current_org_id()` return `NULL` when the setting is missing or empty, so policies match no rows (fail closed).
- Request flow: verify the access token → `set_config('app.user_id', <sub>, true)` → look up an **active** membership for `(user, :orgId)` → if none, respond 404 and do no tenant work → `set_config('app.org_id', <membership.organization_id>, true)` → RBAC check from the membership's role.
- All tenant queries go through one transaction-scoped helper. Request handlers never call `pool.query` directly (enforced by lint rule and review). On error the connection is discarded, not returned to the pool.
- Policy summary: organization-scoped tables (`memberships` writes, `invitations`, `activity_log`) require `organization_id = app_current_org_id()`. User-scoped access without organization context is limited to the user's own profile, own memberships, the names of organizations they belong to, and their own refresh tokens. `users.is_platform_admin` grants **no** tenant access.

### 13.4 Authentication safeguards

- Invitation, refresh and password-reset tokens: cryptographically random, stored only as hashes, expiring; invitation and reset tokens are single-use. Adds `password_reset_tokens` (id, user_id, token_hash, expires_at, used_at) to the §5.3 identity tables.
- Refresh-token reuse revokes the **entire token family**.
- Single-owner invariant: an organization always keeps at least one active `owner`; enforced in the database with row locking so that concurrent demote/remove attempts cannot both succeed.
- Every organization-scoped write is authorized by RBAC and recorded in `activity_log` in the **same transaction**. Activity records never contain password hashes, refresh, invitation or reset tokens (or their hashes).

### 13.5 Migration sequence

Each migration runs in one transaction; a table, its `ENABLE`/`FORCE` RLS, its policies and its grants are created together, so no table is ever reachable by `scanflow_app` without RLS.

| # | Content |
|---|---|
| Bootstrap (script, as `scanflow_bootstrap`, re-runnable) | Create/alter `scanflow_owner`, `scanflow_auth_fn`, `scanflow_app` with the §13.2 attributes (passwords from environment variables); database and schema ownership; `CONNECT`/`USAGE` grants. |
| 001 | Migration bookkeeping, context helpers, reusable "reject UPDATE/DELETE" trigger function. |
| 002 | `users` (unique `lower(email)`, temporary-lockout columns), `organizations` (unique `slug`), `memberships` (unique `(organization_id, user_id)`, role/status checks, `UNIQUE (organization_id, id)`), single-owner invariant. |
| 003 | `refresh_tokens` (token family, rotation, reuse detection), `password_reset_tokens`, authentication definer functions. |
| 004 | Atomic registration (user + organization + owner membership), `invitations` (composite FK to the inviting membership), invitation acceptance function. |
| 005 | `activity_log` (append-only: no UPDATE/DELETE grants + rejecting trigger). |
| Policy check (test) | Every table except migration bookkeeping has RLS enabled and forced, at least one policy, and an owner other than `scanflow_app`. |

### 13.6 Security test matrix

Real PostgreSQL 16; every assertion runs as `scanflow_app` (SQL level) or through the API (`app.inject`). Fixtures: organizations A and B; users `uA` (owner of A), `uB` (owner of B), `uAB` (member of both), `uX` (no membership), `vA` (viewer in A), `pAdmin` (platform admin, no membership).

| ID | Test | Expected |
|---|---|---|
| T-01–T-03 | As `uA` in A: SELECT / UPDATE / DELETE B's rows | 0 rows visible / affected |
| T-04, T-05 | INSERT a row for B; UPDATE a row of A to B's `organization_id` | Rejected by `WITH CHECK` |
| T-06a | `app.user_id` set, **no** `app.org_id`: organization-scoped tables (`invitations`, `activity_log`, other organizations' memberships) | Not visible, not writable |
| T-06b | `app.user_id` set, no `app.org_id`: user-scoped records | Only own profile, own memberships, names of own organizations, own refresh tokens |
| T-06c | Neither context set | All protected tables return 0 rows; writes rejected |
| T-06d | `uAB` with org context A, and `uAB` with no org context | Seeing own membership in B exposes **no** B tenant data (invitations, activity, other members) |
| T-07 | Malformed context value | Error; no rows |
| T-08 | `scanflow_app` attributes | Not superuser, no `BYPASSRLS`, owns nothing; cannot disable row security |
| T-09 | Policy check (§13.5) | Passes for every table |
| T-10 | Query without any `organization_id` filter | Only the current organization's rows |
| T-11–T-13 | API: `uA` calls `/orgs/B/...`; `uX` calls any org route; forged `organization_id` in body | 404/403; nothing read or written in B |
| T-14 | `uAB` switches A ↔ B | Each request sees only the selected organization; no membership is created |
| T-15 | `vA` attempts owner-only actions | 403 (RBAC); nothing written |
| T-16 | Cross-tenant reference (e.g. invitation in A citing a membership in B) | Rejected by composite FK |
| T-17 | Suspended membership | Treated as non-member |
| T-18 | Expired / tampered / wrong `iss`/`aud` access token | 401 |
| T-19 | Two concurrent transactions each demoting/removing one of the last owners | At most one succeeds; the organization keeps an owner |
| T-20–T-22 | Pool with one connection: A then B; A rolled back then no context; concurrent A and B | No context or data leaks between requests |
| T-23 | Refresh-token reuse | Whole family revoked; 401 |
| T-24 | Invitation: wrong email, expired, reused | Rejected; no membership |
| T-25 | Password reset: unknown email, expired, reused token | Generic response; token single-use; old refresh tokens revoked after reset |
| T-26 | Login throttling and temporary lockout | Generic error; lock expires; no enumeration |
| T-27 | `pAdmin` without membership | No tenant data via API or SQL |
| T-28 | Activity log after register, invite, accept, reset, role change | One row per org-scoped write, same transaction; no secrets or hashes in any field |

### 13.7 CI

A new `db-integration` job (existing `web-and-api` and `engine` jobs unchanged): `postgres:16-alpine` service with `POSTGRES_USER=scanflow_bootstrap` and a CI-only throwaway password → bootstrap → migrate (run twice to prove re-runs are safe) → API integration tests as `scanflow_app`. The service container is discarded after each run. Locally, integration tests use a separate `scanflow_test` database and are not part of `pnpm check`.

### 13.8 Implementation phases (each reviewed before the next)

1. Roles, bootstrap script, migration runner, migration 001, `.env.example` (environment changes shown before any `.env` change).
2. Migrations 002–005 + policy check + SQL-level tests (T-01–T-10, T-16, T-19).
3. Data-access helper, startup guard, pool tests (T-20–T-22).
4. Authentication: register, login, refresh, logout, password reset, throttling/lockout (T-18, T-23, T-25, T-26).
5. Organizations, memberships, RBAC, invitations, activity log (T-11–T-15, T-17, T-24, T-27, T-28).
6. Web screens (D7).
7. CI job; Step 1 complete only when all tests pass locally **and** in GitHub Actions.

No commit or push without explicit owner approval of the implementation.

---

*ScanFlow — Scan Smarter. Manage Better. · Original Project Concept and Direction: ScanFlow Project Team*
