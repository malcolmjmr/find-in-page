# Product overview

This document explains the product in plain language for readers who have never used it and may not be familiar with browser extensions or the problems it tries to solve. It is written as continuous prose rather than as a feature checklist.

---

## Why start from find in page

The natural surface for the first version is an enhancement to **find in page** inside the browser. That choice is deliberate: it is familiar, narrow, and easy to try without asking people to adopt a new identity (“another reading app”) on day one. A modest extension can still carry serious ambition underneath—better orientation inside documents, compression when you want it, and over time a bridge toward discovery—but the **first interaction remains recognizable**. Ordinary search plus a map of where matches live is a grounded upgrade anyone can understand.

Information overload is not new; societies invented tables of contents, indices, shelves ordered by subject, and catalogs long before screens. Many of those affordances transferred incompletely to the web. A typical article appears as one long scroll: often **no outline**, weak sense of **where you are** in the length of the piece, and little help finding **adjacent** material the way walking adjacent stacks in a library suggests related reading. **Compression** (what matters in fewer words) and **discovery** (what to read next that fits your intent) have been under-addressed relative to how much text is published.

Past attempts at social discovery on the web—bookmark-sharing services from the early social-web era are one reference point—showed appetite but left a gap after they faded. More recent platforms optimize feeds with opaque scores tuned for **recency and popularity**, which is a different goal from helping someone find **high-signal** work they might otherwise miss. This product’s longer arc points toward an **alternative feed** built around articulated structure, depth of engagement rather than vanity metrics, and user-visible controls—but it begins with something unassuming: helping you **find your way inside the page you already opened**.

---

## Why the web is hard to read

When you open a long article or technical document on the web, the browser gives you only a few basic tools. You can scroll, and you can use “find in page” to search for a word or phrase. Find in page typically shows you how many matches exist and lets you jump from one match to the next. That is helpful when you already know the exact wording you are looking for. It is much less helpful when you are exploring material you have never read before. In that situation you often do not know which keywords to type, and even when you find matches, the browser does not tell you where those matches sit in the overall length of the document or how densely they cluster in certain regions of the page.

Reading on paper still has one advantage that the screen rarely copies well: a book gives you a felt sense of scale. You know roughly how long the piece is, where you are in it, and—if the publisher included them—a table of contents and an index point you toward sections and important terms. Web pages usually do not present themselves that way unless the author built a custom layout. This product aims to bring more of that orientation to ordinary pages and, where useful, to classify and index content so navigation—and eventually discovery—can feel closer to **using a well-made reference or library** than to staring at an undifferentiated scroll.

---

## Effortless participation

Most people will not maintain elaborate curation habits on the web. Saving, tagging, and publicly sharing every interesting link is a minority behavior. The design bias here is to **lower the bar**: lightweight actions tied to reading itself (open the tool when you need it, skim with a map, accept compression when you want it) rather than a separate homework workflow. Modern language models make **compression** cheap enough that engaging with long-form material does not require committing to read every word first—which expands who can benefit from serious articles without pretending everyone has unlimited reading time.

---

## What this product is

The product is a Chrome extension: a small program that adds capabilities to the Chrome browser when you choose to install it. Unlike a website, an extension can attach controls and logic next to the page you are viewing. **Find in page remains the spine**: improved search, a spatial map of the document, inferred sections, and statistical salience on top of optional AI for summaries and snippet extraction. Over time the same system can connect to shared derived data and feeds; the initial focus is **long-form web articles**, with room to integrate **other formats** (video, audio, newsletters) once the same primitives—structure, compression, quality signals—prove out in text.

---

## How you open it and what “activation” means

The extension is designed so that it does not silently read or analyze every tab you open. You explicitly open its interface when you want help—typically by clicking its icon in the browser toolbar. That deliberate action is sometimes described as user activation. Only after you take that step does the extension access the current page in order to build its maps and indices. This model is meant to respect expectations about privacy and to avoid the feeling that something is always watching your browsing.

You may use the interface as a small popup window tied to the toolbar icon, or you may prefer a side panel that stays open beside the page if the product offers that option in your settings. The core idea is the same in either layout: you chose to turn the tool on for the page you are reading.

---

## Phase one: better find, a map of the document, and a simple index

The first major milestone treats the page much like a long scroll of text and adds three conceptual layers on top of ordinary find.

First, the extension offers familiar search behavior such as literal text matching and, where implemented, patterns like regular expressions for technical users. Alongside the search field you see a horizontal bar that acts as a miniature map of the document’s length. The bar is divided into segments that correspond to how the visible viewport moves through the page as you scroll. When your search finds matches, those matches are not only listed or highlighted in sequence; their positions are also projected onto this bar. Regions where many matches fall close together can be shown with a stronger visual emphasis so that you perceive “density” at a glance, similar in spirit to heat maps used elsewhere in software. You can click on the bar to jump to a corresponding scroll position. When you zoom the page or change layout in a way that affects how much fits on screen, the map is refreshed so that it stays aligned with what you see.

Second, when the page has identifiable headings or sections, the extension attempts to derive a table of contents and to show where those sections fall along the same horizontal map. You can think of it as seeing the skeleton of the article laid against its total length, even when the site itself did not provide a sidebar outline.

