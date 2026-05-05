# Roadmap (public)

This document describes how the product is intended to evolve in **phases**. It is a planning artifact for contributors, potential users, and anyone evaluating the direction of the project. Dates are deliberately not fixed; scope may shift as we learn from shipping.

For definitions of terms used here, see `glossary.md`. For technical specifications, see `find-in-page-extension-scope.md`. For the product narrative, see `product-overview.md`.

---

## Principles That Guide Phasing

### Start with what people already know
The first experience stays grounded in **find in page** and **scroll-aware navigation**: users get immediate value on any long web page without signing up, without connecting to cloud services, and without sending text to an AI model unless they choose to. Later layers—compression, typed extraction, shared data, discovery—all rest on these orientation primitives: where you are in the document, where sections and salient terms lie, how search hits distribute along the scroll.

### Borrow from physical affordances
We assume **information overload** is permanent. Societies solved it before screens with tables of contents, indices, shelves ordered by subject, catalogs, and adjacency browsing. Digital reading should inherit more of these patterns than most websites provide by default.

### Participation must be lightweight
Most people will not adopt heavy manual curation habits (tagging, organizing, publicly sharing). Actions should tie to reading itself: open the tool when needed, skim with a map, accept compression when useful.

### Compression lowers the floor
Modern language models make **compression** cheap enough that engaging with long-form material does not require committing to read every word first. This expands who can benefit from serious content without pretending everyone has unlimited reading time.

### Toward an alternative feed
A longer-term aim is a **high signal-to-noise feed**: recommendations grounded in **depth of engagement** and **user-visible controls** (topics, exploration versus familiarity, interpretable inputs), not only recency and popularity. The initial medium is **long-form web articles**; other formats may follow once the same primitives prove out.

---

## Phase 1 — Find, Map, Density, TOC, Index, Keyboard Shortcuts (MVP)

### Strategic intent
Prove that scroll-native orientation inside the page is meaningfully better than stock find-in-page for unfamiliar documents. Establish habit formation and gather feedback without requiring accounts, cloud sync, or AI. Demonstrate technical feasibility of DOM analysis and scroll mapping.

### What we ship

**Core find experience**
- Literal text search with result counts and next/previous navigation
- Optional regular expression patterns for technical users

**Horizontal document map**
- A visual bar beneath the search field representing full document length relative to viewport
- **Viewport segments only** — the map consistently uses viewport-sized spans
- Match positions projected onto the bar
- **Match density**: stronger visual emphasis where hits cluster (heatmap-style)
- **Click-to-jump**: clicking the bar scrolls to that position

**Table of contents on the map**
- Infer structure from heading tags (H1, H2, etc.) where present
- Display section markers on the same horizontal bar
- Show the "skeleton" of the article against its full length

**Statistical term index**
- Identify relatively distinctive terms using intra-document statistical methods (analyzing term frequency and distribution across paragraphs within the same page)
- No AI required; computationally efficient
- Helps navigate by concept, not only exact keyword

**Keyboard shortcuts**
- Next/previous match navigation
- Toggle map visibility
- Activate/focus search field
- Efficient keyboard-driven workflow without mouse dependency

**Privacy and activation model**
- Explicit user activation (clicking toolbar icon) before any page access
- Default: active tab permission only
- No background harvesting or passive analysis of all tabs

### Success criteria (proceed to Phase 2 if met)
- Users return to the extension on long pages (repeat activation within 7 days)
- Map and find used together (not just traditional find without the map)
- Keyboard shortcuts actively used by power users
- Positive qualitative feedback on orientation value
- Technical stability across page types

### Not in this phase
- AI-powered features of any kind
- User accounts or cloud sync
- Community features or sharing
- Mobile experience
- Host permissions (staying with active-tab model)

### User journey example
**Alice, a software engineer, lands on a 6,000-word technical documentation page**

Alice needs to understand authentication flows. She clicks the extension icon. A popup opens with a search field and, beneath it, a horizontal bar showing the full length of the page. She types "oauth" and sees 12 matches—but more importantly, she sees they cluster in two dense regions on the map: one near the beginning, one about two-thirds down.

She clicks the first cluster and finds the conceptual overview. She clicks the second cluster and finds implementation details. She also sees section markers on the map showing where major headings fall. Without the map, she would have clicked through 12 sequential matches, losing context about where she was in the document.

