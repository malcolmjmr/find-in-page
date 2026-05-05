export type ResourceScope = 'article' | 'documentation' | 'generic'

export type PromptTemplate = {
  id: string
  label: string
  scope: ResourceScope
  promptBody: string
  createdAt: number
  version: number
}

function makeTemplateId(): string {
  return `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function getDefaultTemplates(): PromptTemplate[] {
  const now = Date.now()
  return [
    {
      id: makeTemplateId(),
      label: 'Key insights',
      scope: 'article',
      promptBody:
        'List the most important insights or claims. For each, give a short quote or paraphrase from the provided excerpts only.',
      createdAt: now,
      version: 1,
    },
    {
      id: makeTemplateId(),
      label: 'Practical implications',
      scope: 'article',
      promptBody:
        'What actions or decisions does this text suggest for a reader? Be concrete. Use only the excerpts.',
      createdAt: now,
      version: 1,
    },
    {
      id: makeTemplateId(),
      label: 'Counterarguments',
      scope: 'article',
      promptBody:
        'What tensions, caveats, or opposing views are present? Cite the excerpts only.',
      createdAt: now,
      version: 1,
    },
    {
      id: makeTemplateId(),
      label: 'API / parameters',
      scope: 'documentation',
      promptBody:
        'Extract endpoints, parameters, and return types mentioned. Use bullet list. Excerpts only.',
      createdAt: now,
      version: 1,
    },
  ]
}

export function saveTemplatesToStorage(templates: PromptTemplate[]) {
  return chrome.storage.local.set({ fip_templates: JSON.stringify(templates) })
}