Third, without sending text to a large language model, the extension can estimate which terms in the page are relatively distinctive or important within that page using statistical methods applied to paragraphs. That produces a lightweight “index” of terms that can help you navigate by concept rather than only by exact string search.

Together, these features address the reader who lands on an unfamiliar document and needs both traditional search and a sense of where ideas and sections live along the scroll.

---

## Optional intelligence: large language models and keys

Some advanced behaviors require models that can interpret meaning rather than only match characters. Examples include summarizing a section, extracting answers to a flexible prompt, or finding passages that relate to an idea even when your wording does not appear verbatim on the page. Those capabilities are treated as an optional tier.

You might bring your own subscription to an AI provider by entering an API key in settings. You might instead pay the product for managed access to models. In some designs you might run a model locally on your machine for greater privacy. If none of these are configured, the product is still expected to remain useful through the deterministic features described for phase one.

The business intent is that syncing your library to the cloud, using the product’s own model routing, and participating in certain discovery experiences may sit behind a subscription, while supplying your own API key can unlock model-powered features without paying for the product’s hosted AI in the same way. Exact packaging may evolve, but the principle is that core orientation features stay available locally and intelligence layers are explicit and gated.

---

## Phase two: prompts that behave like reusable search modes

Later development introduces a distinct mode for **semantic search** (searching by meaning rather than exact keywords), accessed separately from keyword search so users understand they are asking for interpretive help. See `glossary.md` for definitions of "Semantic search," "Snippet," "Confidence score," and "Prompt template."

You might type a prompt similar to how you would describe what you want to a person: for example, asking for practical implications, counterarguments, or concrete examples. The system sends appropriate excerpts from the page to a language model, which returns candidate snippets of text scored with a confidence value so results can be sorted.

Prompts are organized by resource type so that a template tuned for news articles does not behave identically to one tuned for API documentation. Templates can receive automatic names based on the kind of snippet they tend to produce, and you can rename them. Older versions of a template may be retained so you can revert or compare if you refine your wording over time. You can select more than one snippet type and ask for a blended response that combines several perspectives in one pass.

Because many semantic queries will not match any literal keyword on the page, this mode complements rather than replaces classic find. The horizontal map and density ideas from phase one can evolve to reflect these richer results as the product matures.

---

## Phase three: personal libraries, community prompts, and review

Over time you accumulate prompt templates and saved snippets in a personal library. A community directory may list templates that other people have chosen to share. Prompts are not published to the community immediately; the intent is that a template becomes shareable only after its creator has used it consistently enough that it is unlikely to be noise. Community templates can be ranked in part by how often they are adopted.

You can react to snippets in ways that feel similar to lightweight emotional feedback on private notes. Those reactions are primarily for you, but aggregated anonymously they may inform which derived content is considered valuable when shared layers exist. You can undo actions and delete saved material.

Not everything you save is pushed into a heavy review workflow. The design favors periodic review of a smaller set of high-importance items—for example those you mark at the strongest positive tier—so that review feels manageable rather than like a second inbox of everything you ever highlighted.

Review sessions might emphasize remembering the gist of an idea through techniques such as layered summaries or brief recall prompts before revealing the saved text. The exact pedagogy can evolve, but the purpose is durable understanding rather than endless rereading.

---

## Phase four: shared layers, exploration, and feeds

When enough users engage deeply with the same pages, the product can store derived artifacts keyed by a normalized web address rather than recomputing everything from scratch for every visitor. Summaries, structural snapshots, and snippet-type counts might be retrieved from a shared database when another reader opens the same URL. Full page text is not assumed to be stored wholesale; the emphasis is on structured extracts and metadata that respect cost and privacy constraints.

A reader opening such a page could see how many snippets of certain types already exist from community activity, choose which types to surface, and optionally refresh with new model passes when they want a personal blend.

Discovery inside the extension might include an explore area oriented toward topics inferred from what people actually engaged with, weighted toward signals of depth rather than raw popularity counts. A separate full-page view inside the extension could present a feed tailored to those interests. Over time, recommendation can blend topic structure with collaborative signals once enough data exists—the objective remains **high signal-to-noise** and interpretable drivers rather than an opaque popularity contest.

An optional email newsletter could summarize highly relevant articles, podcasts, or videos on a weekly rhythm for users who opt in. That channel would likely mature after simpler feeds prove their value.

The same design instinct applies beyond articles: for example, video platforms often rank heavily toward **new and already-popular** items and toward **exploitation** of past watch patterns. An alternative approach—explicit dimensions (topics, quality proxies, exploration versus doubling down), grounded in what people chose to spend attention on—could surface **under-viewed quality** in a way users can understand and tune. That is illustrative of how the feed philosophy might extend as media types are added.

---

## How the pieces fit together as one product

**Find in page and scroll-grounded navigation stay central**: they are how the product earns trust on every long page. On that foundation sit compression, typed snippets, libraries, shared layers, and eventually a discovery experience oriented toward **signal over noise** and **configurable** balance between exploration and familiarity. The arc runs from reading aid to a knowledge and discovery system—without asking users to leap there on day one.
