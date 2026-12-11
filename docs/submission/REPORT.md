# ScanFlow — Project Report

**Universal Smart Inventory & Asset Management Platform** · *Scan Smarter. Manage Better.*

| Student | Student ID |
|---|---|
| Ebrahim Lotfi | 25030410 |
| Ebrahim Hisham | 25030115 |

Original Project Concept and Direction: ScanFlow Project Team · Report date: December 2026 · Repository: https://github.com/hpop95298-dotco/ScanFlow

---

## 1. The problem

Small and medium organizations — pharmacies, restaurants, university labs, small factories — keep stock in many places: shelves, fridges, store rooms and branches. Most of them track it in spreadsheets or on paper. That causes four concrete problems:

1. **Nobody knows the true quantity.** Receipts, issues and transfers are recorded late or not at all, so the spreadsheet drifts away from the shelf.
2. **Expiry is discovered too late.** Medicines and food expire on the shelf because lots and expiry dates are not tracked per batch.
3. **Stocktaking is slow and error-prone.** Counting on paper, re-typing numbers and comparing them by hand takes days, and mistakes hide real losses.
4. **There is no accountability.** When a number changes, nobody can say who changed it, when, or why.

Existing tools are either too expensive and complex for these users, or English-only — a real barrier in Arabic-speaking workplaces.

## 2. Goals

| # | Goal | How ScanFlow addresses it |
|---|---|---|
| G1 | Identify any item in seconds | Scan by camera, USB scanner or typed code; full GS1 barcode parsing (product, lot, expiry) |
| G2 | Keep an exact, auditable stock history | Append-only stock ledger: every change is a movement with who/when/why; corrections are new movements, never edits |
| G3 | Make stocktaking fast and honest | Mobile counting flow, blind counts, automatic variance calculation sorted by value impact, recounts by a different person |
| G4 | Warn before problems happen | Stock-health rules: out of stock, expiring within 30 days, below minimum |
| G5 | Serve many organizations safely | Multi-tenant database with row-level security — one organization can never read another's data |
| G6 | Control who can do what | Five roles (Owner, Inventory Manager, Warehouse Staff, Auditor, Viewer) with a permission matrix enforced by the server |
| G7 | Work in Arabic and English | Full right-to-left and left-to-right layouts, Arabic and English text for everything |
| G8 | Be honest about status | Every screen is labelled live, preview or planned; sample data is always tagged |

## 3. Scope and current status

ScanFlow is developed in roadmap steps (`docs/ARCHITECTURE_PLAN.md`). This report describes what exists now and marks planned parts clearly.

| Part | Status |
|---|---|
| Web application — 80+ screens: public site, authentication and onboarding, workspace, organization administration, Platform Console, design system | ✅ Built; runs on tagged sample data |
| Algorithms that run in the browser now: GS1 parsing, CSV parsing and validation, lookup, search/filter, sorting, stock-health classification, variance analysis, permission checks, location tree | ✅ Implemented and tested |
| API: liveness, readiness with a live database check, metadata | ✅ Live |
| PostgreSQL: least-privilege roles, checksummed migration runner, identity tables with row-level security | ✅ Live |
| C++ engine: JSON protocol, command dispatch, `version` command | ✅ Implemented and tested |
| Saving items, movements, accounts and counts to the database | ⏳ Next roadmap steps — each screen names the step that connects it |
| Engine commands `reconcile`, `audit-priority`, `transfer-plan` | ⏳ Designed (section 6.3), not implemented |

## 4. System design

### 4.1 Architecture

```
            ┌──────────────────────────── Browser ─────────────────────────────┐
            │  React + TypeScript web app (Vite)                               │
            │  Shells: Site · Auth · Workspace · Focus · Platform Console      │
            │  UI library (Radix) · i18n AR/EN · RTL/LTR · light/dark          │
            │  In-browser algorithms: GS1, CSV, search, sort, health, RBAC     │
            └───────────────┬──────────────────────────────────────────────────┘
                            │ HTTPS / JSON  (schemas shared in packages/shared)
            ┌───────────────▼──────────────────────────────────────────────────┐
            │  API — Node.js + Fastify + Zod   (modular monolith)              │
            │  /health · /health/ready · /api/v1/meta                          │
            └───────┬──────────────────────────────────────────┬───────────────┘
                    │ SQL as least-privilege role               │ stdin/stdout JSON
            ┌───────▼───────────────────────┐        ┌─────────▼──────────────────┐
            │ PostgreSQL 16                 │        │ C++20 engine (stateless)   │
            │ single source of truth        │        │ heavy algorithms only;     │
            │ row-level security per tenant │        │ never touches the database │
            └───────────────────────────────┘        └────────────────────────────┘
```

