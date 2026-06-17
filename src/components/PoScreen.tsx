import { useRef, useEffect } from 'react'
import { drawFrame, type DrawState } from '../lib/animator'

const W = 160
const H = 96

interface Props {
  isPlaying: boolean
  beat: boolean
  frame: number
  trackVelocities: number[]
  trackCount: number
}

export function PoScreen({ isPlaying, beat, frame, trackVelocities, trackCount }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef<DrawState>({ isPlaying, beat, frame, trackVelocities, trackCount })

  useEffect(() => {
    stateRef.current = { isPlaying, beat, frame, trackVelocities, trackCount }
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let rafId: number
    const loop = () => {
      drawFrame(ctx, stateRef.current, W, H)
      rafId = requestAnimationFrame(loop)
    }
    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [])

  return <canvas ref={canvasRef} width={W} height={H} className="po-screen" />
}
