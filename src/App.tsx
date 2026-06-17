import { useState, useCallback, useRef } from 'react'
import { useMidi } from './hooks/useMidi'
import { useSynth } from './hooks/useSynth'
import { Uploader } from './components/Uploader'
import { PoScreen } from './components/PoScreen'
import { Player } from './components/Player'
import { ChannelBars } from './components/ChannelBars'
import './index.css'

export default function App() {
  const { song, fileName, error, loadFile } = useMidi()

  const [beat, setBeat] = useState(false)
  const [frame, setFrame] = useState(0)
  const [trackVelocities, setTrackVelocities] = useState<number[]>([])
  const beatTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleBeat = useCallback(() => {
    setBeat(true)
    setFrame((f) => f + 1)
    if (beatTimeoutRef.current) clearTimeout(beatTimeoutRef.current)
    beatTimeoutRef.current = setTimeout(() => setBeat(false), 80)
  }, [])

  const handleNoteOn = useCallback((trackIndex: number, velocity: number) => {
    setTrackVelocities((prev) => {
      const next = [...prev]
      next[trackIndex] = velocity
      setTimeout(() => {
        setTrackVelocities((p) => {
          const d = [...p]
          d[trackIndex] = Math.max(0, (d[trackIndex] ?? 0) - 0.3)
          return d
        })
      }, 150)
      return next
    })
  }, [])

  const { state, progress, play, pause, stop } = useSynth(song, handleBeat, handleNoteOn)

  const trackNames = song?.tracks.map((t, i) => t.name || `CH${i + 1}`) ?? []

  return (
    <div className="app">
      <div className="chassis">
        <header className="po-header">
          <span className="logo">SONIDITO</span>
          <span className="logo-sub">.8BIT</span>
        </header>

        <PoScreen
          isPlaying={state === 'playing'}
          beat={beat}
          frame={frame}
          trackVelocities={trackVelocities}
          trackCount={trackNames.length}
        />

        <Player
          state={state}
          progress={progress}
          bpm={song?.bpm ?? 120}
          duration={song?.durationSeconds ?? 0}
          onPlay={play}
          onPause={pause}
          onStop={stop}
          disabled={!song}
        />

        <Uploader onFile={loadFile} fileName={fileName} error={error} />

        {song && <ChannelBars trackNames={trackNames} velocities={trackVelocities} />}
      </div>
    </div>
  )
}
