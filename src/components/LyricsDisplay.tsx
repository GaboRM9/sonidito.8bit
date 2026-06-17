import { useRef } from 'react'
import type { LyricLine, LyricSyllable } from '../lib/karParser'

interface Props {
  lines: LyricLine[]
  currentTime: number
  isPlaying: boolean
}

function findCurrentLineIndex(lines: LyricLine[], t: number): number {
  let idx = -1
  for (let i = 0; i < lines.length; i++) {
    if (t >= lines[i].startTime) idx = i
  }
  return idx
}

// ── Word grouping ─────────────────────────────────────────────
// Syllables in a KAR file are stored without spaces between them.
// Word boundaries are signaled either by a trailing space in the text
// or (fallback) by a timing gap larger than intra-word gaps.

interface Word {
  text: string
  startTime: number
  endTime: number   // = start of next word / line.endTime for last word
}

function syllablesToWords(syls: LyricSyllable[], lineEndTime: number): Word[] {
  if (syls.length === 0) return []

  // Prefer trailing-space convention when the encoder used it
  const usesSpaces = syls.some(s => /[ \t]/.test(s.text))

  const words: Word[] = []
  let acc = ''
  let wordStart = syls[0].timeSeconds

  for (let i = 0; i < syls.length; i++) {
    const syl = syls[i]
    acc += syl.text

    const isLast = i === syls.length - 1
    const nextStart = isLast ? lineEndTime : syls[i + 1].timeSeconds
    const gap = nextStart - syl.timeSeconds

    const breakHere = usesSpaces
      ? /[ \t]/.test(syl.text) || isLast
      : gap > 0.28 || isLast

    if (breakHere) {
      const display = acc.trim()
      if (display) words.push({ text: display, startTime: wordStart, endTime: nextStart })
      acc = ''
      wordStart = nextStart
    }
  }

  return words
}

// ── Word-level line renderer ──────────────────────────────────
interface LineProps {
  line: LyricLine
  currentTime: number
  active: boolean
}

function WordLine({ line, currentTime, active }: LineProps) {
  const words = syllablesToWords(line.syllables, line.endTime)

  if (!active) {
    return (
      <>
        {words.map((w, i) => (
          <span key={i} className="poke-word poke-word--preview">{w.text}&nbsp;</span>
        ))}
      </>
    )
  }

  return (
    <>
      {words.map((w, i) => {
        const isActive = currentTime >= w.startTime && currentTime < w.endTime
        const isSung   = currentTime >= w.endTime
        return (
          <span
            key={i}
            className={`poke-word ${
              isActive ? 'poke-word--active'
              : isSung  ? 'poke-word--sung'
              : 'poke-word--upcoming'
            }`}
          >
            {w.text}&nbsp;
          </span>
        )
      })}
    </>
  )
}

// ── Component ─────────────────────────────────────────────────
export function LyricsDisplay({ lines, currentTime, isPlaying }: Props) {
  if (lines.length === 0) return null

  const idx = findCurrentLineIndex(lines, currentTime)
  const prevIdxRef = useRef(idx)
  prevIdxRef.current = idx

  const currentLine = idx >= 0 ? lines[idx] : null
  const nextLine    = idx >= 0 && idx + 1 < lines.length ? lines[idx + 1] : null

  if (idx < 0) {
    return (
      <div className="poke-wrap">
        <div className="poke-name">★ OCHOBOT</div>
        <div className="poke-box">
          <div className="poke-line poke-line--main">
            <span className="poke-idle">
              {isPlaying ? '♪  ♪  ♪' : '▶ PLAY PARA CANTAR'}
            </span>
          </div>
          <div className="poke-line poke-line--sub" />
        </div>
      </div>
    )
  }

  return (
    <div className="poke-wrap">
      <div className="poke-name">★ OCHOBOT</div>
      <div className="poke-box">

        {/* key on idx → React re-mounts on line change → entrance anim restarts */}
        <div key={`cur-${idx}`} className="poke-line poke-line--main poke-line--enter">
          {currentLine && <WordLine line={currentLine} currentTime={currentTime} active />}
        </div>

        <div className="poke-line poke-line--sub">
          {nextLine && <WordLine line={nextLine} currentTime={-1} active={false} />}
        </div>

        {nextLine && <span className="poke-more">▼</span>}
      </div>
    </div>
  )
}
