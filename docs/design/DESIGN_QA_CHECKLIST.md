# Design QA Checklist

> Run for every new or changed page before review. Automated items are enforced by tests; manual items are verified in the browser (Arabic + English, light + dark, the four widths).

## 1. Automated (must pass in `pnpm check`)

- [ ] `src/design/tokens.test.ts` — `tokens.css` generated from `DESIGN_TOKENS.json`; light/dark roles identical; all text pairs ≥ 4.5:1 and UI pairs ≥ 3:1.
- [ ] `node apps/web/scripts/generate-brand-assets.ts --check` — brand SVGs match `src/brand/geometry.ts`.
- [ ] `src/design/conventions.test.ts` — no physical direction utilities (`ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right`, `rounded-l`, `rounded-r`, `border-l`, `border-r`) and no raw hex colours in components.
- [ ] Route tests: every route renders inside its shell without console errors; credits attribution present in every shell.
- [ ] Translations: `ar` and `en` dictionaries have identical keys (TypeScript `TranslationShape`).

## 2. Responsive

Widths: **375** (mobile) · **768** (tablet) · **1024** (laptop) · **1440** (desktop).

- [ ] No horizontal page scroll at any width (tables scroll inside their container with a visible affordance). Check **in Arabic** too: RTL overflow extends to the left and is easy to miss (see DESIGN_SYSTEM “Layout guards”).
- [ ] Mobile uses the mobile pattern (bottom nav / drawer / cards / bottom sheet), not a shrunk desktop.
- [ ] Primary action reachable without scrolling on mobile (sticky bar where the form is long).
- [ ] Touch targets ≥ 44 px on focus flows (scan, count, receive), ≥ 24 px elsewhere.
- [ ] Text never truncates without a tooltip or detail view; long Arabic labels wrap cleanly.
- [ ] Charts resize without overlapping labels; legends wrap.

## 3. Accessibility (WCAG 2.2 AA)

- [ ] One `h1`; headings in order; landmarks (`header`, `nav`, `main`, `footer`); skip link works.
- [ ] Full keyboard path for the page's primary job; no keyboard traps; Esc closes overlays and focus returns.
- [ ] Focus visible on every interactive element, not obscured by sticky headers.
- [ ] Every icon-only control has an accessible name; images have alt text; decorative SVGs `aria-hidden`.
- [ ] Form fields have visible labels; errors linked and announced; error summary on submit.
- [ ] Status is never conveyed by colour alone.
- [ ] Charts have a text summary and data-table alternative.
- [ ] `prefers-reduced-motion` removes non-essential motion.
- [ ] Zoom 200 % and text spacing overrides don't break layout.
- [ ] Screen-reader spot check (NVDA + Firefox or VoiceOver + Safari) on the primary flow.

## 4. RTL / LTR

- [ ] `html[dir]` and `lang` switch; sidebar and drawers on the correct side.
- [ ] Directional icons mirror; non-directional icons and the brand mark do not.
- [ ] Codes, SKUs, emails, ids and numbers with units isolated (`<Ltr>`), never reordered.
- [ ] Numeric table columns aligned to inline-end; text to inline-start.
- [ ] Dialog titles, close buttons and actions align to the reading direction.
- [ ] Mixed Arabic/English strings render in the correct order (`dir="auto"` on user content).
- [ ] Dates, numbers and currency formatted with `Intl` for the locale; digits follow the organization setting.
- [ ] Arabic text uses Plex Sans Arabic with Arabic line-heights; no letter-spacing or uppercase.
- [ ] Chart time axes run in reading direction.

## 5. Visual regression

- [ ] Compare against the `/design` reference for tokens and components (both themes, both directions).
- [ ] Spacing on the 4 px grid; radii ≤ 12; one primary button per region.
- [ ] Dark theme: no pure black surfaces, no low-contrast borders, charts use dark chart palette.
- [ ] No gradients as backgrounds, no glass effects, no decorative animation.
- [ ] Screenshots recorded for: Overview, Inventory register, Item detail, Count (mobile), Console overview, Organization members — AR/EN × light/dark.

## 6. Functional honesty

- [ ] Every control does something real **or** is disabled with a reason naming the roadmap step.
- [ ] Pages awaiting backend show the `AvailabilityBanner`; every illustrative figure carries the **Sample** tag.
- [ ] No form shows a success message unless the server confirmed it.
- [ ] Live data (health/readiness, credits) is labelled with its time of check and shows errors honestly.
- [ ] Role-adapted UI matches the RBAC matrix; hidden controls are not relied on for security.
- [ ] No secrets, connection strings or internal hostnames appear anywhere in the UI.
- [ ] Credits attribution and project ownership text unchanged.
