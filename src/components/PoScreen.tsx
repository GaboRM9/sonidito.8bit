import { useRef, useEffect } from 'react'
import { drawFrame } from '../lib/animator'

const W = 128
const H = 64
const SCALE = 4

interface Props {
  isPlaying: boolean
  beat: boolean
  frame: number
  trackVelocities: number[]
  trackCount: number
}

export function PoScreen({ isPlaying, beat, frame, trackVelocities, trackCount }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    drawFrame(ctx, { frame, beat, activeChannels: [], velocities: trackVelocities, idle: !isPlaying }, W, H, trackCount, trackVelocities)
  }, [isPlaying, beat, frame, trackVelocities, trackCount])

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      className="po-screen"
      style={{ width: W * SCALE, height: H * SCALE }}
    />
  )
}
