# Roadmap (public)

This document describes how the product is intended to evolve in **phases**. It is a planning artifact for contributors and anyone evaluating the direction of the project. Dates are not fixed; scope may shift as we learn from shipping.

---

## Principles

The first experience stays grounded in **find in page** and **scroll-aware navigation**: users should get immediate value on any long web page without signing up or sending text to a cloud model unless they choose to. Later work adds **compression**, **typed extraction**, **shared derived data**, and **discovery**—but those layers rest on the same orientation primitives (where you are in the document, where sections and salient terms lie, how search hits distribute along the scroll).

We assume **information overload** is permanent and that digital reading should borrow more from **physical affordances**—outline, index, adjacency—than most sites provide by default. We also assume most people will not adopt heavy manual curation; participation should stay **lightweight** and tied to reading.

A longer-term aim is an **alternative feed** with **high signal-to-noise**: recommendations grounded in **depth of engagement** and **user-visible controls** (topics, exploration versus familiarity, interpretable inputs), not only recency and popularity. **Compression** lowers the minimum time required to engage with long-form text and widens who can benefit. The initial medium is **long-form articles on the web**; other formats may follow once the same ideas prove out.

---

## Phase 1 — Find, map, density, TOC, index (MVP)

Ship a Chrome extension activated explicitly by the user (for example via the toolbar). Deliver literal search with counts and navigation; a **horizontal document map** aligned to viewport segments with **match density** cues; **click-to-jump** on the map; refresh when zoom or layout changes; inferred **table of contents** on the map where structure allows; and a **paragraph-level statistical index** (such as TF–IDF-style salience) **without** requiring a language model. Host permissions and side-panel options may evolve, but **no background harvesting** of page content without user action.

**Outcome:** Demonstrate that orientation inside the page is meaningfully better than stock find-in-page for unfamiliar documents.

---

## Phase 2 — Semantic snippets and summarization (optional AI)

Add a dedicated path for **interpretive** search and extraction (separate from keyword find): prompt-driven snippets with **confidence scores**, templates scoped by **resource type**, naming and **versioning** of templates, and **blended** multi-template runs. Summarization and related compressions sit here, gated by **user-provided keys**, **subscription-managed routing**, or **local models** as implemented.

**Outcome:** Same scroll-native UI now carries **meaning-oriented** results that keyword search cannot produce; map and density can extend to these results over time.

---

## Phase 3 — Libraries, community prompts, review

Personal **libraries** of templates and saved snippets; **community directory** of templates only after **proven private use**; ranking by adoption where appropriate. **Private reactions** with optional **anonymous aggregates** for shared layers. **Review** focused on **high-importance** saves (user-configurable threshold), defaulting to a manageable cadence (e.g. weekly) rather than reviewing every saved item.

**Outcome:** Reusable reading modes and retention mechanics without turning the product into an unread inbox.

---

## Phase 4 — Shared cache, explore, feed

**Normalized URLs** as keys for **derived artifacts** (summaries, structural snapshots, snippet-type metadata)—not wholesale storage of full page text by default. **Repeat visitors** benefit from prior work; **snippet-type pickers** show what exists on the page. **Explore** surfaces inside the extension and a **standalone feed** oriented toward **topics** and **depth of engagement**; collaborative filtering only when scale supports it. Optional **opt-in newsletter** once simpler channels validate demand.

**Outcome:** Network effects on cost and latency; discovery begins to resemble a **high-SNR alternative** to popularity-only feeds.

---

## Phase 5 — Deeper recommendation and additional media

Richer email and recommendation once consent and data exist. **Other media types** (e.g. video, audio) may be integrated using the same philosophy: **structure**, **compression**, **interpretable ranking**, and attention to **quality that is not only “new” or “already viral.”** Details depend on phase-four retention and economics.

---

## What success looks like at each stage

Phase 1 succeeds if people **return** to the extension on long pages and use the **map and find** together. Phase 2 succeeds if **snippet and summary** flows justify their cost and feel anchored to the page. Phase 3 succeeds if **templates and review** feel rewarding, not burdensome. Phase 4 succeeds if **shared layers** measurably reduce redundant work and the **feed** earns time against incumbent algorithms. Later phases succeed if the product remains **trustworthy**, **interpretable**, and **financially sustainable** as scope grows.

---

## Related documents

Public technical detail lives in `find-in-page-extension-scope.md`. A plain-language narrative lives in `product-overview.md`.
