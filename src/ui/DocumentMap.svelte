<script lang="ts">
  import type { FindResult, Surface } from '../messages/protocol'

  let {
    result,
    surface,
    onSegmentClick,
    elapsedFormatted,
    totalFormatted,
    playbackScrollRatio,
  }: {
    result: FindResult
    surface: Surface
    onSegmentClick: (ratio: number) => void
    elapsedFormatted: string
    totalFormatted: string
    playbackScrollRatio: number | null
  } = $props()

  function onBarClick(e: MouseEvent) {
    const el = e.currentTarget as HTMLElement
    const r = el.getBoundingClientRect()
    const x = e.clientX - r.left
    const ratio = Math.min(1, Math.max(0, x / r.width))
    onSegmentClick(ratio)
  }
</script>

<div class="fip-map fip-map-{surface}" aria-label="Document map">
  <!-- Match dots above the bar -->
  <div class="fip-map-dots-track" aria-hidden="true">
    {#each result.matchScrollRatios as ratio, i}
      <span
        class="fip-map-dot"
        class:fip-map-dot-active={i === result.activeIndex && result.matchCount > 0}
        style="left: {ratio * 100}%"
        title="Match {i + 1}"
      ></span>
    {/each}
  </div>

  <div class="fip-map-bar-row">
    <button
      type="button"
      class="fip-map-bar"
      onclick={onBarClick}
      aria-label="Click to scroll to position along the page"
    >
      {#each result.segments as seg, i}
        <span
          class="fip-seg"
          style="flex: 1; opacity: {0.2 + seg.density * 0.8};"
          title="Segment {i + 1}: {seg.matchCount} matches"
        ></span>
      {/each}
    </button>

    <div class="fip-map-toc" aria-hidden="true">
      {#each result.toc as h}
        <span class="fip-map-marker" style="left: {h.scrollRatio * 100}%;" title={h.title}></span>
      {/each}
    </div>

    <div
      class="fip-viewport-cursor"
      style="left: {result.snapshot.scrollRatio * 100}%;"
      title="Scroll position"
    ></div>

    {#if playbackScrollRatio !== null}
      <div
        class="fip-playback-cursor"
        style="left: {playbackScrollRatio * 100}%;"
        title="Listening position"
      ></div>
    {/if}
  </div>

  <div class="fip-map-times">
    <span class="fip-map-time-elapsed">{elapsedFormatted}</span>
    <span class="fip-map-time-total" title="Estimated total listen time">{totalFormatted}</span>
  </div>
</div>

<style>
  .fip-map {
    margin-bottom: 8px;
    position: relative;
  }

  .fip-map-dots-track {
    position: relative;
    height: 12px;
    margin-bottom: 4px;
    pointer-events: none;
  }

  .fip-map-dot {
    position: absolute;
    top: 50%;
    width: 6px;
    height: 6px;
    margin-left: -3px;
    margin-top: -3px;
    border-radius: 50%;
    background: var(--fip-map-dot);
    opacity: 0.85;
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--fip-bg) 40%, transparent);
  }

  .fip-map-dot-active {
    width: 9px;
    height: 9px;
    margin-left: -4.5px;
    margin-top: -4.5px;
    background: var(--fip-map-dot-active);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--fip-map-dot-active) 35%, transparent);
  }

  .fip-map-bar-row {
    position: relative;
    height: 18px;
  }

  .fip-map-bar {
    display: flex;
    width: 100%;
    height: 14px;
    gap: 4px;
    border: none;
    padding: 2px;
    border-radius: 6px;
    cursor: pointer;
    background: var(--fip-map-track);
    box-shadow: inset 0 0 0 1px var(--fip-map-edge);
    box-sizing: border-box;
  }

  .fip-seg {
    min-width: 4px;
    border-radius: 3px;
    background: linear-gradient(180deg, var(--fip-map-fill-top), var(--fip-map-fill-bot));
    pointer-events: none;
  }

  .fip-map-toc {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    pointer-events: none;
  }

  .fip-map-marker {
    position: absolute;
    bottom: 1px;
    width: 2px;
    height: 8px;
    margin-left: -1px;
    background: var(--fip-map-marker);
    opacity: 0.55;
    border-radius: 1px;
  }

  .fip-viewport-cursor {
    position: absolute;
    top: -1px;
    width: 3px;
    height: 18px;
    margin-left: -1.5px;
    background: var(--fip-map-cursor);
    border-radius: 2px;
    pointer-events: none;
    box-shadow: 0 0 6px color-mix(in srgb, var(--fip-map-cursor) 55%, transparent);
  }

  .fip-playback-cursor {
    position: absolute;
    top: -1px;
    width: 2px;
    height: 18px;
    margin-left: -1px;
    background: var(--fip-map-playback);
    border-radius: 2px;
    pointer-events: none;
    opacity: 0.95;
    box-shadow: 0 0 5px color-mix(in srgb, var(--fip-map-playback) 50%, transparent);
  }

  .fip-map-times {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 6px;
    padding: 0 2px;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: var(--fip-muted);
  }

  .fip-map-time-total {
    color: var(--fip-muted);
  }
</style>
