import { parseMidi as parseMidiRaw } from 'midi-file'

export interface LyricSyllable {
  timeSeconds: number
  text: string
}

export interface LyricLine {
  syllables: LyricSyllable[]
  startTime: number
  endTime: number
}

const SKIP_PREFIX = ['@K', '@V', '@L', '@T', '@W', '@I', '@E', '@']

function isMetaLine(text: string) {
  return SKIP_PREFIX.some((p) => text.startsWith(p))
}

function buildTickConverter(
  tracks: ReturnType<typeof parseMidiRaw>['tracks'],
  ticksPerBeat: number,
) {
  const tempos: Array<{ tick: number; microsPerBeat: number }> = [
    { tick: 0, microsPerBeat: 500000 },
  ]

  for (const track of tracks) {
    let tick = 0
    for (const event of track) {
      tick += event.deltaTime
      if (event.type === 'setTempo') {
        const idx = tempos.findIndex((t) => t.tick === tick)
        if (idx >= 0) tempos[idx].microsPerBeat = event.microsecondsPerBeat
        else tempos.push({ tick, microsPerBeat: event.microsecondsPerBeat })
      }
    }
  }

  tempos.sort((a, b) => a.tick - b.tick)

  return (tick: number): number => {
    let seconds = 0
    let lastTick = 0
    let lastMicros = 500000
    for (const t of tempos) {
      if (t.tick > tick) break
      seconds += ((t.tick - lastTick) * lastMicros) / (ticksPerBeat * 1_000_000)
      lastTick = t.tick
      lastMicros = t.microsPerBeat
    }
    seconds += ((tick - lastTick) * lastMicros) / (ticksPerBeat * 1_000_000)
    return seconds
  }
}

export function extractLyrics(buffer: ArrayBuffer): LyricLine[] {
  const midi = parseMidiRaw(new Uint8Array(buffer))
  const ticksPerBeat = midi.header.ticksPerBeat ?? 480
  const toSeconds = buildTickConverter(midi.tracks, ticksPerBeat)

  // Collect raw syllables — always strip leading \r \n \ (line-break markers)
  // Don't use them as line breaks; we group by timing instead.
  const raw: Array<{ tick: number; text: string }> = []

  for (const track of midi.tracks) {
    let tick = 0
    const trackEvents: typeof raw = []
    for (const event of track) {
      tick += event.deltaTime
      if (event.type === 'lyrics' || event.type === 'text') {
        const raw_text = event.text
        // strip leading line-break markers only
        const text = raw_text.replace(/^[\r\n\\]+/, '')
        if (text.length === 0) continue
        if (isMetaLine(text)) continue
        if (isMetaLine(raw_text.trimStart())) continue
        trackEvents.push({ tick, text })
      }
    }
    if (trackEvents.length > raw.length) {
      raw.length = 0
      raw.push(...trackEvents)
    }
  }

  if (raw.length === 0) return []

  // Convert to timed syllables
  const syllables: LyricSyllable[] = raw.map(({ tick, text }) => ({
    timeSeconds: toSeconds(tick),
    text,
  }))

  // Group syllables into display lines by natural timing gaps.
  // A gap >= GAP_THRESHOLD seconds means a phrase boundary → new line.
  // Also break if a group reaches MAX_SYLS syllables.
  //
  // This is robust against KAR files that put \r on every single syllable
  // (which would create one-syllable "lines" with the old convention approach).
  const GAP_THRESHOLD = 0.85 // seconds of silence → new line
  const MAX_SYLS = 11        // max syllables before forcing a break

  const lines: LyricLine[] = []
  let group: LyricSyllable[] = []

  for (let i = 0; i < syllables.length; i++) {
    const syl = syllables[i]
    const next = syllables[i + 1]
    group.push(syl)

    const gap = next ? next.timeSeconds - syl.timeSeconds : Infinity
    const forceBreak = group.length >= MAX_SYLS

    if (gap >= GAP_THRESHOLD || forceBreak) {
      const last = group[group.length - 1]
      lines.push({
        syllables: group,
        startTime: group[0].timeSeconds,
        endTime: last.timeSeconds + Math.min(gap / 2, 0.6),
      })
      group = []
    }
  }

  if (group.length > 0) {
    const last = group[group.length - 1]
    lines.push({
      syllables: group,
      startTime: group[0].timeSeconds,
      endTime: last.timeSeconds + 0.5,
    })
  }

  // Fix endTimes: each line ends just before the next one starts
  for (let i = 0; i < lines.length - 1; i++) {
    lines[i].endTime = lines[i + 1].startTime - 0.04
  }

  return lines
}