**Key design decisions**

| Decision | Reason |
|---|---|
| **Modular monolith** instead of microservices | One deployable unit is simpler to build, test and run for a small team; modules keep clear boundaries so they can be split later |
| **PostgreSQL is the only source of truth** | Stock numbers must never disagree between services. The engine and the browser only compute; the database stores |
| **Append-only stock ledger** | A quantity is the sum of its movements. Corrections are new reversing movements, so history can never be silently rewritten (audit requirement) |
| **Row-level security (RLS)** for tenant isolation | Isolation is enforced by the database itself, not only by application code. A bug in a query cannot leak another organization's data |
| **Least-privilege database roles** | The API connects as `scanflow_app`: not superuser, cannot bypass RLS, owns nothing. Migrations use a separate owner role |
| **Stateless C++ engine over a JSON protocol** | C++ is used only where algorithm and data-structure choice matters (reconciliation, prioritisation, routing). It holds no state, so it is easy to test and replace |
| **Shared schemas** (`packages/shared`) | The API and the web app validate the same JSON shapes, so a contract change fails at compile time |
| **Honesty rule** | Unfinished features are shown as preview/planned with the roadmap step; sample figures carry a "Sample" tag; disabled buttons explain why |
| **Logical CSS properties** (start/end, not left/right) | One layout works in Arabic (RTL) and English (LTR). An automated test rejects physical left/right utilities |

### 4.2 Main modules

| Module | Responsibility |
|---|---|
| Catalog | Items, categories, units, barcodes, tracking type (quantity, lot + expiry, serial) |
| Stock ledger | Receive, issue, transfer, adjust; approvals; reversals |
| Scanning | Camera / USB scanner / manual input, GS1 parsing, lookup |
| Stocktaking | Count sessions, mobile counting, review of variances, reconciliation |
| Locations | Branches and nested storage locations (tree) |
| Insights | Valuation, movements, variance, expiry, assets, activity reports |
| Organization admin | Members, invitations, roles, branch access, rules, audit log, data import |
| Platform Console | Separate product for the platform operators: tenants, health, incidents, audit, time-boxed support access |

### 4.3 Database design (implemented — migrations 001 and 002)

| Table | Key structure | Purpose |
|---|---|---|
| `users` | `id uuid` PK; **unique B-tree index on `lower(email)`** | One account per email, case-insensitive; the index also serves login lookups |
| `organizations` | `id uuid` PK; unique `slug` | Tenants |
| `organization_settings` | PK = `organization_id` (1-to-1) | Per-tenant settings |
| `memberships` | `id uuid` PK; **unique (`organization_id`, `user_id`)**; index on `user_id` | Which user belongs to which organization with which role; the composite key prevents duplicate memberships |
| `schema_migrations` | file name + SHA-256 checksum | Migration bookkeeping; a changed migration file is refused |

Every tenant table has `ENABLE ROW LEVEL SECURITY` with policies such as `organization_id = app_current_org_id()`, so each query only sees rows of the current organization.

### 4.4 User-interface design

The interface is built from a design system (`docs/design/`): tokens generated from one JSON file, a component library, five application shells and documented patterns. Requirements met: responsive from 375 px phones to 1440 px desktops, Arabic RTL and English LTR, light and dark themes, WCAG 2.2 AA colour contrast (checked by tests). Screenshots are in section 9.

## 5. Data structures

