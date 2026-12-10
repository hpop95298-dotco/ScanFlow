# Brand Guidelines

> **Status:** v1.0 proposal (2026-12-10). The identity is **name-independent**: the mark, colours, type and graphic language stay the same whichever name the owners approve (see [BRAND_STRATEGY.md](BRAND_STRATEGY.md)). Until then every lockup uses the working name **ScanFlow**.
> Source of truth for geometry: `apps/web/src/brand/geometry.ts`. Source of truth for colour and type: [DESIGN_TOKENS.json](DESIGN_TOKENS.json).

---

## 1. Assets

All files live in `apps/web/public/brand/` and are **generated** — never edit them by hand.
Regenerate with `pnpm --filter @scanflow/web brand`; `--check` mode fails if a file is out of date.

| File | Use |
|---|---|
| `mark.svg` | Icon-only mark on light backgrounds |
| `mark-reversed.svg` | Icon-only mark on dark backgrounds (ink, photography) |
| `mark-mono.svg` | Single-colour mark (`currentColor`) — embossing, watermarks, one-colour print |
| `wordmark.svg` / `wordmark-reversed.svg` | Name only — when the mark already appears nearby |
| `logo-horizontal.svg` / `-reversed.svg` | **Primary logo** — app header, website header, documents |
| `logo-vertical.svg` / `-reversed.svg` | **Secondary logo** — splash, auth screens, square placements |
| `app-icon.svg` | Application icon / PWA icon / store icon (512 grid, ink tile) |
| `../favicon.svg` | Browser favicon (same tile, mark enlarged for 16–32 px) |
| `pattern-trace.svg` | Brand pattern tile (96 grid) |
| `concepts/athar-logo-horizontal.svg` | **Concept only** — the recommended name in the same system. Not for product use. |

In React use the components in `apps/web/src/brand/` (`<BrandMark>`, `<BrandLogo>`), which render from the same geometry and adapt to the theme automatically.

---

## 2. The mark — “Trace Frame”

```
 ┌─            ─┐
   ▬▬▬▬▬▬
   ▬▬▬▬▬▬▬▬▬▬  ●     ← the trace leaves the frame
   ▬▬▬▬
 └─            ─┘
```

- **Four corner brackets** — the scan frame: capturing reality as it is.
- **Three ledger rows** — the record: every movement written down.
- **The trace** (middle row, signal colour) runs past the frame and ends in a point: *every item leaves a trace* that goes beyond the moment of scanning — into verification, history and insight.

It is drawn on a 48-unit grid: 4-unit bracket stroke with round caps and 5-unit corner radius; rows 4.5 units high with fully rounded ends; the trace point is a 3-unit-radius circle centred on the trace axis.

### Colour versions

| Version | Brackets | Rows | Trace |
|---|---|---|---|
| Light background | Cobalt `#2E4BD1` | Ink `#111A33` | Trace `#0A9CB1` |
| Dark background | Cobalt 300 `#8EA5F6` | White | Trace 300 `#4FD0DE` |
| Single colour | 100 % of one colour (ink, white or `currentColor`) | | |

---

## 3. Logo arrangements

| Arrangement | Composition | Use |
|---|---|---|
| **Horizontal (primary)** | Mark 48 + 14 space + wordmark (cap height 22, centred on the mark) | Headers, documents, email signatures |
| **Vertical (secondary)** | Mark 64 centred above the wordmark, 18 space | Auth screens, splash, square social avatars |
| **Mark only** | Mark | App icon, favicon, collapsed sidebar, loading states, watermarks |
| **Wordmark only** | Wordmark | Only when the mark is already visible in the same view |

The wordmark is **drawn**, not typeset: monoline geometric letterforms with the same round terminals as the mark, so it renders identically everywhere without a font. The product name stays in Latin script in both languages; Arabic interfaces show it as-is (LTR-isolated) and add the Arabic descriptor line where a descriptor is needed.

### Clear space and minimum size

- **Clear space:** at least the height of one ledger row × 4 (= ¼ of the mark height) on every side. Nothing — text, edges, other logos — enters this zone.
- **Minimum size:** horizontal logo 96 px / 24 mm wide; mark 16 px (favicon tile) or 20 px (free-standing); vertical logo 64 px wide.
- Below 20 px use the favicon tile, never the free-standing mark (the brackets would close up).

### Correct use

- Use the supplied files or the React components only.
- Light version on white, `bg` or light photography with a calm area; reversed version on ink, `surface-inverse` or dark photography.
- Keep the mark and wordmark proportions locked.

### Incorrect use — never

1. Recolour the mark with colours outside this guide, or swap the trace and bracket colours.
2. Apply gradients, glows, shadows, bevels, glass effects or outlines to the logo.
3. Stretch, skew, rotate or mirror it. **The mark is not mirrored in Arabic/RTL interfaces** — the trace always runs left-to-right, like the Latin wordmark it accompanies.
4. Rebuild the wordmark in a font, change letter spacing or capitalisation.
5. Place the light version on a busy or mid-tone background where contrast is below 3:1.
6. Put the mark inside another shape (circle, badge) — the only container is the app-icon tile.
7. Combine the logo with taglines or product-area names in a new lockup without design review.
8. Animate the mark except for the approved loading animation (the trace point travels along the trace; disabled under reduced motion).

The live “do / don't” board is in the design preview at `/design/brand`.

---

## 4. Colour

