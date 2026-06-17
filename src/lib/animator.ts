export type AnimatorState = {
  frame: number
  beat: boolean
  activeChannels: number[]
  velocities: number[]
  idle: boolean
}

const IDLE_SPRITE: number[][] = [
  [0,0,1,1,1,1,0,0],
  [0,1,1,1,1,1,1,0],
  [0,1,0,1,1,0,1,0],
  [0,1,1,1,1,1,1,0],
  [0,0,1,1,1,1,0,0],
  [0,1,0,1,1,0,1,0],
  [0,1,1,0,0,1,1,0],
  [0,0,1,0,0,1,0,0],
]

const DANCE_A: number[][] = [
  [0,0,1,1,1,1,0,0],
  [0,1,1,1,1,1,1,0],
  [0,1,0,1,1,0,1,0],
  [0,1,1,1,1,1,1,0],
  [0,0,1,1,1,1,0,0],
  [1,0,1,1,1,1,0,1],
  [1,1,0,0,0,0,1,1],
  [1,0,0,0,0,0,0,1],
]

const DANCE_B: number[][] = [
  [0,0,1,1,1,1,0,0],
  [0,1,1,1,1,1,1,0],
  [0,1,0,1,1,0,1,0],
  [1,1,1,1,1,1,1,1],
  [0,0,1,1,1,1,0,0],
  [0,1,0,1,1,0,1,0],
  [0,0,1,0,0,1,0,0],
  [0,1,0,0,0,0,1,0],
]

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  state: AnimatorState,
  width: number,
  height: number,
  channelCount: number,
  trackVelocities: number[],
) {
  const AMBER = '#FFA500'
  const DIM = '#3a2800'
  const BG = '#0a0a0a'

  ctx.fillStyle = BG
  ctx.fillRect(0, 0, width, height)

  const px = 1
  const sprite = state.idle ? IDLE_SPRITE : state.frame % 2 === 0 ? DANCE_A : DANCE_B
  const spriteScale = 3
  const spriteX = Math.floor(width / 2) - (8 * spriteScale) / 2
  const spriteY = 4

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = sprite[row][col] ? AMBER : BG
      ctx.fillRect(spriteX + col * spriteScale, spriteY + row * spriteScale, spriteScale, spriteScale)
    }
  }

  // VU bars at bottom
  const barCount = Math.min(channelCount, 16)
  const barWidth = Math.floor((width - 8) / Math.max(barCount, 1))
  const barMaxH = 14
  const barY = height - barMaxH - 2

  for (let i = 0; i < barCount; i++) {
    const vel = trackVelocities[i] ?? 0
    const barH = Math.max(1, Math.round(vel * barMaxH))
    ctx.fillStyle = DIM
    ctx.fillRect(4 + i * barWidth, barY, barWidth - 1, barMaxH)
    ctx.fillStyle = AMBER
    ctx.fillRect(4 + i * barWidth, barY + barMaxH - barH, barWidth - 1, barH)
  }

  // Beat flash border
  if (state.beat) {
    ctx.strokeStyle = AMBER
    ctx.lineWidth = px
    ctx.strokeRect(0, 0, width, height)
  }
}