| Data structure | Where | Why this structure |
|---|---|---|
| **Hash map** (`Map`, `std::unordered_map`) | CSV duplicate-SKU detection (`AdminPages.tsx`); engine command dispatch (`protocol.cpp`) | Average **O(1)** insert and lookup, so a whole file is checked in linear time |
| **Nested hash map / table** (role → capability → grant) | Permission matrix `PERMISSIONS` (`app/access.tsx`) | **O(1)** permission check; the matrix is also rendered directly as the Roles screen |
| **Set** | Distinct audit actors; selected rows | Uniqueness in O(1) per insert |
| **Array (list)** | Item catalog, movements, scan history | Ordered data that is filtered, sorted and paged |
| **Tree** (`LocationNode` with `children`) | Branch → room → shelf locations (`CatalogPages.tsx`) | Storage places are naturally hierarchical; depth-first rendering with expand/collapse |
| **Finite-state machine** | CSV line splitter (`splitCsvLine`) | Two states (inside / outside quotes) parse quoted commas and escaped quotes in one pass |
| **Append-only log** | Stock ledger (design, DB step 4) | History is immutable; current stock = fold over movements |
| **B-tree index** (PostgreSQL) | `lower(email)`, `(organization_id, user_id)`, `user_id` | **O(log n)** lookup and uniqueness enforcement on large tables |
| **Record / tuple types** | GS1 result `{gtin, expiry, lot}`; variance rows | Typed results checked at compile time (TypeScript) |
| **Priority queue (heap)** — planned | Engine `audit-priority` | Top-K riskiest items in O(n log K) |
| **Graph** — planned | Engine `transfer-plan` | Branches as nodes, transfer costs as edges; shortest paths |

## 6. Algorithms and complexity analysis

Notation: *n* = number of records, *L* = length of an input string, *k* = average length of searched text, *R* = number of roles.

### 6.1 Implemented algorithms

#### A1. GS1 barcode parsing — `parseGs1` (`apps/web/src/pages/workspace/ScanPage.tsx`)

GS1 barcodes on medicines carry several fields in one string: *Application Identifier* (AI) `01` = product number (GTIN-14), `17` = expiry date `YYMMDD`, `10` = lot number. Two input forms are supported:

```
bracketed:  (01)06221025004512(17)270108(10)PCM-2611-A
raw:        01 06221025004512 17 270108 10 LOT7   (fixed-length fields, lot ends at GS separator)

parseGs1(s):
  s ← trim(s)
  if s starts with "(":                         // bracketed form
      for each match "(AI)data" in s:           // one left-to-right scan
          if AI = 01: gtin ← data
          if AI = 17: expiry ← data
          if AI = 10: lot ← data
  else if s matches ^01 + 14 digits:            // raw form, fixed positions
      gtin ← s[2..16]; rest ← s[16..]
      if rest starts with 17: expiry ← rest[2..8]; rest ← rest[8..]
      if rest starts with 10: lot ← rest[2..] up to GS (0x1D)
  else return NULL                               // not a GS1 string
  if expiry has 6 digits:
      day ← (DD = "00") ? last day of month : DD  // GS1 rule
      expiry ← "20YY-MM-DD"
  return (gtin or lot present) ? result : NULL
```

**Complexity:** time **O(L)** — every character is visited a constant number of times; space **O(L)** for the extracted fields. Special case handled: day `00` means the last day of the month (e.g. `270100` → 2027-01-31, leap years handled by the calendar).

#### A2. CSV line splitting — `splitCsvLine` (`apps/web/src/pages/admin/AdminPages.tsx`)

A finite-state machine with one boolean state `quoted`:

```
splitCsvLine(line):
  fields ← [], cur ← "", quoted ← false
  for i in 0 .. L-1:
     ch ← line[i]
     if ch = '"':
        if quoted and line[i+1] = '"': cur += '"'; i++     // escaped quote ""
        else quoted ← not quoted
     else if ch = ',' and not quoted: fields.push(trim(cur)); cur ← ""
     else cur += ch
  fields.push(trim(cur))
  return fields
```

**Complexity:** time **O(L)** (single pass), space **O(L)**. Correctly handles commas inside quotes (`"Gloves, size M"`) and escaped quotes (`"Say ""hi"""` → `Say "hi"`).

#### A3. Import validation with duplicate detection — `DataPage` (`AdminPages.tsx`)

Before anything is imported, every row is checked: required columns mapped, SKU not empty, SKU not repeated.

```
validate(rows):
  seen ← empty HashMap<SKU, rowIndex>
  issues ← []
  for i, row in rows:
     sku ← row[skuColumn]
     if sku is empty:        issues.add("Row i: SKU is empty")
     else if seen.has(sku):  issues.add("Row i: duplicate SKU of row seen[sku]")
     else:                   seen[sku] ← i
  return issues
```

