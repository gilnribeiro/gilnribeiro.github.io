export type ResultAnimation = 'victory' | 'defeat'

export const RESULT_DURATION: Record<ResultAnimation, number> = {
  victory: 3200,
  defeat: 5000,
}

const CYAN = '#3df0ff'
const MAGENTA = '#ff3d9a'
const LIME = '#b6ff3d'
const AMBER = '#ffb020'
const WHITE = '#ffffff'
const DARK = '#07080d'
const COLORS = [CYAN, MAGENTA, LIME, AMBER, WHITE]

const PALETTE: Record<string, string> = {
  c: CYAN,
  m: MAGENTA,
  l: LIME,
  a: AMBER,
  w: WHITE,
  k: DARK,
  o: '#c96b12',
  p: '#8b5cf6',
  g: '#8b93a7',
  d: '#3b4054',
}

const CURSOR = [
  'kk..........',
  'kwk.........',
  'kwwk........',
  'kwcwk.......',
  'kwccwk......',
  'kwcccwk.....',
  'kwccccwk....',
  'kwcccccwk...',
  'kwccccccwk..',
  'kwcccccccwk.',
  'kwccccccwwwk',
  'kwccckkkk...',
  'kwcwkcck....',
  'kwwkkcck....',
  'kwk..kcck...',
  'kk...kcck...',
  'k.....kk....',
]

const TROPHY = [
  '....kkkkkkkkkkk....',
  'kkkkkwwaaaaaaakkkkk',
  'kaaaaawaaaaaaaoaaak',
  'kaakaaawaaaaaaokak.',
  'kaakaaawaaaaaaokak.',
  '.kakaaawaaaaaaokak.',
  '..kkaaawaaaaaaokk..',
  '....kaaawaaaaok....',
  '.....kaaawaaok.....',
  '......kaaaaok......',
  '.......kaaok.......',
  '.......kaaok.......',
  '......kkkaaokk.....',
  '.....kaaaaaaaok....',
  '.....kppppppppk....',
  '....kkkkkkkkkkkk...',
  '....kppppawppppk...',
  '....kkkkkkkkkkkk...',
]

const DANCER = [
  '......cccc......',
  '.....cccccc.....',
  '....cccccccc....',
  '...cckcccckcc...',
  'm..cccccccccc..m',
  'mm.ckcccccckc.mm',
  '.mmccckkkkcccmm.',
  '...cccccccccc...',
  '....cccccccc....',
  '...cc......cc...',
  '..cc........cc..',
]

const GHOST = [
  '....wwwwww....',
  '..wwwwwwwwww..',
  '.wwwwwwwwwwww.',
  '.wwkkwwwwkkww.',
  'wwwkkwwwwkkwww',
  'wwwkkwwwwkkwww',
  'wwwwwwwwwwwwww',
  'wwwwwwkkwwwwww',
  'wwwwwkwwkwwwww',
  'cwwwwwwwwwwwwc',
  'ccwwwwwwwwwwcc',
  '.ccwwcwwcwwcc.',
  '.cc.c..c..c.c.',
]

const TOMBSTONE = [
  '.....ddddddd.....',
  '...ddgggggggdd...',
  '..dggwwgggggggd..',
  '.dggwggggggggggd.',
  '.dgwgggggggggggd.',
  'dgggggggggggggggd',
  'dgggggggggggggggd',
  'dgggggggggggggggd',
  'dgggggggggggggggd',
  'dgggggggggggggggd',
  'dgggggggggggggggd',
  'dgggggggggggggggd',
  'dgggggggggggggggd',
  'dgggggggggggggggd',
  'dgggggggggggggggd',
  'dgggggggggggggggd',
  'ddddddddddddddddd',
  'ddddddddddddddddd',
]

const HEART = [
  '.mm.mm.',
  'mwmmmmm',
  'mmmmmmm',
  '.mmmmm.',
  '..mmm..',
  '...m...',
]

const STAR = [
  '...w...',
  '...a...',
  '..aaa..',
  'waawaaw',
  '..aaa..',
  '...a...',
  '...w...',
]

const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
}

function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value))
}

