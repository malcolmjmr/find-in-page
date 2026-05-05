# Find-in-page Chrome extension — scope (working document)

This document defines the scope of a **single product** delivered in **phases**: a Chrome extension that extends "find in page" with a **document map**, **book-like** affordances (TOC, index), and—over time—a **snippet intelligence layer**, **shared aggregation**, and **discovery** feeds. It supports **development planning** and a future **patent** narrative. *Patent strategy requires a qualified attorney; this file is not legal advice.*

**Baseline reference:** Native find is typically a search field, result counts, and next/previous among matches. Everything below goes **beyond** that baseline.

---

## 1. Purpose and positioning

**Goal:** Help users navigate **unfamiliar** web documents via **spatial orientation** (map), **structure** (TOC), and **term importance** (index)—with **deterministic/local** features always available and **LLM-powered** features optional and gated.

**Design stance:** Long-form pages should feel closer to a **book** (length, place, sections, salient terms). Later phases add **typed snippets**, **reuse across pages**, **community prompts**, **review**, and **discovery** grounded in **deep engagement**, not vanity metrics.

**Delivery model:** **One product, phased delivery** (see §12). Earlier phases must remain usable **without** backend sync or LLM.

---

## 2. Problem space (what's insufficient today)

- **Limited query expressiveness** — regex and richer modes are rare in browser find; users also want **meaning-oriented** "snippets" beyond keywords.
- **Weak orientation** — poor sense of **where** matches or ideas sit in long documents.
- **DOM realities** — shadow DOM, iframes, dynamic content, virtualized lists.
- **No integrated map** — few browser tools combine **scroll-length** visualization, **match density**, and **section anchors**.
- **Isolation of insights** — highlights and notes rarely compose into **reusable templates**, **cross-page** reuse, or **quality-aware discovery**.

*Phase 1 targets:* find + **horizontal map** + density + **TOC** where inferable + **statistical index** without LLM (see §9).

---

## 3. Vision: document map and book-like affordances

### 3.1 Horizontal document map (primary UI)

