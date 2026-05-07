<script lang="ts">
  import type { Surface } from "../messages/protocol";
  import SearchBar from "./SearchBar.svelte";

  let {
    query = $bindable(""),
    surface,
    matchCount = 0,
    onNext,
    onPrev,
    onOpenSidePanel,
    onOpenSettings,
    onOpenPlaylist,
  }: {
    query: string;
    surface: Surface;
    matchCount?: number;
    onNext: () => void;
    onPrev: () => void;
    onOpenSidePanel: () => void;
    onOpenSettings: () => void;
    onOpenPlaylist: () => void;
  } = $props();
</script>

<div class="fip-top-row">
  <div class="fip-search-wrap">
    <SearchBar
      bind:query
      {surface}
      {matchCount}
      {onNext}
      {onPrev}
    />
  </div>
  <div class="fip-top-actions">
    {#if surface === "popup"}
      <button
        type="button"
        class="fip-icon-tool"
        onclick={() => onOpenSidePanel()}
        title="Open side panel"
      >
        <span
          class="material-symbols-outlined fip-icon-tool-ms"
          aria-hidden="true">dock_to_right</span
        >
      </button>
    {/if}
    {#if query.length === 0}
      <button
        type="button"
        class="fip-icon-tool"
        onclick={() => onOpenPlaylist()}
        title="Playlist"
        aria-label="Open playlist"
      >
        <span
          class="material-symbols-outlined fip-icon-tool-ms"
          aria-hidden="true">queue_music</span
        >
      </button>
      <button
        type="button"
        class="fip-icon-tool"
        onclick={() => onOpenSettings()}
        title="Settings"
      >
        <span
          class="material-symbols-outlined fip-icon-tool-ms"
          aria-hidden="true">settings</span
        >
      </button>
    {:else}
      <button
        type="button"
        class="fip-icon-tool"
        onclick={() => onOpenSettings()}
        title="Settings"
      >
        <span
          class="material-symbols-outlined fip-icon-tool-ms"
          aria-hidden="true">auto_awesome</span
        >
        <span class="fip-icon-tool-label">Enter</span>
      </button>
    {/if}
  </div>
</div>

<style>
  .fip-top-row {
    display: flex;
    align-items: stretch;
    gap: 8px;
    padding-bottom: 10px;
    border-bottom: 1px solid
      color-mix(in srgb, var(--fip-muted) 28%, transparent);
  }

  .fip-search-wrap {
    flex: 1;
    min-width: 0;
  }

  .fip-top-actions {
    display: flex;
    gap: 4px;
    align-items: center;
    flex-shrink: 0;
  }

  .fip-icon-tool {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border: none;
    border-radius: 0;
    background: transparent;
    color: var(--fip-muted);
    cursor: pointer;
    padding: 0;
  }

  .fip-icon-tool:hover {
    background: transparent;
    color: var(--fip-text);
  }

  .fip-icon-tool-ms {
    font-size: 22px;
    line-height: 1;
    font-variation-settings:
      "FILL" 0,
      "wght" 400,
      "GRAD" 0,
      "opsz" 24;
  }

  .fip-icon-tool-label {
    font-size: 10px;
    line-height: 1;
  }
</style>
