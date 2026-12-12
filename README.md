# ScanFlow

**Universal Smart Inventory & Asset Management Platform**
*Scan Smarter. Manage Better.*

Original Project Concept and Direction: **ScanFlow Project Team** — see [docs/CREDITS.md](docs/CREDITS.md).

## Students

| Name | Student ID |
|---|---|
| Ebrahim Lotfi | 25030410 |
| Ebrahim Hisham | 25030115 |

## Project submission

| Deliverable | Location |
|---|---|
| Source code | this repository |
| Project report (problem, goals, design, data structures, algorithms, complexity, test cases, screenshots) | [docs/submission/ScanFlow-Report.pdf](docs/submission/ScanFlow-Report.pdf) · source: [REPORT.md](docs/submission/REPORT.md) |
| Presentation | [docs/submission/ScanFlow-Presentation.pptx](docs/submission/ScanFlow-Presentation.pptx) · [PDF](docs/submission/ScanFlow-Presentation.pdf) |
| Screenshots | [docs/submission/screenshots/](docs/submission/screenshots/) |
| Repository link | [docs/submission/GITHUB_LINK.txt](docs/submission/GITHUB_LINK.txt) |

## What works today

ScanFlow is built step by step ([docs/ARCHITECTURE_PLAN.md](docs/ARCHITECTURE_PLAN.md)). Every screen says honestly
whether it is **live**, a **preview** (complete design, not yet connected to the server) or **planned**.

| Part | Status |
|---|---|
| Web app: public site, sign-in/onboarding, workspace (inventory, scan, stock, stocktaking, assets, insights), organization admin (5 roles), Platform Console, design system at `/design` — Arabic (RTL) and English (LTR), light and dark | ✅ Built. Runs on sample data, always tagged **Sample** |
| Barcode / GS1 parsing, CSV import checks (duplicate and empty SKUs), search, filtering, sorting, stock-health rules, role permissions | ✅ Work now, in the browser |
| API: health, readiness (live database check), metadata | ✅ Live |
| PostgreSQL: secure roles, migration runner, identity tables with row-level security (tenant isolation) | ✅ Live |
| C++ engine: JSON protocol + `version` command | ✅ Built and tested |
| Saving inventory, accounts and counts to the database | ⏳ Next roadmap steps (each screen names its step) |

## Running the project

### Prerequisites

- **Node.js 22 or newer** and **pnpm 10** — run `corepack enable` once
- **Docker Desktop** — for PostgreSQL (needed only for the live database status)
- Optional, for the C++ engine: CMake ≥ 3.24 and a C++20 compiler (Visual Studio Build Tools on Windows)

### Option A — web app only (fastest, no database)

```powershell
pnpm install
pnpm --filter @scanflow/web dev
```

Open http://localhost:5173. Every screen works; the status panels show "API not reachable" because the API is not running.

### Option B — full stack (web + API + database)

```powershell
pnpm install
Copy-Item .env.example .env      # then replace every change-me value with your own local passwords
pnpm db:up                        # start PostgreSQL, SeaweedFS and Mailpit in Docker
pnpm db:bootstrap                 # create the database roles (first run only)
pnpm db:migrate                   # apply database migrations
pnpm dev                          # API on :4000, web on :5173
```

Open http://localhost:5173. The workspace overview and the Platform Console (`/console`) show live API and database status.

| Service | URL |
|---|---|
| Web app | http://localhost:5173 |
| API liveness / readiness | http://localhost:4000/health · http://localhost:4000/health/ready |
| Mailpit (captured mail) | http://localhost:8025 |

### Useful pages for a demo

| Page | URL |
|---|---|
| Landing page | http://localhost:5173/ |
| Workspace overview | http://localhost:5173/app |
| Scan (try `(01)06221025004512(17)270108(10)PCM-2611-A`) | http://localhost:5173/app/scan |
| Stocktaking review | http://localhost:5173/app/stocktaking/st-030/review |
| Roles & permissions | http://localhost:5173/app/admin/roles |
| CSV import checks | http://localhost:5173/app/admin/data |
| Platform Console | http://localhost:5173/console |
| Design system | http://localhost:5173/design |

Switch language (العربية / English) and theme from the top bar.

## Tests and quality checks

```powershell
pnpm check                        # format check, lint, typecheck and all unit tests
pnpm build                        # production build
pnpm test:db                      # PostgreSQL integration tests (needs Option B and the .env values)
./engine/build.ps1                # build and test the C++ engine (needs CMake)
```

## Repository layout

```
apps/web          React + TypeScript web app (Vite, Tailwind, Arabic/English, RTL/LTR)
apps/api          Node.js + TypeScript API (Fastify, Zod)
packages/shared   Shared schemas, types, i18n helpers and project credits
engine/           C++20 algorithmic engine (CMake, GoogleTest) — stateless, never a source of truth
db/migrations     PostgreSQL migrations
docs/             Architecture plan, credits, design system, submission (report, slides, screenshots)
docker-compose.yml  Local PostgreSQL 16, SeaweedFS (S3-compatible), Mailpit
```

## Development rules

See [docs/ARCHITECTURE_PLAN.md](docs/ARCHITECTURE_PLAN.md). In short: modular monolith, PostgreSQL is the
single source of truth, stock history is append-only, every feature is labelled honestly
(implemented / limited / simulated / planned), and project credits are never altered without
authorization from the project owners.
