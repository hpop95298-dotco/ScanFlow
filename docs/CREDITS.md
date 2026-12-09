# ScanFlow — About & Credits

| | |
|---|---|
| **Project Name** | ScanFlow |
| **Official Category** | Universal Smart Inventory & Asset Management Platform |
| **Tagline** | Scan Smarter. Manage Better. |
| **Original Project Concept and Direction** | ScanFlow Project Team |
| **Contributors** | *To be confirmed by the project owners.* |
| **Team size** | *Pending confirmation* |
| **Institution** | *Pending confirmation* |
| **Milestones / deadlines** | *Pending confirmation* |

## Attribution policy

- Project credits, branding and ownership attribution must never be removed or replaced.
- Contributor names, roles or ownership claims must never be invented.
- Team and contributor information changes **only** with explicit authorization from the project owners.
- Placeholders remain until confirmed details are provided.

## Where credits live in the code

The single source of truth is [`packages/shared/src/credits.ts`](../packages/shared/src/credits.ts). It feeds:

- the **About & Credits** page in the web app (`/about`),
- the footer attribution shown on every page,
- the public API endpoint `GET /api/v1/meta`.

Automated tests (`packages/shared/src/credits.test.ts`, `apps/api/src/app.test.ts`, `apps/web/src/app.test.tsx`) fail if the approved wording changes or if contributors appear without being added deliberately.

Arabic texts are working translations awaiting review by the project owners; the official English wording is always shown alongside them.
