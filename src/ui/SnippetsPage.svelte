<script lang="ts">
  import type { SemanticSnippet } from '../messages/protocol'
  import type { PromptTemplate } from './templates'

  let {
    templates,
    selectedTemplateIds,
    aiEnabled,
    apiKey: _apiKey,
    apiBaseUrl: _apiBaseUrl,
    aiModel: _aiModel,
    hasKey,
    loading,
    err,
    results,
    onToggleTemplate,
    onRun,
  }: {
    templates: PromptTemplate[]
    selectedTemplateIds: Set<string>
    aiEnabled: boolean
    apiKey: string
    apiBaseUrl: string
    aiModel: string
    hasKey: boolean
    loading: boolean
    err: string | null
    results: SemanticSnippet[]
    onToggleTemplate: (id: string) => void
    onRun: () => void | Promise<void>
  } = $props()

  const snippetGroups = $derived.by(() => {
    const orderedIds = templates
      .filter((t) => selectedTemplateIds.has(t.id))
      .map((t) => t.id)
    const groups: { label: string; items: SemanticSnippet[] }[] = []
    for (const tid of orderedIds) {
      const items = results.filter((r) => r.templateId === tid)
      if (items.length === 0) continue
      const label = templates.find((x) => x.id === tid)?.label ?? tid
      groups.push({ label, items })
    }
    const rest = results.filter(
      (r) =>
        !r.templateId ||
        !orderedIds.includes(r.templateId),
    )
    if (rest.length > 0) {
      groups.push({ label: 'Other', items: rest })
    }
    return groups
  })
</script>

<div class="fip-snippets">
  {#if !aiEnabled || !hasKey}
    <p class="fip-muted">
      Add an API key in Settings to extract highlights. Pick a provider and model in Settings, then run extraction here.
    </p>
  {:else}
    <p class="fip-muted">
      Highlights use meaning and page excerpts. Pick modes below, then extract.
    </p>

    <div class="fip-chips" role="group" aria-label="Highlight types">
      {#each templates as t}
        <button
          type="button"
          class:fip-chip-selected={selectedTemplateIds.has(t.id)}
          class="fip-chip"
          onclick={() => onToggleTemplate(t.id)}
        >
          {t.label}
        </button>
      {/each}
    </div>

    <button
      type="button"
      class="fip-extract-btn"
      disabled={loading}
      onclick={() => void onRun()}
    >
      {#if loading}
        Extracting…
      {:else}
        Extract with selected types
      {/if}
    </button>

    {#if err}
      <p class="fip-soft-error">{err}</p>
    {/if}

    {#if snippetGroups.length}
      <div class="fip-snippet-scroll">
        {#each snippetGroups as g}
          <section class="fip-snippet-group" aria-label={g.label}>
            <h3 class="fip-snippet-group-title">{g.label}</h3>
            <ul class="fip-snippet-list">
              {#each g.items as r}
                <li class="fip-snippet">
                  <div class="fip-snippet-meta">
                    <span class="fip-conf">Confidence {(r.confidence * 100).toFixed(0)}%</span>
                  </div>
                  <div class="fip-snippet-text">{r.text}</div>
                </li>
              {/each}
            </ul>
          </section>
        {/each}
      </div>
    {:else if !loading && !err}
      <p class="fip-muted">Run extraction to see highlights here.</p>
    {/if}
  {/if}
</div>

<style>
  .fip-snippets {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1;
    min-height: 0;
    min-width: 0;
  }

  .fip-muted {
    margin: 0;
    font-size: 12px;
    color: var(--fip-muted);
    line-height: 1.45;
  }

  .fip-soft-error {
    margin: 0;
    font-size: 12px;
    color: var(--fip-danger);
  }

  .fip-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    max-height: 96px;
    overflow-y: auto;
    flex-shrink: 0;
  }

  .fip-chip {
    border: none;
    background: var(--fip-control-bg);
    color: var(--fip-text);
    font: inherit;
    font-size: 11px;
    padding: 6px 12px;
    border-radius: 999px;
    cursor: pointer;
    white-space: nowrap;
  }

  .fip-chip:hover {
    background: var(--fip-control-hover);
  }

  .fip-chip-selected {
    background: var(--fip-accent-soft);
    color: var(--fip-text);
    box-shadow: inset 0 0 0 1px var(--fip-accent-ring);
  }

  .fip-extract-btn {
    border-radius: 10px;
    border: none;
    background: var(--fip-accent-gradient);
    color: var(--fip-on-accent);
    font: inherit;
    font-weight: 600;
    font-size: 13px;
    padding: 10px 12px;
    cursor: pointer;
    flex-shrink: 0;
  }

  .fip-extract-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .fip-snippet-scroll {
    flex: 1;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding-right: 2px;
  }

  .fip-snippet-group {
    margin: 0;
    min-width: 0;
  }

  .fip-snippet-group-title {
    margin: 0 0 8px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--fip-muted);
  }

  .fip-snippet-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .fip-snippet {
    background: var(--fip-surface);
    border-radius: var(--fip-radius);
    padding: 10px;
    font-size: 12px;
    line-height: 1.45;
  }

  .fip-snippet-meta {
    margin-bottom: 6px;
    font-size: 10px;
    color: var(--fip-muted);
  }

  .fip-snippet-text {
    white-space: pre-wrap;
  }
</style>