The palette is deliberately small. **Cobalt** is the only interactive colour; **Trace** is the signal colour and appears sparingly (brand moments, the trace, information); **Graphite** neutrals do most of the work. Status colours carry meaning only — never decoration.

| Role | Colour | Hex | Notes |
|---|---|---|---|
| Brand ink | Ink | `#111A33` | Logo rows, app-icon tile, Platform Console chrome |
| Primary | Cobalt 600 | `#2E4BD1` | Buttons, links, selection, focus (500 `#4262E2`) |
| Signal | Trace 500 / 600 | `#0A9CB1` / `#097E91` | The trace, info, highlights. Text uses 600+ |
| Neutral | Graphite 0–950 | `#FFFFFF` … `#0B1019` | Surfaces, borders, text |
| Success | Green 600 | `#157845` | Verified, matched, in stock |
| Warning | Amber 600 | `#A86507` | Low stock, expiring soon, pending approval |
| Danger | Red 600 | `#AF262D` | Expired, discrepancy, destructive actions |

Full scales, the semantic roles for light and dark themes, and chart colours are in [DESIGN_TOKENS.json](DESIGN_TOKENS.json). Every text/background pair used by components is tested for **WCAG 2.2 AA** contrast (`apps/web/src/design/tokens.test.ts`).

**Proportion guide (screens):** ~80 % neutrals · ~12 % cobalt · ~4 % trace · ~4 % status colours.

---

## 5. Typography

One superfamily, three scripts: **IBM Plex**.

| Script | Typeface | Why |
|---|---|---|
| Latin | **IBM Plex Sans** (variable) | Engineered, neutral-but-distinctive grotesque with excellent tabular figures; designed for technical products |
| Arabic | **IBM Plex Sans Arabic** | Designed *with* Plex Sans as a companion — matching stroke contrast, x-height relationship and weights, so mixed Arabic/English text (very common in inventory data: SKUs, brand names, units) looks like one voice instead of two fonts glued together |
| Data / codes | **IBM Plex Mono** | SKUs, barcodes, serial numbers, lot numbers, API identifiers |

Rules:

- **Arabic is designed, not mirrored.** Arabic uses taller line-heights (+4 px on body sizes), no letter-spacing, no uppercase transforms, and never italics (use weight for emphasis).
- **Numbers in data are tabular** (`font-variant-numeric: tabular-nums lining-nums`) in both languages, right-aligned in LTR tables and left-aligned (end-aligned) in RTL.
- **Digits:** Latin digits (0–9) by default in both languages so that quantities line up with codes and barcodes; an organisation setting can switch Arabic UI to Arabic-Indic digits (٠–٩). Codes are always Latin digits.
- Weights: 400 body · 500 labels/controls · 600 headings and figures · 700 only for marketing display.

---

## 6. Iconography

- **Library:** Lucide (`lucide-react`) only — 1.75 stroke at 16/20/24 px, round caps, matching the mark's round terminals.
- Icons label, they don't decorate: every icon-only button has an accessible name and a tooltip.
- **Directional icons mirror in RTL** (arrows, chevrons, “back”, undo/redo, send). **Non-directional icons never mirror** (search, barcode, clock, check, charts, media controls).
- Custom brand glyphs (mark, empty-state illustrations) are drawn in the same stroke language.

---

## 7. Graphic language

| Element | Description | Where |
|---|---|---|
| **Frame corners** | Four corner brackets framing a key area | Hero visuals, scanner viewfinder, highlighted empty states, onboarding |
| **Traces** | Thin horizontal lines ending in a trace point | Section dividers in marketing, timeline/history views, progress of a stocktake |
| **Ledger rows** | Rounded bars of varying length | Skeleton loaders (loading looks like the brand), empty-state illustrations |
| **Trace pattern** | `pattern-trace.svg` at 4–8 % opacity | Marketing hero, auth screens, console login only — never behind data |
| **Grid** | Visible 1-px graphite grid, very low contrast | Marketing section backgrounds |

**Not part of the identity:** gradients as backgrounds, glassmorphism, neon glows, 3D illustrations, stock photography of people pointing at screens, oversized rounded cards, emoji.

### Photography (marketing only)

Real operational environments — pharmacy shelves, kitchen stores, warehouse aisles, labs — in natural light, slightly desaturated, with a cool cast. People shown working, not posing.

---

## 8. Voice in the interface

| Do | Don't |
|---|---|
| “3 items below minimum stock” | “Uh-oh! Some items are running low!” |
| “Count submitted. Waiting for approval by an Inventory Manager.” | “Success!” |
| “Available after Step 4 (stock ledger) is implemented.” | A button that silently does nothing |
| “Insufficient data — needs 8 weeks of movements.” | A guessed number |

---

## 9. Applications

| Surface | Identity treatment |
|---|---|
| Workspace app | Light graphite chrome, horizontal logo in the sidebar, mark in collapsed sidebar |
| **Platform Console** | Same system on **ink chrome** (`console-chrome`), reversed logo + “Console” label — instantly distinguishable from a tenant workspace |
| Auth & onboarding | Vertical logo, trace pattern panel, frame corners around the illustration |
| Marketing site | Display type, frame-corner hero, ink and graphite sections, trace dividers |
| Documents & labels | Horizontal logo top-start; labels show mark-mono at 6 mm |
| Email | Horizontal logo, ink footer, plain text-first layout |