**Complexity:** time **O(n)** average (each `has`/`set` is O(1) average), space **O(n)** for the map. The naive alternative — comparing every pair of rows — is **O(n²)**: for the 5,000-row limit that is about 12.5 million comparisons instead of 5,000 hash operations. The map also remembers *which* row is the original, so the error message is precise ("Row 4: duplicate SKU of row 2").

#### A4. Search and filter pipeline — `InventoryPage` (`InventoryPages.tsx`)

```
result ← items
   .filter(health view)        // O(n)  — uses A6 per item
   .filter(category)           // O(n)
   .filter(text contains q)    // O(n·k) — case-insensitive substring over name EN/AR, SKU, barcode
```

**Complexity:** **O(n·k)** time, O(n) space for the result. Filters are applied in sequence; each one only shrinks the list. With the database (roadmap step 3) the same search becomes an indexed query, so it scales beyond what the browser can hold.

#### A5. Sorting — `DataTable` (TanStack Table sorted row model) and variance review

Every sortable table column provides a `sortValue(row)`. Sorting uses the JavaScript engine's `Array.prototype.sort`, which is **TimSort**: **O(n log n)** worst case, O(n) on already-sorted data, and **stable** (rows with equal keys keep their order — important when sorting by one column after another). The variance review sorts by absolute value impact: `rows.sort((a, b) => |b.value| − |a.value|)`, so the most expensive discrepancies are reviewed first.

#### A6. Stock-health classification — `itemHealth` (`apps/web/src/sample/data.ts`)

```
itemHealth(item, today):
  if item.onHand ≤ 0:                                   return OUT
  if item.nearestExpiry and (expiry − today) ≤ 30 days: return EXPIRING
  if item.onHand < item.min:                            return LOW
  return OK
```

**Complexity:** **O(1)** per item, O(n) for the catalog. The rule order is a priority: an item that is both out of stock and expiring is reported as *out*, the more urgent state.

#### A7. Stocktaking variance analysis — `ReviewPage` (`StocktakingPages.tsx`)

For each counted line: `difference = counted − expected`, `valueImpact = difference × unitCost`; then filter (all / shortages / overages) and sort by |valueImpact| (A5). Net impact is the sum. **Complexity:** O(n) to compute + **O(n log n)** to sort. Example from the sample session: Amoxicillin expected 60, counted 42 → −18 × EGP 54 = −EGP 972 (ranked first).

#### A8. Role-based permission check — `can`, `rolesWith` (`apps/web/src/app/access.tsx`)

```
can(role, capability)  = PERMISSIONS[role][capability] is set       // two hash lookups → O(1)
rolesWith(capability)  = [r in ROLES where PERMISSIONS[r][capability] = true]   // O(R), R = 5
```

The UI uses `can` to hide or disable controls and `rolesWith` to explain *who* may perform an action. This is only user experience: the authority is the API and the database (RLS), which must refuse the same action.

#### A9. Location tree traversal — `TreeNode` (`CatalogPages.tsx`)

Locations form a tree (branch → room → shelf). Rendering is a **depth-first traversal**: each node renders itself and, if expanded, its children with indentation `depth × 1.25rem`. **Complexity:** O(n) for the visible nodes; collapsed sub-trees are not visited. Accessible as an ARIA tree (`role="tree"`, `treeitem`, `aria-expanded`).

#### A10. Item lookup by scanned code — `lookup` (`ScanPage.tsx`)

The code is parsed with A1; the GTIN-14 has its leading zero removed to compare with the 13-digit EAN; then the catalog is searched by barcode or SKU (case-insensitive). On the sample catalog this is a **linear search, O(n)**. In production the lookup becomes a database query on a unique index `(organization_id, barcode)`: **O(log n)** with a B-tree.

#### A11. Engine command dispatch — `command_table` (`engine/src/protocol.cpp`)

The engine reads one JSON request, validates it (`protocolVersion`, `command`, `payload`) and dispatches through a `std::unordered_map<std::string, Handler>`: **O(1)** average lookup instead of an `if/else` chain that grows with every command. Unknown commands return a structured error `UNKNOWN_COMMAND`.

#### A12. Database lookups (PostgreSQL B-tree indexes)

Login by email uses the unique index on `lower(email)`: **O(log n)** instead of a full table scan O(n). The composite unique index `(organization_id, user_id)` makes "is this user a member of this organization?" an **O(log n)** check and prevents duplicates at the same time.