- **Placement:** Beneath the search input, a **horizontal bar** represents **document length** vs viewport (like the vertical scrollbar's length cue).
- **Viewport segments:** Default segments = **viewport-sized** spans along scroll progress. The map consistently represents viewport-sized segments throughout.
- **Match markers:** Same marker style for literal/regex for now; may split styles later.
- **Heat / density:** Matches **bucketed into viewport segments**; higher counts → stronger **heatmap-style** encoding.
- **Interaction:** **Click bar → jump** to scroll position.

### 3.2 TOC integration on the map

- Where a TOC makes sense, show **subheading/section positions** on the same bar.
- **TOC derivation:** multiple strategies (headings, landmarks, heuristics); details TBD.

### 3.3 Index (important terms)

- **Statistical term importance within the page** — analyzing term frequency and distribution across paragraphs to identify which terms appear relatively more often and in more contexts. This intra-document statistical method (similar to TF-IDF principles applied within a single document) helps surface distinctive terms without requiring a large external corpus or AI.

---

## 4. Functional scope (core extension)

### A. Core find engine

| Area | Capabilities (target) |
|------|------------------------|
| **Matching** | Literal, case/diacritics, whole word, regex; **separate control for fuzzy/semantic (LLM) search** (e.g. button)—many fuzzy queries will match **zero** keyword hits |
| **Scope** | Active tab first |
| **Target surface** | Main document; iframe/shadow policies TBD (§14) |

### B. Indexing and freshness

- Index when user activates the extension; mutation handling, debouncing, caps TBD.

### C. UI/UX

- **Default:** **browser action popup** + **`activeTab`**; user activates via toolbar.
- **Chrome side panel:** user-configurable preference to open the same UI in the **side panel** instead of popup (exact UX TBD).
- **Chat** with an AI is **not** a required feature.
- Search field, counts, next/previous; horizontal map; TOC markers; highlights distinct from native selection.
- **Snippet-type picker:** horizontal list view or wrapped chips showing available snippet types, allowing multi-select before running extraction.

### D. Keyboard shortcuts (accessibility and power users)

- **Next/previous match** — keyboard navigation without mouse
- **Toggle map visibility** — show/hide horizontal document map
- **Activate search** — focus search field from keyboard
- **Keyboard-driven extraction** — select snippet types and trigger runs via keyboard

### E. LLM-assisted features (optional tier)

**LLM affordances** appear only with **API key** and/or **premium** (managed routing), or **local model** when implemented. **BYOK** unlocks LLM features without subscribing to product LLM routing.

| Capability | Dependency |
|------------|------------|
| TOC / index (heuristic + statistical) | **No LLM** |
| Snippet extraction via **prompt templates**, blended multi-type runs | **LLM** |
| Section/document summaries | **LLM** |

**Cost / privacy:** Avoid storing **full page text** in the aggregation platform; prefer **excerpts**, structured snippet payloads, and **normalized URL** keys (treating URL variants as the same canonical address) for shared data (§12). See `glossary.md` for "Normalization," "Derived artifacts," and "Shared cache."

---

## 5. Privacy, activation, permissions

- **No page processing** without explicit user activation (toolbar / explicit action).
- Default: **popup + `activeTab`**. Host permissions + content scripts **may** be added later; still **no** processing until user activates.
- **EU / enterprise compliance:** not planned for initial consumer scope; revisit if shipping internationally at scale.

---

## 6. Commercial and access model (summary)

| Capability | Model |
|------------|--------|
| **Local-first** usage | Core map/find/index without sync |
| **Sync**, **LLM (product-routed)**, **content discovery** | **Paywall** |
| **BYOK** | User supplies API key for LLM features without necessarily paying for product LLM |

---

## 7. Non-functional requirements

- **Manifest V3** — service worker; heavy work in content/offscreen as needed.
- **Performance** — degradation strategy for huge DOMs and many matches.
- **Compatibility** — Chrome-first.
- **Accessibility** — screen reader support for map, matches, errors; full keyboard navigation.

---

## 8. Technical architecture (skeleton)

1. **Popup and/or side panel** — primary UI; user preference.
2. **Service worker** — coordination, sync hooks, optional LLM proxy (review security).
3. **Content script(s)** — after user intent; DOM, scroll sync, highlights.
4. **Optional offscreen document** — parsing, local model.
5. **Later:** backend for sync, shared cache, discovery (§12).

Define **message contracts** between surfaces early.

---

## 9. MVP definition (Phase 1)

**Phase 1 / MVP** proves: *find + map + density + TOC-aware navigation* on the active tab; **LLM optional**.

**Includes:**

1. **Find** — literal + **regex** (strongly desired); separate UX path reserved for **fuzzy** (Phase 2).
2. **Horizontal map** — viewport segments, click-to-scroll.
3. **Match density** on map — heatmap-style bucketing by viewport segment.
4. **TOC on map** when derivable (heading-centric first implementation OK).
5. **Statistical index** — paragraph-level term importance without LLM.
6. **Keyboard shortcuts** — next/previous match, toggle map, activate search.
7. **LLM gating** for any cloud LLM features — key/premium/local per §6.
8. **Settings** — LLM scope/excerpt behavior; model modes.
9. **Activation** — popup + `activeTab`; no passive harvesting.

**Rationale:** Validates "book + map" and deterministic value before network effects or semantic search.

---

## 10. Anti-goals (Phase 1)

1. Passive always-on analysis of all tabs.
2. Default upload of full document text to LLMs.
3. **Community prompt directory** — **not** required for Phase 1 (see Phase 3).
4. Multi-tab unified search (unless explicitly promoted).
5. Required hijacking of Ctrl/Cmd+F.
6. PDF/image OCR as core.
7. Editing page content as part of find.

---

## 11. Longer-term exclusions (discipline)

- Silent cross-site tracking unrelated to explicit user actions.
- Ranking discovery purely by global **popularity** (likes-only); product favors **deep engagement** signals (§12).

---

## 12. Platform vision: phased delivery (single product)

Later phases extend the same extension into a **snippet intelligence and aggregation** platform. High-level outline:

### Phase 2 — Fuzzy / semantic snippet search (LLM)

- Dedicated control (e.g. **button**) for **fuzzy search** vs keyword search; fuzzy queries often yield **no** literal matches.
- User submits a **prompt** in the search field; **Enter** (or explicit action) triggers LLM processing of page-derived text to return **relevant snippets**.
- **Snippet payload:** excerpt **text** + **confidence** (for sorting/ranking).
- **Prompt templates** scoped by **resource type** (e.g. article vs docs).
- **Naming:** auto-label from snippet **type** / first run; user may **rename**. **Keep prior versions** for rollback/reference.
- **Multi-type runs:** user selects **multiple snippet types** via horizontal list or wrapped chips, then triggers **blended** LLM response across types.
- **Snippet-type picker UI:** horizontal scrollable list or wrapped chip layout showing available types with counts, supporting multi-select before extraction.

### Phase 3 — Libraries, community prompts, reactions, review, mobile web

- **Personal library** of snippet types/prompts.
- **Community directory:** prompts ranked by **usage**; a prompt is **shared to the network only after regular use by its creator** (threshold TBD).
- **Reactions:** primarily **private**; **aggregated anonymously** for shared/cached content. Future: richer profiles optional.
- **Undo/delete** for reactions and saved snippets.
- **Deep engagement** (for ranking and discovery quality), includes:
  - **Active review** participation on queued snippets, and/or
  - **Using a snippet as a semantic / exploratory query** on the wider web (signals sustained interest in the topic).
- **Review queue:** only **high-priority** saves (e.g. **"love"** vs **"like"**) — user-configurable threshold so review is not **everything** saved (contrast with review-all saved items).
- **Cadence:** **weekly review** default.
- **Mobile web experience:** responsive web interface for feed and queue management (Phase 3, prior to native apps).

#### Recommended review outcome (proposal)

Target outcome should be **measurable retention of gist** without boiling the ocean:

1. **Progressive summarization (tiers)** — user (optionally assisted by LLM) adds **short layers** over time: one-line gist → bullet supports → link back to source span. Success = user can **recall the gist** from tier 1 alone in a later session.
2. **Active recall gate** — brief prompt ("What was the claim?") before revealing the saved snippet; optional **cloze** deletion from the excerpt.

This stays aligned with **weekly, high-signal-only** review and avoids Readwise-style review overload.

### Phase 4 — Aggregation, shared cache, discovery, mobile native

- **Content ID:** **normalized URL** as primary key for shared artifacts.
- **Do not** rely on storing **full page text** platform-wide; store **derived artifacts** (summaries, TOC/index snapshots, snippet instances, engagement aggregates) as agreed.
- When **user B** opens a URL **already in the shared layer**, retrieve **summary, TOC, index** (and snippet-type metadata) from the **database** instead of recomputing via LLM by default.
- **Snippet-type picker:** show **cached counts per type** on the page via horizontal list or wrapped chips; easy selection of **public** types and **idiosyncratic/personal** types; support **blended** LLM refresh when user wants new passes.
- **Explore** (tab inside find UI): discovery driven primarily by **topics**; **collaborative filtering** deferred until **critical scale**; later, user-configurable **explore ↔ exploit** spectrum for the feed.
- **Standalone extension page:** personalized **feed** from snippets and engagement.
- **Newsletter:** **opt-in**; "Discover Weekly"–style digest (articles, podcasts, videos); **CF / advanced curation** only when scale supports it.
- **Native mobile apps:** cross-device sync, queue management, and audio consumption (Phase 4, after mobile web validates engagement patterns).

### Phase 5 — Newsletter and advanced curation

- Weekly email (or similar) using richer recommendation once data and consent exist.
- Advanced collaborative filtering and cross-topic inference when data density supports it.

---

## 13. Patent-oriented annex (for counsel to refine)

- **Problems:** poor scroll-relative orientation; weak reuse of **meaning-oriented** snippets; redundant LLM work across users on the same URL.
- **Solution themes:** scroll-normalized map + density; TOC co-visualization; **resource-type-scoped** prompt templates; **confidence-scored** snippets; **shared derived cache** keyed by URL; **engagement-weighted** discovery vs raw popularity; **blended multi-type** LLM retrieval.
- **Prior art caution:** claims should tie to **specific pipelines**, **gating**, and **storage of derived artifacts**—not generic "AI search."

---

## 14. Open decisions (tracked)

| Topic | Status |
|-------|--------|
| Iframe / shadow DOM depth | Open |
| Regex default on/off | Open |
| TOC strategy priority list | Open |
| Statistical index algorithm details | Open |
| Threshold for "regular use" before community prompt share | Open |
| Normalization rules for URL (tracking params, mobile/desktop) | Open |
| Side panel vs popup default and persistence | Open |
| Exact blended LLM prompt contract | Open |
| Review UI: progressive summarization vs recall-first | **Proposal in §12** |
| Mobile web vs native priority | Phase 3 web, Phase 4 native |

---

## Revision log

| Date | Author | Summary |
|------|--------|---------|
| 2026-05-04 | — | Initial scope from collaborative draft |
| 2026-05-04 | — | Document map, TOC on bar, heat density, statistical index, LLM gating (BYOK/premium/local), permissions/activation, MVP and anti-goals |
| 2026-05-04 | — | Single product phased delivery: fuzzy button, resource-type prompts, snippet confidence, template versioning, side panel preference, library + community prompts, engagement signals, private reactions, review queue, shared URL cache (no full page text), explore/feed/newsletter, paywall vs BYOK, local-first sync |
| 2026-05-04 | — | Viewport-only segments, keyboard shortcuts, snippet-type picker UI (horizontal list/wrapped chips), mobile moved earlier (Phase 3 web, Phase 4 native), removed map refresh, removed snooze |
