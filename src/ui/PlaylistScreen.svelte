<script lang="ts">
  let {
    onBack,
    queueTitle,
    pageUrl,
  }: {
    onBack: () => void;
    queueTitle: string;
    pageUrl: string;
  } = $props();

  const displayTitle = $derived(queueTitle.trim() || "Untitled page");
</script>

<div class="fip-playlist-screen">
  <div class="fip-playlist-head">
    <button type="button" class="fip-btn ghost" onclick={() => onBack()}
      >← Back</button
    >
  </div>

  <div class="fip-playlist-body">
    <p class="fip-playlist-kicker">Queue</p>
    <h2 class="fip-playlist-title">{displayTitle}</h2>
    {#if pageUrl.trim()}
      <p class="fip-playlist-url fip-muted" title={pageUrl}>{pageUrl}</p>
    {/if}
    <p class="fip-playlist-hint">
      Saving your queue and syncing to mobile is coming soon.
    </p>
  </div>
</div>

<style>
  .fip-playlist-screen {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 0;
    flex: 1;
  }

  .fip-playlist-head {
    flex-shrink: 0;
  }

  .fip-playlist-body {
    flex: 1;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
    padding-right: 2px;
  }

  .fip-playlist-kicker {
    margin: 0 0 8px;
    font-weight: 600;
    font-size: 11px;
    color: var(--fip-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .fip-playlist-title {
    margin: 0 0 10px;
    font-size: 16px;
    font-weight: 600;
    line-height: 1.35;
    color: var(--fip-text);
  }

  .fip-playlist-url {
    margin: 0 0 14px;
    font-size: 11px;
    line-height: 1.45;
    word-break: break-all;
  }

  .fip-muted {
    color: var(--fip-muted);
  }

  .fip-playlist-hint {
    margin: 0;
    font-size: 12px;
    line-height: 1.5;
    color: var(--fip-muted);
  }

  .fip-btn {
    border-radius: 8px;
    border: none;
    background: var(--fip-control-bg);
    color: var(--fip-text);
    font: inherit;
    font-size: 12px;
    padding: 8px 12px;
    cursor: pointer;
  }

  .fip-btn:hover {
    background: var(--fip-control-hover);
  }

  .fip-btn.ghost {
    background: transparent;
  }
</style>
