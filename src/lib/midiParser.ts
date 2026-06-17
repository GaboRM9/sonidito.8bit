import { Midi } from '@tonejs/midi'
import { extractLyrics, type LyricLine } from './karParser'

export interface ParsedNote {
  time: number
  note: string
  midi: number
  duration: number
  velocity: number
}

export interface ParsedTrack {
  name: string
  channel: number
  notes: ParsedNote[]
  isDrum: boolean
}

export interface ParsedSong {
  bpm: number
  durationSeconds: number
  tracks: ParsedTrack[]
  lyrics: LyricLine[]
}

export function parseMidi(buffer: ArrayBuffer): ParsedSong {
  const midi = new Midi(buffer)

  const bpm = midi.header.tempos.length > 0 ? midi.header.tempos[0].bpm : 120

  const tracks: ParsedTrack[] = midi.tracks
    .filter((t) => t.notes.length > 0)
    .map((t) => ({
      name: t.name || 'Track',
      channel: t.channel ?? 0,
      isDrum: t.channel === 9,
      notes: t.notes.map((n) => ({
        time: n.time,
        note: n.name,
        midi: n.midi,
        duration: Math.max(n.duration, 0.05),
        velocity: n.velocity,
      })),
    }))

  const lastNote = tracks
    .flatMap((t) => t.notes)
    .reduce((max, n) => Math.max(max, n.time + n.duration), 0)

  const lyrics = extractLyrics(buffer)

  return { bpm, durationSeconds: lastNote, tracks, lyrics }
}
