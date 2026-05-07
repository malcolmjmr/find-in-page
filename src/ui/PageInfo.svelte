<script lang="ts">
  const SPEED_PRESETS = [0.75, 1, 1.25, 1.5, 2] as const

  let {
    title,
    documentImageUrl,
    faviconUrl,
    authorName,
    authorImageUrl,
    publishedAt,
    playing,
    playbackRate,
    onCoverClick,
    onPlaybackRate,
    onPlayNext,
    onAddToQueue,
    onSave,
    onShare,
  }: {
    title: string
    documentImageUrl: string
    faviconUrl: string
    authorName: string
    authorImageUrl: string
    publishedAt: string
    playing: boolean
    playbackRate: number
    onCoverClick: () => void
    onPlaybackRate: (rate: number) => void
    onPlayNext?: () => void
    onAddToQueue?: () => void
    onSave?: () => void
    onShare?: () => void
  } = $props()

  let menuOpen = $state(false)
  let speedPaneOpen = $state(false)

  const coverSrc = $derived(documentImageUrl || faviconUrl)
  const displayTitle = $derived(title.trim() || 'Untitled page')

  const dateLabel = $derived.by(() => {
    const raw = publishedAt.trim()
    if (!raw) return ''
    const d = new Date(raw)
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    }
    return raw
  })

  function toggleMenu(e: MouseEvent) {
    e.stopPropagation()
    if (menuOpen) {
      menuOpen = false
      speedPaneOpen = false
    } else {
      menuOpen = true
    }
  }

  function closeMenu() {
    menuOpen = false
    speedPaneOpen = false
  }

  function runMenu(fn?: () => void) {
    closeMenu()
    fn?.()
  }

  function openSpeedPane(e: MouseEvent) {
    e.stopPropagation()
    speedPaneOpen = true
  }

  function backFromSpeedPane(e: MouseEvent) {
    e.stopPropagation()
    speedPaneOpen = false
  }

  function pickSpeed(rate: number) {
    onPlaybackRate(rate)
    closeMenu()
  }
</script>

