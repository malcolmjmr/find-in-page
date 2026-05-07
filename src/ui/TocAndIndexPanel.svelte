<script lang="ts">
  import type { IndexTerm, TocEntry } from "../messages/protocol";
  import IndexPanel from "./IndexPanel.svelte";

  let {
    toc,
    indexTerms,
    onHeadingPick,
    onTermPick,
  }: {
    toc: TocEntry[] | undefined;
    indexTerms: IndexTerm[] | undefined;
    onHeadingPick: (scrollRatio: number) => void;
    onTermPick: (term: IndexTerm) => void;
  } = $props();
</script>

<div class="fip-toc-index">
  <section class="fip-topics-block" aria-labelledby="fip-topics-headings">
    <h3 id="fip-topics-headings" class="fip-topics-block-title">Headings</h3>
    <div class="fip-topics-card">
      <div class="fip-section-body">
        {#if toc?.length}
          <ul class="fip-toc-list">
            {#each toc as h}
              <li
                class="fip-toc-item"
                style="padding-left: {Math.max(0, h.level - 2) * 8}px"
              >
                <button
                  type="button"
                  class="fip-link"
                  onclick={() => onHeadingPick(h.scrollRatio)}
                >
                  {h.title}
                </button>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="fip-muted">No headings found on this page.</p>
        {/if}
      </div>
    </div>
  </section>

  <section class="fip-topics-block" aria-labelledby="fip-topics-terms">
    <h3 id="fip-topics-terms" class="fip-topics-block-title">Terms</h3>
    <div class="fip-topics-card">
      <div class="fip-section-body">
        {#if indexTerms?.length}
          <IndexPanel terms={indexTerms} onPick={(t) => onTermPick(t)} />
        {:else}
          <p class="fip-muted">No distinctive terms yet.</p>
        {/if}
      </div>
    </div>
  </section>
</div>

<style>
  .fip-toc-index {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
    flex: 1;
    min-height: 0;
  }

  .fip-topics-block {
    margin: 0;
    min-width: 0;
  }

  .fip-topics-block-title {
    margin: 0 0 8px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--fip-muted);
  }

  .fip-topics-card {
    padding: 12px;
    border-radius: 10px;
    background: var(--fip-control-bg);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fip-muted) 18%, transparent);
    min-width: 0;
  }

  .fip-section-body {
    min-height: 0;
  }

  .fip-toc-list {
    list-style: none;
    padding: 0;
    margin: 0;
    max-height: 240px;
    overflow: auto;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .fip-toc-item {
    border-radius: 6px;
    min-width: 0;
    transition: background 0.12s ease;
  }

  .fip-toc-item:hover {
    background: var(--fip-control-hover);
  }

  .fip-muted {
    margin: 0;
    font-size: 12px;
    color: var(--fip-muted);
    line-height: 1.45;
  }

  .fip-link {
    display: block;
    width: 100%;
    box-sizing: border-box;
    background: none;
    border: none;
    border-radius: 6px;
    color: var(--fip-link);
    cursor: pointer;
    font: inherit;
    font-size: 12px;
    line-height: 1.4;
    text-align: left;
    padding: 6px 8px;
  }

  .fip-link:hover {
    text-decoration: underline;
  }

  :global(.fip-shell.fip-surface-sidepanel) .fip-topics-block:first-of-type {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  :global(.fip-shell.fip-surface-sidepanel) .fip-topics-block:first-of-type .fip-topics-card {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  :global(.fip-shell.fip-surface-sidepanel) .fip-section-body {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }

  :global(.fip-shell.fip-surface-sidepanel) .fip-toc-list {
    max-height: none;
    flex: 1;
    min-height: 0;
  }
</style>
