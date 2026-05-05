import type { AiProviderId, SemanticSnippet, TocEntry } from '../messages/protocol'
import type { PromptTemplate } from './templates'

export function chatCompletionsUrl(apiBaseUrl: string): string {
  const b = apiBaseUrl.trim().replace(/\/$/, '')
  return `${b}/v1/chat/completions`
}

function parseJsonFromModelText(raw: string): unknown {
  const t = raw.trim()
  const m = /^```(?:json)?\s*\n?([\s\S]*?)\n?```$/im.exec(t)
  const body = (m?.[1] ?? t).trim()
  return JSON.parse(body)
}

type ChatCommon = {
  apiKey: string
  apiBaseUrl: string
  aiModel: string
  aiProvider: AiProviderId
}

type Args = ChatCommon & {
  query: string
  excerpts: string[]
  pageTitle: string
  pageUrl: string
  templates: PromptTemplate[]
}

function buildUserContent(a: Omit<Args, 'aiProvider' | 'apiKey' | 'apiBaseUrl' | 'aiModel'>): string {
  const parts = [
    `Page title: ${a.pageTitle}`,
    `Page URL: ${a.pageUrl}`,
    `User focus / question: ${a.query || '(none — use template goals only)'}`,
    '',
    'Excerpts from the page (only use these; do not invent sources):',
    ...a.excerpts.map((e, i) => `--- Excerpt ${i + 1} ---\n${e}`),
  ]
  return parts.join('\n\n')
}

function buildSystemPrompt(templates: PromptTemplate[]): string {
  const names = templates.map((t) => t.label).join(', ')
  return `You are a reading assistant. The user selected these extraction modes: ${names}.
For each selected mode, emit zero or more separate JSON items: one entry per distinct finding that the excerpts support (for example multiple quotes, endpoints, or claims → multiple items with the same templateId). Do not collapse unrelated points into a single item.
Each item should include concise text (often 2–6 sentences; use bullets inside text when the mode calls for a list) and confidence 0–1.
If the excerpts do not support a mode, omit items for that mode or include a single low-confidence item stating nothing relevant was found.
Output strictly valid JSON: {"items":[{"templateId":string,"label":string,"text":string,"confidence":number},...]}`
}

function buildTemplateBlock(templates: PromptTemplate[]): string {
  return templates.map((t) => `### ${t.label} (id: ${t.id})\n${t.promptBody}\n`).join('\n')
}

async function openAICompatibleChat(args: {
  apiBaseUrl: string
  apiKey: string
  model: string
  system: string
  user: string
  temperature: number
  jsonObject: boolean
}): Promise<string> {
  const url = chatCompletionsUrl(args.apiBaseUrl)
  const body: Record<string, unknown> = {
    model: args.model.trim() || 'gpt-4o-mini',
    temperature: args.temperature,
    messages: [
      { role: 'system', content: args.system },
      { role: 'user', content: args.user },
    ],
  }
  if (args.jsonObject) {
    body.response_format = { type: 'json_object' }
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${args.apiKey.trim()}`,
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`API error ${res.status}: ${t.slice(0, 200)}`)
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  const raw = data.choices?.[0]?.message?.content
  if (!raw) {
    throw new Error('Empty model response')
  }
  return raw
}

async function anthropicMessages(args: {
  apiKey: string
  model: string
  system: string
  user: string
  maxTokens: number
  temperature: number
}): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': args.apiKey.trim(),
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: args.model.trim(),
      max_tokens: args.maxTokens,
      temperature: args.temperature,
      system: args.system,
      messages: [{ role: 'user', content: args.user }],
    }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`API error ${res.status}: ${t.slice(0, 200)}`)
  }
  const data = (await res.json()) as {
    content?: { type: string; text?: string }[]
  }
  const block = data.content?.find((c) => c.type === 'text')
  const raw = block?.text
  if (!raw) {
    throw new Error('Empty model response')
  }
  return raw
}

const FIP_TOC_MARKER = '[[FIP_TOC]]'
const MIN_URL_OK_BODY = 36

export function isYouTubeWatchUrl(pageUrl: string): boolean {
  try {
    const u = new URL(pageUrl)
    if (u.hostname === 'youtu.be') return true
    if (!u.hostname.endsWith('youtube.com')) return false
    if (u.pathname === '/watch') return u.searchParams.has('v')
    return u.pathname.startsWith('/shorts/')
  } catch {
    return false
  }
}

async function streamOpenAICompatibleChat(args: {
  apiBaseUrl: string
  apiKey: string
  model: string
  system: string
  user: string
  temperature: number
  signal?: AbortSignal
  onDelta: (t: string) => void
}): Promise<void> {
  const url = chatCompletionsUrl(args.apiBaseUrl)
  const body: Record<string, unknown> = {
    model: args.model.trim() || 'gpt-4o-mini',
    temperature: args.temperature,
    stream: true,
    messages: [
      { role: 'system', content: args.system },
      { role: 'user', content: args.user },
    ],
  }
  const res = await fetch(url, {
    method: 'POST',
    signal: args.signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${args.apiKey.trim()}`,
    },
    body: JSON.stringify(body),
  }).catch((e: unknown) => {
    if (args.signal?.aborted) return null
    throw e
  })
  if (res === null) return
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`API error ${res.status}: ${t.slice(0, 200)}`)
  }
  const reader = res.body?.getReader()
  if (!reader) throw new Error('No response body')
  const dec = new TextDecoder()
  let carry = ''
  while (true) {
    let read: ReadableStreamReadResult<Uint8Array>
    try {
      read = await reader.read()
    } catch (e: unknown) {
      if (args.signal?.aborted) return
      throw e
    }
    const { done, value } = read
    if (done) break
    carry += dec.decode(value, { stream: true })
    const lines = carry.split('\n')
    carry = lines.pop() ?? ''
    for (const line of lines) {
      const trimmed = line.replace(/\r$/, '').trim()
      if (!trimmed.startsWith('data:')) continue
      const data = trimmed.startsWith('data: ') ? trimmed.slice(6) : trimmed.slice(5).trimStart()
      if (data === '[DONE]') continue
      try {
        const json = JSON.parse(data) as {
          choices?: { delta?: { content?: string } }[]
        }
        const piece = json.choices?.[0]?.delta?.content
        if (piece) args.onDelta(piece)
      } catch {
        /* ignore malformed SSE chunks */
      }
    }
  }
}

