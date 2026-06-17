import type { TransportState } from '../hooks/useSynth'

interface Props {
  state: TransportState
  progress: number
  bpm: number
  duration: number
  onPlay: () => void
  onPause: () => void
  onStop: () => void
  disabled: boolean
}

function fmt(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = Math.floor(seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

export function Player({ state, progress, bpm, duration, onPlay, onPause, onStop, disabled }: Props) {
  const elapsed = progress * duration

  return (
    <div className="player">
      <div className="player-info">
        <span className="bpm-display">BPM:{Math.round(bpm)}</span>
        <span className="time-display">{fmt(elapsed)} / {fmt(duration)}</span>
      </div>

      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${progress * 100}%` }} />
      </div>

      <div className="controls">
        {state === 'playing' ? (
          <button className="ctrl-btn" onClick={onPause} disabled={disabled}>⏸ PAUSE</button>
        ) : (
          <button className="ctrl-btn" onClick={onPlay} disabled={disabled}>▶ PLAY</button>
        )}
        <button className="ctrl-btn" onClick={onStop} disabled={disabled || state === 'stopped'}>⏹ STOP</button>
      </div>
    </div>
  )
}
