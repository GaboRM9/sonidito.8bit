import * as Tone from 'tone'
import type { ParsedTrack } from './midiParser'

export type SynthInstance =
  | Tone.PolySynth
  | Tone.MonoSynth
  | Tone.MembraneSynth
  | Tone.MetalSynth

const SQUARE_SYNTH = () =>
  new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'square' },
    envelope: { attack: 0.005, decay: 0.1, sustain: 0.6, release: 0.1 },
    volume: -12,
  }).toDestination()

const BASS_SYNTH = () =>
  new Tone.MonoSynth({
    oscillator: { type: 'sawtooth' },
    envelope: { attack: 0.01, decay: 0.2, sustain: 0.4, release: 0.1 },
    filterEnvelope: { attack: 0.01, decay: 0.1, sustain: 0.5, release: 0.1, baseFrequency: 200, octaves: 2 },
    volume: -10,
  }).toDestination()

const KICK_SYNTH = () =>
  new Tone.MembraneSynth({
    pitchDecay: 0.05,
    octaves: 6,
    envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.1 },
    volume: -6,
  }).toDestination()

const HIHAT_SYNTH = () =>
  new Tone.MetalSynth({
    frequency: 400,
    envelope: { attack: 0.001, decay: 0.08, release: 0.01 },
    harmonicity: 5.1,
    modulationIndex: 32,
    resonance: 4000,
    octaves: 1.5,
    volume: -18,
  }).toDestination()

const DRUM_NOTE_MAP: Record<number, 'kick' | 'hihat'> = {
  35: 'kick', 36: 'kick',
  38: 'kick', 40: 'kick',
  42: 'hihat', 44: 'hihat', 46: 'hihat',
  49: 'hihat', 51: 'hihat', 57: 'hihat', 59: 'hihat',
}

export interface TrackSynth {
  type: 'poly' | 'bass' | 'drum'
  synth: SynthInstance
  kick?: Tone.MembraneSynth
  hihat?: Tone.MetalSynth
}

export function buildSynths(tracks: ParsedTrack[]): TrackSynth[] {
  return tracks.map((track, idx) => {
    if (track.isDrum) {
      return { type: 'drum', synth: KICK_SYNTH(), kick: KICK_SYNTH(), hihat: HIHAT_SYNTH() }
    }
    const avgMidi = track.notes.reduce((s, n) => s + n.midi, 0) / track.notes.length
    if (avgMidi < 48 || idx === tracks.length - 1) {
      return { type: 'bass', synth: BASS_SYNTH() }
    }
    return { type: 'poly', synth: SQUARE_SYNTH() }
  })
}

export function disposeSynths(synths: TrackSynth[]) {
  for (const ts of synths) {
    ts.synth.dispose()
    ts.kick?.dispose()
    ts.hihat?.dispose()
  }
}
