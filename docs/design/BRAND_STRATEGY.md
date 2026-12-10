# Brand Strategy

> **Status:** proposal for owner review (2026-12-10). Nothing in this document renames the product.
> **ScanFlow remains the working product and technical identity** (repository, packages, database schema, API, Credits) until the project owners explicitly approve a replacement.
> The approved Credits — project name, official category, tagline *“Scan Smarter. Manage Better.”* and *“Original Project Concept and Direction: ScanFlow Project Team”* — are unchanged and stay visible in the product (`packages/shared/src/credits.ts`).

Related: [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md) · [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)

---

## 1. What the product actually is

ScanFlow is not a barcode app. Its architecture (see `docs/ARCHITECTURE_PLAN.md` §1, §5) is built around three things competitors usually treat as afterthoughts:

1. **An append-only movement ledger.** Stock never changes by editing a number; every change is a recorded movement, and corrections are new transactions.
2. **A verification loop.** Stocktaking with blind counting, reconciliation of movements made *during* a count, discrepancy review and approval before anything changes.
3. **One adaptive model for every sector.** A pharmacy, a university, a factory and a restaurant use the same engine with their own terminology, fields and item types.

The brand must therefore sell **trust in the numbers**, not scanning speed. Scanning is the entry point; *provable inventory truth* is the product.

### Positioning statement

> For operations teams in inventory-intensive organizations — pharmacies, restaurants, universities, factories, warehouses and retailers — **[Brand]** is the inventory and asset platform that keeps a complete, verifiable record of every item and every movement. Unlike spreadsheets and generic stock apps that only store a current quantity, [Brand] proves how that quantity came to be, verifies it through structured counts, and adapts to each sector without custom software.

### Audience

| Segment | Primary buyer | Daily user | What they need to feel |
|---|---|---|---|
| Pharmacies | Owner / chain operations manager | Pharmacist, store staff | Expiry and batch control, compliance-grade history |
| Restaurants & kitchens | Owner / F&B manager | Kitchen and store staff | Waste and variance visibility, fast counting |
| Universities & institutions | Facilities / asset office | Department custodians, auditors | Who has which asset, where, in what condition |
| Factories & warehouses | Operations / supply chain manager | Storekeepers, auditors | Multi-location accuracy, materials and spare parts |
| Retail | Owner / area manager | Store staff | Shrinkage control, stocktake discipline |

### Competitive frame

The visual market splits into (a) dated ERP modules — dense, grey, intimidating — and (b) lightweight stock apps — friendly, colourful, unserious. The brand occupies the gap: **the clarity of a modern SaaS with the rigor of an audit tool.**

---

## 2. Brand personality

| Trait | Expressed as | Not |
|---|---|---|
| **Precise** | Tight grid, tabular numerals, exact language (“3 items counted, 1 discrepancy”) | Cold or bureaucratic |
| **Trustworthy** | Every figure shows its source and status; nothing is decorative | Defensive or legalistic |
| **In control** | Calm surfaces, strong hierarchy, the next action is always obvious | Busy dashboards full of cards |
| **Intelligent** | Insight surfaced at the right moment, with its data basis and confidence | “AI magic”, unexplained predictions |
| **Efficient** | Dense where professionals work (tables, counts), spacious where they decide | Cramped everywhere or empty everywhere |
| **Global & bilingual** | Arabic and English designed as equals | Arabic as a mirrored afterthought |

**Voice.** Short, declarative, specific. We say *“Count submitted for review”*, not *“Awesome! You’re all done! 🎉”*. We never overstate: a planned feature is called planned.

---

## 3. Naming research

### 3.1 Criteria

Each direction is scored 1–5 against the seven criteria in the brief:
**M** memorability · **P** pronunciation in Arabic *and* English · **E** enterprise feel · **R** relevance to inventory, verification and operations · **S** scalability beyond barcode scanning · **I** suitability as an international SaaS brand · **D** distinctiveness.

