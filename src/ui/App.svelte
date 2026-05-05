<script lang="ts">
  import type { AiProviderId, Surface } from "../messages/protocol";
  import { sendToBackground } from "../messages/bridge";
  import {
    DEFAULT_FIND_OPTIONS,
    DEFAULT_SETTINGS,
    type FindResult,
    type IndexTerm,
    type SemanticSnippet,
    type StoredSettings,
    type ColorTheme,
    type TocEntry,
  } from "../messages/protocol";
  import { AI_PROVIDER_PRESETS, presetForProvider } from "./ai-providers";
  import SearchBar from "./SearchBar.svelte";
  import DocumentMap from "./DocumentMap.svelte";
  import IndexPanel from "./IndexPanel.svelte";
  import SummaryPage from "./SummaryPage.svelte";
  import SnippetsPage from "./SnippetsPage.svelte";
  import { onMount } from "svelte";
  import {
    getDefaultTemplates,
    saveTemplatesToStorage,
    type PromptTemplate,
  } from "./templates";
  import { TtsPlayback, formatListenTime } from "./tts-playback";
  import { isValidSummaryStrategyId } from "./summary-strategies";

  const { surface }: { surface: Surface } = $props();

  const AI_PROVIDER_ORDER = [
    "openai",
    "gemini",
    "anthropic",
    "kimi",
  ] as const satisfies readonly AiProviderId[];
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
  let screen = $state<"main" | "settings">("main");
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

  let tts: TtsPlayback | null = null;

  const elapsedFormatted = $derived(formatListenTime(listenElapsed));
  const totalFormatted = $derived(formatListenTime(listenTotal));

  const tabs = [
    { label: "Summary", icon: "overview" },
    { label: "Sections", icon: "segment" },
    { label: "Terms", icon: "dictionary" },
    { label: "Snippets", icon: "ink_highlighter" },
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
    const r = await sendToBackground({ type: "BUILD_INDEX_ONLY" });
    if (r.ok !== false && "result" in r) result = r.result;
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

  function seekListen(seconds: number) {
    tts?.seekBySeconds(seconds);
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
    <div class="fip-settings-screen">
      <div class="fip-settings-head">
        <button
          type="button"
          class="fip-btn ghost"
          onclick={() => (screen = "main")}>← Back</button
        >
      </div>

      <label class="fip-field">
        <span>Toolbar opens</span>
        <select
          value={preferredSurface}
          onchange={(e) =>
            void setPreferredSurface(
              (e.currentTarget as HTMLSelectElement).value as Surface,
            )}
        >
          <option value="popup">Popup</option>
          <option value="sidepanel">Side panel</option>
        </select>
      </label>
      <p class="fip-hint">
        Whether the toolbar icon opens this popup or the side panel.
      </p>

      <label class="fip-field">
        <span>Color theme</span>
        <select bind:value={colorTheme}>
          <option value="moss">Moss</option>
          <option value="ember">Ember</option>
          <option value="clay">Clay</option>
        </select>
      </label>

      <label class="fip-check">
        <input type="checkbox" bind:checked={aiEnabled} />
        Enable AI features
      </label>

      <label class="fip-field">
        <span>AI provider</span>
        <select
          value={aiProvider}
          onchange={(e) =>
            applyAiProvider(
              (e.currentTarget as HTMLSelectElement).value as AiProviderId,
            )}
        >
          {#each AI_PROVIDER_ORDER as id}
            <option value={id}>{AI_PROVIDER_PRESETS[id].label}</option>
          {/each}
        </select>
      </label>
      <p class="fip-hint">
        <a
          class="fip-settings-link"
          href={presetForProvider(aiProvider).apiKeyUrl}
          target="_blank"
          rel="noreferrer"
        >
          Get API key — {presetForProvider(aiProvider).label}
        </a>
      </p>

      <label class="fip-field">
        <span>Model</span>
        <select
          value={modelPickerSelect}
          onchange={(e) => {
            const v = (e.currentTarget as HTMLSelectElement).value;
            if (v === CUSTOM_MODEL) return;
            aiModel = v;
          }}
        >
          {#each presetForProvider(aiProvider).models as m}
            <option value={m.id}>{m.label}</option>
          {/each}
          <option value={CUSTOM_MODEL}>Custom model id…</option>
        </select>
      </label>
      {#if modelPickerSelect === CUSTOM_MODEL}
        <label class="fip-field">
          <span>Custom model id</span>
          <input type="text" bind:value={aiModel} autocomplete="off" />
        </label>
      {/if}

      {#if aiProvider === "openai" || aiProvider === "kimi"}
        <label class="fip-field">
          <span>API base URL</span>
          <input type="url" bind:value={apiBaseUrl} autocomplete="off" />
        </label>
        <p class="fip-hint">
          OpenAI-compatible root URL (no path after the host). For Kimi in
          mainland China you can use https://api.moonshot.cn.
        </p>
      {/if}

      <label class="fip-field">
        <span>API key</span>
        <input type="password" bind:value={apiKey} autocomplete="off" />
      </label>

      <button
        type="button"
        class="fip-btn primary"
        onclick={() => void saveSettings()}>Save</button
      >
    </div>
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
    <div class="fip-top-row">
      <div class="fip-search-wrap">
        <SearchBar
          bind:query
          {surface}
          onNext={() => void findNext()}
          onPrev={() => void findPrev()}
        />
      </div>
      <div class="fip-top-actions">
        {#if surface === "popup"}
          <button
            type="button"
            class="fip-icon-tool"
            onclick={() => void openSidePanelHere()}
            title="Open side panel"
          >
            <span
              class="material-symbols-outlined fip-icon-tool-ms"
              aria-hidden="true">dock_to_right</span
            >
          </button>
        {/if}
        <button
          type="button"
          class="fip-icon-tool"
          onclick={() => (screen = "settings")}
          title="Settings"
        >
          <span
            class="material-symbols-outlined fip-icon-tool-ms"
            aria-hidden="true">settings</span
          >
        </button>
      </div>
    </div>

    {#if result}
      <DocumentMap
        {result}
        {surface}
        onSegmentClick={onMapClick}
        {elapsedFormatted}
        {totalFormatted}
        playing={ttsPlaying}
        {playbackRate}
        {playbackScrollRatio}
        pageTitle={listenPageTitle}
        onPlayPause={() => void toggleListenPlayback()}
        onSeekBack={() => seekListen(-30)}
        onSeekForward={() => seekListen(30)}
        onPlaybackRate={(r) => void setListenRate(r)}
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
            summaryStrategyId={summaryStrategyId}
            summaryCustomPrompt={summaryCustomPrompt}
            onSummaryStrategyChange={(id) => void setSummaryStrategy(id)}
            onSummaryCustomPromptChange={(text) =>
              void saveSummaryCustomPrompt(text)}
            onYoutubeToc={applyYoutubeSections}
          />
        </div>
        <div class="fip-page">
          <div class="fip-section-body">
            {#if result?.toc?.length}
              <ul class="fip-toc-list">
                {#each result.toc as h}
                  <li
                    class="fip-toc-item"
                    style="padding-left: {Math.max(0, h.level - 2) * 8}px"
                  >
                    <button
                      type="button"
                      class="fip-link"
                      onclick={() => onMapClick(h.scrollRatio)}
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
        <div class="fip-page">
          <div class="fip-section-body">
            {#if result?.indexTerms?.length}
              <IndexPanel
                terms={result.indexTerms}
                onPick={(t) => void jumpToTerm(t)}
              />
            {:else}
              <p class="fip-muted">No distinctive terms yet.</p>
            {/if}
          </div>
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
      </div>
      </div>

      <nav class="fip-tabbar" aria-label="Page sections">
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

  .fip-shell.fip-surface-sidepanel .fip-section-body {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }

  .fip-shell.fip-surface-sidepanel .fip-toc-list {
    max-height: none;
    flex: 1;
    min-height: 0;
  }

  .fip-surface-sidepanel {
    min-width: 300px;
    min-height: 280px;
  }

  .fip-settings-screen {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .fip-settings-head {
    margin-bottom: 4px;
  }

  .fip-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 12px;
    color: var(--fip-muted);
  }

  .fip-field input,
  .fip-field select {
    background: var(--fip-input-bg);
    border: none;
    border-radius: 8px;
    padding: 8px 10px;
    color: var(--fip-text);
    font: inherit;
  }

  .fip-check {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--fip-text);
  }

  .fip-hint {
    color: var(--fip-muted);
    font-size: 11px;
    margin: 0;
  }

  .fip-settings-link {
    color: var(--fip-link);
    text-decoration: none;
  }

  .fip-settings-link:hover {
    text-decoration: underline;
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

  .fip-section-body {
    min-height: 120px;
  }

  .fip-toc-list {
    list-style: none;
    padding: 0;
    margin: 0;
    max-height: 240px;
    overflow: auto;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .fip-link {
    background: none;
    border: none;
    color: var(--fip-link);
    cursor: pointer;
    font: inherit;
    text-align: left;
    padding: 4px 0;
  }

  .fip-link:hover {
    text-decoration: underline;
  }
</style>
