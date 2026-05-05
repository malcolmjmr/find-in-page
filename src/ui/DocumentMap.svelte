<script lang="ts">
  import type { FindResult, Surface } from '../messages/protocol'

  const SPEED_PRESETS = [0.75, 1, 1.25, 1.5, 2] as const

  let {
    result,
    surface,
    onSegmentClick,
    elapsedFormatted,
    totalFormatted,
    playing,
    playbackRate,
    playbackScrollRatio,
    pageTitle,
    onPlayPause,
    onSeekBack,
    onSeekForward,
    onPlaybackRate,
    onPlaylistClose,
  }: {
    result: FindResult
    surface: Surface
    onSegmentClick: (ratio: number) => void
    elapsedFormatted: string
    totalFormatted: string
    playing: boolean
    playbackRate: number
    playbackScrollRatio: number | null
    pageTitle: string
    onPlayPause: () => void
    onSeekBack: () => void
    onSeekForward: () => void
    onPlaybackRate: (rate: number) => void
    onPlaylistClose?: () => void
  } = $props()

  let speedOpen = $state(false)
  let playlistOpen = $state(false)

  function onBarClick(e: MouseEvent) {
    const el = e.currentTarget as HTMLElement
    const r = el.getBoundingClientRect()
    const x = e.clientX - r.left
    const ratio = Math.min(1, Math.max(0, x / r.width))
    onSegmentClick(ratio)
  }

  function toggleSpeed(e: MouseEvent) {
    e.stopPropagation()
    speedOpen = !speedOpen
    if (speedOpen) playlistOpen = false
  }

  function pickSpeed(r: number) {
    onPlaybackRate(r)
    speedOpen = false
  }

  function togglePlaylist(e: MouseEvent) {
    e.stopPropagation()
    playlistOpen = !playlistOpen
    if (playlistOpen) speedOpen = false
  }

  function closeOverlays() {
    speedOpen = false
    playlistOpen = false
    onPlaylistClose?.()
  }
</script>

