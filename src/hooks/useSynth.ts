import { useState, useCallback, useRef, useEffect } from 'react'
import * as Tone from 'tone'
import { buildSynths, disposeSynths, type TrackSynth } from '../lib/synthEngine'
import type { ParsedSong } from '../lib/midiParser'

export type TransportState = 'stopped' | 'playing' | 'paused'

export function useSynth(
  song: ParsedSong | null,
  onBeat: () => void,
  onNoteOn: (trackIndex: number, velocity: number) => void,
) {
  const [state, setState] = useState<TransportState>('stopped')
  const [progress, setProgress] = useState(0)
  const synthsRef = useRef<TrackSynth[]>([])
  const rafRef = useRef<number>(0)
  const beatRepeatRef = useRef<Tone.ToneEvent | null>(null)

  useEffect(() => {
    return () => {
      Tone.getTransport().stop()
      Tone.getTransport().cancel()
      disposeSynths(synthsRef.current)
      beatRepeatRef.current?.dispose()
      cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const scheduleNotes = useCallback((s: ParsedSong) => {
    const transport = Tone.getTransport()
    transport.stop()
    transport.cancel()
    disposeSynths(synthsRef.current)
    beatRepeatRef.current?.dispose()

    transport.bpm.value = s.bpm

    const synths = buildSynths(s.tracks)
    synthsRef.current = synths

    s.tracks.forEach((track, ti) => {
      const ts = synths[ti]
      track.notes.forEach((note) => {
        transport.schedule((audioTime) => {
          onNoteOn(ti, note.velocity)
          if (ts.type === 'drum') {
            const midiNum = note.midi
            const isDrumKick = [35, 36, 38, 40].includes(midiNum)
            if (isDrumKick) {
              ts.kick?.triggerAttackRelease('C1', note.duration, audioTime, note.velocity)
            } else {
              ts.hihat?.triggerAttackRelease(note.duration, audioTime, note.velocity)
            }
          } else if (ts.type === 'bass') {
            ;(ts.synth as Tone.MonoSynth).triggerAttackRelease(
              note.note,
              note.duration,
              audioTime,
              note.velocity,
            )
          } else {
            ;(ts.synth as Tone.PolySynth).triggerAttackRelease(
              note.note,
              note.duration,
              audioTime,
              note.velocity,
            )
          }
        }, note.time)
      })
    })

    beatRepeatRef.current = new Tone.ToneEvent(() => {
      onBeat()
    })
    const repeat = new Tone.Pattern((time) => { void time; onBeat() }, [0], 'up')
    repeat.interval = '4n'
    repeat.start(0)
    beatRepeatRef.current = repeat as unknown as Tone.ToneEvent

    transport.schedule((time) => {
      void time
      setState('stopped')
      setProgress(0)
    }, s.durationSeconds)
  }, [onBeat, onNoteOn])

  useEffect(() => {
    if (!song) return
    scheduleNotes(song)
    setState('stopped')
    setProgress(0)
  }, [song, scheduleNotes])

  const trackProgress = useCallback((duration: number) => {
    const tick = () => {
      const pos = Tone.getTransport().seconds
      setProgress(Math.min(pos / duration, 1))
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  const play = useCallback(async () => {
    if (!song) return
    await Tone.start()
    Tone.getTransport().start()
    setState('playing')
    trackProgress(song.durationSeconds)
  }, [song, trackProgress])

  const pause = useCallback(() => {
    Tone.getTransport().pause()
    setState('paused')
    cancelAnimationFrame(rafRef.current)
  }, [])

  const stop = useCallback(() => {
    Tone.getTransport().stop()
    Tone.getTransport().cancel()
    if (song) scheduleNotes(song)
    setState('stopped')
    setProgress(0)
    cancelAnimationFrame(rafRef.current)
  }, [song, scheduleNotes])

  return { state, progress, play, pause, stop }
}
