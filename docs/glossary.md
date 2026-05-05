# Glossary

This document defines terms used across the product documentation. First-time readers may wish to skim this before diving into technical details.

---

## Core Concepts

**Find in page** — The browser's built-in search function (typically Ctrl+F or Cmd+F) that locates exact text matches on the current webpage. The product builds upon this familiar interface.

**Horizontal document map** — A visual bar displayed beneath the search field that represents the entire length of a webpage relative to the visible viewport. It shows where search matches cluster and allows clicking to jump to specific scroll positions. Think of it as a "mini-map" of the document, similar to the scrollbar but with additional information about content density.

**Match density** — A visual indication of how many search results appear in different regions of a document. Regions with many matches are shown with stronger visual emphasis (similar to a heat map), allowing users to see at a glance where relevant content clusters.

**Table of contents (TOC)** — An outline showing the major sections of a document (typically derived from heading tags like H1, H2, etc.) and their positions along the scroll. Displayed on the horizontal map so users can see where sections fall in the overall length of the page.

**Statistical index** — An intra-document method to identify relatively distinctive terms by analyzing term frequency and distribution across paragraphs within the same page. This computationally lightweight approach (similar in spirit to TF-IDF principles but applied within a single document) helps users navigate by concept rather than only by exact keyword search, without requiring AI or external corpora.

**Viewport segments** — The horizontal document map divides the page into segments corresponding to viewport-sized spans of scroll progress. This provides a consistent, predictable representation of document length and match distribution.

---

## AI and Language Model Terms

**Compression** — Using AI to reduce long text into shorter, essential forms: summaries, extracted insights, or key points. This lowers the time required to understand a document's value before deciding whether to read it fully.

**Large language model (LLM)** — AI systems (such as GPT-4, Claude, or open-source alternatives) trained on vast text corpora that can interpret meaning, generate summaries, answer questions, and extract specific types of information from text.

**Prompt template** — A reusable, named instruction sent to an AI model to extract specific types of content from a document. For example: "Extract practical implications" or "Identify counterarguments." Templates are scoped by resource type and can be saved, shared, and versioned.

**Resource type** — Categories of content that share similar structure and information needs. Examples: news articles, research papers, API documentation, opinion essays, product reviews. Prompt templates can be tuned for specific resource types.

**Snippet** — A short extracted passage from a document, produced by either keyword search or AI-powered extraction. Snippets include the extracted text and a confidence score indicating how well it matches the requested type.

**Confidence score** — A numerical rating (typically 0-1 or 0-100) indicating how strongly an AI-extracted snippet matches the requested criteria. Used for sorting and filtering results.

**Semantic search / Fuzzy search** — Searching by meaning rather than exact keyword matching. For example, searching for "drawbacks" might find passages discussing "limitations," "concerns," or "problems" even when those exact words weren't typed. Implemented as a separate mode from literal keyword search.

**Blended run** — Executing multiple prompt templates simultaneously on the same document and combining their results. For example, extracting both "key insights" and "practical implications" in a single operation. Selected via multi-select UI (horizontal list or wrapped chips).

**Snippet-type picker** — A user interface element showing available snippet types as horizontal scrollable chips or wrapped chips, allowing multi-select before triggering extraction. Displays counts when shared cache data is available.

**Bring your own key (BYOK)** — Allowing users to supply their own API credentials for AI services (like OpenAI) rather than paying the product to route requests. This reduces costs for the platform while still engaging users with the product's interface and workflows.

**Local model** — Running an AI model directly on the user's device rather than sending text to cloud services. Offers privacy benefits but may have capability or performance trade-offs compared to cloud models.

---

## Data and Technical Terms

**Normalization (of URLs)** — The process of treating different URL variations (such as mobile vs. desktop versions, or URLs with tracking parameters) as the same canonical address. For example, `example.com/article` and `m.example.com/article?utm_source=email` would be normalized to the same key.

