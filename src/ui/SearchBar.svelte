<script lang="ts">
  import type { Surface } from '../messages/protocol'
  import { onMount } from 'svelte'

  let {
    query = $bindable(''),
    surface,
    matchCount = 0,
    onNext,
    onPrev,
  }: {
    query: string
    surface: Surface
    matchCount?: number
    onNext: () => void
    onPrev: () => void
  } = $props()

  let inputEl = $state<HTMLInputElement | undefined>(undefined)

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      query = ''
    }
  }

  onMount(() => {
    requestAnimationFrame(() => {
      inputEl?.focus()
    })
  })
</script>

<div class="fip-search fip-search-{surface}">
  <input
    bind:this={inputEl}
    bind:value={query}
    type="search"
    spellcheck="false"
    placeholder="Find on page…"
    aria-label="Search query"
    onkeydown={onKeydown}
  />

  <div class="fip-search-actions" hidden={matchCount <= 0}>
    <button type="button" class="fip-icon-btn" title="Previous (Alt+Shift+P)" onclick={onPrev}>
      <span class="material-symbols-outlined fip-ms" aria-hidden="true">chevron_left</span>
    </button>
    <button type="button" class="fip-icon-btn" title="Next (Alt+Shift+N)" onclick={onNext}>
      <span class="material-symbols-outlined fip-ms" aria-hidden="true">chevron_right</span>
    </button>
  </div>
</div>

<style>
  .fip-search {
    display: flex;
    flex-direction: row;
    gap: 8px;
    align-items: stretch;
    width: 100%;
  }

  .fip-search input {
    flex: 1;
    min-width: 0;
    background: transparent;
    border: none;
    border-radius: 0;
    padding: 9px 4px 9px 0;
    color: var(--fip-text);
    font: inherit;
    font-size: 13px;
    outline: none;
    box-shadow: none;
    -webkit-appearance: none;
    appearance: none;
  }

  .fip-search input:focus,
  .fip-search input:focus-visible {
    outline: none;
    box-shadow: none;
  }

  .fip-search input::placeholder {
    color: var(--fip-muted);
  }

  .fip-search-actions {
    display: flex;
    gap: 2px;
    align-items: center;
    flex-shrink: 0;
  }

  .fip-search-actions[hidden] {
    display: none;
  }

  .fip-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 36px;
    border-radius: 0;
    border: none;
    background: transparent;
    color: var(--fip-muted);
    cursor: pointer;
    padding: 0;
  }

  .fip-icon-btn:hover {
    color: var(--fip-text);
    background: transparent;
  }

  .fip-icon-btn:focus-visible {
    outline: none;
    color: var(--fip-text);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--fip-accent-ring) 45%, transparent);
    border-radius: 4px;
  }

  .fip-ms {
    font-size: 22px;
    line-height: 1;
    font-variation-settings:
      'FILL' 0,
      'wght' 400,
      'GRAD' 0,
      'opsz' 24;
  }
</style>