<div class="fip-map fip-map-{surface}" aria-label="Document map and listening controls">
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

  <div class="fip-map-transport">
    <div class="fip-map-transport-inner">
      <button
        type="button"
        class="fip-map-icon-btn"
        onclick={toggleSpeed}
        title="Playback speed"
        aria-expanded={speedOpen}
      >
        <span class="material-symbols-outlined" aria-hidden="true">speed</span>
        <span class="fip-map-rate-label">{playbackRate}x</span>
      </button>

      <button type="button" class="fip-map-icon-btn" onclick={onSeekBack} title="Back 30 seconds">
        <span class="material-symbols-outlined" aria-hidden="true">replay_30</span>
      </button>

      <button
        type="button"
        class="fip-map-play-btn"
        onclick={onPlayPause}
        title={playing ? 'Pause' : 'Play'}
        aria-label={playing ? 'Pause' : 'Play'}
      >
        <span class="material-symbols-outlined fip-map-play-icon" aria-hidden="true">
          {playing ? 'pause' : 'play_arrow'}
        </span>
      </button>

      <button type="button" class="fip-map-icon-btn" onclick={onSeekForward} title="Forward 30 seconds">
        <span class="material-symbols-outlined" aria-hidden="true">forward_30</span>
      </button>

      <button
        type="button"
        class="fip-map-icon-btn"
        onclick={togglePlaylist}
        title="Playlist"
        aria-expanded={playlistOpen}
      >
        <span class="material-symbols-outlined" aria-hidden="true">queue_music</span>
      </button>
    </div>
  </div>

  {#if speedOpen}
    <div class="fip-map-popover-backdrop" role="presentation" onclick={closeOverlays}></div>
    <div class="fip-map-popover fip-map-popover-speed" role="menu">
      {#each SPEED_PRESETS as sp}
        <button
          type="button"
          class:fip-map-popover-active={Math.abs(playbackRate - sp) < 0.01}
          onclick={() => pickSpeed(sp)}
        >
          {sp}x
        </button>
      {/each}
    </div>
  {/if}

  {#if playlistOpen}
    <div class="fip-map-popover-backdrop" role="presentation" onclick={closeOverlays}></div>
    <div class="fip-map-popover fip-map-popover-playlist" role="dialog" aria-label="Playlist">
      <p class="fip-map-playlist-heading">Queue</p>
      {#if pageTitle}
        <p class="fip-map-playlist-page">{pageTitle}</p>
      {/if}
      <p class="fip-map-playlist-hint">Saving your queue and syncing to mobile is coming soon.</p>
      <button type="button" class="fip-map-popover-close" onclick={closeOverlays}>Close</button>
    </div>
  {/if}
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

  .fip-map-transport {
    margin-top: 6px;
  }

  .fip-map-transport-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
  }

  .fip-map-icon-btn {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0;
    min-width: 36px;
    height: 40px;
    padding: 4px 6px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: var(--fip-muted);
    cursor: pointer;
    font-size: 10px;
  }

  .fip-map-icon-btn:hover {
    background: var(--fip-control-bg);
    color: var(--fip-text);
  }

  .fip-map-icon-btn .material-symbols-outlined {
    font-size: 22px;
    font-variation-settings:
      'FILL' 0,
      'wght' 400,
      'GRAD' 0,
      'opsz' 24;
  }

  .fip-map-rate-label {
    font-size: 9px;
    font-variant-numeric: tabular-nums;
    margin-top: -2px;
  }

  .fip-map-play-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border: none;
    border-radius: 50%;
    padding: 0;
    cursor: pointer;
    flex-shrink: 0;
    background: var(--fip-accent-gradient);
    color: var(--fip-on-accent);
    box-shadow: 0 1px 4px color-mix(in srgb, var(--fip-accent-ring) 35%, transparent);
  }

  .fip-map-play-btn:hover {
    filter: brightness(1.06);
  }

  .fip-map-play-icon {
    font-size: 28px;
    font-variation-settings:
      'FILL' 1,
      'wght' 500,
      'GRAD' 0,
      'opsz' 24;
  }

  .fip-map-popover-backdrop {
    position: fixed;
    inset: 0;
    z-index: 50;
    background: transparent;
  }

  .fip-map-popover {
    position: absolute;
    z-index: 60;
    left: 50%;
    transform: translateX(-50%);
    background: var(--fip-surface);
    border: 1px solid color-mix(in srgb, var(--fip-muted) 22%, transparent);
    border-radius: 10px;
    padding: 8px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  }

  .fip-map-popover-speed {
    bottom: 100%;
    margin-bottom: 6px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 88px;
  }

  .fip-map-popover-speed button {
    border: none;
    border-radius: 6px;
    padding: 8px 12px;
    background: var(--fip-control-bg);
    color: var(--fip-text);
    font: inherit;
    font-size: 12px;
    cursor: pointer;
    text-align: center;
  }

  .fip-map-popover-speed button:hover {
    background: var(--fip-control-hover);
  }

  .fip-map-popover-active {
    outline: 1px solid var(--fip-accent-ring);
  }

  .fip-map-popover-playlist {
    bottom: 100%;
    margin-bottom: 6px;
    max-width: 260px;
    font-size: 12px;
  }

  .fip-map-playlist-heading {
    margin: 0 0 6px;
    font-weight: 600;
    font-size: 11px;
    color: var(--fip-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .fip-map-playlist-page {
    margin: 0 0 8px;
    color: var(--fip-text);
    line-height: 1.35;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .fip-map-playlist-hint {
    margin: 0 0 10px;
    font-size: 11px;
    color: var(--fip-muted);
    line-height: 1.4;
  }

  .fip-map-popover-close {
    width: 100%;
    border: none;
    border-radius: 8px;
    padding: 8px;
    background: var(--fip-control-bg);
    color: var(--fip-text);
    font: inherit;
    font-size: 12px;
    cursor: pointer;
  }

  .fip-map-popover-close:hover {
    background: var(--fip-control-hover);
  }
</style>
