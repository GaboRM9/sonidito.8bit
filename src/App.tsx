import { useState, useCallback, useRef, useEffect } from 'react'
import { useMidi } from './hooks/useMidi'
import { useSynth } from './hooks/useSynth'
import { Uploader } from './components/Uploader'
import { PoScreen } from './components/PoScreen'
import { Player } from './components/Player'
import { LyricsDisplay } from './components/LyricsDisplay'
import './index.css'

const LIGHTS = [
  '#f0c040','#cc2020','#1a7a20','#f0c040','#e06020',
  '#f0c040','#cc2020','#f0c040','#e06020','#1a7a20',
  '#f0c040','#cc2020','#1a7a20','#f0c040','#cc2020',
]

const STRIPS = ['o','g','r','n','o','g','r','n','o','g','r','n','o'] as const

export default function App() {
  const { song, fileName, error, loadFile } = useMidi()

  const [beat, setBeat] = useState(false)
  const [frame, setFrame] = useState(0)
  const [trackVelocities, setTrackVelocities] = useState<number[]>([])
  const beatTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleBeat = useCallback(() => {
    setBeat(true)
    setFrame(f => (f + 1) % 4)
    if (beatTimeoutRef.current) clearTimeout(beatTimeoutRef.current)
    beatTimeoutRef.current = setTimeout(() => setBeat(false), 60)
  }, [])

  const handleNoteOn = useCallback((trackIndex: number, velocity: number) => {
    setTrackVelocities(prev => {
      const next = [...prev]
      next[trackIndex] = velocity
      return next
    })
    setTimeout(() => {
      setTrackVelocities(p => {
        const d = [...p]
        d[trackIndex] = Math.max(0, (d[trackIndex] ?? 0) * 0.6)
        return d
      })
    }, 140)
  }, [])

  const { state, progress, currentTime, play, pause, stop, seek } = useSynth(
    song, handleBeat, handleNoteOn
  )

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      if (e.code === 'Space') { e.preventDefault(); state === 'playing' ? pause() : play() }
      if (e.code === 'KeyS') stop()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [state, play, pause, stop])

  const nowPlaying = fileName?.replace(/\.(mid|midi|kar)$/i, '').toUpperCase() ?? null

  return (
    <div className="juke-shadow">
    <div className="juke-frame">
    <div className="juke">

      {/* ── ARCH DOME ── */}
      <div className="juke-arch">
        <div className="arch-lights">
          {LIGHTS.map((c, i) => (
            <span key={i} className="arch-light"
              style={{ '--lc': c, '--li': i } as React.CSSProperties} />
          ))}
        </div>
        <div className="arch-logo">OCHOBIT</div>
        <div className="arch-tag">♪ ROCKOLA 8-BIT ♪</div>
      </div>

      {/* ── MAIN BODY ── */}
      <div className="juke-body">

        {/* left pillar */}
        <div className="juke-pillar">
          {STRIPS.map((c, i) => <div key={i} className={`ps-${c}`} />)}
        </div>

        {/* center content */}
        <div className="juke-center">

          <div className="screen-wrap">
            {/* canvas in its own wrapper so scanlines don't bleed onto dialog */}
            <div className="canvas-wrap">
              <PoScreen
                isPlaying={state === 'playing'}
                beat={beat}
                frame={frame}
                trackVelocities={trackVelocities}
                trackCount={song?.tracks.length ?? 0}
              />
            </div>

            {/* Pokémon dialog lives inside the screen, below the dancer */}
            <LyricsDisplay
              lines={song?.lyrics ?? []}
              currentTime={currentTime}
              isPlaying={state === 'playing'}
            />
          </div>

          <div className="now-playing-bar">
            <span className="now-playing-text">
              {nowPlaying ? `♪ ${nowPlaying}` : '♪ SIN CANCION'}
            </span>
          </div>

          <div className="center-section">
            <Player
              state={state}
              progress={progress}
              bpm={song?.bpm ?? 120}
              duration={song?.durationSeconds ?? 0}
              onPlay={play}
              onPause={pause}
              onStop={stop}
              onSeek={seek}
              disabled={!song}
            />
          </div>

          <div className="center-section">
            <Uploader onFile={loadFile} fileName={fileName} error={error} />
          </div>

        </div>

        {/* right pillar */}
        <div className="juke-pillar">
          {STRIPS.map((c, i) => <div key={i} className={`ps-${c}`} />)}
        </div>

      </div>

      {/* ── BASE ── */}
      <div className="juke-base">
        <span><span className="foot-key">SPACE</span> PLAY/PAUSE</span>
        <span><span className="foot-key">S</span> STOP</span>
        <span><span className="foot-key">DRAG</span> CARGAR</span>
        <span className="base-ver">V1.0</span>
      </div>

    </div>
    </div>
    </div>
  )
}
