type Point = { x: number; y: number }

type Fragment = {
  home: Point
  scatter: Point
  size: number
  color: string
  delay: number
}

type Damage = {
  panel: HTMLElement
  startedAt: number
  hitAt: number | null
  origin: Point
  target: Point
  fragments: Fragment[]
  accent: string
  secondary: string
}

type Phase = 'idle' | 'damaged' | 'repairing'

const PROJECTILE_MS = 420
const BREAK_MS = 850
const REPAIR_MS = 1900

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
}

function lerp(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

function ease(t: number) {
  const value = clamp(t)
  return value * value * (3 - 2 * value)
}

function absolute(rect: DOMRect, point: Point): Point {
  return { x: rect.left + point.x, y: rect.top + point.y }
}

export class PanelDestruction {
  private layer: HTMLDivElement
  private canvas: HTMLCanvasElement
  private context: CanvasRenderingContext2D | null
  private damage: Damage[] = []
  private phase: Phase = 'idle'
  private nextAttackAt = 0
  private repairAt = 0
  private repairOrigin: Point = { x: 0, y: 0 }
  private onResize = () => this.clear()

  constructor(layer: HTMLDivElement) {
    this.layer = layer
    this.canvas = document.createElement('canvas')
    this.canvas.className = 'panel-destruction-layer'
    this.canvas.setAttribute('aria-hidden', 'true')
    this.context = this.canvas.getContext('2d')
    this.layer.prepend(this.canvas)
    window.addEventListener('resize', this.onResize)
    this.sync()
  }

  get repairing() {
    return this.phase === 'repairing'
  }

  private sync() {
    this.layer.dataset.panelEffect = this.phase
    this.layer.dataset.damagedPanels = this.damage
      .filter((item) => item.hitAt !== null)
      .map((item) => item.panel.id)
      .join(',')
  }

  clear() {
    for (const item of this.damage) {
      this.restore(item)
    }
    this.damage = []
    this.phase = 'idle'
    this.nextAttackAt = 0
    if (this.context) {
      this.context.setTransform(1, 0, 0, 1, 0, 0)
      this.context.clearRect(0, 0, this.canvas.width, this.canvas.height)
    }
    this.sync()
  }

  destroy() {
    this.clear()
    window.removeEventListener('resize', this.onResize)
    this.canvas.remove()
  }

  private restore(item: Damage) {
    item.panel.classList.remove('panel-pixel-broken')
  }

  private attack(now: number, origin: Point) {
    const candidates = [...document.querySelectorAll<HTMLElement>('.rail > .panel')].filter((panel) => {
      const rect = panel.getBoundingClientRect()
      const visible = Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0)
      return visible > rect.width * 0.45 && !this.damage.some((item) => item.panel === panel)
    })
    candidates.sort((a, b) => {
      const distance = (panel: HTMLElement) => {
        const rect = panel.getBoundingClientRect()
        const x = clamp(origin.x, rect.left, rect.right)
        const y = clamp(origin.y, rect.top, rect.bottom)
        return Math.hypot(origin.x - x, origin.y - y) + Math.abs(origin.x - (rect.left + rect.right) / 2) * 0.15
      }
      return distance(a) - distance(b)
    })
    const panel = candidates[0]
    if (!panel) {
      return
    }
    const rect = panel.getBoundingClientRect()
    const style = getComputedStyle(panel)
    const accent = style.getPropertyValue('--accent').trim() || '#3df0ff'
    const secondary = style.getPropertyValue('--secondary').trim() || '#ff3d9a'
    const fragments: Fragment[] = []
    const count = 96
    for (let i = 0; i < count; i += 1) {
      const side = i % 4
      const along = (Math.floor(i / 4) + Math.random() * 0.8) / (count / 4)
      let home: Point
      switch (side) {
        case 0:
          home = { x: along * rect.width, y: 3 }
          break
        case 1:
          home = { x: rect.width - 3, y: along * rect.height }
          break
        case 2:
          home = { x: along * rect.width, y: rect.height - 3 }
          break
        default:
          home = { x: 3, y: along * rect.height }
      }
      // Some fragments come from the panel's header, leaving the reading area clear.
      if (i % 6 === 0) {
        home = { x: 12 + Math.random() * Math.max(1, rect.width - 24), y: 8 + Math.random() * 30 }
      }
      const center = { x: rect.width / 2, y: rect.height / 2 }
      const dx = home.x - center.x
      const dy = home.y - center.y
      const length = Math.hypot(dx, dy) || 1
      const distance = 12 + Math.random() * 32
      fragments.push({
        home,
        scatter: {
          x: home.x + (dx / length) * distance + (Math.random() - 0.5) * 30,
          y: home.y + (dy / length) * distance * 0.5 + 15 + Math.random() * 45,
        },
        size: [6, 8, 10, 12][i % 4]!,
        color: i % 3 === 0 ? secondary : accent,
        delay: Math.random() * 0.18,
      })
    }
    const target = {
      x: clamp(origin.x - rect.left, 8, rect.width - 8),
      y: Math.abs(origin.y - rect.top) < Math.abs(origin.y - rect.bottom) ? 4 : rect.height - 4,
    }
    if (origin.x < rect.left || origin.x > rect.right) {
      target.x = origin.x < rect.left ? 4 : rect.width - 4
      target.y = clamp(origin.y - rect.top, 8, rect.height - 8)
    }
    this.damage.push({ panel, startedAt: now, hitAt: null, origin, target, fragments, accent, secondary })
    this.phase = 'damaged'
    this.sync()
  }

  finishFight(now: number, origin: Point): boolean {
    const pending = this.damage.filter((item) => item.hitAt === null)
    for (const item of pending) {
      this.restore(item)
    }
    this.damage = this.damage.filter((item) => item.hitAt !== null)
    if (this.damage.length === 0) {
      this.clear()
      return false
    }
    this.phase = 'repairing'
    this.repairAt = now
    this.repairOrigin = origin
    this.sync()
    return true
  }

  private square(point: Point, size: number, color: string, alpha = 1) {
    const ctx = this.context
    if (!ctx) {
      return
    }
    ctx.globalAlpha = alpha
    ctx.fillStyle = color
    ctx.fillRect(Math.round(point.x - size / 2), Math.round(point.y - size / 2), size, size)
  }

  private pipeline(rect: DOMRect): Point[] {
    const y = rect.top + 2
    return [
      { x: rect.left + rect.width * 0.15, y },
      { x: rect.left + rect.width * 0.5, y },
      { x: rect.left + rect.width * 0.85, y },
    ]
  }

  private alongPipeline(points: Point[], t: number): Point {
    const scaled = clamp(t) * (points.length - 1)
    const index = Math.min(points.length - 2, Math.floor(scaled))
    return lerp(points[index]!, points[index + 1]!, scaled - index)
  }

  update(now: number, boss: 'hunter' | 'brood' | null, origin: Point, paused: boolean): Point | null {
    if (paused) {
      if (this.phase !== 'idle') {
        this.clear()
      }
      return null
    }
    if (!this.context) {
      return null
    }

    if (boss && this.phase !== 'repairing') {
      const limit = boss === 'brood' ? 3 : 2
      if (this.nextAttackAt === 0) {
        this.nextAttackAt = now + 650
      }
      if (now >= this.nextAttackAt && this.damage.length < limit) {
        this.attack(now, origin)
        this.nextAttackAt = now + (boss === 'brood' ? 1100 : 1700)
      }
    }

    if (this.phase === 'idle') {
      return null
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.round(window.innerWidth * dpr)
    const height = Math.round(window.innerHeight * dpr)
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width
      this.canvas.height = height
    }
    const ctx = this.context
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)

    switch (this.phase) {
      case 'damaged':
        this.drawDamage(now)
        break
      case 'repairing': {
        const elapsed = now - this.repairAt
        const index = Math.floor(elapsed / REPAIR_MS)
        if (index >= this.damage.length) {
          this.clear()
          return null
        }
        let worker: Point | null = null
        this.damage.forEach((item, i) => {
          if (i < index) {
            this.restore(item)
            return
          }
          const rect = item.panel.getBoundingClientRect()
          if (i > index) {
            this.drawBroken(item, rect, now)
            return
          }
          const progress = (elapsed % REPAIR_MS) / REPAIR_MS
          const pipe = this.pipeline(rect)
          const start = i === 0 ? this.repairOrigin : this.pipeline(this.damage[i - 1]!.panel.getBoundingClientRect())[2]!
          worker = progress < 0.2
            ? lerp(start, pipe[0]!, ease(progress / 0.2))
            : this.alongPipeline(pipe, (progress - 0.2) / 0.8)

          const alpha = progress > 0.9 ? (1 - progress) / 0.1 : 1
          ctx.globalAlpha = alpha
          ctx.strokeStyle = '#b6ff3d'
          ctx.lineWidth = 3
          ctx.setLineDash([6, 4])
          ctx.beginPath()
          ctx.moveTo(pipe[0]!.x, pipe[0]!.y)
          ctx.lineTo(pipe[2]!.x, pipe[2]!.y)
          ctx.stroke()
          ctx.setLineDash([])
          pipe.forEach((point, node) => {
            this.square(point, 14, '#07080d', alpha)
            this.square(point, 10, progress >= node / 3 ? '#b6ff3d' : item.accent, alpha)
            this.square(point, 4, '#07080d', alpha)
          })

          for (const fragment of item.fragments) {
            const t = clamp((progress - 0.12 - fragment.delay) / 0.7)
            const home = absolute(rect, fragment.home)
            const scatter = absolute(rect, fragment.scatter)
            let point: Point
            if (t < 0.35) {
              point = lerp(scatter, pipe[0]!, ease(t / 0.35))
            } else if (t < 0.65) {
              point = this.alongPipeline(pipe, (t - 0.35) / 0.3)
            } else {
              point = lerp(pipe[2]!, home, ease((t - 0.65) / 0.35))
            }
            this.square(point, fragment.size, t > 0.3 && t < 0.7 ? '#b6ff3d' : fragment.color, alpha)
          }
        })
        ctx.globalAlpha = 1
        return worker
      }
      default: {
        const exhaustive: never = this.phase
        return exhaustive
      }
    }
    ctx.globalAlpha = 1
    return null
  }

  private drawDamage(now: number) {
    for (const item of this.damage) {
      const rect = item.panel.getBoundingClientRect()
      if (item.hitAt === null) {
        const t = clamp((now - item.startedAt) / PROJECTILE_MS)
        const target = absolute(rect, item.target)
        for (let trail = 3; trail >= 0; trail -= 1) {
          const point = lerp(item.origin, target, clamp(t - trail * 0.06))
          this.square(point, 10 - trail * 2, trail === 0 ? '#ff3d9a' : item.accent, 1 - trail * 0.2)
        }
        if (t >= 1) {
          item.hitAt = now
          item.panel.classList.add('panel-pixel-broken')
          this.sync()
        }
      } else {
        this.drawBroken(item, rect, now)
      }
    }
  }

  private drawBroken(item: Damage, rect: DOMRect, now: number) {
    const elapsed = now - (item.hitAt ?? now)
    const t = clamp(elapsed / BREAK_MS)
    const burst = 1 - Math.pow(1 - t, 3)
    // Draw the remaining jagged sections of the panel frame.
    const ctx = this.context!
    const corners = [
      { x: rect.left, y: rect.top, dx: 1, dy: 1 },
      { x: rect.right, y: rect.top, dx: -1, dy: 1 },
      { x: rect.right, y: rect.bottom, dx: -1, dy: -1 },
      { x: rect.left, y: rect.bottom, dx: 1, dy: -1 },
    ]
    ctx.globalAlpha = 0.85
    ctx.strokeStyle = item.accent
    ctx.lineWidth = 3
    for (const corner of corners) {
      ctx.beginPath()
      ctx.moveTo(corner.x + corner.dx * 64, corner.y)
      ctx.lineTo(corner.x + corner.dx * 48, corner.y)
      ctx.lineTo(corner.x + corner.dx * 48, corner.y + corner.dy * 8)
      ctx.lineTo(corner.x + corner.dx * 32, corner.y + corner.dy * 8)
      ctx.lineTo(corner.x + corner.dx * 32, corner.y)
      ctx.lineTo(corner.x, corner.y)
      ctx.lineTo(corner.x, corner.y + corner.dy * 72)
      ctx.lineTo(corner.x + corner.dx * 8, corner.y + corner.dy * 72)
      ctx.lineTo(corner.x + corner.dx * 8, corner.y + corner.dy * 88)
      ctx.stroke()
    }

    item.fragments.forEach((fragment, index) => {
      const point = lerp(absolute(rect, fragment.home), absolute(rect, fragment.scatter), burst)
      this.square(point, fragment.size, fragment.color, 0.95 - t * 0.15)
      if (index % 4 === 0) {
        this.square(
          { x: point.x + fragment.size, y: point.y },
          fragment.size,
          fragment.color,
          0.95 - t * 0.15,
        )
        this.square(
          { x: point.x, y: point.y + fragment.size },
          fragment.size,
          fragment.color,
          0.95 - t * 0.15,
        )
      }
    })
    if (elapsed < 350) {
      const target = absolute(rect, item.target)
      const radius = 8 + (elapsed / 350) * 36
      for (let i = 0; i < 12; i += 1) {
        const angle = (i / 12) * Math.PI * 2
        this.square(
          { x: target.x + Math.cos(angle) * radius, y: target.y + Math.sin(angle) * radius },
          6,
          item.secondary,
          1 - elapsed / 350,
        )
      }
    }
  }
}