She has not signed up for anything. Nothing was sent to the cloud. The extension simply helped her navigate better.

---

## Phase 2 — Semantic Snippets and Compression (Optional AI)

### Strategic intent
Add meaning-oriented search and extraction that keyword search cannot produce. Validate that AI-powered features justify their cost, integrate naturally with scroll-native UI, and feel anchored to the page (not floating abstractions). Establish the BYOK (bring your own key) model and usage-based pricing for hosted AI.

### What we ship

**Interpretive search mode**
- Separate control (button/toggle) for **semantic search** distinct from keyword search
- Many semantic queries will match zero literal keywords—this is expected and desired
- Results scored with **confidence values** for sorting

**Prompt templates as reusable modes**
- Named, reusable instructions for AI extraction (e.g., "extract practical implications", "identify counterarguments", "find concrete examples")
- **Resource type scoping**: templates tuned for news articles behave differently than templates for API docs
- **Automatic naming** from snippet type; user can rename
- **Versioning**: prior versions retained for rollback or comparison
- **Blended runs**: execute multiple templates simultaneously, combine results

**Snippet-type picker UI**
- Horizontal scrollable list or wrapped chips showing available snippet types
- Visual indication of which types are selected for blended runs
- One-click selection/deselection
- Preview of what each template extracts (example or description)

**Compression: summarization and extraction**
- Section-level and document-level summaries
- Typed snippet extraction using templates
- Gated by user choice: BYOK, subscription-managed routing, or local model

**Commercial model solidifies**
- Clear value exchange: free deterministic features; paid AI usage (usage-based for hosted, BYOK for self-supplied)
- Sync and library features become visible as future upsells

### Success criteria (proceed to Phase 3 if met)
- Users activate AI features meaningfully (not just curiosity trials)
- Cost per meaningful AI session is sustainable under pricing model
- Feature feels integrated with page, not bolted-on chat
- BYOK path gains traction with technical users
- Retention from Phase 1 users improves with AI layer

### Not in this phase
- Community sharing (personal libraries only)
- Shared derived data across users
- Discovery feed
- Review workflows
- Mobile

### User journey example
**Bob, a product manager, researching competitive landscape**

Bob opens a 4,000-word industry analysis. He activates the extension and switches to "semantic" mode. He sees a row of chips: "Key insights", "Counterarguments", "Practical implications", "Competitive positioning". He selects "Competitive positioning" and "Key insights" chips, which highlight to show they're active.

He clicks "Extract" and the system sends excerpts to an AI (using his BYOK credentials) and returns blended results with confidence scores. The highest-confidence snippet identifies how a competitor positions against his own product—information he wouldn't have found with keyword search because the article uses different terminology.

He saves the template result to his personal library. He hasn't paid the platform for AI credits—he brought his own key—but he's now engaged with the product's workflow and interface.

---

## Phase 3 — Libraries, Community Prompts, Review, Mobile Web

### Strategic intent
Make extraction patterns reusable and improvable over time. Build retention through personal organization and spaced review. Seed community quality through gated sharing (proven private use before publication). Establish that "saving everything" is not the goal—intelligent triage is. Launch mobile web experience to validate cross-device engagement before native investment.

### What we ship

**Personal library**
- Saved prompt templates with full versioning
- Saved snippets with metadata: source URL, extraction type, confidence, date
- Tagging and lightweight organization (not heavy manual curation)
- Search across personal library (find saved snippets and templates)

**Community directory (quality-gated)**
- Templates become shareable only after **consistent private use** (threshold: e.g., 10+ uses by creator)
- Ranking by **adoption** (how many others actively use the template)
- Anonymous aggregates of snippet quality (not public voting)

**Reactions and engagement signals**
- Private reactions (e.g., useful, surprising, questionable)
- Optional anonymous contribution to shared layer quality signals
- Undo and delete capabilities throughout

**Review workflow**
- **High-threshold filtering**: only top-tier saves (e.g., "love" vs "like") enter review queue
- Default cadence: weekly (not daily overwhelm, not monthly forgetting)
- **Progressive summarization**: user builds layered summaries over time (full → bullets → one-liner)
- Active recall prompts before revealing saved snippet
- Exit options: mark confident or archive

