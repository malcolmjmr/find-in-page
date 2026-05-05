export type SummaryStrategy = {
  id: string
  label: string
  /** Merged into the excerpt-phase system prompt (document summary from page text). */
  excerptInstructions: string
}

export const CUSTOM_SUMMARY_STRATEGY_ID = 'custom'

export const SUMMARY_STRATEGIES: readonly SummaryStrategy[] = [
  {
    id: 'bullet-outline',
    label: 'Bullet outline',
    excerptInstructions:
      'Summarize the supplied page text as a tight overview: 5–8 bullet points. Be concise; only use the provided text.',
  },
  {
    id: 'executive',
    label: 'Executive brief',
    excerptInstructions:
      'Write a short executive brief: 1 short paragraph for the main thesis, then 3–5 bullets for key takeaways. Use only the provided text.',
  },
  {
    id: 'study-notes',
    label: 'Study notes',
    excerptInstructions:
      'Produce study notes: main concepts, definitions worth remembering, and 2–3 possible exam questions implied by the text. Excerpts only.',
  },
  {
    id: 'plain-language',
    label: 'Plain language',
    excerptInstructions:
      'Explain the page in plain, non-technical language for a curious reader. Short sections with bold-feeling lead sentences; avoid jargon unless the text defines it. Excerpts only.',
  },
  {
    id: CUSTOM_SUMMARY_STRATEGY_ID,
    label: 'Custom',
    excerptInstructions: '',
  },
] as const

export function isValidSummaryStrategyId(id: string): boolean {
  return SUMMARY_STRATEGIES.some((s) => s.id === id)
}

export function resolveExcerptInstructions(
  strategyId: string,
  customPrompt: string,
): string {
  if (strategyId === CUSTOM_SUMMARY_STRATEGY_ID) {
    const t = customPrompt.trim()
    if (t) return t
    return 'Summarize the supplied page text clearly in your own words, using only the provided text. Prefer short paragraphs or bullets.'
  }
  const s = SUMMARY_STRATEGIES.find((x) => x.id === strategyId)
  return s?.excerptInstructions ?? SUMMARY_STRATEGIES[0].excerptInstructions
}
