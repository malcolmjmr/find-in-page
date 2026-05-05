# Find in Page

AI-powered reading assistant for Chrome. Find, summarize, and extract insights from long articles with a visual document map.

## Features

### AI-Powered

- **Semantic search** — Find ideas by meaning, not just exact keywords. Ask "practical implications" or "counterarguments" and get relevant passages extracted automatically.
- **Smart summarization** — Generate summaries of any section or the full article with one click.
- **Extractive snippets** — Pull out specific insights: examples, quotes, data points, or custom prompts you define.

### Orientation Tools

- **Visual document map** — See match density across the page and jump to relevant sections instantly.
- **Section outline** — Navigate by headings when pages have structure.
- **Term index** — Discover important concepts you might have missed.

## Privacy

Core features work locally without sending page content to external services. Optional AI features are clearly labeled, user-controlled, and can use your own API key if preferred.

---

## Development

```bash
npm install
npm run dev    # Vite + CRXJS dev server (load unpacked from dist/)
npm run build
npm run check  # svelte-check + TypeScript
```

Load the extension in Chrome: **Extensions → Developer mode → Load unpacked** → select the `dist` folder after `npm run build`.