**Mobile web experience**
- Responsive web interface for feed browsing and queue management
- View saved snippets and review queue on mobile
- Basic audio playback (text-to-speech for saved articles)
- Cross-device sync begins (mobile web shares state with desktop extension)

### Success criteria (proceed to Phase 4 if met)
- Users actively maintain and refine personal templates (not just use defaults)
- Community templates show organic adoption without gaming
- Review workflow feels rewarding, not burdensome (qualitative + retention data)
- High-signal saves correlate with return visits to source material
- Mobile web engagement validates cross-device demand

### Not in this phase
- Public shared cache (per-user only)
- Cross-user derived data
- Discovery feed
- Newsletter
- Native mobile apps

### User journey example
**Carol, a researcher, building a reusable reading practice**

Carol has created a template: "Extract methodological limitations" for research papers. She's used it 15 times privately. The system now allows her to publish it to the community directory.

Over two weeks, 50 other researchers adopt her template. She sees anonymized signals that her template produces high-quality extractions consistently.

Meanwhile, Carol has "loved" 12 snippets from various papers. Each Sunday, the review workflow surfaces 2-3 of these for her attention. For one methodological critique, she adds a one-sentence summary layer. For another, she realizes she no longer needs it and archives it. Her review queue stays manageable while her understanding deepens.

On her commute, Carol opens the mobile web interface and reviews two saved snippets using text-to-speech. Her progress syncs to her desktop extension for when she's back at her desk.

---

## Phase 4 — Shared Cache, Explore, Feed, Native Mobile

### Strategic intent
Create network effects: shared derived data reduces redundant AI computation and improves latency. Discovery surfaces begin to function as an alternative feed with interpretable ranking. Prove that depth-of-engagement signals produce higher signal-to-noise than popularity-only algorithms. Launch native mobile apps after mobile web validates engagement patterns.

### What we ship

**Shared derived artifacts**
- **Normalized URLs** as keys (treating URL variants as the same page)
- Storage: summaries, structural snapshots, snippet-type counts, engagement aggregates
- Explicitly **not** storing full page text wholesale
- **Repeat visitors** benefit from prior users' AI processing (faster, cheaper)

**Snippet-type picker**
- When opening a cached page, see which snippet types exist and how many
- Horizontal list or wrapped chips for easy selection
- One-click refresh for new AI passes when personal blend is desired

**Explore and feed**
- **Inside extension**: explore tab oriented by topics inferred from engagement
- **Standalone page**: full feed view with interpretable controls
- Ranking inputs: topics, depth of engagement, recency (weighted by user preference)
- **Explore-exploit spectrum**: user-configurable slider between novelty and familiarity
- Collaborative filtering only when data density supports it (not prematurely)

**Opt-in newsletter** (if simpler channels validate)
- Weekly digest of highly relevant articles, podcasts, videos
- Grounded in explicit engagement graph, not mass popularity

**Native mobile apps**
- Cross-device sync with desktop extension
- Queue management and feed browsing
- Audio consumption (text-to-speech, background playback)
- Offline access to saved snippets

### Success criteria (proceed to Phase 5 if met)
- Shared cache hit rates reduce per-user AI costs meaningfully
- Feed earns time against incumbent algorithms (qualitative preference + time-spent metrics)
- Users configure and understand ranking (not opaque black box)
- Discovery drives reactivation of dormant users
- Native app engagement justifies maintenance overhead

### Not in this phase
- Video/audio integration for other platforms (preparation only)
- Advanced collaborative filtering (basic only)
- Push notifications

### User journey example
**David, opening an article others have already processed**

David clicks the extension on a long-form piece about climate policy. The picker shows chips: "Key insights (7)", "Practical implications (3)", "Counterarguments (4)". He selects "Key insights" and "Counterarguments" chips.

The results appear instantly—no AI call needed—because others have already processed this URL. He refreshes with his personal "policy implications" template for his specific angle.

Later, he opens the feed view on his phone during a commute. He's configured his slider toward "explore" this week. The feed surfaces an under-viewed analysis on a related topic that never appeared in his usual sources. He saves it; it enters his review queue for Sunday.

---

## Phase 5 — Deeper Recommendation and Additional Media