<div class="fip-page-info" class:fip-page-info-menu-open={menuOpen}>
  <div class="fip-page-info-row">
    <button
      type="button"
      class="fip-page-info-cover"
      onclick={onCoverClick}
      title={playing ? 'Pause' : 'Play'}
      aria-label={playing ? 'Pause listening' : 'Play listening'}
    >
      {#if coverSrc}
        <img class="fip-page-info-cover-img" src={coverSrc} alt="" decoding="async" />
      {:else}
        <span class="fip-page-info-cover-placeholder material-symbols-outlined" aria-hidden="true"
          >article</span
        >
      {/if}
      <span class="fip-page-info-cover-scrim" aria-hidden="true"></span>
      <span class="fip-page-info-cover-play material-symbols-outlined" aria-hidden="true">
        {playing ? 'pause' : 'play_arrow'}
      </span>
    </button>

    <div class="fip-page-info-text">
      <h2 class="fip-page-info-title">{displayTitle}</h2>

      <div class="fip-page-info-pub-row">
        <div class="fip-page-info-pub-main">
          {#if authorImageUrl}
            <img
              class="fip-page-info-avatar"
              src={authorImageUrl}
              alt=""
              decoding="async"
            />
          {/if}
          <div class="fip-page-info-pub-text">
            {#if authorName.trim()}
              <span class="fip-page-info-author">{authorName}</span>
            {/if}
            {#if dateLabel}
              <span class="fip-page-info-date">{dateLabel}</span>
            {/if}
          </div>
        </div>

        <div class="fip-page-info-more-wrap">
          <div class="fip-page-info-more-slot">
            <button
              type="button"
              class="fip-page-info-more"
              onclick={toggleMenu}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="More actions"
            >
              <span class="material-symbols-outlined" aria-hidden="true">more_horiz</span>
            </button>
          </div>

          {#if menuOpen}
            <div class="fip-page-info-backdrop" role="presentation" onclick={closeMenu}></div>
            <div class="fip-page-info-menu" role="menu" aria-label="Page actions">
              {#if speedPaneOpen}
                <button
                  type="button"
                  class="fip-page-info-menu-item fip-page-info-menu-back"
                  onclick={backFromSpeedPane}
                >
                  <span class="material-symbols-outlined fip-page-info-menu-ic" aria-hidden="true"
                    >arrow_back</span
                  >
                  <span>Playback speed</span>
                </button>
                <div class="fip-page-info-speed-presets" role="group" aria-label="Speed presets">
                  {#each SPEED_PRESETS as sp}
                    <button
                      type="button"
                      class="fip-page-info-speed-btn"
                      class:fip-page-info-speed-active={Math.abs(playbackRate - sp) < 0.01}
                      onclick={() => pickSpeed(sp)}
                    >
                      {sp}x
                    </button>
                  {/each}
                </div>
              {:else}
                <button
                  type="button"
                  class="fip-page-info-menu-item"
                  role="menuitem"
                  onclick={openSpeedPane}
                >
                  <span>Playback speed</span>
                  <span class="fip-page-info-menu-speed-trail">
                    <span class="fip-page-info-rate-label">{playbackRate}x</span>
                    <span class="material-symbols-outlined fip-page-info-menu-ic" aria-hidden="true"
                      >speed</span
                    >
                  </span>
                </button>
                <button
                  type="button"
                  class="fip-page-info-menu-item"
                  role="menuitem"
                  onclick={() => runMenu(onPlayNext)}
                >
                  <span>Play Next</span>
                  <span class="material-symbols-outlined fip-page-info-menu-ic" aria-hidden="true"
                    >skip_next</span
                  >
                </button>
                <button
                  type="button"
                  class="fip-page-info-menu-item"
                  role="menuitem"
                  onclick={() => runMenu(onAddToQueue)}
                >
                  <span>Add to Queue</span>
                  <span class="material-symbols-outlined fip-page-info-menu-ic" aria-hidden="true"
                    >playlist_add</span
                  >
                </button>
                <button
                  type="button"
                  class="fip-page-info-menu-item"
                  role="menuitem"
                  onclick={() => runMenu(onSave)}
                >
                  <span>Save</span>
                  <span class="material-symbols-outlined fip-page-info-menu-ic" aria-hidden="true"
                    >bookmark_add</span
                  >
                </button>
                <button
                  type="button"
                  class="fip-page-info-menu-item"
                  role="menuitem"
                  onclick={() => runMenu(onShare)}
                >
                  <span>Share</span>
                  <span class="material-symbols-outlined fip-page-info-menu-ic" aria-hidden="true"
                    >share</span
                  >
                </button>
              {/if}
            </div>
          {/if}
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .fip-page-info {
    position: relative;
    margin-bottom: 10px;
  }

  .fip-page-info-row {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    min-width: 0;
  }

  .fip-page-info-cover {
    position: relative;
    flex-shrink: 0;
    width: 72px;
    height: 72px;
    padding: 0;
    border: none;
    border-radius: 10px;
    overflow: hidden;
    cursor: pointer;
    background: var(--fip-control-bg);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fip-muted) 22%, transparent);
  }

  .fip-page-info-cover-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .fip-page-info-cover-placeholder {
    position: absolute;
    inset: 0;
    margin: auto;
    width: 36px;
    height: 36px;
    font-size: 36px;
    color: var(--fip-muted);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .fip-page-info-cover-scrim {
    position: absolute;
    inset: 0;
    background: color-mix(in srgb, var(--fip-bg) 45%, transparent);
    pointer-events: none;
    transition: background 0.15s ease;
  }

  .fip-page-info-cover:hover .fip-page-info-cover-scrim {
    background: color-mix(in srgb, var(--fip-bg) 58%, transparent);
  }

  .fip-page-info-cover-play {
    position: absolute;
    inset: 0;
    margin: auto;
    width: 40px;
    height: 40px;
    font-size: 40px;
    color: var(--fip-on-accent);
    display: flex;
    align-items: center;
    justify-content: center;
    text-shadow: 0 1px 6px color-mix(in srgb, var(--fip-bg) 85%, transparent);
    opacity: 0.28;
    pointer-events: none;
    transition: opacity 0.15s ease;
    font-variation-settings:
      'FILL' 1,
      'wght' 500,
      'GRAD' 0,
      'opsz' 24;
  }

  .fip-page-info-cover:hover .fip-page-info-cover-play {
    opacity: 0.92;
  }

  .fip-page-info-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .fip-page-info-title {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--fip-text);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .fip-page-info-pub-row {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 28px;
    min-width: 0;
  }

  .fip-page-info-pub-main {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1;
  }

  .fip-page-info-avatar {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    object-fit: cover;
    flex-shrink: 0;
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--fip-muted) 25%, transparent);
  }

  .fip-page-info-pub-text {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 10px;
    min-width: 0;
    font-size: 12px;
    line-height: 1.35;
    color: var(--fip-muted);
  }

  .fip-page-info-author {
    color: var(--fip-text);
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
  }

  .fip-page-info-date {
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
  }

  .fip-page-info-more-wrap {
    position: relative;
    flex-shrink: 0;
  }

  .fip-page-info-more-slot {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    width: 40px;
  }

  .fip-page-info-more {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 32px;
    padding: 0;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: var(--fip-muted);
    cursor: pointer;
    opacity: 0;
    pointer-events: none;
    transition:
      opacity 0.12s ease,
      background 0.12s ease,
      color 0.12s ease;
  }

  .fip-page-info:hover .fip-page-info-more,
  .fip-page-info-menu-open .fip-page-info-more {
    opacity: 1;
    pointer-events: auto;
  }

  .fip-page-info-more:hover,
  .fip-page-info-more:focus-visible {
    background: var(--fip-control-bg);
    color: var(--fip-text);
  }

  .fip-page-info-more .material-symbols-outlined {
    font-size: 22px;
  }

  .fip-page-info-backdrop {
    position: fixed;
    inset: 0;
    z-index: 50;
    background: transparent;
  }

  .fip-page-info-menu {
    position: absolute;
    z-index: 60;
    right: 0;
    top: 100%;
    margin-top: 4px;
    min-width: 200px;
    padding: 6px;
    border-radius: 10px;
    background: var(--fip-surface);
    border: 1px solid color-mix(in srgb, var(--fip-muted) 22%, transparent);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  }

  .fip-page-info-menu-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 10px 12px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: var(--fip-text);
    font: inherit;
    font-size: 13px;
    cursor: pointer;
    text-align: left;
  }

  .fip-page-info-menu-item:hover {
    background: var(--fip-control-bg);
  }

  .fip-page-info-menu-back {
    justify-content: flex-start;
    gap: 8px;
  }

  .fip-page-info-menu-speed-trail {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .fip-page-info-rate-label {
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--fip-muted);
  }

  .fip-page-info-speed-presets {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 4px 0 2px;
  }

  .fip-page-info-speed-btn {
    border: none;
    border-radius: 8px;
    padding: 10px 12px;
    background: var(--fip-control-bg);
    color: var(--fip-text);
    font: inherit;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    text-align: center;
  }

  .fip-page-info-speed-btn:hover {
    background: var(--fip-control-hover);
  }

  .fip-page-info-speed-active {
    outline: 1px solid var(--fip-accent-ring);
  }

  .fip-page-info-menu-ic {
    font-size: 20px;
    color: var(--fip-muted);
    font-variation-settings:
      'FILL' 0,
      'wght' 400,
      'GRAD' 0,
      'opsz' 24;
  }
</style>
