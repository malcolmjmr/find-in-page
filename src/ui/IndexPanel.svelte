<script lang="ts">
  import type { IndexTerm } from '../messages/protocol'

  let {
    terms,
    onPick,
  }: {
    terms: IndexTerm[]
    onPick: (t: IndexTerm) => void
  } = $props()
</script>

<div class="fip-index">
  <div class="fip-term-chips" role="group" aria-label="Distinctive terms">
    {#each terms as t}
      <button
        type="button"
        class="fip-term-chip"
        onclick={() => onPick(t)}
        title="Score {t.score.toFixed(1)}"
      >
        <span class="fip-term-name">{t.term}</span>
        <span class="fip-term-score">{t.score.toFixed(1)}</span>
      </button>
    {/each}
  </div>
</div>

<style>
  .fip-term-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    max-height: 240px;
    overflow: auto;
    align-content: flex-start;
  }

  .fip-term-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    border: none;
    border-radius: 999px;
    background: transparent;
    padding: 4px 8px;
    font: inherit;
    font-size: 12px;
    color: var(--fip-text);
    cursor: pointer;
    text-align: left;
  }

  .fip-term-chip:hover {
    color: var(--fip-link);
  }

  .fip-term-name {
    color: var(--fip-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .fip-term-score {
    color: var(--fip-muted);
    font-variant-numeric: tabular-nums;
    font-size: 10px;
    flex-shrink: 0;
  }
</style>