### 6.2 Complexity summary

| # | Algorithm | Time | Space | Data structure |
|---|---|---|---|---|
| A1 | GS1 parsing | O(L) | O(L) | string scan, record |
| A2 | CSV line splitting | O(L) | O(L) | finite-state machine |
| A3 | Duplicate / empty SKU detection | O(n) average (naive: O(n²)) | O(n) | hash map |
| A4 | Search and filter | O(n·k) | O(n) | array |
| A5 | Sorting tables | O(n log n) | O(n) | array, TimSort (stable) |
| A6 | Stock-health rule | O(1) per item | O(1) | — |
| A7 | Variance analysis | O(n log n) | O(n) | array |
| A8 | Permission check | O(1) | O(R·C) matrix | nested hash table |
| A9 | Location tree render | O(visible nodes) | O(depth) recursion | tree, DFS |
| A10 | Lookup by code | O(n) sample · O(log n) with index | O(1) | array → B-tree |
| A11 | Engine dispatch | O(1) average | O(commands) | unordered_map |
| A12 | Email / membership lookup | O(log n) | index | B-tree |

### 6.3 Designed algorithms (planned for the C++ engine — not implemented yet)

| Command | Algorithm | Complexity | Roadmap |
|---|---|---|---|
| `reconcile` | Hash join of expected stock and counts keyed by (item, lot, location); unmatched keys on either side become variances; sort by value impact | O(n + m) join + O(v log v) sort | Step 6 |
| `audit-priority` | Score each item by risk (value, variance history, expiry); keep a **min-heap of size K** to return the top-K items to recount | O(n log K) time, O(K) space | Phase 2 |
| `transfer-plan` | Branches as graph nodes, transfer cost as edge weights; **Dijkstra** shortest paths (later min-cost flow to balance stock) | O((V + E) log V) | Phase 3 |

## 7. Test cases

All cases below are automated tests in the repository, except where marked *manual*. Web, API and shared tests run with `pnpm check`; engine tests run with `./engine/build.ps1`.

### 7.1 GS1 parsing (A1)

| # | Input | Expected output | Result |
|---|---|---|---|
| T1 | `(01)06221025004512(17)270108(10)PCM-2611-A` | gtin `06221025004512`, expiry `2027-01-08`, lot `PCM-2611-A` | ✅ Pass |
| T2 | `01062210250045121727010810LOT7` (raw form, no brackets) | gtin `06221025004512`, expiry `2027-01-08`, lot `LOT7` | ✅ Pass |
| T3 | `(01)06221025004512(17)270100` — **edge case: day 00** | expiry `2027-01-31` (last day of month) | ✅ Pass |
| T4 | `6221025004512` — **plain EAN, not GS1** | `null` (handled as a normal barcode) | ✅ Pass |

### 7.2 CSV parsing and import validation (A2, A3)

| # | Input | Expected output | Result |
|---|---|---|---|
| T5 | `MED-1,"Gloves, size M","Say ""hi""",box` | `["MED-1", "Gloves, size M", "Say \"hi\"", "box"]` — comma inside quotes kept, escaped quote decoded | ✅ Pass |
| T6 | CSV file with rows `PCM-500`, `AMX-250`, `PCM-500`, *(empty SKU)* — **duplicates and missing values** | Issues: "Row 4: duplicate SKU of row 2", "Row 5: SKU is empty"; Import button disabled | ✅ Pass (*manual*, screenshot 11) |
| T7 | CSV whose name column is not mapped | Issue "Name: map a column" | ✅ Pass (*manual*, screenshot 11) |

### 7.3 Scanning and lookup (A10)

| # | Input | Expected output | Result |
|---|---|---|---|
| T8 | `6221025004512` | Item "Paracetamol 500 mg" found | ✅ Pass |
| T9 | `(01)06221025004512(17)270108(10)PCM-2611-A` | Paracetamol, lot `PCM-2611-A`, expiry 8 Jan 2027 | ✅ Pass (screenshot 5) |
| T10 | `9999999999999` — **unknown code** | "No item with this code" + option to add an item | ✅ Pass (*manual*, screenshot 6) |

### 7.4 Form validation (exceptional input)

