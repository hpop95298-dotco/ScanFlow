# ScanFlow Engine (C++)

Stateless algorithmic core of **ScanFlow** — *Scan Smarter. Manage Better.*
Original Project Concept and Direction: ScanFlow Project Team.

## Role in the architecture

- Receives **one JSON request** on stdin, returns **one JSON response** on stdout.
- **Never** connects to PostgreSQL and **never** persists data. PostgreSQL is the single source of truth; the API stores any results.
- Contains only operations where an algorithm/data-structure choice matters (see `docs/ARCHITECTURE_PLAN.md` §4.3).

## Protocol (v1)

```json
// request
{ "protocolVersion": 1, "command": "version", "payload": {} }
// success
{ "ok": true, "result": { "engine": "scanflow-engine", "version": "0.1.0", "protocolVersion": 1, "commands": ["version"] } }
// failure (exit code 1)
{ "ok": false, "error": { "code": "UNKNOWN_COMMAND", "message": "unknown command: x" } }
```

Error codes: `INVALID_JSON`, `INVALID_REQUEST`, `UNSUPPORTED_PROTOCOL`, `UNKNOWN_COMMAND`, `INTERNAL_ERROR`.

## Commands

| Command | Status | Data structures | Roadmap |
|---|---|---|---|
| `version` | ✅ Implemented & tested | Hash table (command dispatch) | Step 0 |
| `reconcile` | ⏳ Planned | Hash tables keyed by (item, lot, location); sort by value impact | Step 6 |
| `audit-priority` | ⏳ Planned | Priority queue (top-K risk) | Phase 2 |
| `transfer-plan` | ⏳ Planned | Graph (shortest paths / min-cost flow) | Phase 3 |

## Build & test

Requires CMake ≥ 3.24 and a C++20 compiler (MSVC 2022+, GCC 12+, Clang 15+).
The first configure downloads nlohmann/json and GoogleTest (pinned by SHA-256).

```powershell
./engine/build.ps1            # configure + build + test (Release)
./engine/build.ps1 -SkipTests
```

On Linux/macOS:

```sh
cmake -S engine -B engine/out/build -DCMAKE_BUILD_TYPE=Release
cmake --build engine/out/build --parallel
ctest --test-dir engine/out/build --output-on-failure
```

## Known environment note (Windows)

On machines with **Windows Smart App Control** enabled, freshly built unsigned executables can be blocked from running ("An Application Control policy has blocked this file"). On the development machine this happened **intermittently** right after linking (both `scanflow-engine.exe` and the test binary); the same binaries ran normally a few minutes later. For that reason GoogleTest discovery runs at test time (`DISCOVERY_MODE PRE_TEST`), so a block can never break the build itself. Because the API will spawn the engine in Step 6, the options below should be decided by the project owners before then:

1. Build and run the engine inside Docker/WSL (Linux binary) — no change to Windows security settings.
2. Code-sign the engine binary.
3. The machine owner adjusts Smart App Control (a security decision for the owner, not for the build scripts).
