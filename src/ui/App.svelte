<script lang="ts">
  import type { AiProviderId, Surface } from "../messages/protocol";
  import { sendToBackground } from "../messages/bridge";
  import {
    DEFAULT_FIND_OPTIONS,
    DEFAULT_SETTINGS,
    type FindResult,
    type IndexTerm,
    type PageInfoMeta,
    type SemanticSnippet,
    type StoredSettings,
    type ColorTheme,
    type TocEntry,
  } from "../messages/protocol";
  import { presetForProvider } from "./ai-providers";
  import MainTopBar from "./MainTopBar.svelte";
  import PlaylistScreen from "./PlaylistScreen.svelte";
  import SettingsScreen from "./SettingsScreen.svelte";
  import PageInfo from "./PageInfo.svelte";
  import DocumentMap from "./DocumentMap.svelte";
  import SummaryPage from "./SummaryPage.svelte";
  import TopicsPage from "./TopicsPage.svelte";
  import SnippetsPage from "./SnippetsPage.svelte";
  import ExplorePage from "./ExplorePage.svelte";
  import { onMount } from "svelte";
  import {
    getDefaultTemplates,
    saveTemplatesToStorage,
    type PromptTemplate,
  } from "./templates";
  import { TtsPlayback, formatListenTime } from "./tts-playback";
  import { isValidSummaryStrategyId } from "./summary-strategies";

  const { surface }: { surface: Surface } = $props();

  const CUSTOM_MODEL = "__custom__";
  /** Pre-rename storage key; migrated on load, removed on save. */
  const LEGACY_API_KEY_STORAGE = "openaiKey";

  let connected = $state(false);
  /** Active tab URL from last successful ping (drives auto-summary). */
  let activePageUrl = $state("");
  let error = $state<string | null>(null);
  let result = $state<FindResult | null>(null);
  let query = $state("");
  let preferredSurface = $state<Surface>(DEFAULT_SETTINGS.preferredSurface);
  let screen = $state<"main" | "settings" | "playlist">("main");
  let aiEnabled = $state(false);
  let apiKey = $state("");
  let aiProvider = $state<AiProviderId>(DEFAULT_SETTINGS.aiProvider);
  let apiBaseUrl = $state(DEFAULT_SETTINGS.apiBaseUrl);
  let aiModel = $state(DEFAULT_SETTINGS.aiModel);
  let colorTheme = $state<ColorTheme>(DEFAULT_SETTINGS.colorTheme);
  let summaryStrategyId = $state(DEFAULT_SETTINGS.summaryStrategyId);
  let summaryCustomPrompt = $state(DEFAULT_SETTINGS.summaryCustomPrompt);
  let templates = $state<PromptTemplate[]>(getDefaultTemplates());
  let selectedTemplateIds = $state<Set<string>>(new Set());
  let activePage = $state(0);
  let semanticLoading = $state(false);
  let semanticError = $state<string | null>(null);
  let semanticResults = $state<SemanticSnippet[]>([]);

  let listenElapsed = $state(0);
  let listenTotal = $state(0);
  let ttsPlaying = $state(false);
  let playbackRate = $state(1);
  let playbackScrollRatio = $state<number | null>(null);
  let listenPageTitle = $state("");

  function emptyPageInfo(): PageInfoMeta {
    return {
      title: "",
      url: "",
      documentImageUrl: "",
      faviconUrl: "",
      authorName: "",
      authorImageUrl: "",
      publishedAt: "",
    };
  }

  let pageInfo = $state<PageInfoMeta>(emptyPageInfo());

  let tts: TtsPlayback | null = null;

  const elapsedFormatted = $derived(formatListenTime(listenElapsed));
  const totalFormatted = $derived(formatListenTime(listenTotal));

  const exploreSiteLabel = $derived.by(() => {
    const u = (pageInfo.url || activePageUrl).trim();
    if (!u) return "";
    try {
      return new URL(u).hostname;
    } catch {
      return "";
    }
  });

  const tabs = [
    { label: "Summary", icon: "overview" },
    { label: "Topics", icon: "topic" },
    { label: "Highlights", icon: "ink_highlighter" },
    { label: "Related", icon: "web_stories" },
  ] as const;

  async function loadSettings() {
    const r = await chrome.storage.local.get([
      ...Object.keys(DEFAULT_SETTINGS),
      LEGACY_API_KEY_STORAGE,
      "fip_templates",
      "fip_template_selection",
    ]);
    const s = { ...DEFAULT_SETTINGS, ...r } as StoredSettings & {
      fip_templates?: string;
      fip_template_selection?: string;
    };
    preferredSurface = s.preferredSurface;
    aiEnabled = s.aiEnabled;
    {
      const raw = r as Record<string, unknown>;
      const fromNew =
        "apiKey" in raw && typeof raw.apiKey === "string"
          ? (raw.apiKey as string)
          : undefined;
      const fromLegacy =
        LEGACY_API_KEY_STORAGE in raw &&
        typeof raw[LEGACY_API_KEY_STORAGE] === "string"
          ? (raw[LEGACY_API_KEY_STORAGE] as string)
          : undefined;
      apiKey = fromNew !== undefined ? fromNew : (fromLegacy ?? "");
    }
    const p = s.aiProvider;
    aiProvider =
      p === "openai" || p === "gemini" || p === "anthropic" || p === "kimi"
        ? p
        : DEFAULT_SETTINGS.aiProvider;
    apiBaseUrl = s.apiBaseUrl ?? DEFAULT_SETTINGS.apiBaseUrl;
    aiModel = s.aiModel ?? DEFAULT_SETTINGS.aiModel;
    colorTheme = s.colorTheme ?? DEFAULT_SETTINGS.colorTheme;
    const sid = s.summaryStrategyId;
    summaryStrategyId =
      typeof sid === "string" && isValidSummaryStrategyId(sid)
        ? sid
        : DEFAULT_SETTINGS.summaryStrategyId;
    const sc = s.summaryCustomPrompt;
    summaryCustomPrompt =
      typeof sc === "string" ? sc : DEFAULT_SETTINGS.summaryCustomPrompt;
    if (r.fip_templates) {
      try {
        templates = JSON.parse(r.fip_templates as string) as PromptTemplate[];
      } catch {
        templates = getDefaultTemplates();
        await saveTemplatesToStorage(templates);
      }
    } else {
      templates = getDefaultTemplates();
      await saveTemplatesToStorage(templates);
    }
    if (r.fip_template_selection) {
      try {
        const ids = JSON.parse(r.fip_template_selection as string) as string[];
        selectedTemplateIds = new Set(ids);
      } catch {
        selectedTemplateIds = new Set(templates.slice(0, 2).map((t) => t.id));
      }
    } else {
      selectedTemplateIds = new Set(templates.slice(0, 2).map((t) => t.id));
    }
  }

  onMount(() => {
    tts = new TtsPlayback({
      onProgress: (elapsed, total) => {
        listenElapsed = elapsed;
        listenTotal = total;
      },
      onScrollSync: (ratio) => {
        playbackScrollRatio = ratio;
        void (async () => {
          const r = await sendToBackground({ type: "SCROLL_TO_RATIO", ratio });
          if (r.ok !== false && "result" in r) result = r.result;
        })();
      },
      onState: (playing) => {
        ttsPlaying = playing;
      },
    });
    void tts.initRateFromStorage().then(() => {
      if (tts) playbackRate = tts.getRate();
    });
    void loadSettings();
    void ping();
    return () => {
      tts?.destroy();
      tts = null;
    };
  });

  /** Debounced FIND when query changes */
  $effect(() => {
    if (!connected) return;
    const q = query;
    const id = setTimeout(() => {
      void runFindDebounced(q);
    }, 200);
    return () => clearTimeout(id);
  });

  async function runFindDebounced(q: string) {
    error = null;
    const r = await sendToBackground({
      type: "FIND",
      query: q,
      options: DEFAULT_FIND_OPTIONS,
    });
    if (r.ok === false) {
      error = r.error;
      result = null;
      return;
    }
    if ("result" in r) result = r.result;
  }

  async function ping() {
    error = null;
    const r = await sendToBackground({ type: "PING", source: surface });
    if (r.ok === false) {
      connected = false;
      activePageUrl = "";
      error = r.error;
      return;
    }
    if ("tabId" in r && "url" in r) {
      connected = true;
      activePageUrl = r.url;
      void refreshIndexSnapshot();
    }
  }

  function applyYoutubeSections(toc: TocEntry[]) {
    if (!result) return;
    result = { ...result, toc };
  }

  async function refreshIndexSnapshot() {
    tts?.stop();
    tts?.setChunks([]);
    listenPageTitle = "";
    listenElapsed = 0;
    listenTotal = 0;
    playbackScrollRatio = null;
    pageInfo = emptyPageInfo();
    const r = await sendToBackground({ type: "BUILD_INDEX_ONLY" });
    if (r.ok !== false && "result" in r) {
      result = r.result;
      const pi = await sendToBackground({ type: "GET_PAGE_INFO" });
      if (pi.ok === true && "documentImageUrl" in pi) {
        pageInfo = {
          title: pi.title,
          url: pi.url,
          documentImageUrl: pi.documentImageUrl,
          faviconUrl: pi.faviconUrl,
          authorName: pi.authorName,
          authorImageUrl: pi.authorImageUrl,
          publishedAt: pi.publishedAt,
        };
      }
      void preloadListenChunks();
    }
  }

  async function preloadListenChunks(): Promise<void> {
    if (!tts || !connected) return;
    if (tts.hasContent()) return;
    const r = await sendToBackground({ type: "GET_READING_CHUNKS" });
    if (r.ok === false || !("chunks" in r)) return;
    tts.setChunks(r.chunks);
    listenPageTitle = r.title;
    listenTotal = tts.getTotalSeconds();
    listenElapsed = 0;
  }

  async function findNext() {
    const r = await sendToBackground({ type: "FIND_NEXT" });
    if (r.ok !== false && "result" in r) result = r.result;
  }

  async function findPrev() {
    const r = await sendToBackground({ type: "FIND_PREV" });
    if (r.ok !== false && "result" in r) result = r.result;
  }

  async function onMapClick(ratio: number) {
    const r = await sendToBackground({ type: "SCROLL_TO_RATIO", ratio });
    if (r.ok !== false && "result" in r) result = r.result;
  }

  async function jumpToTerm(term: IndexTerm) {
    const r = await sendToBackground({
      type: "SCROLL_TO_RATIO",
      ratio: term.scrollRatio,
    });
    if (r.ok !== false && "result" in r) result = r.result;
  }

  async function setPreferredSurface(s: Surface) {
    preferredSurface = s;
    await chrome.storage.local.set({ preferredSurface: s });
    await sendToBackground({ type: "SET_PREFERRED_SURFACE", surface: s });
  }

  async function saveSettings() {
    await chrome.storage.local.set({
      apiKey,
      aiEnabled,
      aiProvider,
      apiBaseUrl: apiBaseUrl.trim(),
      aiModel: aiModel.trim(),
      colorTheme,
      summaryStrategyId,
      summaryCustomPrompt,
    });
    void chrome.storage.local.remove(LEGACY_API_KEY_STORAGE);
    screen = "main";
  }

  function applyAiProvider(id: AiProviderId) {
    aiProvider = id;
    const preset = presetForProvider(id);
    apiBaseUrl = preset.apiBaseUrl;
    aiModel = preset.defaultModel;
  }

  const modelIdsForProvider = $derived(
    presetForProvider(aiProvider).models.map((m) => m.id),
  );
  const modelPickerSelect = $derived(
    modelIdsForProvider.includes(aiModel) ? aiModel : CUSTOM_MODEL,
  );

  async function openSidePanelHere() {
    try {
      const w = await chrome.windows.getCurrent();
      if (w.id !== undefined) await chrome.sidePanel.open({ windowId: w.id });
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  function toggleTemplate(id: string) {
    const next = new Set(selectedTemplateIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    selectedTemplateIds = next;
    void chrome.storage.local.set({
      fip_template_selection: JSON.stringify([...next]),
    });
  }

  async function runSemanticExtract() {
    semanticLoading = true;
    semanticError = null;
    semanticResults = [];
    try {
      const ex = await sendToBackground({
        type: "GET_PAGE_EXCERPTS",
        maxChars: 12000,
        maxParagraphs: 24,
      });
      if (ex.ok === false) {
        semanticError = ex.error;
        return;
      }
      if (!("excerpts" in ex)) {
        semanticError = "No excerpts";
        return;
      }
      const { runSemanticExtraction } = await import("./openai");
      const picked = templates.filter((t) => selectedTemplateIds.has(t.id));
      semanticResults = await runSemanticExtraction({
        query,
        excerpts: ex.excerpts,
        pageTitle: ex.title,
        pageUrl: ex.url,
        apiKey,
        apiBaseUrl,
        aiModel,
        aiProvider,
        templates: picked,
      });
    } catch (e) {
      semanticError = e instanceof Error ? e.message : String(e);
    } finally {
      semanticLoading = false;
    }
  }

  const hasKey = $derived(!!apiKey.trim());

  async function ensureReadingChunks(): Promise<boolean> {
    if (!tts) return false;
    if (tts.hasContent()) return true;
    const r = await sendToBackground({ type: "GET_READING_CHUNKS" });
    if (r.ok === false || !("chunks" in r)) {
      error = r.ok === false ? r.error : "Could not load page text";
      return false;
    }
    error = null;
    tts.setChunks(r.chunks);
    listenPageTitle = r.title;
    listenTotal = tts.getTotalSeconds();
    listenElapsed = 0;
    playbackScrollRatio = r.chunks[0]?.scrollRatio ?? null;
    return true;
  }

  async function toggleListenPlayback() {
    if (!tts) return;
    if (tts.isPlaying()) {
      tts.pause();
      return;
    }
    if (tts.isPaused()) {
      tts.play();
      return;
    }
    if (!tts.hasContent()) {
      const ok = await ensureReadingChunks();
      if (!ok) return;
    }
    tts.play();
  }

  async function setListenRate(rate: number) {
    if (!tts) return;
    await tts.setRate(rate);
    playbackRate = tts.getRate();
    listenTotal = tts.getTotalSeconds();
  }

  async function setSummaryStrategy(id: string) {
    summaryStrategyId = id;
    await chrome.storage.local.set({ summaryStrategyId: id });
  }

  async function saveSummaryCustomPrompt(text: string) {
    summaryCustomPrompt = text;
    await chrome.storage.local.set({ summaryCustomPrompt: text });
  }

  $effect(() => {
    document.documentElement.dataset.fipTheme = colorTheme;
  });
</script>

<div class="fip-shell fip-surface-{surface}" data-fip-theme={colorTheme}>
  {#if screen === "settings"}
    <SettingsScreen
      onBack={() => (screen = "main")}
      {preferredSurface}
      onPreferredSurfaceChange={(s) => void setPreferredSurface(s)}
      bind:colorTheme
      bind:aiEnabled
      {aiProvider}
      onAiProviderChange={applyAiProvider}
      {modelPickerSelect}
      bind:aiModel
      bind:apiBaseUrl
      bind:apiKey
      onSave={() => void saveSettings()}
    />
  {:else if screen === "playlist"}
    <PlaylistScreen
      onBack={() => (screen = "main")}
      queueTitle={listenPageTitle || pageInfo.title}
      pageUrl={pageInfo.url || activePageUrl}
    />
  {:else if !connected}
    <p class="fip-banner error" role="status">
      {#if error}
        {error} — try refreshing the page or use a normal web tab (not chrome://).
      {:else}
        Connecting…
      {/if}
      <button type="button" class="fip-btn link" onclick={() => void ping()}
        >Retry</button
      >
    </p>
  {:else}
    <MainTopBar
      bind:query
      {surface}
      matchCount={result?.matchCount ?? 0}
      onNext={() => void findNext()}
      onPrev={() => void findPrev()}
      onOpenSidePanel={() => void openSidePanelHere()}
      onOpenSettings={() => (screen = "settings")}
      onOpenPlaylist={() => (screen = "playlist")}
    />

    {#if result}
      <PageInfo
        title={pageInfo.title || listenPageTitle}
        documentImageUrl={pageInfo.documentImageUrl}
        faviconUrl={pageInfo.faviconUrl}
        authorName={pageInfo.authorName}
        authorImageUrl={pageInfo.authorImageUrl}
        publishedAt={pageInfo.publishedAt}
        playing={ttsPlaying}
        {playbackRate}
        onCoverClick={() => void toggleListenPlayback()}
        onPlaybackRate={(r) => void setListenRate(r)}
        onPlayNext={() => {}}
        onAddToQueue={() => {}}
        onSave={() => {}}
        onShare={() => {}}
      />
      <DocumentMap
        {result}
        {surface}
        onSegmentClick={onMapClick}
        {elapsedFormatted}
        {totalFormatted}
        {playbackScrollRatio}
      />
    {:else}
      <p class="fip-hint">Loading page index…</p>
    {/if}

    {#if result?.regexError}
      <p class="fip-soft-error">Regex error: {result.regexError}</p>
    {/if}

    <div class="fip-main-stack">
      <div class="fip-carousel-wrap">
        <div
          class="fip-carousel-track"
          style="transform: translateX(-{activePage * 25}%)"
        >
          <div class="fip-page">
            <SummaryPage
              {aiEnabled}
              {apiKey}
              {apiBaseUrl}
              {aiModel}
              {aiProvider}
              {hasKey}
              {connected}
              pageUrl={activePageUrl}
              {summaryStrategyId}
              {summaryCustomPrompt}
              onSummaryStrategyChange={(id) => void setSummaryStrategy(id)}
              onSummaryCustomPromptChange={(text) =>
                void saveSummaryCustomPrompt(text)}
              onYoutubeToc={applyYoutubeSections}
            />
          </div>
          <div class="fip-page">
            <TopicsPage
              {result}
              onHeadingPick={(ratio) => void onMapClick(ratio)}
              onTermPick={(t) => void jumpToTerm(t)}
            />
          </div>
          <div class="fip-page">
            <SnippetsPage
              {templates}
              {selectedTemplateIds}
              {aiEnabled}
              {apiKey}
              {apiBaseUrl}
              {aiModel}
              {hasKey}
              loading={semanticLoading}
              err={semanticError}
              results={semanticResults}
              onToggleTemplate={toggleTemplate}
              onRun={runSemanticExtract}
            />
          </div>
          <div class="fip-page">
            <ExplorePage
              pageTitle={pageInfo.title || listenPageTitle}
              pageUrl={pageInfo.url || activePageUrl}
              siteLabel={exploreSiteLabel}
            />
          </div>
        </div>
      </div>

      <nav class="fip-tabbar" aria-label="Main views">
        {#each tabs as tab, i}
          <button
            type="button"
            class:fip-tab-active={activePage === i}
            class="fip-tab"
            onclick={() => (activePage = i)}
          >
            <span
              class="material-symbols-outlined fip-tab-icon"
              aria-hidden="true">{tab.icon}</span
            >
            <span class="fip-tab-label">{tab.label}</span>
          </button>
        {/each}
      </nav>
    </div>
  {/if}
</div>

<style>
  /* Moss — dark sage / forest pastels */
  .fip-shell[data-fip-theme="moss"] {
    --fip-bg: #141916;
    --fip-surface: #1c221e;
    --fip-text: #e6ebe7;
    --fip-muted: #8b968f;
    --fip-danger: #e07070;
    --fip-link: #9fc9a8;
    --fip-input-bg: #121814;
    --fip-control-bg: #232b26;
    --fip-control-hover: #2d3831;
    --fip-accent-soft: #2f4238;
    --fip-accent-ring: #6d9a7e;
    --fip-accent-gradient: linear-gradient(180deg, #6d9078, #4d6b56);
    --fip-on-accent: #f4faf6;
    --fip-map-track: #eef1ec;
    --fip-map-edge: rgba(40, 55, 45, 0.22);
    --fip-map-fill-top: #7a9d84;
    --fip-map-fill-bot: #4f6b58;
    --fip-map-marker: rgba(90, 120, 100, 0.55);
    --fip-map-cursor: #c87848;
    --fip-map-dot: #7a9d84;
    --fip-map-dot-active: #5fcf8f;
    --fip-map-playback: #7eb8ff;
  }

  /* Ember — dusty rose / warm clay */
  .fip-shell[data-fip-theme="ember"] {
    --fip-bg: #1a1513;
    --fip-surface: #231e1b;
    --fip-text: #f0e8e4;
    --fip-muted: #a89890;
    --fip-danger: #e08078;
    --fip-link: #e8b4a0;
    --fip-input-bg: #140f0d;
    --fip-control-bg: #2e2522;
    --fip-control-hover: #3a312d;
    --fip-accent-soft: #3d302c;
    --fip-accent-ring: #c49a7a;
    --fip-accent-gradient: linear-gradient(180deg, #c49a7a, #8f6a52);
    --fip-on-accent: #fffaf7;
    --fip-map-track: #f0ece9;
    --fip-map-edge: rgba(70, 45, 35, 0.2);
    --fip-map-fill-top: #d4a088;
    --fip-map-fill-bot: #8f6048;
    --fip-map-marker: rgba(140, 95, 75, 0.5);
    --fip-map-cursor: #e87048;
    --fip-map-dot: #c49078;
    --fip-map-dot-active: #ffb090;
    --fip-map-playback: #88b0ff;
  }

  /* Clay — warm gray / ochre */
  .fip-shell[data-fip-theme="clay"] {
    --fip-bg: #181614;
    --fip-surface: #201d1a;
    --fip-text: #ece8e3;
    --fip-muted: #9e968c;
    --fip-danger: #d87868;
    --fip-link: #d4c090;
    --fip-input-bg: #110f0d;
    --fip-control-bg: #2a2622;
    --fip-control-hover: #36312b;
    --fip-accent-soft: #3a342c;
    --fip-accent-ring: #b8a07a;
    --fip-accent-gradient: linear-gradient(180deg, #b8a07a, #7d7054);
    --fip-on-accent: #1c1a16;
    --fip-map-track: #edeae4;
    --fip-map-edge: rgba(55, 50, 40, 0.2);
    --fip-map-fill-top: #c4b090;
    --fip-map-fill-bot: #807058;
    --fip-map-marker: rgba(110, 100, 80, 0.5);
    --fip-map-cursor: #d89850;
    --fip-map-dot: #b8a888;
    --fip-map-dot-active: #f0d8a0;
    --fip-map-playback: #8ac0ff;
  }

  .fip-shell {
    font-family:
      ui-sans-serif,
      system-ui,
      -apple-system,
      Segoe UI,
      Roboto,
      sans-serif;
    background: var(--fip-bg);
    color: var(--fip-text);
    --fip-radius: 10px;
    min-width: 280px;
    max-width: 100%;
    min-height: 120px;
    box-sizing: border-box;
    padding: 10px 10px 12px;
    font-size: 13px;
    line-height: 1.4;
  }

  .fip-shell.fip-surface-sidepanel {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .fip-shell.fip-surface-sidepanel .fip-main-stack {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  .fip-shell.fip-surface-sidepanel .fip-carousel-wrap {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .fip-shell.fip-surface-sidepanel .fip-carousel-track {
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: stretch;
  }

  .fip-shell.fip-surface-sidepanel .fip-page {
    min-height: 0;
    align-self: stretch;
    display: flex;
    flex-direction: column;
  }

  .fip-surface-sidepanel {
    min-width: 300px;
    min-height: 280px;
  }

  .fip-hint {
    color: var(--fip-muted);
    font-size: 11px;
    margin: 0;
  }

  .fip-muted {
    margin: 0;
    font-size: 12px;
    color: var(--fip-muted);
  }

  .fip-banner {
    margin: 0 0 10px;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 12px;
    background: var(--fip-surface);
  }

  .fip-banner.error {
    color: #ffc8c3;
    background: color-mix(in srgb, var(--fip-danger) 22%, var(--fip-surface));
  }

  .fip-soft-error {
    margin: 4px 0 6px;
    font-size: 11px;
    color: var(--fip-danger);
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

  .fip-btn.primary {
    background: var(--fip-accent-gradient);
    color: var(--fip-on-accent);
  }

  .fip-btn.ghost {
    background: transparent;
  }

  .fip-btn.link {
    background: none;
    color: var(--fip-link);
    padding: 0 0 0 8px;
    display: inline;
  }

  .fip-tabbar {
    display: flex;
    gap: 6px;
    padding-top: 10px;
    border-top: 1px solid color-mix(in srgb, var(--fip-muted) 28%, transparent);
    overflow-x: auto;
    scrollbar-width: thin;
  }

  .fip-tab {
    flex: 1;
    min-width: 0;
    border: none;
    border-radius: 8px;
    padding: 6px 4px 8px;
    font: inherit;
    font-size: 10px;
    background: transparent;
    color: var(--fip-muted);
    cursor: pointer;
    white-space: nowrap;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }

  .fip-tab:hover {
    background: transparent;
    color: var(--fip-text);
  }

  .fip-tab:focus-visible {
    outline: none;
    box-shadow: 0 0 0 1px
      color-mix(in srgb, var(--fip-accent-ring) 45%, transparent);
    border-radius: 8px;
  }

  .fip-tab-icon {
    font-size: 22px;
    line-height: 1;
    font-variation-settings:
      "FILL" 0,
      "wght" 400,
      "GRAD" 0,
      "opsz" 24;
  }

  .fip-tab-label {
    display: block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .fip-tab-active {
    background: transparent;
    color: var(--fip-text);
    font-weight: 600;
    box-shadow: none;
  }

  .fip-tab-active .fip-tab-icon {
    font-variation-settings:
      "FILL" 0,
      "wght" 500,
      "GRAD" 0,
      "opsz" 24;
  }

  .fip-carousel-wrap {
    overflow: hidden;
    width: 100%;
  }

  .fip-carousel-track {
    display: flex;
    width: 400%;
    transition: transform 0.22s ease;
  }

  .fip-page {
    flex: 0 0 25%;
    box-sizing: border-box;
    padding-right: 6px;
    min-height: 140px;
  }
</style>
