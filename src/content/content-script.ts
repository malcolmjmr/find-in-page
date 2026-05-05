import type {
  FindOptions,
  FindResult,
  IndexTerm,
  MapSegment,
  MsgResponse,
  MsgToContent,
  PageSnapshot,
  TocEntry,
} from '../messages/protocol'
import { PROTOCOL_VERSION } from '../messages/protocol'
import { ENGLISH_STOP_WORDS } from './stop-words'

const MAX_MATCHES = 500
const MARK_CLASS = 'fip-find'
const ACTIVE_CLASS = 'fip-active'

let matchMarks: HTMLElement[] = []
let activeIndex = -1

function maxScrollY(): number {
  const el = document.documentElement
  return Math.max(0, el.scrollHeight - window.innerHeight)
}

function scrollRatio(): number {
  const ms = maxScrollY()
  if (ms <= 0) return 0
  return Math.min(1, window.scrollY / ms)
}

function viewportRatio(): number {
  const h = document.documentElement.scrollHeight
  if (h <= 0) return 1
  return Math.min(1, window.innerHeight / h)
}

function pageSnapshot(): PageSnapshot {
  return {
    scrollRatio: scrollRatio(),
    viewportRatio: viewportRatio(),
    maxScroll: maxScrollY(),
  }
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function getAbsoluteY(el: Element): number {
  const r = el.getBoundingClientRect()
  return r.top + window.scrollY
}

function scrollRatioForY(y: number): number {
  const ms = maxScrollY()
  if (ms <= 0) return 0
  return Math.min(1, Math.max(0, y / ms))
}

function clearHighlights() {
  for (const m of matchMarks) {
    const parent = m.parentNode
    if (!parent) continue
    while (m.firstChild) parent.insertBefore(m.firstChild, m)
    parent.removeChild(m)
    parent.normalize()
  }
  matchMarks = []
  activeIndex = -1
}

function shouldSkipNode(node: Node): boolean {
  const el = node.parentElement
  if (!el) return true
  const tag = el.tagName
  if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') return true
  if (el.closest(`mark.${MARK_CLASS}`)) return true
  return false
}

function collectTextNodes(root: Node): Text[] {
  const out: Text[] = []
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.textContent?.trim()) return NodeFilter.FILTER_REJECT
      if (shouldSkipNode(node)) return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    },
  })
  let n: Node | null = walk.nextNode()
  while (n) {
    out.push(n as Text)
    n = walk.nextNode()
  }
  return out
}

function wrapRange(range: Range): HTMLElement {
  const mark = document.createElement('mark')
  mark.className = MARK_CLASS
  mark.setAttribute('data-fip', PROTOCOL_VERSION.toString())
  try {
    range.surroundContents(mark)
  } catch {
    const frag = range.extractContents()
    mark.appendChild(frag)
    range.insertNode(mark)
  }
  return mark
}

function findLiteralOrRegex(
  query: string,
  options: FindOptions,
): { marks: HTMLElement[]; capped: boolean; regexError?: string } {
  let re: RegExp
  if (options.useRegex) {
    try {
      const flags = options.caseSensitive ? 'g' : 'gi'
      re = new RegExp(query, flags)
    } catch (e) {
      return {
        marks: [],
        capped: false,
        regexError: e instanceof Error ? e.message : String(e),
      }
    }
  } else {
    let pattern = escapeRegex(query)
    if (options.wholeWord) {
      pattern = `\\b${pattern}\\b`
    }
    const flags = options.caseSensitive ? 'g' : 'gi'
    re = new RegExp(pattern, flags)
  }

  const marks: HTMLElement[] = []
  let capped = false
  const nodes = collectTextNodes(document.body)

  for (const textNode of nodes) {
    if (capped) break
    const text = textNode.nodeValue ?? ''
    if (!text) continue
    re.lastIndex = 0
    let m: RegExpExecArray | null
    const indices: { start: number; end: number }[] = []
    while ((m = re.exec(text)) !== null) {
      indices.push({ start: m.index, end: m.index + m[0].length })
      if (m.index === re.lastIndex) re.lastIndex++
      if (indices.length + marks.length >= MAX_MATCHES) {
        capped = true
        break
      }
    }

    if (indices.length === 0) continue

    /* Apply from end so offsets stay valid */
    for (let i = indices.length - 1; i >= 0; i--) {
      if (marks.length >= MAX_MATCHES) {
        capped = true
        break
      }
      const { start, end } = indices[i]!
      const range = document.createRange()
      range.setStart(textNode, start)
      range.setEnd(textNode, end)
      marks.unshift(wrapRange(range))
    }
  }

  return { marks, capped }
}

function sortMarksDocumentOrder(marks: HTMLElement[]) {
  return marks.sort((a, b) => {
    const pos = a.compareDocumentPosition(b)
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1
    return 0
  })
}

