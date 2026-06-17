export interface DrawState {
  isPlaying: boolean
  beat: boolean
  frame: number
  trackVelocities: number[]
  trackCount: number
}

const GOLD = '#f0c040'
const GOLD_DIM = '#7a5a00'
const BG = '#060200'

// ── Sprites 8×12 ─────────────────────────────────────────────
const IDLE: number[][] = [
  [0,1,1,1,1,1,1,0],
  [1,1,0,1,1,0,1,1],
  [1,1,1,0,0,1,1,1],
  [0,1,1,1,1,1,1,0],
  [0,0,1,1,1,1,0,0],
  [0,1,0,1,1,0,1,0],
  [0,1,1,0,0,1,1,0],
  [0,0,1,0,0,1,0,0],
  [0,0,1,0,0,1,0,0],
  [0,1,1,0,0,1,1,0],
  [0,1,0,0,0,0,1,0],
  [0,0,0,0,0,0,0,0],
]
const DANCE_0: number[][] = [
  [1,0,0,1,1,0,0,1],
  [0,1,1,1,1,1,1,0],
  [1,1,0,1,1,0,1,1],
  [1,1,1,0,0,1,1,1],
  [0,1,1,1,1,1,1,0],
  [0,0,1,1,1,1,0,0],
  [0,0,1,0,0,1,0,0],
  [0,0,1,1,1,1,0,0],
  [0,1,1,0,0,1,1,0],
  [1,1,0,0,0,0,1,1],
  [1,0,0,0,0,0,0,1],
  [0,0,0,0,0,0,0,0],
]
const DANCE_1: number[][] = [
  [0,0,1,1,1,1,0,0],
  [0,1,1,1,1,1,1,0],
  [1,1,0,1,1,0,1,1],
  [1,1,1,0,0,1,1,1],
  [0,1,1,1,1,1,1,0],
  [1,1,0,1,1,0,1,1],
  [0,0,1,1,1,1,0,0],
  [0,1,0,0,0,0,1,0],
  [1,1,0,0,0,0,1,1],
  [1,0,0,0,0,0,0,1],
  [0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0],
]
const DANCE_2: number[][] = [
  [0,0,1,1,1,1,0,0],
  [0,1,1,1,1,1,1,0],
  [0,1,1,1,1,1,1,0],
  [0,1,0,0,0,0,1,0],
  [0,0,1,1,1,1,0,0],
  [1,1,0,1,1,0,1,1],
  [1,1,1,1,1,1,1,1],
  [0,1,1,0,0,1,1,0],
  [1,1,0,0,0,0,1,1],
  [1,0,0,0,0,0,0,1],
  [0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0],
]
const DANCE_3: number[][] = [
  [1,0,1,1,1,1,0,1],
  [0,1,1,1,1,1,1,0],
  [1,1,0,1,1,0,1,1],
  [1,1,1,0,0,1,1,1],
  [0,1,1,1,1,1,1,0],
  [0,0,1,1,1,1,0,0],
  [1,0,0,1,1,0,0,1],
  [1,0,1,0,0,1,0,1],
  [0,1,0,0,0,0,1,0],
  [0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0],
]
const DANCE_FRAMES = [DANCE_0, DANCE_1, DANCE_2, DANCE_3]

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  state: DrawState,
  width: number,
  height: number,
) {
  const { isPlaying, beat, frame, trackVelocities, trackCount } = state
  const VU_H = 10

  ctx.fillStyle = BG
  ctx.fillRect(0, 0, width, height)

  // ── dancer ──
  const sprite = isPlaying ? DANCE_FRAMES[frame % DANCE_FRAMES.length] : IDLE
  const px = 5
  const sw = 8 * px
  const sh = 12 * px
  const sx = Math.floor((width - sw) / 2)
  const sy = Math.floor((height - VU_H - sh) / 2)

  if (beat) {
    ctx.shadowColor = GOLD
    ctx.shadowBlur = 14
  }
  ctx.fillStyle = beat ? '#fff' : GOLD
  for (let r = 0; r < sprite.length; r++) {
    for (let c = 0; c < sprite[r].length; c++) {
      if (sprite[r][c]) ctx.fillRect(sx + c * px, sy + r * px, px, px)
    }
  }
  ctx.shadowBlur = 0

  // ── VU bars ──
  const count = Math.min(trackCount, 16)
  if (count > 0) {
    const bw = Math.floor((width - 4) / count)
    const by = height - VU_H
    for (let i = 0; i < count; i++) {
      const vel = trackVelocities[i] ?? 0
      const bh = Math.max(1, Math.round(vel * (VU_H - 1)))
      ctx.fillStyle = '#1a0800'
      ctx.fillRect(2 + i * bw, by, bw - 1, VU_H)
      ctx.fillStyle = GOLD
      if (beat) { ctx.shadowColor = GOLD; ctx.shadowBlur = 6 }
      ctx.fillRect(2 + i * bw, by + VU_H - bh, bw - 1, bh)
      ctx.shadowBlur = 0
    }
  }

  // ── beat border ──
  if (beat) {
    ctx.strokeStyle = GOLD
    ctx.lineWidth = 2
    ctx.shadowColor = GOLD
    ctx.shadowBlur = 8
    ctx.strokeRect(1, 1, width - 2, height - 2)
    ctx.shadowBlur = 0
  } else {
    ctx.strokeStyle = GOLD_DIM
    ctx.lineWidth = 1
    ctx.strokeRect(0.5, 0.5, width - 1, height - 1)
  }
}
