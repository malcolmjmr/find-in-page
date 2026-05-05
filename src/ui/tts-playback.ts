import type { ReadingChunk } from '../messages/protocol'

const STORAGE_RATE = 'peruseTtsRate'
const MAX_UTTERANCE_LEN = 420
/** Empirical ~ chars/sec at speechSynthesis rate 1.0 (display estimate only) */
const BASE_CPS = 12.5

export type TtsTrack = {
  text: string
  scrollRatio: number
  globalStart: number
  length: number
}

function splitLongText(text: string, scrollRatio: number, startOffset: number): TtsTrack[] {
  if (text.length <= MAX_UTTERANCE_LEN) {
    return [
      { text, scrollRatio, globalStart: startOffset, length: text.length },
    ]
  }
  const out: TtsTrack[] = []
  for (let i = 0; i < text.length; i += MAX_UTTERANCE_LEN) {
    const part = text.slice(i, i + MAX_UTTERANCE_LEN)
    out.push({
      text: part,
      scrollRatio,
      globalStart: startOffset + i,
      length: part.length,
    })
  }
  return out
}

export function buildTtsTracks(chunks: ReadingChunk[]): TtsTrack[] {
  let offset = 0
  const tracks: TtsTrack[] = []
  for (const c of chunks) {
    const extra = c.text.length > 0 && !/\s$/.test(c.text) ? ' ' : ''
    const text = c.text + extra
    const parts = splitLongText(text, c.scrollRatio, offset)
    tracks.push(...parts)
    offset += text.length
  }
  return tracks
}

export function totalCharsFromTracks(tracks: TtsTrack[]): number {
  if (tracks.length === 0) return 0
  const last = tracks[tracks.length - 1]!
  return last.globalStart + last.length
}