async function streamAnthropicMessages(args: {
  apiKey: string
  model: string
  system: string
  user: string
  maxTokens: number
  temperature: number
  signal?: AbortSignal
  onDelta: (t: string) => void
}): Promise<void> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal: args.signal,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': args.apiKey.trim(),
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: args.model.trim(),
      max_tokens: args.maxTokens,
      temperature: args.temperature,
      stream: true,
      system: args.system,
      messages: [{ role: 'user', content: args.user }],
    }),
  }).catch((e: unknown) => {
    if (args.signal?.aborted) return null
    throw e
  })
  if (res === null) return
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`API error ${res.status}: ${t.slice(0, 200)}`)
  }
  const reader = res.body?.getReader()
  if (!reader) throw new Error('No response body')
  const dec = new TextDecoder()
  let carry = ''
  while (true) {
    let read: ReadableStreamReadResult<Uint8Array>
    try {
      read = await reader.read()
    } catch (e: unknown) {
      if (args.signal?.aborted) return
      throw e
    }
    const { done, value } = read
    if (done) break
    carry += dec.decode(value, { stream: true })
    while (true) {
      const nl = carry.indexOf('\n')
      if (nl === -1) break
      const line = carry.slice(0, nl).replace(/\r$/, '')
      carry = carry.slice(nl + 1)
      if (!line.startsWith('data:')) continue
      const payload = line.startsWith('data: ') ? line.slice(6) : line.slice(5).trimStart()
      try {
        const json = JSON.parse(payload) as {
          type?: string
          delta?: { type?: string; text?: string }
          error?: { message?: string }
        }
        if (json.type === 'error') {
          throw new Error(json.error?.message ?? 'Anthropic stream error')
        }
        if (json.type === 'content_block_delta' && json.delta?.type === 'text_delta' && json.delta.text) {
          args.onDelta(json.delta.text)
        }
      } catch (e) {
        if (e instanceof SyntaxError) continue
        throw e
      }
    }
  }
}

async function streamLlmText(
  common: ChatCommon & { signal?: AbortSignal },
  system: string,
  user: string,
  temperature: number,
  maxTokensAnthropic: number,
  onDelta: (t: string) => void,
): Promise<void> {
  const model = common.aiModel.trim() || 'gpt-4o-mini'
  if (common.aiProvider === 'anthropic') {
    await streamAnthropicMessages({
      apiKey: common.apiKey,
      model,
      system,
      user,
      maxTokens: maxTokensAnthropic,
      temperature,
      signal: common.signal,
      onDelta,
    })
    return
  }
  await streamOpenAICompatibleChat({
    apiBaseUrl: common.apiBaseUrl,
    apiKey: common.apiKey,
    model,
    system,
    user,
    temperature,
    signal: common.signal,
    onDelta,
  })
}

function stripPartialMarkerTail(s: string, marker: string): string {
  const i = s.indexOf(marker)
  if (i !== -1) return s.slice(0, i).trimEnd()
  for (let k = 1; k < marker.length; k++) {
    if (s.endsWith(marker.slice(0, k))) return s.slice(0, -k)
  }
  return s
}

