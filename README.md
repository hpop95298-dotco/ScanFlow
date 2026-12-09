# ScanFlow

**Universal Smart Inventory & Asset Management Platform**
*Scan Smarter. Manage Better.*

Original Project Concept and Direction: **ScanFlow Project Team** — see [docs/CREDITS.md](docs/CREDITS.md).

> **Status: Step 0 (Foundation).** No business modules are implemented yet. See the progress log in
> [docs/ARCHITECTURE_PLAN.md §12](docs/ARCHITECTURE_PLAN.md#12-progress-log).

## Repository layout

```
apps/web          React + TypeScript web app (Vite, Tailwind, Arabic/English, RTL/LTR)
apps/api          Node.js + TypeScript API (Fastify, Zod)
packages/shared   Shared schemas, types, i18n helpers and project credits
engine/           C++20 algorithmic engine (CMake, GoogleTest) — stateless, never a source of truth
docs/             Architecture plan, credits
docker-compose.yml  Local PostgreSQL 16, SeaweedFS (S3-compatible), Mailpit
```

## Prerequisites

- Node.js ≥ 22 and pnpm 10 (`corepack enable`)
- Docker Desktop (for PostgreSQL, SeaweedFS, Mailpit)
- For the engine: CMake ≥ 3.24 and a C++20 compiler (Visual Studio Build Tools on Windows)

## Getting started

```powershell
pnpm install
Copy-Item .env.example .env      # local-only values; never commit .env
pnpm db:up                        # start PostgreSQL, SeaweedFS, Mailpit
pnpm dev                          # API on :4000, web on :5173
```

Open http://localhost:5173. The dashboard shows live API and database status.

| Service | URL |
|---|---|
| Web app | http://localhost:5173 |
| API liveness / readiness | http://localhost:4000/health · /health/ready |
| S3 API (SeaweedFS, path-style, bucket `scanflow-dev`) | http://localhost:8333 |
| Mailpit (captured mail) | http://localhost:8025 |

## Quality checks

```powershell
pnpm check                        # format check, lint, typecheck, tests
./engine/build.ps1                # build + test the C++ engine
```

## Development rules

See [docs/ARCHITECTURE_PLAN.md](docs/ARCHITECTURE_PLAN.md). In short: modular monolith, PostgreSQL is the
single source of truth, stock history is append-only, every feature is labelled honestly
(implemented / limited / simulated / planned), and project credits are never altered without
authorization from the project owners.