> **Important limitation.** I could not perform trademark, company-registry, domain or app-store searches with the tools available. Distinctiveness scores are a qualitative judgement only. **Formal clearance (trademark search in target markets, `.com` and country domains, social handles) is required before any name is adopted.**

### 3.2 Directions

#### A. ScanFlow — *evolve the current name*

- **Meaning:** scanning + continuous flow of stock.
- **Story:** the product began as a smarter way to scan and move inventory.
- **Tagline:** *Scan Smarter. Manage Better.* (approved, current)
- **Personality:** practical, energetic, tool-like.
- **Strengths:** already in use, recognised by the team, no migration cost, Latin form is easy to say in both languages (سكان فلو).
- **Weaknesses:** ties the brand to one capability (scanning) while the product's value is verification and records; “Scan” + “Flow” is a common construction used by many document-scanning and workflow products, so it is hard to own; feels like a utility rather than a platform.

#### B. Mizan — ميزان

- **Meaning:** “balance; scale” — the instrument that weighs things exactly; also the accounting sense of balance.
- **Story:** inventory is a balance between what the records say and what is on the shelf. Mizan keeps them equal.
- **Tagline:** *Inventory in balance.* · *مخزونك في ميزان.*
- **Personality:** calm, fair, exact.
- **Strengths:** instantly understood in Arabic, easy in English, short, strong meaning for reconciliation.
- **Weaknesses:** very common word in Arabic business naming (banking, legal, accounting products), so distinctiveness and trademark availability are doubtful; the “balance sheet” association may read as accounting software rather than operations.

#### C. Athar — أثر  ★ *recommended*

- **Meaning:** “trace; footprint; the mark something leaves behind”.
- **Story:** *Every item leaves a trace.* Each receipt, issue, transfer, count and correction becomes a permanent, readable trace. Athar is the platform where nothing moves without leaving one — which is exactly the append-only ledger and audit trail at the core of the architecture.
- **Tagline:** *Every item, accounted for.* · *لكل صنفٍ أثر.*
- **Personality:** rigorous, quiet confidence, intelligent.
- **Strengths:** directly expresses the product's real differentiator (traceability, verification, audit); not limited to scanning — scales to assets, analytics and prediction (“insight from the trace”); two syllables, natural in Arabic, pronounceable in English (*AH-thar*); uncommon in inventory software as far as can be judged without a search; rich visual metaphor (traces, paths, marks) that the identity can use.
- **Weaknesses:** the English “th” (/θ/) is softened by some speakers to “Atar”, which is acceptable; the word is used by organisations in heritage and culture (different sector); clearance still required.

#### D. Raseed — رصيد

- **Meaning:** “balance; stock on hand” (رصيد المخزون).
- **Story:** the one number every inventory team cares about — the true balance.
- **Tagline:** *Know your true balance.* · *رصيدك الحقيقي.*
- **Personality:** direct, practical.
- **Strengths:** precise domain term in Arabic; simple in English.
- **Weaknesses:** strongly associated with mobile credit and wallet balance in the Arab market (fintech confusion); narrower than the platform (assets, audit).

#### E. Qayd — قيد

- **Meaning:** “entry; record” — the accounting ledger entry.
- **Story:** every movement is an entry; entries are never erased.
- **Tagline:** *Recorded right. Every time.*
- **Personality:** formal, rigorous.
- **Strengths:** maps exactly to the append-only ledger; very short.
- **Weaknesses:** “Q” spelling is unintuitive for English speakers (*kayd*); close to existing Arabic accounting SaaS names built on the same root, so confusion risk is high; can also mean “restriction” — a negative connotation.

#### F. Verida — فيريدا *(coined)*

