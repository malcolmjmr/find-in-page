<script lang="ts">
  import type { AiProviderId, ColorTheme, Surface } from "../messages/protocol";
  import { AI_PROVIDER_PRESETS, presetForProvider } from "./ai-providers";

  const AI_PROVIDER_ORDER = [
    "openai",
    "gemini",
    "anthropic",
    "kimi",
  ] as const satisfies readonly AiProviderId[];

  const CUSTOM_MODEL = "__custom__";

  let {
    onBack,
    preferredSurface,
    onPreferredSurfaceChange,
    colorTheme = $bindable(),
    aiEnabled = $bindable(),
    aiProvider,
    onAiProviderChange,
    modelPickerSelect,
    aiModel = $bindable(),
    apiBaseUrl = $bindable(),
    apiKey = $bindable(),
    onSave,
  }: {
    onBack: () => void;
    preferredSurface: Surface;
    onPreferredSurfaceChange: (s: Surface) => void;
    colorTheme: ColorTheme;
    aiEnabled: boolean;
    aiProvider: AiProviderId;
    onAiProviderChange: (id: AiProviderId) => void;
    modelPickerSelect: string;
    aiModel: string;
    apiBaseUrl: string;
    apiKey: string;
    onSave: () => void | Promise<void>;
  } = $props();
</script>

<div class="fip-settings-screen">
  <div class="fip-settings-head">
    <button type="button" class="fip-btn ghost" onclick={() => onBack()}
      >← Back</button
    >
  </div>

  <label class="fip-field">
    <span>Toolbar opens</span>
    <select
      value={preferredSurface}
      onchange={(e) =>
        onPreferredSurfaceChange(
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
        onAiProviderChange(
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

  <button type="button" class="fip-btn primary" onclick={() => void onSave()}
    >Save</button
  >
</div>

<style>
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
</style>