| # | Input | Expected output | Result |
|---|---|---|---|
| T11 | Sign-in with email `not-an-email` | "Enter a valid email address." and nothing is sent | ✅ Pass (screenshot 14) |
| T12 | Receive stock with no location and no items | "Choose a destination location." and "Add at least one item." | ✅ Pass (screenshot 7) |
| T13 | Onboarding "Continue" with empty fields | "Enter the English name." — step does not advance | ✅ Pass |
| T14 | Support-access request without reason and scope | "Explain why access is needed (at least 20 characters)." and "Choose at least one read scope." | ✅ Pass (screenshot 13) |
| T15 | Add item, Save with empty required fields | Field errors; nothing saved | ✅ Pass (*manual*, screenshot 4) |
| T16 | `/reset-password` with no token | "This reset link is not valid" + link to request a new one | ✅ Pass |

### 7.5 API, configuration and security

| # | Input | Expected output | Result |
|---|---|---|---|
| T17 | `GET /health` | 200, `{status: "ok", service: "scanflow-api", version, uptimeSeconds}` | ✅ Pass |
| T18 | `GET /health/ready`, database up | 200, `database.status = "up"` with latency | ✅ Pass |
| T19 | `GET /health/ready`, **database down** | 503, `"database unreachable"` — **no connection details leaked** | ✅ Pass |
| T20 | Request from a non-allowed browser origin | CORS refused | ✅ Pass |
| T21 | Unknown route | JSON 404 with security headers | ✅ Pass |
| T22 | Missing or invalid environment variables | Startup refused with a readable message | ✅ Pass |
| T23 | Migration file edited after it was applied; renamed, missing or out-of-order files; empty file | Runner refuses each case (SHA-256 checksum, order check) | ✅ Pass |

### 7.6 C++ engine protocol (A11)

| # | Input (stdin) | Expected output (stdout) | Result |
|---|---|---|---|
| T24 | `{"protocolVersion":1,"command":"version","payload":{}}` | `{"ok":true,"result":{"engine":"scanflow-engine","version":"0.1.0",...}}` | ✅ Pass |
| T25 | `{not json` | `{"ok":false,"error":{"code":"INVALID_JSON",...}}` | ✅ Pass |
| T26 | `[1,2,3]` (not an object) | `INVALID_REQUEST` | ✅ Pass |
| T27 | Request without `protocolVersion` | `INVALID_REQUEST` | ✅ Pass |
| T28 | `protocolVersion: 99` | `UNSUPPORTED_PROTOCOL` | ✅ Pass |
| T29 | `command: "teleport"` | `UNKNOWN_COMMAND` | ✅ Pass |
| T30 | `payload: 42` (not an object) | `INVALID_REQUEST` | ✅ Pass |

### 7.7 Whole-application checks

| # | Check | Expected | Result |
|---|---|---|---|
| T31 | Every one of ~80 routes renders | Exactly one page heading, no "page not found", no crash | ✅ Pass |
| T32 | Switch language to Arabic and back | `<html dir="rtl" lang="ar">`, Arabic headings; back to `ltr` | ✅ Pass |
| T33 | Credits attribution | Present on every shell and unchanged | ✅ Pass |
| T34 | No physical left/right CSS and no raw colours in components | Zero violations (keeps RTL correct and themes consistent) | ✅ Pass |
| T35 | Every colour used in the UI exists in the theme | Zero undefined colours | ✅ Pass |
| T36 | Colour contrast of all text/background pairs, light and dark | ≥ 4.5 : 1 text, ≥ 3 : 1 UI (WCAG 2.2 AA) | ✅ Pass |
| T37 | 74 routes × Arabic/English × 375, 768, 1024, 1440 px | No horizontal page scroll, no console errors | ✅ Pass (*manual browser sweep*) |

### 7.8 Test results

| Package | Tests | Result |
|---|---|---|
| Web app (`apps/web`) | 194 | ✅ all pass |
| API (`apps/api`) | 21 | ✅ all pass |
| Shared (`packages/shared`) | 5 | ✅ all pass |
| C++ engine (`engine/tests`) | 7 | ✅ pass (built with CMake; CMake is not installed on the machine used for this report, so they were not re-run for it) |
| Database integration (`pnpm test:db`: roles, migrations, row-level security) | 63 | Not run for this report — they need the local database administrator connection from `.env` |

