<script lang="ts">
  import DOMPurify from 'dompurify'
  import { marked } from 'marked'
  import { sendToBackground } from '../messages/bridge'
  import type { AiProviderId, TocEntry } from '../messages/protocol'
  import {
    CUSTOM_SUMMARY_STRATEGY_ID,
    SUMMARY_STRATEGIES,
    resolveExcerptInstructions,
  } from './summary-strategies'
  import { runSummarizeSmartStream } from './openai'

  let {
    aiEnabled,
    apiKey,
    apiBaseUrl,
    aiModel,
    aiProvider,
    hasKey,
    connected,
    pageUrl,
    summaryStrategyId,
    summaryCustomPrompt,
    onSummaryStrategyChange,
    onSummaryCustomPromptChange,
    onYoutubeToc,
  }: {
    aiEnabled: boolean
    apiKey: string
    apiBaseUrl: string
    aiModel: string
    aiProvider: AiProviderId
    hasKey: boolean
    connected: boolean
    pageUrl: string
    summaryStrategyId: string
    summaryCustomPrompt: string
    onSummaryStrategyChange: (id: string) => void
    onSummaryCustomPromptChange: (text: string) => void
    onYoutubeToc?: (toc: TocEntry[]) => void
  } = $props()

  let summaryText = $state('')
  let sumLoading = $state(false)
  let sumErr = $state<string | null>(null)

  let streamGen = 0
  let summaryAbort: AbortController | null = null

  const excerptInstructions = $derived(
    resolveExcerptInstructions(summaryStrategyId, summaryCustomPrompt),
  )

  let draftCustomPrompt = $state('')

  $effect(() => {
    draftCustomPrompt = summaryCustomPrompt
  })

  const summaryHtml = $derived.by(() => {
    const raw = summaryText.trim()
    if (!raw) return ''
    const md = marked.parse(raw, { async: false }) as string
    return DOMPurify.sanitize(md, { USE_PROFILES: { html: true } })
  })

  function isAbortErr(e: unknown): boolean {
    return (
      (e instanceof DOMException && e.name === 'AbortError') ||
      (e instanceof Error && e.name === 'AbortError')
    )
  }

  function beginSummaryRun(): { id: number; signal: AbortSignal; controller: AbortController } {
    summaryAbort?.abort()
    summaryAbort = new AbortController()
    const id = ++streamGen
    const controller = summaryAbort
    return { id, signal: controller.signal, controller }
  }

  async function loadExcerpts() {
    const ex = await sendToBackground({
      type: 'GET_PAGE_EXCERPTS',
      maxChars: 12000,
      maxParagraphs: 24,
    })
    if (ex.ok === false) throw new Error(ex.error)
    if (!('excerpts' in ex)) throw new Error('No excerpts')
    return ex
  }

  async function runSummary(signal: AbortSignal, runId: number) {
    const ex = await loadExcerpts()
    const tocHandler = onYoutubeToc
    await runSummarizeSmartStream(
      {
        pageUrl: ex.url,
        title: ex.title,
        excerpts: ex.excerpts,
        excerptInstructions,
        apiKey,
        apiBaseUrl,
        aiModel,
        aiProvider,
        signal,
      },
      {
        onSummaryCumulative: (s) => {
          if (runId !== streamGen) return
          summaryText = s
        },
        onYoutubeToc: tocHandler
          ? (t) => {
              if (runId !== streamGen) return
              tocHandler(t)
            }
          : undefined,
      },
    )
  }

  $effect(() => {
    void aiProvider
    void summaryStrategyId
    void summaryCustomPrompt
    if (
      !connected ||
      !aiEnabled ||
      !hasKey ||
      !pageUrl.trim() ||
      !apiKey.trim() ||
      !apiBaseUrl.trim() ||
      !aiModel.trim()
    ) {
      return
    }

    const { id, signal, controller } = beginSummaryRun()

    sumLoading = true
    sumErr = null
    summaryText = ''

    void (async () => {
      try {
        await runSummary(signal, id)
      } catch (e) {
        if (isAbortErr(e)) return
        if (id === streamGen) sumErr = e instanceof Error ? e.message : String(e)
      } finally {
        if (id === streamGen) sumLoading = false
      }
    })()

    return () => {
      controller.abort()
    }
  })
</script>