function parseTocJson(rawJson: string): TocEntry[] | null {
  let t = rawJson.trim()
  const fence = /^```(?:json)?\s*([\s\S]*?)```$/im.exec(t)
  if (fence) t = fence[1].trim()
  try {
    const arr = JSON.parse(t) as unknown
    if (!Array.isArray(arr)) return null
    const out: TocEntry[] = []
    for (const el of arr) {
      if (!el || typeof el !== 'object') continue
      const o = el as Record<string, unknown>
      const title =
        typeof o.title === 'string' ? o.title : typeof o.label === 'string' ? o.label : ''
      let sr = typeof o.scrollRatio === 'number' ? o.scrollRatio : Number(o.scrollRatio)
      if (!title.trim()) continue
      if (!Number.isFinite(sr)) sr = out.length > 0 ? Math.min(1, out[out.length - 1].scrollRatio + 0.15) : 0.1
      sr = Math.min(1, Math.max(0, sr))
      out.push({ title: title.trim(), scrollRatio: sr, level: 2 })
    }
    return out.length ? out : null
  } catch {
    return null
  }
}

function extractTocFromComplete(full: string, marker: string): { text: string; toc: TocEntry[] | null } {
  const i = full.indexOf(marker)
  if (i === -1) return { text: full.trimEnd(), toc: null }
  const text = full.slice(0, i).trimEnd()
  const rawJson = full.slice(i + marker.length).trim()
  return { text, toc: parseTocJson(rawJson) }
}

type UrlPhaseParse =
  | { tag: 'pending' }
  | { tag: 'fail' }
  | { tag: 'ok'; body: string }

function parseUrlPhaseOutcome(raw: string): UrlPhaseParse {
  const nl = raw.indexOf('\n')
  if (nl === -1) {
    const head = raw.trimEnd()
    if (head === 'FIP_OK' || head === 'FIP_FAIL') return { tag: 'pending' }
    if (raw.length > 0 && !raw.startsWith('FIP_')) return { tag: 'ok', body: raw }
    return { tag: 'pending' }
  }
  const l1 = raw.slice(0, nl).trim()
  const body = raw.slice(nl + 1)
  if (l1 === 'FIP_FAIL') return { tag: 'fail' }
  if (l1 === 'FIP_OK') return { tag: 'ok', body }
  return { tag: 'fail' }
}

function buildUrlOnlySystem(isYouTube: boolean): string {
  const yt =
    isYouTube ?
      `This URL is a YouTube watch or Shorts page. If you can infer a useful outline from the URL (path, video id hints, etc.) together with general knowledge, use FIP_OK and summarize what viewers typically get from such videos when the topic is recognizable; otherwise FIP_FAIL.
When you output FIP_OK for YouTube, after your bullet summary include a single line containing exactly ${FIP_TOC_MARKER} then on the next line a JSON array (no markdown fences) of {"title":string,"scrollRatio":number} with 4–10 chapter-style sections in playback order. scrollRatio must be numbers from 0 through 1 (estimated fraction through the video), strictly non-decreasing.`
    : `Do not include ${FIP_TOC_MARKER} for non-YouTube pages.`

  return `You receive exactly one line: a page URL. You cannot browse the live web from this tool.

First line of your reply must be exactly FIP_OK or FIP_FAIL (nothing else on that line).
Use FIP_OK only if you can summarize the page in a grounded way from the URL string plus well-established general knowledge (for example a famous article URL, a repo path you recognize, or a Wikipedia title in the path) without inventing specific facts you do not know.
Use FIP_FAIL if the URL is opaque, paywalled in a way you cannot judge, or you would be guessing.

If FIP_OK: starting at line 2, write 5–8 bullet points summarizing the page or resource.
If FIP_FAIL: line 2 is one short sentence explaining why.

${yt}`
}

function buildExcerptSystem(isYouTube: boolean, excerptInstructions: string): string {
  const body = excerptInstructions.trim()

  const yt =
    isYouTube ?
      `The page may be YouTube. If it is clearly a video watch experience, after your main summary add a line with exactly ${FIP_TOC_MARKER} then a JSON array (no markdown fences) of {"title":string,"scrollRatio":number} with 4–10 chapter-like sections in playback order; scrollRatio from 0 to 1, non-decreasing.`
    : ''

  return `${body}

Stream markdown or plain text as appropriate to the instructions. Only use the provided text; do not claim you opened the URL.

${yt}`
}

export type SummarizeSmartCallbacks = {
  onSummaryCumulative: (visible: string) => void
  onYoutubeToc?: (toc: TocEntry[]) => void
}

