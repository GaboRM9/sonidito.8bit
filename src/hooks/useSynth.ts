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
  const beatRepeatIdRef = useRef<number | null>(null)
  const seekPositionRef = useRef(0)

  useEffect(() => {
    return () => {
      Tone.getTransport().stop()
      Tone.getTransport().cancel()
      if (beatRepeatIdRef.current !== null) Tone.getTransport().clear(beatRepeatIdRef.current)
      disposeSynths(synthsRef.current)
      cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const scheduleNotes = useCallback((s: ParsedSong) => {
    const transport = Tone.getTransport()
    transport.stop()
    transport.cancel()

    if (beatRepeatIdRef.current !== null) {
      transport.clear(beatRepeatIdRef.current)
      beatRepeatIdRef.current = null
    }
    disposeSynths(synthsRef.current)

    transport.bpm.value = s.bpm

    const synths = buildSynths(s.tracks)
    synthsRef.current = synths

    s.tracks.forEach((track, ti) => {
      const ts = synths[ti]
      track.notes.forEach((note) => {
        transport.schedule((audioTime) => {
          onNoteOn(ti, note.velocity)
          if (ts.type === 'drum') {
            const isDrumKick = [35, 36, 38, 40].includes(note.midi)
            if (isDrumKick) ts.kick?.triggerAttackRelease('C1', note.duration, audioTime, note.velocity)
            else ts.hihat?.triggerAttackRelease(note.duration, audioTime, note.velocity)
          } else if (ts.type === 'bass') {
            ;(ts.synth as Tone.MonoSynth).triggerAttackRelease(note.note, note.duration, audioTime, note.velocity)
          } else {
            ;(ts.synth as Tone.PolySynth).triggerAttackRelease(note.note, note.duration, audioTime, note.velocity)
          }
        }, note.time)
      })
    })

    beatRepeatIdRef.current = transport.scheduleRepeat(() => {
      onBeat()
    }, '8n') as unknown as number

    transport.schedule(() => {
      setState('stopped')
      setProgress(1)
      cancelAnimationFrame(rafRef.current)
    }, s.durationSeconds)
  }, [onBeat, onNoteOn])

  useEffect(() => {
    if (!song) return
    seekPositionRef.current = 0
    scheduleNotes(song)
    setState('stopped')
    setProgress(0)
  }, [song, scheduleNotes])

  const trackProgress = useCallback((duration: number) => {
    cancelAnimationFrame(rafRef.current)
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
    const offset = seekPositionRef.current
    Tone.getTransport().start(Tone.now(), offset)
    setState('playing')
    trackProgress(song.durationSeconds)
  }, [song, trackProgress])

  const pause = useCallback(() => {
    Tone.getTransport().pause()
    seekPositionRef.current = Tone.getTransport().seconds
    setState('paused')
    cancelAnimationFrame(rafRef.current)
  }, [])

  const stop = useCallback(() => {
    seekPositionRef.current = 0
    if (song) scheduleNotes(song)
    setState('stopped')
    setProgress(0)
    cancelAnimationFrame(rafRef.current)
  }, [song, scheduleNotes])

  const seek = useCallback((timeSeconds: number) => {
    if (!song) return
    const clamped = Math.max(0, Math.min(timeSeconds, song.durationSeconds))
    seekPositionRef.current = clamped

    const wasPlaying = Tone.getTransport().state === 'started'
    scheduleNotes(song)

    setProgress(clamped / song.durationSeconds)

    if (wasPlaying) {
      Tone.getTransport().start(Tone.now(), clamped)
      setState('playing')
      trackProgress(song.durationSeconds)
    } else {
      setState('paused')
    }
  }, [song, scheduleNotes, trackProgress])

  const currentTime = (song?.durationSeconds ?? 0) > 0
    ? progress * song!.durationSeconds
    : 0

  return { state, progress, currentTime, play, pause, stop, seek }
}