<div class="fip-summary-page">
  {#if !aiEnabled || !hasKey}
    <p class="fip-muted">
      Add an API key in Settings to summarize this page. Choose OpenAI, Gemini, Anthropic, or Kimi in Settings and pick a
      model from the list.
    </p>
  {:else}
    <div class="fip-summary-controls">
      <label class="fip-summary-field">
        <span class="fip-summary-label">Summary style</span>
        <select
          class="fip-summary-select"
          value={summaryStrategyId}
          onchange={(e) =>
            onSummaryStrategyChange((e.currentTarget as HTMLSelectElement).value)}
        >
          {#each SUMMARY_STRATEGIES as s}
            <option value={s.id}>{s.label}</option>
          {/each}
        </select>
      </label>
      {#if summaryStrategyId === CUSTOM_SUMMARY_STRATEGY_ID}
        <label class="fip-summary-field">
          <span class="fip-summary-label">Custom instructions</span>
          <textarea
            class="fip-summary-textarea"
            rows={4}
            bind:value={draftCustomPrompt}
            placeholder="Describe how you want this page summarized…"
            onblur={() => onSummaryCustomPromptChange(draftCustomPrompt.trim())}
          ></textarea>
        </label>
      {/if}
    </div>

    {#if sumErr}
      <p class="fip-soft-error">{sumErr}</p>
    {/if}
    {#if sumLoading}
      <p class="fip-muted">Summarizing…</p>
    {/if}
    {#if summaryHtml}
      <div class="fip-summary-scroll">
        <!-- rendered HTML from markdown is sanitized with DOMPurify -->
        <div class="fip-md">{@html summaryHtml}</div>
      </div>
    {/if}
  {/if}
</div>

<style>
  .fip-summary-page {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1;
    min-height: 0;
  }

  .fip-summary-controls {
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex-shrink: 0;
  }

  .fip-summary-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
    font-size: 12px;
    color: var(--fip-muted);
  }

  .fip-summary-label {
    font-size: 11px;
  }

  .fip-summary-select {
    background: var(--fip-input-bg);
    border: none;
    border-radius: 8px;
    padding: 8px 10px;
    color: var(--fip-text);
    font: inherit;
    font-size: 12px;
  }

  .fip-summary-textarea {
    background: var(--fip-input-bg);
    border: none;
    border-radius: 8px;
    padding: 8px 10px;
    color: var(--fip-text);
    font: inherit;
    font-size: 12px;
    line-height: 1.45;
    resize: vertical;
    min-height: 72px;
  }

  .fip-muted {
    margin: 0;
    font-size: 12px;
    color: var(--fip-muted);
    line-height: 1.5;
  }

  .fip-soft-error {
    margin: 0;
    font-size: 12px;
    color: var(--fip-danger);
  }

  .fip-summary-scroll {
    flex: 1;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
  }

  .fip-md {
    font-size: 12px;
    line-height: 1.55;
    color: var(--fip-text);
  }

  .fip-md :global(strong) {
    font-weight: 600;
    color: var(--fip-text);
  }

  .fip-md :global(em) {
    font-style: italic;
  }

  .fip-md :global(p) {
    margin: 0 0 0.65em;
  }

  .fip-md :global(p:last-child) {
    margin-bottom: 0;
  }

  .fip-md :global(ul),
  .fip-md :global(ol) {
    margin: 0 0 0.65em;
    padding-left: 1.25em;
  }

  .fip-md :global(li) {
    margin-bottom: 0.35em;
  }

  .fip-md :global(h1),
  .fip-md :global(h2),
  .fip-md :global(h3) {
    font-size: 13px;
    font-weight: 600;
    margin: 0.75em 0 0.4em;
    color: var(--fip-text);
  }

  .fip-md :global(h1:first-child),
  .fip-md :global(h2:first-child),
  .fip-md :global(h3:first-child) {
    margin-top: 0;
  }

  .fip-md :global(code) {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
    font-size: 11px;
    background: color-mix(in srgb, var(--fip-surface) 70%, var(--fip-bg));
    padding: 0.1em 0.35em;
    border-radius: 4px;
  }

  .fip-md :global(pre) {
    margin: 0 0 0.65em;
    padding: 8px 10px;
    overflow: auto;
    border-radius: 8px;
    background: var(--fip-input-bg);
    font-size: 11px;
    line-height: 1.45;
  }

  .fip-md :global(pre code) {
    background: none;
    padding: 0;
  }

  .fip-md :global(a) {
    color: var(--fip-link);
    text-decoration: none;
  }

  .fip-md :global(a:hover) {
    text-decoration: underline;
  }

  .fip-md :global(blockquote) {
    margin: 0 0 0.65em;
    padding-left: 10px;
    border-left: 3px solid color-mix(in srgb, var(--fip-muted) 45%, transparent);
    color: var(--fip-muted);
  }

  .fip-md :global(hr) {
    border: none;
    border-top: 1px solid color-mix(in srgb, var(--fip-muted) 35%, transparent);
    margin: 0.75em 0;
  }
</style>
