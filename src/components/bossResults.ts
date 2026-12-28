export type ResultAnimation = 'victory' | 'defeat'

const DURATION = 1800
const CURSOR_PIXELS = [
  'X.........',
  'XX........',
  'XOX.......',
  'XOOX......',
  'XOOOX.....',
  'XOOOOX....',
  'XOOOOOX...',
  'XOOOOOOX..',
  'XOOOOOOOX.',
  'XOOOOXXXXX',
  'XOOXOOX...',
  'XOX.XOOX..',
  'XX..XOOX..',
  'X....XOOX.',
  '.....XXXX.',
]

export class BossResults {
  private canvas: HTMLCanvasElement
  private context: CanvasRenderingContext2D | null
  private kind: ResultAnimation | null = null
  private startedAt = 0
  private x = 0
  private y = 0
  private bossX = 0
  private bossY = 0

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
    if (elapsed >= DURATION) {
      this.clear()
      return
    }
    const ctx = this.context
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.round(window.innerWidth * dpr)
    const height = Math.round(window.innerHeight * dpr)
    if (this.canvas.width !== width) {
      this.canvas.width = width
    }
    if (this.canvas.height !== height) {
      this.canvas.height = height
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    const t = elapsed / DURATION
    const fade = t > 0.8 ? Math.max(0, (1 - t) / 0.2) : 1

    switch (this.kind) {
      case 'defeat': {
        // Keep the enlarged cursor inside the window near edges.
        const x = Math.max(100, Math.min(window.innerWidth - 100, this.x))
        const y = Math.max(110, Math.min(window.innerHeight - 150, this.y))
        ctx.globalAlpha = 0.85 * fade
        ctx.fillStyle = '#ff3d9a'
        ctx.fillRect(0, 0, window.innerWidth, 6)
        ctx.fillRect(0, window.innerHeight - 6, window.innerWidth, 6)
        ctx.fillRect(0, 0, 6, window.innerHeight)
        ctx.fillRect(window.innerWidth - 6, 0, 6, window.innerHeight)

        const unit = 6
        const shake = elapsed < 450 ? Math.sin(elapsed / 18) * 8 : 0
        const fall = Math.max(0, (elapsed - 450) / 1000)
        CURSOR_PIXELS.forEach((row, rowIndex) => {
          for (let column = 0; column < row.length; column += 1) {
            const pixel = row[column]
            if (pixel === '.') {
              continue
            }
            const ox = (column - 4) * unit
            const oy = (rowIndex - 7) * unit
            const angle = Math.atan2(oy, ox) + ((rowIndex + column) % 3 - 1) * 0.35
            const speed = 70 + ((rowIndex * 7 + column * 3) % 6) * 20
            const px = x + ox + shake + Math.cos(angle) * speed * fall
            const py = y + oy + Math.sin(angle) * speed * fall + 150 * fall * fall
            ctx.globalAlpha = fade * Math.max(0, 1 - fall / 1.4)
            ctx.fillStyle = pixel === 'X' ? '#3df0ff' : elapsed < 450 && Math.floor(elapsed / 90) % 2 === 0 ? '#ffffff' : '#ff3d9a'
            ctx.fillRect(Math.round(px), Math.round(py), unit, unit)
          }
        })
        if (elapsed > 1450) {
          document.documentElement.classList.remove('cursor-defeated')
        }
        this.label(ctx, 'Mouse defeated', x, y - 76, '#ff3d9a', fade)
        break
      }
      case 'victory': {
        const colors = ['#3df0ff', '#b6ff3d', '#ff3d9a', '#ffb020']
        for (let wave = 0; wave < 3; wave += 1) {
          const local = (elapsed - wave * 220) / 1000
          if (local < 0 || local > 1) {
            continue
          }
          ctx.globalAlpha = (1 - local) * 0.85
          ctx.strokeStyle = colors[wave]!
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.arc(this.bossX, this.bossY, 20 + local * 150, 0, Math.PI * 2)
          ctx.stroke()
        }
        for (let i = 0; i < 72; i += 1) {
          const angle = i * 2.399963
          const speed = 100 + (i % 7) * 35
          const time = elapsed / 1000
          const px = this.bossX + Math.cos(angle) * speed * time
          const py = this.bossY + Math.sin(angle) * speed * time - 100 * time + 180 * time * time
          ctx.globalAlpha = fade
          ctx.fillStyle = colors[i % colors.length]!
          const size = 4 + (i % 3) * 2
          ctx.fillRect(Math.round(px), Math.round(py), size, size)
        }

        const cx = window.innerWidth / 2
        const cy = Math.max(100, window.innerHeight * 0.28)
        const appear = Math.min(1, elapsed / 250)
        ctx.save()
        ctx.translate(cx, cy)
        ctx.scale(0.7 + 0.3 * appear, 0.7 + 0.3 * appear)
        ctx.globalAlpha = fade * appear
        ctx.fillStyle = '#10131c'
        ctx.strokeStyle = '#b6ff3d'
        ctx.lineWidth = 2
        ctx.fillRect(-150, -48, 300, 96)
        ctx.strokeRect(-150, -48, 300, 96)
        ctx.fillStyle = '#b6ff3d'
        ctx.font = 'bold 32px "IBM Plex Mono", monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('Victory', 0, 0)
        ctx.restore()

        ctx.globalAlpha = fade
        ctx.strokeStyle = '#b6ff3d'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(this.x, this.y, 20 + 8 * Math.sin(elapsed / 100), 0, Math.PI * 2)
        ctx.stroke()
        break
      }
      default: {
        const exhaustive: never = this.kind
        throw new Error(`Unknown result animation: ${String(exhaustive)}`)
      }
    }
    ctx.globalAlpha = 1
  }

  updatePointer(x: number, y: number) {
    if (this.kind === 'victory') {
      this.x = x
      this.y = y
    }
  }

  private label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, alpha: number) {
    ctx.globalAlpha = alpha
    ctx.font = 'bold 14px "IBM Plex Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const width = ctx.measureText(text).width + 20
    const left = Math.max(8, Math.min(window.innerWidth - width - 8, x - width / 2))
    ctx.fillStyle = '#10131c'
    ctx.fillRect(left, y - 15, width, 30)
    ctx.fillStyle = color
    ctx.fillText(text, left + width / 2, y)
  }

  destroy() {
    this.clear()
    this.canvas.remove()
  }
}