### Strategic intent
Extend proven patterns to video, audio, and other formats where incumbent feeds optimize for exploitation and mass popularity rather than quality and user control. Leverage accumulated engagement graph and interpretable ranking system. Advanced recommendation when data density supports it.

### What we ship (contingent on Phase 4 success)

**Richer recommendation**
- Advanced collaborative filtering when data supports it
- Cross-topic inference (if you engage deeply with X and Y, you may appreciate Z)
- Seasonal/temporal patterns in feed (if relevant to user preference)

**Video integration example**
- YouTube and similar platforms often rank toward: recency, already-popular content, exploitation of watch history
- Alternative approach: explicit dimensions (topic, quality proxies, production depth), user-tunable exploration
- Surface "hidden gems": high engagement-per-view content that never went viral

**Audio and newsletter integration**
- Podcast episode triage (structural orientation + compression)
- Newsletter article extraction and ranking
- Unified queue across media types

### Success criteria
- Media expansion feels like natural extension, not feature bloat
- Quality ranking maintains high SNR across formats
- Mobile engagement complements (not cannibalizes) desktop deep reading
- Unit economics hold across increased scope

### Explicitly deferred
- Social features (following other users, public profiles)
- Real-time collaborative reading
- Content creation tools
- Enterprise/team features (consumer focus remains)

### User journey example
**Elena, cross-media triage on mobile**

Elena checks her feed on the subway. A 45-minute podcast episode appears, flagged because: (a) topic matches her engagement patterns, (b) AI-extracted insights suggest high relevance, (c) community engagement depth is strong despite modest view count.

She queues it for her evening walk. She also sees a saved article from her desktop session, now available in native audio form with offline playback. She has 20 minutes; she chooses the compressed audio version. Her review queue syncs across devices; Sunday's review session will surface what she saved today.

---

## Decision Gates Between Phases

We proceed to the next phase only when the previous phase demonstrates:

1. **Technical feasibility**: Core primitives work reliably across page types
2. **User value**: Qualitative and quantitative evidence that people return and benefit
3. **Economic viability**: Unit economics of AI features are sustainable or clearly improvable
4. **Strategic readiness**: Foundation exists for the next layer (e.g., user base for community features, engagement data for ranking)

Explicit decision points:
- **Phase 1 → 2**: Map and find drive return visits; keyboard shortcuts used; AI cost structure is modeled
- **Phase 2 → 3**: AI features justify their cost; users create and refine personal templates
- **Phase 3 → 4**: Community templates show organic quality; review workflow retains users; mobile web engagement validates cross-device demand
- **Phase 4 → 5**: Shared cache reduces costs measurably; feed earns time against alternatives; native mobile justifies investment

---

## What Success Looks Like at Each Stage

**Phase 1**: People return to the extension on long pages and use the **map and find together** as a navigation system. Keyboard shortcuts enable efficient workflows.

**Phase 2**: **Snippet and compression** flows justify their cost, feel anchored to the page (not floating), and improve retention over Phase 1. Snippet-type picker UI feels intuitive.

**Phase 3**: **Templates and review** feel rewarding and manageable, not like additional homework. Users organically improve and share extraction patterns. **Mobile web** validates cross-device engagement.

**Phase 4**: **Shared layers** measurably reduce redundant work and cost; the **feed** earns meaningful time against incumbent algorithms by delivering higher signal-to-noise. **Native mobile** extends engagement.

**Phase 5+**: The product remains **trustworthy**, **interpretable**, and **financially sustainable** as scope expands across media types and devices.

---

## Anti-Goals (What We Deliberately Avoid)

- **Passive surveillance**: No background analysis of all tabs
- **Full-page upload defaults**: AI processing is always opt-in, scoped, and cost-conscious
- **Social pressure**: No public leaderboards, no follower counts, no performative sharing
- **Review overload**: Never queue every saved item for review; keep thresholds high
- **Opaque algorithms**: Ranking inputs remain user-visible and tunable where possible
- **Premature scale**: No collaborative filtering before data supports it; no video before text primitives prove out; no native mobile before mobile web validates

---

## Related Documents

- `glossary.md` — Definitions of terms used here
- `product-overview.md` — Plain-language narrative of what the product is and why it matters
- `find-in-page-extension-scope.md` — Technical specifications and implementation boundaries
- `business-strategy-vc.md` — Business analysis and investment considerations (local-only, not public)