**Derived artifacts** — Structured data extracted or generated from web pages: summaries, tables of contents, snippet-type counts, statistical indices, etc. These are stored and shared rather than storing full page text, respecting both cost and privacy constraints.

**Shared cache / Shared layer** — A database of derived artifacts keyed by normalized URLs, allowing subsequent visitors to the same page to benefit from AI processing done by earlier users, reducing redundant computation and cost.

**Active tab permission** — A Chrome extension permission model where the extension only accesses the webpage the user is currently viewing, and only after explicit user action (like clicking the extension icon). This avoids background surveillance of all browsing.

**Host permissions** — Broader Chrome extension permissions that allow an extension to access certain websites automatically. The product may adopt these later but still respects user activation before processing content.

**MutationObserver** — A browser API for detecting changes to webpage content (such as dynamically loaded text). Relevant for keeping the document map and index current as pages change.

**Shadow DOM** — A web technology where parts of a page are encapsulated and separate from the main document structure. Some websites use this for components, which can complicate text extraction and mapping.

**Viewport** — The visible portion of a webpage currently displayed in the browser window. The horizontal document map divides the full page length into viewport-sized segments.

**DOM (Document Object Model)** — The browser's internal representation of a webpage's structure. Extensions interact with the DOM to extract text, identify headings, and highlight content.

---

## Product and Engagement Terms

**High signal-to-noise ratio (high SNR)** — A feed or recommendation system where most items are relevant and valuable to the user, versus systems flooded with low-quality or irrelevant content. The product aims for high SNR by ranking based on depth of engagement rather than raw popularity.

**Depth of engagement** — Quality of attention spent on content, measured by actions like: saving for review, using a snippet as a basis for further exploration, participating in review sessions, or returning to content multiple times. Contrast with vanity metrics like simple likes or views.

**Explore versus exploit** — A spectrum in recommendation systems: "explore" suggests novel, potentially surprising content outside the user's established patterns; "exploit" doubles down on proven interests. The product intends to make this spectrum user-configurable.

**Quality-gated sharing** — A system where prompt templates or other user-generated content is only shared with the community after the creator has used it consistently enough to demonstrate its reliability. Prevents noise and low-quality contributions from flooding the shared library.

**Review workflow** — A spaced repetition-like system where saved high-importance snippets are resurfaced periodically for active recall and progressive summarization. Focused on durable understanding rather than mere storage.

**Progressive summarization** — Building multiple "layers" of summary for saved content over time: from full excerpt → bullet points → one-sentence gist. Allows reviewing at the appropriate depth based on how well the content is remembered.

**Archive** — Moving saved items out of active review queues while preserving them for reference. One of the exit options from the review workflow (along with marking confident).

---

## Business and Venture Terms

**Wedge** — A narrow, easily understood initial product that gains user trust and adoption, creating a foothold for expanding into broader capabilities over time. In this case, "better find in page" is the wedge toward broader knowledge management and discovery.

**Total addressable market (TAM)** — The entire potential market for a product. Long-form reading on the web represents a large TAM, and compression/expansion into audio/video could widen it further.

**Network effects** — Phenomena where a product becomes more valuable as more people use it. Here, shared derived caches improve (more pre-computed summaries) and community prompt libraries grow richer as adoption increases.

**Moat** — Sustainable competitive advantage that makes it difficult for competitors to replicate the product's position. Potential moats here include: accumulated derived data, engagement graphs, quality-gated community libraries, and trusted brand around privacy-respecting reading tools.

**Unit economics** — The cost and revenue per user or per transaction. Critical for AI-powered features where inference costs must be covered by pricing while remaining attractive to users.

**Cold start** — The challenge of launching features (like recommendation systems) that require substantial data to function well, before that data has accumulated.

---

## Related Documents

- `product-overview.md` — Plain-language narrative of what the product is and why it matters
- `roadmap.md` — How the product evolves through phases
- `find-in-page-extension-scope.md` — Technical specifications and boundaries
- `business-strategy-vc.md` — Business and investment analysis (local-only)