function buildSegments(marks: HTMLElement[]): MapSegment[] {
  const ms = maxScrollY()
  const vh = window.innerHeight
  const nSeg = Math.max(1, Math.ceil((ms || 1) / (vh || 1)) + (ms === 0 ? 0 : 0))
  const counts = new Array<number>(nSeg).fill(0)
  for (const mk of marks) {
    const y = getAbsoluteY(mk)
    const scrollPos = Math.min(ms, Math.max(0, y - vh / 2))
    const idx = Math.min(nSeg - 1, Math.floor(scrollPos / Math.max(1, vh)))
    counts[idx] = (counts[idx] ?? 0) + 1
  }
  const maxC = Math.max(1, ...counts)
  return counts.map((c, index) => ({
    index,
    matchCount: c,
    density: c / maxC,
  }))
}

function collectToc(): TocEntry[] {
  const sel = 'h2, h3, h4, h5, h6'
  const hs = document.querySelectorAll(sel)
  const out: TocEntry[] = []
  hs.forEach((el) => {
    const level = Number(el.tagName[1])
    const title = el.textContent?.trim() ?? ''
    if (!title) return
    const ratio = scrollRatioForY(getAbsoluteY(el))
    out.push({ scrollRatio: ratio, title: title.slice(0, 120), level })
  })
  return out
}

function paragraphChunks(): string[] {
  const blocks = document.querySelectorAll(
    'article p, main p, p, article li, main li, li',
  )
  const texts: string[] = []
  const seen = new Set<string>()
  blocks.forEach((el) => {
    const t = el.textContent?.trim() ?? ''
    if (t.length < 40) return
    const key = t.slice(0, 80)
    if (seen.has(key)) return
    seen.add(key)
    texts.push(t)
  })
  if (texts.length === 0 && document.body) {
    const t = document.body.innerText ?? ''
    const parts = t.split(/\n\n+/).map((s) => s.trim()).filter(Boolean)
    return parts.slice(0, 80)
  }
  return texts.slice(0, 120)
}

/** Ordered main-text chunks with scroll position for TTS + map sync */
function getReadingChunks(): { text: string; scrollRatio: number }[] {
  const blocks = document.querySelectorAll(
    'article p, main p, p, article li, main li, li',
  )
  const out: { text: string; scrollRatio: number }[] = []
  const seen = new Set<string>()
  blocks.forEach((el) => {
    const t = el.textContent?.trim() ?? ''
    if (t.length < 40) return
    const key = t.slice(0, 80)
    if (seen.has(key)) return
    seen.add(key)
    out.push({
      text: t,
      scrollRatio: scrollRatioForY(getAbsoluteY(el)),
    })
  })
  if (out.length === 0 && document.body) {
    const t = document.body.innerText ?? ''
    const parts = t.split(/\n\n+/).map((s) => s.trim()).filter(Boolean)
    const slice = parts.slice(0, 80)
    const n = slice.length
    return slice.map((text, i) => ({
      text,
      scrollRatio: n <= 1 ? 0 : i / (n - 1),
    }))
  }
  return out.slice(0, 120)
}

