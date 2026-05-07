<script lang="ts">
  import type { FindResult, IndexTerm } from "../messages/protocol";
  import TocAndIndexPanel from "./TocAndIndexPanel.svelte";

  let {
    result,
    onHeadingPick,
    onTermPick,
  }: {
    result: FindResult | null;
    onHeadingPick: (scrollRatio: number) => void;
    onTermPick: (term: IndexTerm) => void;
  } = $props();
</script>

<div class="fip-topics">
  <p class="fip-topics-lead">
    <strong>Topics</strong> lists the page outline and distinctive terms so you can jump to a section or
    a phrase in context.
  </p>
  <TocAndIndexPanel
    toc={result?.toc}
    indexTerms={result?.indexTerms}
    {onHeadingPick}
    {onTermPick}
  />
</div>

<style>
  .fip-topics {
    display: flex;
    flex-direction: column;
    gap: 14px;
    flex: 1;
    min-height: 0;
    min-width: 0;
    overflow: auto;
    overscroll-behavior: contain;
    padding-right: 2px;
  }

  .fip-topics-lead {
    margin: 0;
    font-size: 12px;
    line-height: 1.5;
    color: var(--fip-text);
  }

  .fip-topics-lead strong {
    font-weight: 600;
    color: var(--fip-text);
  }
</style>