function noise(index: number): number {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export class BossResults {
  private canvas: HTMLCanvasElement
  private context: CanvasRenderingContext2D | null
  private kind: ResultAnimation | null = null
  private startedAt = 0
  private x = 0
  private y = 0
  private pointerX = 0
  private pointerY = 0
  private bossX = 0
  private bossY = 0
  private pixel = 4

  constructor() {
    this.canvas = document.createElement('canvas')
    this.canvas.className = 'boss-result-layer'
    this.canvas.setAttribute('aria-hidden', 'true')
    this.context = this.canvas.getContext('2d')
    document.body.appendChild(this.canvas)
  }

  start(kind: ResultAnimation, x: number, y: number, bossX: number, bossY: number) {
    this.kind = kind
    this.startedAt = performance.now()
    this.x = x
    this.y = y
    this.pointerX = x
    this.pointerY = y
    this.bossX = bossX
    this.bossY = bossY
    this.canvas.dataset.result = kind
    document.documentElement.classList.toggle('cursor-defeated', kind === 'defeat')
  }

  clear() {
    this.kind = null
    this.canvas.dataset.result = ''
    document.documentElement.classList.remove('cursor-defeated')
    if (this.context) {
      this.context.setTransform(1, 0, 0, 1, 0, 0)
      this.context.clearRect(0, 0, this.canvas.width, this.canvas.height)
    }
  }

  render() {
    if (!this.kind || !this.context) {
      return
    }
    const elapsed = Math.max(0, performance.now() - this.startedAt)
    const duration = RESULT_DURATION[this.kind]
    if (elapsed >= duration) {
      this.clear()
      return
    }
    const ctx = this.context
    this.pixel = clamp(Math.floor(Math.min(window.innerWidth / 180, window.innerHeight / 185)), 2, 5)
    const width = Math.ceil(window.innerWidth / this.pixel)
    const height = Math.ceil(window.innerHeight / this.pixel)
    if (this.canvas.width !== width) {
      this.canvas.width = width
    }
    if (this.canvas.height !== height) {
      this.canvas.height = height
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, width, height)
    const fade = clamp((duration - elapsed) / 350)

    switch (this.kind) {
      case 'victory':
        this.victory(ctx, elapsed, fade)
        break
      case 'defeat':
        this.defeat(ctx, elapsed, fade)
        break
      default: {
        const exhaustive: never = this.kind
        throw new Error(`Unknown result animation: ${String(exhaustive)}`)
      }
    }
    ctx.globalAlpha = 1
  }

  updatePointer(x: number, y: number) {
    this.pointerX = x
    this.pointerY = y
  }

  private rect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(width), Math.ceil(height))
  }

  private sprite(
    ctx: CanvasRenderingContext2D,
    rows: readonly string[],
    x: number,
    y: number,
    scale = 1,
    angle = 0,
    tint?: string,
  ) {
    const height = rows.length
    const width = Math.max(...rows.map((row) => row.length))
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    rows.forEach((row, rowIndex) => {
      for (let column = 0; column < row.length; column += 1) {
        const key = row[column]
        const color = key ? PALETTE[key] : undefined
        if (!color) {
          continue
        }
        const ox = (column - width / 2) * scale
        const oy = (rowIndex - height / 2) * scale
        this.rect(
          ctx,
          x + ox * cos - oy * sin,
          y + ox * sin + oy * cos,
          scale,
          scale,
          tint && key !== 'k' ? tint : color,
        )
      }
    })
  }

  private text(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    scale: number,
    color: string,
    time = 0,
    animated = false,
    shadow = DARK,
  ) {
    const width = (text.length * 6 - 1) * scale
    const left = Math.round(x - width / 2)
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < text.length; i += 1) {
        const glyph = FONT[text[i]!]
        if (!glyph) {
          continue
        }
        let offset = 0
        if (animated) {
          const appear = clamp((time - i * 55) / 250)
          if (appear <= 0) {
            continue
          }
          offset = -Math.pow(1 - appear, 2) * 35 + Math.round(Math.sin(time / 180 - i * 0.7) * 1.5)
        }
        glyph.forEach((row, rowIndex) => {
          for (let column = 0; column < row.length; column += 1) {
            if (row[column] !== '1') {
              continue
            }
            const px = left + (i * 6 + column) * scale
            const py = y + rowIndex * scale + offset
            if (pass === 0) {
              if (shadow === color) {
                continue
              }
              const depth = scale > 1 ? 1 : 0
              if (depth > 0) {
                this.rect(ctx, px + depth, py + depth, scale, scale, shadow)
              } else {
                this.rect(ctx, px + 1, py + 1, scale, scale, shadow)
              }
            } else {
              this.rect(ctx, px, py, scale, scale, color)
            }
          }
        })
      }
    }
  }

  private frame(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string) {
    this.rect(ctx, x + 3, y + 3, width, height, DARK)
    this.rect(ctx, x + 2, y, width - 4, height, color)
    this.rect(ctx, x, y + 2, width, height - 4, color)
    this.rect(ctx, x + 2, y + 2, width - 4, height - 4, '#10131c')
    for (const [cx, cy] of [
      [x + 4, y + 4],
      [x + width - 6, y + 4],
      [x + 4, y + height - 6],
      [x + width - 6, y + height - 6],
    ]) {
      this.rect(ctx, cx!, cy!, 2, 2, color)
    }
  }

  private ring(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, size = 1) {
    const count = Math.max(12, Math.ceil(radius * 2))
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2
      this.rect(ctx, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, size, size, color)
    }
  }

  private victory(ctx: CanvasRenderingContext2D, elapsed: number, fade: number) {
    const width = ctx.canvas.width
    const height = ctx.canvas.height
    const cx = Math.round(width / 2)
    const cy = Math.round(height * 0.47)
    const intro = clamp(elapsed / 250)
    const alpha = fade * intro
    ctx.globalAlpha = 0.48 * alpha
    this.rect(ctx, 0, 0, width, height, DARK)

    // Stepped rays behind the trophy.
    ctx.globalAlpha = 0.24 * alpha
    const reach = Math.hypot(width, height) / 2
    for (let ray = 0; ray < 12; ray += 1) {
      const angle = (ray / 12) * Math.PI * 2 + elapsed / 5000
      for (let distance = 18; distance < reach; distance += 3) {
        const spread = Math.floor(distance / 35)
        for (let side = -spread; side <= spread; side += 1) {
          this.rect(
            ctx,
            cx + Math.cos(angle) * distance - Math.sin(angle) * side * 2,
            cy + Math.sin(angle) * distance + Math.cos(angle) * side * 2,
            2,
            2,
            ray % 2 === 0 ? AMBER : CYAN,
          )
        }
      }
    }

    // Fireworks rise from below and burst into rings of square sparks.
    for (let i = 0; i < 8; i += 1) {
      const local = elapsed - i * 280
      if (local < 0) {
        continue
      }
      const fx = width * (0.12 + ((i * 5) % 8) / 7 * 0.76)
      const fy = height * (0.16 + noise(i + 20) * 0.43)
      const color = COLORS[i % 4]!
      if (local < 350) {
        const t = local / 350
        ctx.globalAlpha = alpha
        for (let trail = 0; trail < 5; trail += 1) {
          this.rect(ctx, fx, lerp(height, fy, t) + trail * 4, 1, 2, trail === 0 ? WHITE : color)
        }
      } else if (local < 1500) {
        const t = (local - 350) / 1150
        const radius = (1 - Math.pow(1 - t, 3)) * (24 + noise(i) * 15)
        ctx.globalAlpha = alpha * (1 - t)
        for (let spark = 0; spark < 24; spark += 1) {
          const angle = (spark / 24) * Math.PI * 2
          const r = radius * (spark % 2 === 0 ? 1 : 0.65)
          this.rect(ctx, fx + Math.cos(angle) * r, fy + Math.sin(angle) * r + t * t * 18, 2, 2, spark % 3 === 0 ? WHITE : color)
        }
      }
    }

    // Coins and confetti fall across the screen.
    ctx.globalAlpha = alpha
    for (let i = 0; i < 90; i += 1) {
      const x = noise(i + 100) * width + Math.sin(elapsed / 350 + i) * 5
      const y = ((noise(i + 200) * (height + 20) + elapsed * (0.025 + noise(i + 300) * 0.045)) % (height + 20)) - 10
      const color = COLORS[i % 4]!
      if (i % 5 === 0) {
        const spin = Math.abs(Math.cos(elapsed / 120 + i))
        this.rect(ctx, x, y, Math.max(1, Math.round(3 * spin)), 4, AMBER)
        this.rect(ctx, x, y + 1, 1, 1, WHITE)
      } else {
        this.rect(ctx, x, y, 1 + (i % 2), 2, color)
      }
    }

    // A trail of pixels carries the defeated boss's energy to the podium.
    if (elapsed < 1100) {
      const bx = this.bossX / this.pixel
      const by = this.bossY / this.pixel
      for (let i = 0; i < 32; i += 1) {
        const t = clamp((elapsed - i * 12) / 650)
        const arc = Math.sin(t * Math.PI) * (noise(i) - 0.5) * 80
        ctx.globalAlpha = alpha * (1 - t * 0.7)
        this.rect(ctx, lerp(bx, cx, t) + arc, lerp(by, cy, t) - Math.sin(t * Math.PI) * 25, 2, 2, i % 2 ? MAGENTA : AMBER)
      }
    }
    ctx.globalAlpha = alpha

    const floor = cy + 39
    const rise = Math.round((1 - clamp(elapsed / 400)) * 30)
    this.frame(ctx, cx - 22, floor + rise, 44, 25, AMBER)
    this.frame(ctx, cx - 62, floor + 10 + rise, 40, 15, CYAN)
    this.frame(ctx, cx + 22, floor + 10 + rise, 40, 15, MAGENTA)
    this.sprite(ctx, STAR, cx, floor + 12 + rise, 2)

    const drop = clamp(elapsed / 650)
    const bounce = drop < 1 ? -Math.pow(1 - drop, 2) * (cy + 30) : -Math.abs(Math.sin((elapsed - 650) / 230)) * Math.max(0, 1 - (elapsed - 650) / 700) * 9
    const trophyScale = 3
    this.sprite(ctx, TROPHY, cx, floor - 27 + bounce, trophyScale)

    for (const side of [-1, 1]) {
      const jump = Math.abs(Math.sin(elapsed / 210 + (side > 0 ? Math.PI / 2 : 0))) * 12
      const dx = cx + side * 43
      this.sprite(ctx, DANCER, dx, floor - 1 - jump + rise, 2, 0, side < 0 ? CYAN : LIME)
      const crownY = floor - 16 - jump + rise
      if (side > 0) {
        this.rect(ctx, dx - 5, crownY, 11, 3, AMBER)
        for (let i = -5; i <= 5; i += 5) {
          this.rect(ctx, dx + i, crownY - 3, 2, 3, AMBER)
        }
      }
    }

    // Orbiting stars around the trophy.
    for (let i = 0; i < 6; i += 1) {
      const angle = elapsed / 650 + (i / 6) * Math.PI * 2
      const sx = cx + Math.cos(angle) * 43
      const sy = cy - 2 + Math.sin(angle) * 25
      if (Math.floor(elapsed / 120 + i) % 4 !== 0) {
        this.sprite(ctx, STAR, sx, sy, 1)
      }
    }

    const titleScale = width >= 180 ? 3 : 2
    const titleY = Math.max(8, cy - 78)
    this.frame(ctx, cx - 78, titleY - 7, 156, 36, LIME)
    this.text(ctx, 'VICTORY!', cx, titleY, titleScale, AMBER, elapsed, true, MAGENTA)
    if (elapsed > 650) {
      this.text(ctx, 'BOSS DEFEATED', cx, floor + 32, 1, WHITE)
    }
  }

  private defeat(ctx: CanvasRenderingContext2D, elapsed: number, fade: number) {
    const width = ctx.canvas.width
    const height = ctx.canvas.height
    const cx = Math.round(width / 2)
    const cy = Math.round(height * 0.46)
    const startX = this.x / this.pixel
    const startY = this.y / this.pixel
    const move = clamp(elapsed / 500)
    const x = lerp(startX, cx, move)
    const y = lerp(startY, cy, move)
    const intro = clamp(elapsed / 300)

    ctx.globalAlpha = 0.72 * intro * fade
    this.rect(ctx, 0, 0, width, height, '#10050d')

    // Pulsing pixel border and horizontal scan lines.
    const pulse = 0.5 + 0.5 * Math.sin(elapsed / 160)
    ctx.globalAlpha = fade
    for (let depth = 0; depth < 5; depth += 1) {
      ctx.globalAlpha = fade * (1 - depth / 5) * (0.45 + pulse * 0.4)
      for (let i = 0; i < width; i += 4) {
        this.rect(ctx, i + (depth % 2) * 2, depth * 2, 3, 2, MAGENTA)
        this.rect(ctx, i + (depth % 2) * 2, height - 2 - depth * 2, 3, 2, MAGENTA)
      }
      for (let i = 0; i < height; i += 4) {
        this.rect(ctx, depth * 2, i, 2, 3, MAGENTA)
        this.rect(ctx, width - 2 - depth * 2, i, 2, 3, MAGENTA)
      }
    }
    ctx.globalAlpha = 0.16 * fade
    for (let row = Math.floor(elapsed / 80) % 3; row < height; row += 3) {
      this.rect(ctx, 0, row, width, 1, DARK)
    }

    if (elapsed < 180 || (elapsed >= 2200 && elapsed < 2380)) {
      const flash = elapsed < 180 ? 1 - elapsed / 180 : 1 - (elapsed - 2200) / 180
      ctx.globalAlpha = flash * 0.65
      this.rect(ctx, 0, 0, width, height, elapsed < 180 ? MAGENTA : WHITE)
    }

    // Cracks spread across the screen from the cursor.
    const crack = clamp((elapsed - 250) / 1500)
    ctx.globalAlpha = fade * (elapsed > 2200 ? clamp(1 - (elapsed - 2200) / 1000) : 1)
    for (let branch = 0; branch < 10; branch += 1) {
      const base = (branch / 10) * Math.PI * 2 + noise(branch) * 0.3
      const segments = Math.floor(crack * 22)
      for (let segment = 0; segment < segments; segment += 1) {
        const distance = 12 + segment * 8
        const angle = base + (noise(branch * 30 + segment) - 0.5) * 0.16
        const px = x + Math.cos(angle) * distance
        const py = y + Math.sin(angle) * distance
        this.rect(ctx, px, py, 3, 2, segment % 3 === 0 ? WHITE : MAGENTA)
        if (segment > 0) {
          const previous = 12 + (segment - 1) * 8
          const previousAngle = base + (noise(branch * 30 + segment - 1) - 0.5) * 0.16
          this.line(ctx, x + Math.cos(previousAngle) * previous, y + Math.sin(previousAngle) * previous, px, py, MAGENTA)
        }
        if (segment === 8 || segment === 14) {
          this.line(ctx, px, py, px + Math.cos(base + 0.7) * 18, py + Math.sin(base + 0.7) * 18, '#8b5cf6')
        }
      }
    }

    const shake = elapsed < 2200 ? (elapsed < 500 ? 5 : 1 + (elapsed / 2200) * 4) : 0
    const tick = Math.floor(elapsed / 45)
    const sx = Math.round((noise(tick) - 0.5) * shake * 2)
    const sy = Math.round((noise(tick + 50) - 0.5) * shake * 2)

    if (elapsed < 2200) {
      const scale = 2 + Math.round(clamp(elapsed / 500) * 3)
      const split = clamp((elapsed - 1200) / 1000)
      ctx.globalAlpha = 0.65
      this.sprite(ctx, CURSOR, x + sx - 3 - split * 5, y + sy, scale, 0, MAGENTA)
      this.sprite(ctx, CURSOR, x + sx + 3 + split * 5, y + sy, scale, 0, CYAN)
      ctx.globalAlpha = 1
      CURSOR.forEach((row, rowIndex) => {
        for (let column = 0; column < row.length; column += 1) {
          const color = PALETTE[row[column]!]
          if (!color) {
            continue
          }
          const side = column < 4 + Math.floor(rowIndex / 4) ? -1 : 1
          const glitch = elapsed > 400 && noise(rowIndex + tick * 17) > 0.88 ? (noise(tick + rowIndex) - 0.5) * 16 : 0
          this.rect(
            ctx,
            x + sx + (column - 6) * scale + side * split * 12 + glitch,
            y + sy + (rowIndex - 8.5) * scale + split * (side > 0 ? 5 : -3),
            scale,
            scale,
            elapsed < 180 ? WHITE : color,
          )
        }
      })
    }

    // Explosion and falling fragments.
    if (elapsed >= 2200 && elapsed < 4300) {
      const t = (elapsed - 2200) / 1000
      for (let wave = 0; wave < 3; wave += 1) {
        const local = t - wave * 0.18
        if (local >= 0 && local < 1.1) {
          ctx.globalAlpha = (1 - local / 1.1) * fade
          this.ring(ctx, cx, cy, 8 + local * Math.max(width, height) * 0.55, wave === 1 ? CYAN : MAGENTA, 2)
        }
      }
      for (let i = 0; i < 150; i += 1) {
        const angle = noise(i + 400) * Math.PI * 2
        const speed = 35 + noise(i + 600) * 150
        const px = cx + Math.cos(angle) * speed * t
        const py = cy + Math.sin(angle) * speed * t - 35 * t + 65 * t * t
        ctx.globalAlpha = clamp(1 - (t - 0.8) / 1.3) * fade
        const size = 1 + (i % 4)
        this.rect(ctx, px, py, size, size, [CYAN, MAGENTA, WHITE, '#8b5cf6'][i % 4]!)
      }
    }

    // Tombstone and a rising cursor ghost.
    if (elapsed >= 2600 && elapsed < 4400) {
      const appear = clamp((elapsed - 2600) / 450)
      const leave = clamp((4400 - elapsed) / 300)
      ctx.globalAlpha = appear * leave
      const ground = cy + 43
      const stoneY = ground - 25 + (1 - appear) * 25
      this.sprite(ctx, TOMBSTONE, cx, stoneY, 3)
      this.text(ctx, 'RIP', cx, stoneY - 12, 1, DARK, 0, false, DARK)
      this.sprite(ctx, CURSOR, cx, stoneY + 8, 1, 0, DARK)
      this.rect(ctx, cx - 48, ground + 1, 96, 3, '#8b5cf6')
      this.rect(ctx, cx - 60, ground + 4, 120, 2, '#3b4054')

      const rise = (elapsed - 2600) / 1800
      const ghostX = cx + Math.sin(elapsed / 220) * 10
      const ghostY = cy - 20 - rise * 30
      ctx.globalAlpha = appear * leave * (0.9 - rise * 0.35)
      this.sprite(ctx, GHOST, ghostX, ghostY, 2)

      ctx.globalAlpha = appear * leave
      const titleScale = width >= 200 ? 3 : 2
      const glitch = Math.floor(elapsed / 100) % 11 === 0 ? 3 : 0
      this.text(ctx, 'GAME OVER', cx + glitch, Math.max(12, cy - 91), titleScale, MAGENTA, 0, false, '#8b5cf6')
      this.text(ctx, 'MOUSE DEFEATED', cx, ground + 15, 1, WHITE)
    }

    // Reassemble the cursor at the current pointer position.
    if (elapsed >= 4200) {
      const t = clamp((elapsed - 4200) / 650)
      const eased = 1 - Math.pow(1 - t, 3)
      const targetX = clamp(this.pointerX / this.pixel, 12, width - 12)
      const targetY = clamp(this.pointerY / this.pixel, 17, height - 17)
      ctx.globalAlpha = 1
      CURSOR.forEach((row, rowIndex) => {
        for (let column = 0; column < row.length; column += 1) {
          const color = PALETTE[row[column]!]
          if (!color) {
            continue
          }
          const index = rowIndex * 12 + column
          const angle = noise(index + 800) * Math.PI * 2
          const distance = 35 + noise(index + 1000) * 90
          const fromX = cx + Math.cos(angle) * distance
          const fromY = cy + Math.sin(angle) * distance
          const scale = lerp(2, 1, eased)
          this.rect(
            ctx,
            lerp(fromX, targetX + column - 6, eased),
            lerp(fromY, targetY + rowIndex - 8.5, eased),
            scale,
            scale,
            color,
          )
        }
      })
      ctx.globalAlpha = fade
      this.text(ctx, 'REBOOTING', cx, Math.max(12, cy - 65), 2, CYAN)
      this.frame(ctx, cx - 40, cy + 55, 80, 10, CYAN)
      this.rect(ctx, cx - 37, cy + 58, Math.round(74 * t), 4, CYAN)
    }

    // Broken hearts reinforce the loss of the mouse.
    if (elapsed < 2600) {
      ctx.globalAlpha = fade
      for (let i = 0; i < 3; i += 1) {
        const hx = cx + (i - 1) * 25
        const hy = cy + 65
        const lost = elapsed > 300 + i * 550
        this.sprite(ctx, HEART, hx, hy, 2, 0, lost ? '#3b4054' : undefined)
        if (lost) {
          this.line(ctx, hx + 1, hy - 6, hx - 2, hy, DARK)
          this.line(ctx, hx - 2, hy, hx + 2, hy + 5, DARK)
        }
      }
    }
    ctx.globalAlpha = 1
  }

  private line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))))
    for (let i = 0; i <= steps; i += 1) {
      this.rect(ctx, lerp(x1, x2, i / steps), lerp(y1, y2, i / steps), 1, 1, color)
    }
  }

  destroy() {
    this.clear()
    this.canvas.remove()
  }
}
