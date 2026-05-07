/** Extension message protocol (v1). */

export const PROTOCOL_VERSION = 1 as const

export type Surface = 'popup' | 'sidepanel'

export type FindOptions = {
  useRegex: boolean
  caseSensitive: boolean
  wholeWord: boolean
}

export type MapSegment = {
  index: number
  matchCount: number
  /** 0–1 for heat visualization */
  density: number
}

export type TocEntry = {
  scrollRatio: number
  title: string
  level: number
}

export type IndexTerm = {
  term: string
  score: number
  /** Representative scroll position for jump */
  scrollRatio: number
}

export type PageSnapshot = {
  scrollRatio: number
  viewportRatio: number
  maxScroll: number
}

export type FindResult = {
  matchCount: number
  activeIndex: number
  capped: boolean
  segments: MapSegment[]
  /** Scroll ratio (0–1) for each find match, document order; same length as matchCount */
  matchScrollRatios: number[]
  toc: TocEntry[]
  indexTerms: IndexTerm[]
  snapshot: PageSnapshot
  regexError?: string
}

export type SemanticSnippet = {
  text: string
  confidence: number
  templateId?: string
}

// --- UI → SW ---

export type MsgPing = { type: 'PING'; source?: Surface }
export type MsgGetActiveTab = { type: 'GET_ACTIVE_TAB' }
export type MsgFind = {
  type: 'FIND'
  query: string
  options: FindOptions
}
export type MsgFindNext = { type: 'FIND_NEXT' }
export type MsgFindPrev = { type: 'FIND_PREV' }
export type MsgScrollToRatio = { type: 'SCROLL_TO_RATIO'; ratio: number }
export type MsgGetMapSnapshot = { type: 'GET_MAP_SNAPSHOT' }
export type MsgBuildIndexOnly = { type: 'BUILD_INDEX_ONLY' }
export type MsgGetPageExcerpts = {
  type: 'GET_PAGE_EXCERPTS'
  maxChars: number
  maxParagraphs: number
}
export type MsgGetReadingChunks = { type: 'GET_READING_CHUNKS' }
export type MsgGetPageInfo = { type: 'GET_PAGE_INFO' }
export type MsgSetPreferredSurface = {
  type: 'SET_PREFERRED_SURFACE'
  surface: Surface
}
export type MsgOpenSidePanel = { type: 'OPEN_SIDE_PANEL' }

export type MsgUiToBg =
  | MsgPing
  | MsgGetActiveTab
  | MsgFind
  | MsgFindNext
  | MsgFindPrev
  | MsgScrollToRatio
  | MsgGetMapSnapshot
  | MsgBuildIndexOnly
  | MsgGetPageExcerpts
  | MsgGetReadingChunks
  | MsgGetPageInfo
  | MsgSetPreferredSurface
  | MsgOpenSidePanel

// --- SW → CS (forwarded) — same payload shapes where applicable ---

export type MsgCommand = {
  type: 'EXTENSION_COMMAND'
  command: string
}

export type MsgToContent = MsgUiToBg | MsgCommand

// --- CS → SW / UI responses ---

export type RespPing = { ok: true; tabId: number; url: string }
/** Returned only from the content script before the service worker merges `tabId`. */
export type RespPingContent = { ok: true; url: string }
export type RespError = { ok: false; error: string }
export type RespFind = { ok: true; result: FindResult }
export type RespSimple = { ok: true }
export type RespMapSnapshot = { ok: true; result: FindResult }
export type RespExcerpts = {
  ok: true
  excerpts: string[]
  title: string
  url: string
}

export type ReadingChunk = {
  text: string
  scrollRatio: number
}

export type RespReadingChunks = {
  ok: true
  chunks: ReadingChunk[]
  title: string
  url: string
}

/** Open Graph / meta fields scraped in the tab; optional strings may be empty. */
export type PageInfoMeta = {
  title: string
  url: string
  documentImageUrl: string
  faviconUrl: string
  authorName: string
  authorImageUrl: string
  /** ISO-like string from meta when present, else empty */
  publishedAt: string
}

export type RespPageInfo = { ok: true } & PageInfoMeta

export type MsgResponse =
  | RespPing
  | RespPingContent
  | RespError
  | RespFind
  | RespSimple
  | RespMapSnapshot
  | RespExcerpts
  | RespReadingChunks
  | RespPageInfo

export type ColorTheme = 'moss' | 'ember' | 'clay'

/** Curated LLM vendor; drives default base URL, model list, and request shape (Anthropic uses Messages API). */
export type AiProviderId = 'openai' | 'gemini' | 'anthropic' | 'kimi'

export type StoredSettings = {
  preferredSurface: Surface
  /** LLM API secret for the selected provider (stored under this name for all vendors). */
  apiKey: string
  aiEnabled: boolean
  colorTheme: ColorTheme
  aiProvider: AiProviderId
  /** OpenAI-compatible API base, no trailing slash (e.g. https://api.openai.com). Not used for Anthropic host. */
  apiBaseUrl: string
  aiModel: string
  /** Preset id from summary strategies, or `custom` for user-written instructions. */
  summaryStrategyId: string
  /** Used when `summaryStrategyId` is `custom`. */
  summaryCustomPrompt: string
}

export const DEFAULT_SETTINGS: StoredSettings = {
  preferredSurface: 'popup',
  aiEnabled: false,
  colorTheme: 'moss',
  aiProvider: 'openai',
  apiBaseUrl: 'https://api.openai.com',
  aiModel: 'gpt-4o-mini',
  /** Included so `Object.keys(DEFAULT_SETTINGS)` covers every persisted UI setting (Chrome storage.get only returns requested keys). */
  apiKey: '',
  summaryStrategyId: 'bullet-outline',
  summaryCustomPrompt: '',
}

/** Fixed find behavior from the UI: literal, case-insensitive, substring */
export const DEFAULT_FIND_OPTIONS: FindOptions = {
  useRegex: false,
  caseSensitive: false,
  wholeWord: false,
}