- **Meaning:** coined from *verify* + *data*; echoes Latin *veritas* (truth).
- **Story:** verified data about every item.
- **Tagline:** *Verified inventory.* · *مخزون موثوق.*
- **Personality:** modern, technical, international.
- **Strengths:** coined names are easier to own; works in Latin markets; signals verification.
- **Weaknesses:** no meaning in Arabic, so it loses the bilingual depth that is a strategic advantage of this product; coined “-ida” names feel generic among SaaS brands.

### 3.3 Scorecard

| Direction | M | P | E | R | S | I | D | **Total /35** |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| A. ScanFlow | 4 | 4 | 3 | 3 | 2 | 4 | 2 | **22** |
| B. Mizan | 5 | 5 | 4 | 4 | 5 | 4 | 2 | **29** |
| **C. Athar** | 4 | 4 | 4 | 5 | 5 | 4 | 4 | **30** |
| D. Raseed | 4 | 4 | 3 | 4 | 3 | 3 | 3 | **24** |
| E. Qayd | 3 | 3 | 4 | 4 | 4 | 3 | 2 | **23** |
| F. Verida | 3 | 4 | 4 | 3 | 5 | 5 | 4 | **28** |

---

## 4. Recommendation

**Primary recommendation: Athar (أثر)** — *Every item, accounted for.*

Rationale:

1. **It names the real differentiator.** The architecture's centre is the immutable movement ledger and the verification loop. “Trace” is the most honest one-word description of that.
2. **It scales.** Scanning, counting, assets, audit, analytics and future prediction all fit under “the trace of every item”. ScanFlow does not.
3. **It is genuinely bilingual.** Arabic speakers read a meaningful word; English speakers read a short, distinctive name. Neither language is secondary.
4. **It carries a visual language.** Traces, paths, marks and verification ticks give the identity a recognisable graphic system (see Brand Guidelines §7) that works without the name.

**Runner-up:** *Mizan* — the strongest meaning, but likely the hardest to own.
**Fallback:** keep *ScanFlow* and reposition it with the same identity system. The visual identity in this package was designed **name-independent** so that this choice does not block the design work.

### Proposed brand architecture (only if Athar is approved)

| Level | Name | Use |
|---|---|---|
| Master brand | Athar | Company, product, marketing |
| Product areas | Athar Inventory · Athar Count · Athar Assets · Athar Insights | Navigation sections and marketing pages — descriptive, not separate brands |
| Platform | Athar Console | The platform super-admin product |

### Decision needed from the project owners

1. Keep **ScanFlow** or adopt a new name (Athar recommended).
2. If a new name is chosen: authorise formal trademark and domain clearance **before** any public use.
3. After approval only: a separate, reviewed change renames user-facing strings, Credits (with explicit owner authorisation, per the attribution policy), assets and documentation. Repository, package and database identifiers can stay `scanflow` indefinitely — they are not user-facing.

---

## 5. Messaging

| Element | English | Arabic |
|---|---|---|
| Category (approved) | Universal Smart Inventory & Asset Management Platform | منصة ذكية شاملة لإدارة المخزون والأصول |
| Tagline (approved, current) | Scan Smarter. Manage Better. | امسح بذكاء. أدِر بشكل أفضل. |
| Proposed tagline (with Athar) | Every item, accounted for. | لكل صنفٍ أثر. |
| Value line | Every movement recorded, every count verified, every sector supported. | كل حركة مسجّلة، وكل جرد موثّق، ولكل قطاع ما يناسبه. |
| Proof points | Append-only history · Blind stocktaking · Approval before adjustment · Arabic & English by design | سجل حركات لا يُعدَّل · جرد أعمى · اعتماد قبل أي تسوية · عربي وإنجليزي بالتصميم |

Arabic copy is a working draft for review by the project owners, like all Arabic texts in the product.

### Five pillars (from the approved product concept)

**Scan → Verify → Analyze → Predict → Optimize.** The identity uses these as the narrative spine of the marketing site and as the order of product areas. *Predict* and *Optimize* are Phase 2/3 and are always labelled as planned.
