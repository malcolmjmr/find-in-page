import type { AiProviderId } from '../messages/protocol'

export type AiModelOption = { id: string; label: string }

export type AiProviderPreset = {
  id: AiProviderId
  label: string
  /** Shown next to the API key field */
  apiKeyUrl: string
  /** OpenAI-compatible chat base (no `/v1/chat/completions`); ignored for Anthropic requests */
  apiBaseUrl: string
  defaultModel: string
  models: AiModelOption[]
}

export const AI_PROVIDER_PRESETS: Record<AiProviderId, AiProviderPreset> = {
  openai: {
    id: 'openai',
    label: 'OpenAI',
    apiKeyUrl: 'https://platform.openai.com/api-keys',
    apiBaseUrl: 'https://api.openai.com',
    defaultModel: 'gpt-4o-mini',
    models: [
      { id: 'gpt-4o-mini', label: 'GPT-4o mini' },
      { id: 'gpt-4o', label: 'GPT-4o' },
      { id: 'o4-mini', label: 'o4-mini' },
      { id: 'o3-mini', label: 'o3-mini' },
    ],
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    apiKeyUrl: 'https://aistudio.google.com/apikey',
    apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-2.5-flash-lite',
    models: [
      { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash (preview)' },
      { id: 'gemini-3.1-flash-lite-preview', label: 'Gemini 3.1 Flash Lite (preview)' },
      { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite' },
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
      { id: 'gemini-2.0-flash-lite', label: 'Gemini 2.0 Flash Lite' },
    ],
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic',
    apiKeyUrl: 'https://console.anthropic.com/settings/keys',
    apiBaseUrl: 'https://api.anthropic.com',
    defaultModel: 'claude-sonnet-4-5-20250929',
    models: [
      { id: 'claude-sonnet-4-5-20250929', label: 'Claude Sonnet 4.5' },
      { id: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' },
      { id: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
    ],
  },
  kimi: {
    id: 'kimi',
    label: 'Kimi (Moonshot)',
    apiKeyUrl: 'https://platform.moonshot.ai/console/api-keys',
    apiBaseUrl: 'https://api.moonshot.ai',
    defaultModel: 'kimi-k2-0711-preview',
    models: [
      { id: 'kimi-k2-0711-preview', label: 'Kimi K2' },
      { id: 'moonshot-v1-8k', label: 'Moonshot v1 (8k)' },
      { id: 'moonshot-v1-32k', label: 'Moonshot v1 (32k)' },
      { id: 'moonshot-v1-128k', label: 'Moonshot v1 (128k)' },
    ],
  },
}

export function presetForProvider(id: AiProviderId): AiProviderPreset {
  return AI_PROVIDER_PRESETS[id]
}