function tokenize(p: string): string[] {
  const raw = p.toLowerCase().match(/\b[a-z][a-z0-9'-]{2,}\b/g)
  return raw ?? []
}

function buildStatisticalIndex(): IndexTerm[] {
  const paragraphs = paragraphChunks()
  const N = paragraphs.length
  if (N === 0) return []

  const paraTerms: Set<string>[] = []
  const tf = new Map<string, number>()

  paragraphs.forEach((p) => {
    const toks = tokenize(p)
    const uniq = new Set(toks)
    paraTerms.push(uniq)
    for (const tok of toks) {
      tf.set(tok, (tf.get(tok) ?? 0) + 1)
    }
  })

  const df = new Map<string, number>()
  for (const set of paraTerms) {
    for (const t of set) {
      df.set(t, (df.get(t) ?? 0) + 1)
    }
  }

  const scores: { term: string; score: number; firstPara: number }[] = []
  for (const [term, dfc] of df) {
    if (ENGLISH_STOP_WORDS.has(term)) continue
    if (dfc < 2) continue
    const tfn = tf.get(term) ?? 0
    const idf = Math.log((N + 1) / (dfc + 0.5))
    const score = tfn * idf
    let firstPara = 0
    for (let i = 0; i < paraTerms.length; i++) {
      if (paraTerms[i]!.has(term)) {
        firstPara = i
        break
      }
    }
    scores.push({ term, score, firstPara })
  }

  scores.sort((a, b) => b.score - a.score)

  const blocks = Array.from(
    document.querySelectorAll('article p, main p, p, article li, main li, li'),
  )
  return scores.slice(0, 30).map((s) => {
    const el = blocks[s.firstPara]
    const sr = el ? scrollRatioForY(getAbsoluteY(el)) : 0
    return { term: s.term, score: s.score, scrollRatio: sr }
  })
}

function buildResult(regexError?: string): FindResult {
  const sorted = sortMarksDocumentOrder([...matchMarks])
  matchMarks = sorted
  const matchScrollRatios = sorted.map((mk) => scrollRatioForY(getAbsoluteY(mk)))
  const segments = buildSegments(sorted)
  const toc = collectToc()
  const indexTerms = buildStatisticalIndex()
  return {
    matchCount: sorted.length,
    activeIndex,
    capped: false,
    segments,
    matchScrollRatios,
    toc,
    indexTerms,
    snapshot: pageSnapshot(),
    regexError,
  }
}

function applyActiveHighlight() {
  matchMarks.forEach((m, i) => {
    if (i === activeIndex) m.classList.add(ACTIVE_CLASS)
    else m.classList.remove(ACTIVE_CLASS)
  })
  if (activeIndex >= 0 && matchMarks[activeIndex]) {
    matchMarks[activeIndex]!.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
}

function runFind(query: string, options: FindOptions): FindResult {
  clearHighlights()
  if (!query.trim()) {
    const empty = buildResult()
    return {
      ...empty,
      matchCount: 0,
      activeIndex: -1,
      segments: buildSegments([]),
      matchScrollRatios: [],
    }
  }
  const { marks, capped, regexError } = findLiteralOrRegex(query, options)
  matchMarks = sortMarksDocumentOrder(marks)
  activeIndex = matchMarks.length > 0 ? 0 : -1
  applyActiveHighlight()
  const base = buildResult(regexError)
  return {
    ...base,
    matchCount: matchMarks.length,
    activeIndex,
    capped,
    regexError,
  }
}

function findNext(): FindResult {
  if (matchMarks.length === 0) return buildResult()
  activeIndex = (activeIndex + 1) % matchMarks.length
  applyActiveHighlight()
  return buildResult()
}

function findPrev(): FindResult {
  if (matchMarks.length === 0) return buildResult()
  activeIndex = (activeIndex - 1 + matchMarks.length) % matchMarks.length
  applyActiveHighlight()
  return buildResult()
}

function scrollToRatio(ratio: number) {
  const ms = maxScrollY()
  window.scrollTo({ top: ratio * ms, behavior: 'smooth' })
}

function getPageExcerpts(maxChars: number, maxParagraphs: number): {
  excerpts: string[]
  title: string
  url: string
} {
  const paras = paragraphChunks()
  const excerpts: string[] = []
  let n = 0
  for (const p of paras) {
    if (excerpts.length >= maxParagraphs) break
    if (n + p.length > maxChars) {
      const rest = maxChars - n
      if (rest > 200) excerpts.push(p.slice(0, rest))
      break
    }
    excerpts.push(p)
    n += p.length
  }
  const title = document.title || ''
  return { excerpts, title, url: location.href }
}

function onMessage(msg: MsgToContent): MsgResponse {
  if (msg.type === 'PING') {
    return { ok: true, url: location.href }
  }
  if (msg.type === 'FIND') {
    return { ok: true, result: runFind(msg.query, msg.options) }
  }
  if (msg.type === 'FIND_NEXT') {
    return { ok: true, result: findNext() }
  }
  if (msg.type === 'FIND_PREV') {
    return { ok: true, result: findPrev() }
  }
  if (msg.type === 'SCROLL_TO_RATIO') {
    scrollToRatio(msg.ratio)
    return { ok: true, result: buildResult() }
  }
  if (msg.type === 'GET_MAP_SNAPSHOT') {
    return { ok: true, result: buildResult() }
  }
  if (msg.type === 'BUILD_INDEX_ONLY') {
    const indexTerms = buildStatisticalIndex()
    const toc = collectToc()
    const snap = pageSnapshot()
    return {
      ok: true,
      result: {
        matchCount: matchMarks.length,
        activeIndex,
        capped: false,
        segments: buildSegments(matchMarks),
        matchScrollRatios: matchMarks.map((mk) => scrollRatioForY(getAbsoluteY(mk))),
        toc,
        indexTerms,
        snapshot: snap,
      },
    }
  }
  if (msg.type === 'GET_PAGE_EXCERPTS') {
    const { excerpts, title, url } = getPageExcerpts(msg.maxChars, msg.maxParagraphs)
    return { ok: true, excerpts, title, url }
  }
  if (msg.type === 'GET_READING_CHUNKS') {
    const chunks = getReadingChunks()
    const title = document.title || ''
    return { ok: true, chunks, title, url: location.href }
  }
  if (msg.type === 'EXTENSION_COMMAND') {
    if (msg.command === 'find-next') {
      return { ok: true, result: findNext() }
    }
    if (msg.command === 'find-prev') {
      return { ok: true, result: findPrev() }
    }
  }
  return { ok: false, error: 'Unknown message' }
}

chrome.runtime.onMessage.addListener(
  (msg: MsgToContent, _sender, sendResponse: (r: MsgResponse) => void) => {
    sendResponse(onMessage(msg))
    return true
  },
)

/* Resync active highlight on scroll (optional) */
window.addEventListener('scroll', () => {
  /* keep snapshot fresh for UI if needed */
}, { passive: true })