export async function runSummarizeSmartStream(
  args: ChatCommon & {
    pageUrl: string
    title: string
    excerpts: string[]
    excerptInstructions: string
    signal?: AbortSignal
  },
  cb: SummarizeSmartCallbacks,
): Promise<void> {
  const key = args.apiKey.trim()
  if (!key) throw new Error('API key required')

  const isYt = isYouTubeWatchUrl(args.pageUrl)
  const common: ChatCommon & { signal?: AbortSignal } = {
    apiKey: args.apiKey,
    apiBaseUrl: args.apiBaseUrl,
    aiModel: args.aiModel,
    aiProvider: args.aiProvider,
    signal: args.signal,
  }

  let acc = ''
  await streamLlmText(
    common,
    buildUrlOnlySystem(isYt),
    args.pageUrl.trim(),
    0.25,
    8192,
    (d) => {
      acc += d
      const p = parseUrlPhaseOutcome(acc)
      if (p.tag === 'pending') {
        cb.onSummaryCumulative('')
        return
      }
      if (p.tag === 'fail') {
        cb.onSummaryCumulative('')
        return
      }
      cb.onSummaryCumulative(stripPartialMarkerTail(p.body, FIP_TOC_MARKER))
    },
  )

  if (args.signal?.aborted) return

  const finalizeUrl = (): { useExcerpts: boolean; body: string; toc: TocEntry[] | null } => {
    const p = parseUrlPhaseOutcome(acc)
    if (p.tag !== 'ok') return { useExcerpts: true, body: '', toc: null }
    const { text, toc } = extractTocFromComplete(p.body, FIP_TOC_MARKER)
    if (text.trim().length < MIN_URL_OK_BODY) return { useExcerpts: true, body: '', toc: null }
    return { useExcerpts: false, body: text, toc }
  }

  let { useExcerpts, body: urlBody, toc: urlToc } = finalizeUrl()

  if (!useExcerpts) {
    cb.onSummaryCumulative(urlBody)
    if (isYt && urlToc?.length) cb.onYoutubeToc?.(urlToc)
    return
  }

  if (args.signal?.aborted) return

  if (args.excerpts.length === 0) {
    throw new Error('No text could be collected from this page.')
  }

  const user2 = `Title: ${args.title}\nURL: ${args.pageUrl}\n\n${args.excerpts.join('\n\n')}`
  let acc2 = ''
  await streamLlmText(
    common,
    buildExcerptSystem(isYt, args.excerptInstructions),
    user2,
    0.3,
    8192,
    (d) => {
      acc2 += d
      cb.onSummaryCumulative(stripPartialMarkerTail(acc2, FIP_TOC_MARKER))
    },
  )

  if (args.signal?.aborted) return

  const { text, toc } = extractTocFromComplete(acc2, FIP_TOC_MARKER)
  cb.onSummaryCumulative(text)
  if (isYt && toc?.length) cb.onYoutubeToc?.(toc)
}

export async function runSemanticExtraction(a: Args): Promise<SemanticSnippet[]> {
  const key = a.apiKey.trim()
  if (!key) {
    throw new Error('Add an API key in Settings to use semantic search.')
  }
  if (a.templates.length === 0) {
    throw new Error('Select at least one snippet type.')
  }
  if (a.excerpts.length === 0) {
    throw new Error('No text could be collected from this page.')
  }

  const systemBase = buildSystemPrompt(a.templates)
  const user =
    buildUserContent(a) +
    '\n\n## Modes to run\n' +
    buildTemplateBlock(a.templates)

  const model = a.aiModel.trim() || 'gpt-4o-mini'
  let raw: string

  if (a.aiProvider === 'anthropic') {
    const system =
      systemBase +
      '\n\nRespond with only a single JSON object and no other text (no markdown code fences).'
    raw = await anthropicMessages({
      apiKey: key,
      model,
      system,
      user,
      maxTokens: 8192,
      temperature: 0.2,
    })
  } else {
    raw = await openAICompatibleChat({
      apiBaseUrl: a.apiBaseUrl,
      apiKey: key,
      model,
      system: systemBase,
      user,
      temperature: 0.2,
      jsonObject: true,
    })
  }

  const parsed = parseJsonFromModelText(raw) as {
    items?: { templateId?: string; label?: string; text: string; confidence: number }[]
  }
  const items = parsed.items ?? []
  const out: SemanticSnippet[] = []
  for (const i of items) {
    if (!i || typeof i.text !== 'string' || !i.text.trim()) continue
    const confRaw = typeof i.confidence === 'number' ? i.confidence : Number(i.confidence)
    const confidence = Number.isFinite(confRaw) ? Math.min(1, Math.max(0, confRaw)) : 0
    out.push({
      text: i.text.trim(),
      confidence,
      templateId: typeof i.templateId === 'string' ? i.templateId : undefined,
    })
  }
  return out
}
