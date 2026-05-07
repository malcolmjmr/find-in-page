<script lang="ts">
  let {
    pageTitle,
    pageUrl,
    siteLabel,
  }: {
    pageTitle: string;
    pageUrl: string;
    siteLabel: string;
  } = $props();

  const displayTitle = $derived(pageTitle.trim() || "Untitled page");
  const showOpenLink = $derived(
    /^https?:\/\//i.test(pageUrl.trim()),
  );
</script>

<div class="fip-explore">
  <p class="fip-explore-lead">
    <strong>Related</strong> will surface articles and pages connected to what you are reading—same
    site, shared topics, and suggestions from across the web.
  </p>

  <section class="fip-explore-card" aria-labelledby="fip-explore-this-heading">
    <h3 id="fip-explore-this-heading" class="fip-explore-card-title">This page</h3>
    <p class="fip-explore-card-primary">{displayTitle}</p>
    {#if siteLabel}
      <p class="fip-explore-site">{siteLabel}</p>
    {/if}
    {#if pageUrl.trim()}
      <p class="fip-explore-url" title={pageUrl}>{pageUrl}</p>
    {/if}
    {#if showOpenLink}
      <a
        class="fip-explore-open"
        href={pageUrl.trim()}
        target="_blank"
        rel="noreferrer"
      >
        Open link
      </a>
    {/if}
  </section>

  <section class="fip-explore-soon" aria-labelledby="fip-explore-soon-heading">
    <h3 id="fip-explore-soon-heading" class="fip-explore-soon-title">Coming soon</h3>
    <ul class="fip-explore-soon-list">
      <li>Related articles and outbound links from this page</li>
      <li>More from this site and publication</li>
      <li>Reading list and cross-device queue</li>
    </ul>
  </section>

  <p class="fip-explore-tip fip-muted">
    Until then, use <strong>Summary</strong> for an overview, <strong>Topics</strong> for headings and
    terms, and <strong>Highlights</strong> for AI extractions.
  </p>
</div>

<style>
  .fip-explore {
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

  .fip-explore-lead {
    margin: 0;
    font-size: 12px;
    line-height: 1.5;
    color: var(--fip-text);
  }

  .fip-explore-lead strong {
    font-weight: 600;
    color: var(--fip-text);
  }

  .fip-explore-card {
    padding: 12px;
    border-radius: 10px;
    background: var(--fip-control-bg);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fip-muted) 18%, transparent);
  }

  .fip-explore-card-title {
    margin: 0 0 8px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--fip-muted);
  }

  .fip-explore-card-primary {
    margin: 0 0 6px;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.35;
    color: var(--fip-text);
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .fip-explore-site {
    margin: 0 0 6px;
    font-size: 12px;
    font-weight: 500;
    color: var(--fip-text);
  }

  .fip-explore-url {
    margin: 0 0 10px;
    font-size: 11px;
    line-height: 1.45;
    color: var(--fip-muted);
    word-break: break-all;
  }

  .fip-explore-open {
    display: inline-block;
    font-size: 12px;
    font-weight: 500;
    color: var(--fip-link);
    text-decoration: none;
  }

  .fip-explore-open:hover {
    text-decoration: underline;
  }

  .fip-explore-soon-title {
    margin: 0 0 8px;
    font-size: 13px;
    font-weight: 600;
    color: var(--fip-text);
  }

  .fip-explore-soon-list {
    margin: 0;
    padding-left: 18px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--fip-muted);
  }

  .fip-explore-soon-list li {
    margin-bottom: 4px;
  }

  .fip-explore-tip {
    margin: 0;
    font-size: 11px;
    line-height: 1.45;
    color: var(--fip-muted);
  }

  .fip-explore-tip strong {
    font-weight: 600;
    color: var(--fip-text);
  }

  .fip-muted {
    color: var(--fip-muted);
  }
</style>