Production build (`pnpm build`) succeeds. Lint: 0 errors, 29 warnings (React Fast Refresh hints that only affect hot reload during development).

## 8. Programming decisions

| Decision | Alternatives considered | Why |
|---|---|---|
| TypeScript everywhere (web, API, shared) | JavaScript | Types catch contract mistakes at compile time; the API and the UI share the same schemas |
| React 19 + Vite | Angular, server-rendered pages | Rich interactive screens (scanning, counting, tables); fast development builds |
| Radix UI primitives + own design system | Full component kit (MUI, Ant) | Accessible behaviour (keyboard, screen readers) without a foreign visual style; full RTL control |
| TanStack Table | Hand-written tables | Proven sorting model (stable TimSort) and accessible headers |
| Zod validation at boundaries | Manual checks | Every external input (environment, HTTP, forms) is validated in one declarative place |
| PostgreSQL + RLS | MongoDB, per-tenant databases | Transactions and constraints protect stock numbers; RLS isolates tenants inside one database |
| C++ for heavy algorithms, behind JSON | Do everything in Node.js | Predictable performance for reconciliation and planning on large data; stateless, so safe and testable |
| Route-level code splitting | One bundle | The landing page does not download the whole product (1,126 kB → 774 kB main bundle) |
| Honest labelling of unfinished work | Mock "working" buttons | Users and evaluators can always tell what is real |

## 9. Screenshots

| # | Screen | File |
|---|---|---|
| 1 | Landing page (English) | `screenshots/01-landing-en.png` |
| 2 | Workspace overview | `screenshots/02-workspace-overview-en.png` |
| 3 | Inventory list with health badges, search and filters | `screenshots/03-inventory-list-en.png` |
| 4 | Add item — validation errors on empty submit | `screenshots/04-item-form-validation-errors.png` |
| 5 | Scan — GS1 string parsed into product, lot and expiry | `screenshots/05-scan-gs1-result.png` |
| 6 | Scan — unknown code (exceptional case) | `screenshots/06-scan-unknown-code.png` |
| 7 | Receive stock — validation before posting | `screenshots/07-receive-validation-errors.png` |
| 8 | Mobile counting flow (phone) | `screenshots/08-stocktaking-count-mobile.png` |
| 9 | Stocktaking review — variances sorted by value impact | `screenshots/09-stocktaking-review-variances.png` |
| 10 | Roles & permissions matrix | `screenshots/10-admin-roles-matrix.png` |
| 11 | CSV import — duplicate and empty SKU detection | `screenshots/11-admin-csv-import-checks.png` |
| 12 | Platform Console — live API and database health | `screenshots/12-console-overview-live-health.png` |
| 13 | Support access — required reason, ticket and scope | `screenshots/13-console-support-access-validation.png` |
| 14 | Sign-in — invalid email | `screenshots/14-sign-in-invalid-email.png` |
| 15 | Workspace in Arabic (right-to-left) | `screenshots/15-workspace-overview-ar-rtl.png` |
| 16 | Inventory on a phone, Arabic | `screenshots/16-inventory-mobile-ar.png` |
| 17 | Dark theme — valuation report | `screenshots/17-dark-theme-insights.png` |
| 18 | Page not found | `screenshots/18-not-found-404.png` |
| 19 | About & Credits | `screenshots/19-about-credits.png` |
| 20 | Design system — colour tokens | `screenshots/20-design-system-tokens.png` |

<!-- SCREENSHOT-GALLERY -->

## 10. Limitations and future work

- **Persistence is the next step.** Items, movements, accounts and counts are not saved to the database yet; the screens use tagged sample data and name the roadmap step that connects them.
- **Engine algorithms** `reconcile`, `audit-priority` and `transfer-plan` are designed (section 6.3) but not implemented.
- **Bundle size.** The first page downloads 238 kB (compressed) of JavaScript against a 200 kB target, mainly because the shared validation library loads on every page.
- **29 lint warnings** about React Fast Refresh remain; they only affect hot reload in development.
- **Owner decisions pending:** password policy and two-factor sign-in, legal texts, billing (Phase 3), and the final brand name (a rename to "Athar" is only a recommendation; ScanFlow stays the name).

## 11. How to run

See `README.md` in the repository. Fastest demo: `pnpm install` then `pnpm --filter @scanflow/web dev`, open http://localhost:5173.