export function formatListenTime(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec < 0) return '0:00'
  const s = Math.floor(totalSec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${r.toString().padStart(2, '0')}`
  }
  return `${m}:${r.toString().padStart(2, '0')}`
}

function estSecondsForChars(chars: number, rate: number): number {
  return chars / (BASE_CPS * Math.max(0.1, rate))
}

function findTrackIndexForChar(tracks: TtsTrack[], charPos: number): number {
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i]!
    if (charPos < t.globalStart + t.length) return i
  }
  return Math.max(0, tracks.length - 1)
}

export class TtsPlayback {
  private tracks: TtsTrack[] = []
  private totalChars = 0
  private rate = 1
  private currentIndex = 0
  private charPos = 0
  private playing = false
  private paused = false
  private tickTimer: ReturnType<typeof setInterval> | null = null
  private onProgress: (elapsed: number, total: number) => void
  private onScrollSync: (ratio: number) => void
  private onState: (playing: boolean) => void

  constructor(opts: {
    onProgress: (elapsed: number, total: number) => void
    onScrollSync: (ratio: number) => void
    onState: (playing: boolean) => void
  }) {
    this.onProgress = opts.onProgress
    this.onScrollSync = opts.onScrollSync
    this.onState = opts.onState
  }

  async initRateFromStorage(): Promise<void> {
    const r = await chrome.storage.local.get(STORAGE_RATE)
    const v = r[STORAGE_RATE] as number | undefined
    if (typeof v === 'number' && v >= 0.5 && v <= 2) this.rate = v
  }

  getRate(): number {
    return this.rate
  }

  async setRate(r: number): Promise<void> {
    const wasActive = this.isPlaying()
    this.rate = Math.min(2, Math.max(0.5, r))
    await chrome.storage.local.set({ [STORAGE_RATE]: this.rate })
    this.emitProgress()
    if (wasActive) {
      this.stopInner()
      this.speakFromCurrentPosition()
    }
  }

  setChunks(chunks: ReadingChunk[]): void {
    this.stopInner()
    this.tracks = buildTtsTracks(chunks)
    this.totalChars = totalCharsFromTracks(this.tracks)
    this.currentIndex = 0
    this.charPos = 0
    this.emitProgress()
  }

  getTotalSeconds(): number {
    return estSecondsForChars(this.totalChars, this.rate)
  }

  getPlaybackScrollRatio(): number | null {
    if (this.tracks.length === 0) return null
    const i = findTrackIndexForChar(this.tracks, this.charPos)
    return this.tracks[i]?.scrollRatio ?? null
  }

  isPlaying(): boolean {
    return this.playing && !this.paused
  }

  isPaused(): boolean {
    return this.paused
  }

  hasContent(): boolean {
    return this.tracks.length > 0
  }

  play(): void {
    if (this.tracks.length === 0) return
    if (this.charPos >= this.totalChars && this.totalChars > 0) {
      this.charPos = 0
      this.currentIndex = 0
    }
    if (this.paused) {
      try {
        speechSynthesis.resume()
      } catch {
        /* empty */
      }
      this.paused = false
      this.playing = true
      this.onState(true)
      this.startTick()
      return
    }
    this.currentIndex = findTrackIndexForChar(this.tracks, this.charPos)
    this.speakFromCurrentPosition()
  }

  pause(): void {
    if (!this.playing) return
    try {
      speechSynthesis.pause()
    } catch {
      /* empty */
    }
    this.paused = true
    this.onState(false)
    this.stopTick()
  }

  stop(): void {
    this.stopInner()
    this.charPos = 0
    this.currentIndex = 0
    this.emitProgress()
    this.onState(false)
  }

  seekBySeconds(delta: number): void {
    if (this.tracks.length === 0) return
    const wasActive = this.isPlaying()
    const dChars = Math.round(delta * BASE_CPS * this.rate)
    const next = Math.max(0, Math.min(this.totalChars, this.charPos + dChars))
    this.stopInner()
    this.charPos = next
    this.currentIndex = findTrackIndexForChar(this.tracks, this.charPos)
    this.emitProgress()
    const tr = this.tracks[this.currentIndex]
    if (tr) this.onScrollSync(tr.scrollRatio)
    if (this.charPos >= this.totalChars && this.totalChars > 0) {
      this.onState(false)
      return
    }
    if (wasActive) {
      this.speakFromCurrentPosition()
    } else {
      this.onState(false)
    }
  }

  destroy(): void {
    this.stopInner()
    this.stopTick()
    this.onState(false)
  }

  private stopInner(): void {
    try {
      speechSynthesis.cancel()
    } catch {
      /* empty */
    }
    this.playing = false
    this.paused = false
    this.stopTick()
  }

  private emitProgress(): void {
    const total = this.getTotalSeconds()
    const elapsed = estSecondsForChars(this.charPos, this.rate)
    this.onProgress(Math.min(elapsed, total), total)
  }

  private startTick(): void {
    this.stopTick()
    this.tickTimer = setInterval(() => this.emitProgress(), 350)
  }

  private stopTick(): void {
    if (this.tickTimer !== null) {
      clearInterval(this.tickTimer)
      this.tickTimer = null
    }
  }

  private speakFromCurrentPosition(): void {
    const tracks = this.tracks
    if (tracks.length === 0) return

    let idx = this.currentIndex
    let utteranceOffset = 0
    const track = tracks[idx]
    if (!track) return

    if (this.charPos > track.globalStart) {
      utteranceOffset = this.charPos - track.globalStart
      if (utteranceOffset >= track.length) {
        idx++
        utteranceOffset = 0
      }
    } else if (this.charPos < track.globalStart) {
      idx = findTrackIndexForChar(tracks, this.charPos)
      const tr = tracks[idx]
      if (!tr) return
      utteranceOffset = Math.max(0, this.charPos - tr.globalStart)
    }

    this.currentIndex = idx
    this.playing = true
    this.paused = false
    this.onState(true)
    this.startTick()

    const speakNext = (fromIdx: number, textOffset: number) => {
      if (fromIdx >= tracks.length) {
        this.stopInner()
        this.charPos = this.totalChars
        this.emitProgress()
        this.onState(false)
        return
      }

      const tr = tracks[fromIdx]!
      const slice = tr.text.slice(textOffset)
      if (slice.length === 0) {
        speakNext(fromIdx + 1, 0)
        return
      }

      this.onScrollSync(tr.scrollRatio)
      this.currentIndex = fromIdx

      const u = new SpeechSynthesisUtterance(slice)
      u.rate = this.rate
      u.onboundary = (e) => {
        if (e.name === 'word' || e.name === 'sentence' || e.charIndex >= 0) {
          const add = e.charIndex >= 0 ? e.charIndex : 0
          this.charPos = tr.globalStart + textOffset + add
          this.emitProgress()
        }
      }
      u.onend = () => {
        this.charPos = tr.globalStart + tr.length
        this.emitProgress()
        speakNext(fromIdx + 1, 0)
      }
      u.onerror = () => {
        this.charPos = tr.globalStart + tr.length
        speakNext(fromIdx + 1, 0)
      }
      speechSynthesis.speak(u)
    }

    speakNext(idx, utteranceOffset)
  }
}
