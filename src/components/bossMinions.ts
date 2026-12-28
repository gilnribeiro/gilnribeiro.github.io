import { readThemeColor } from '../theme'
import { minionPixels } from './pixelMascot'

const MAX_MINIONS = 99
const MAX_SHOTS = 4
const MINION_SIZE = 32
const MINION_LIFE_MS = 7000
const BURST_MS = 600

type Entity = {
  active: boolean
  x: number
  y: number
  dx: number
  dy: number
  born: number
  angle: number
  radius: number
  attackAt: number
  readyAt: number
}

export type CombatHit = 'shot' | 'minion'

export function segmentDistance(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax
  const dy = by - ay
  const length = dx * dx + dy * dy
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

function pool(count: number): Entity[] {
  return Array.from({ length: count }, () => ({
    active: false,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    born: 0,
    angle: 0,
    radius: 0,
    attackAt: -1,
    readyAt: 0,
  }))
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function reflect(value: number, min: number, max: number): number {
  if (value < min) {
    return Math.min(max, min + (min - value))
  }
  if (value > max) {
    return Math.max(min, max - (value - max))
  }
  return value
}

export class BossCombat {
  private layer: HTMLDivElement
  private canvas: HTMLCanvasElement
  private context: CanvasRenderingContext2D | null
  private minions = pool(MAX_MINIONS)
  private shots = pool(MAX_SHOTS)
  private sprite = document.createElement('canvas')
  private spriteColor = ''
  private shotColor = '#ff3d9a'
  private minionCount = 0
  private shotCount = 0
  private wave = 0
  private dirty = false
  private accumulated = 0
  private sampleTime = 0
  private sampleFrames = 0
  private lowRate = false
  private nextMinionAttack = 0
  private damageMarks = Array.from({ length: 12 }, () => ({ x: 0, y: 0, at: -1 }))
  private damageMarkIndex = 0
  private renderTime = 0
  private burstAt = -1
  private burstX = 0
  private burstY = 0
  private burstSize = 0
  private warning = false
  private warningX = 0
  private warningY = 0
  private warningDx = 0
  private warningDy = 0

  constructor(layer: HTMLDivElement) {
    this.layer = layer
    this.canvas = document.createElement('canvas')
    this.canvas.className = 'boss-combat-layer'
    this.canvas.setAttribute('aria-hidden', 'true')
    this.context = this.canvas.getContext('2d')
    layer.prepend(this.canvas)
  }

  private sync() {
    const minions = String(this.minionCount)
    const shots = String(this.shotCount)
    if (this.layer.dataset.minionCount !== minions) {
      this.layer.dataset.minionCount = minions
    }
    if (this.layer.dataset.shotCount !== shots) {
      this.layer.dataset.shotCount = shots
    }
  }

  refreshColors() {
    const color = readThemeColor('--mix-cyan', '#3df0ff')
    this.shotColor = readThemeColor('--mix-magenta', '#ff3d9a')
    if (color === this.spriteColor) {
      return
    }
    this.spriteColor = color
    this.sprite.width = MINION_SIZE
    this.sprite.height = MINION_SIZE
    const ctx = this.sprite.getContext('2d')
    if (!ctx) {
      return
    }
    ctx.clearRect(0, 0, MINION_SIZE, MINION_SIZE)
    const pixels = minionPixels()
    const unit = 2.5
    ctx.fillStyle = color
    ctx.globalAlpha = 0.2
    for (const pixel of pixels) {
      ctx.fillRect(MINION_SIZE / 2 + (pixel.x - 8) * unit - 1, MINION_SIZE / 2 + (pixel.y - 6) * unit - 1, unit + 2, unit + 2)
    }
    ctx.globalAlpha = 1
    for (const pixel of pixels) {
      ctx.fillRect(MINION_SIZE / 2 + (pixel.x - 8) * unit, MINION_SIZE / 2 + (pixel.y - 6) * unit, unit, unit)
    }
  }

  spawn(now: number, x: number, y: number, bossSize: number) {
    for (const minion of this.minions) {
      minion.active = false
    }
    const count = 11 + Math.floor(Math.random() * 89)
    const rotation = Math.random() * Math.PI * 2
    this.nextMinionAttack = now + 700
    let index = 0
    let ring = 0
    while (index < count) {
      const radius = 75 + ring * 48
      const capacity = Math.floor((Math.PI * 2 * radius) / 40)
      const inRing = Math.min(capacity, count - index)
      for (let j = 0; j < inRing; j += 1, index += 1) {
        const minion = this.minions[index]!
        const angle = rotation + ring * 0.45 + (j / inRing) * Math.PI * 2
        const spawnRadius = bossSize * 0.55 + 12 + (index % 5) * 12
        minion.active = true
        minion.x = clamp(x + Math.cos(angle) * spawnRadius, 12, window.innerWidth - 12)
        minion.y = clamp(y + Math.sin(angle) * spawnRadius, 12, window.innerHeight - 12)
        minion.dx = 1
        minion.born = now
        minion.angle = angle
        minion.radius = radius
        minion.attackAt = -1
        minion.readyAt = now + 700 + (index % 5) * 100
      }
      ring += 1
    }
    this.minionCount = count
    this.wave += 1
    this.layer.dataset.minionWave = String(this.wave)
    this.layer.dataset.minionWaveSize = String(count)
    this.sync()
  }

  fire(now: number, x: number, y: number, targetX: number, targetY: number) {
    const shot = this.shots.find((item) => !item.active)
    if (!shot) {
      return
    }
    const dx = targetX - x
    const dy = targetY - y
    const length = Math.hypot(dx, dy)
    shot.active = true
    shot.x = x
    shot.y = y
    shot.dx = length > 0 ? dx / length : 1
    shot.dy = length > 0 ? dy / length : 0
    shot.born = now
    this.shotCount += 1
    this.sync()
  }

  removeMinionAt(x: number, y: number): boolean {
    for (let i = this.minions.length - 1; i >= 0; i -= 1) {
      const minion = this.minions[i]!
      if (minion.active && Math.abs(x - minion.x) <= 10 && Math.abs(y - minion.y) <= 10) {
        minion.active = false
        this.minionCount -= 1
        this.sync()
        return true
      }
    }
    return false
  }

  update(
    now: number,
    dt: number,
    frameMs: number,
    pointerX: number,
    pointerY: number,
    onHit: (kind: CombatHit, dx: number, dy: number) => boolean,
    active: () => boolean,
  ) {
    this.sampleTime += frameMs
    this.sampleFrames += 1
    if (this.sampleTime >= 2000) {
      this.lowRate = this.sampleTime / this.sampleFrames > 33
      this.sampleTime = 0
      this.sampleFrames = 0
    }

    for (const shot of this.shots) {
      if (!shot.active) {
        continue
      }
      const previousX = shot.x
      const previousY = shot.y
      shot.x += shot.dx * 420 * dt
      shot.y += shot.dy * 420 * dt
      let remove =
        now - shot.born >= 5000 ||
        shot.x < 0 ||
        shot.y < 0 ||
        shot.x > window.innerWidth ||
        shot.y > window.innerHeight
      if (segmentDistance(pointerX, pointerY, previousX, previousY, shot.x, shot.y) <= 10) {
        remove = true
        shot.active = false
        this.shotCount -= 1
        onHit('shot', shot.dx, shot.dy)
        if (!active()) {
          return
        }
        continue
      }
      if (remove) {
        shot.active = false
        this.shotCount -= 1
      }
    }

    this.accumulated += dt
    const moveMinions = !this.lowRate || this.accumulated >= 1 / 30
    const minionDt = moveMinions ? this.accumulated : 0
    if (moveMinions) {
      this.accumulated = 0
    }

    if (this.minionCount > 0 && now >= this.nextMinionAttack) {
      this.nextMinionAttack = now + 650
      let launched = 0
      // Rotate through the pool so different minions take turns attacking.
      const offset = Math.floor(now / 650) % MAX_MINIONS
      for (let pass = 0; pass < 2 && launched < 2; pass += 1) {
        for (let j = 0; j < MAX_MINIONS && launched < 2; j += 1) {
          const minion = this.minions[(offset + j * 17) % MAX_MINIONS]!
          if (!minion.active || minion.attackAt >= 0 || now < minion.readyAt) {
            continue
          }
          const distance = Math.hypot(pointerX - minion.x, pointerY - minion.y)
          if (distance <= (pass === 0 ? 180 : 320)) {
            minion.attackAt = now
            launched += 1
          }
        }
      }
    }

    for (const minion of this.minions) {
      if (!minion.active) {
        continue
      }
      if (now - minion.born >= MINION_LIFE_MS) {
        minion.active = false
        this.minionCount -= 1
        continue
      }
      const previousX = minion.x
      const previousY = minion.y
      const age = (now - minion.born) / 1000
      const angle = minion.angle + age * 0.18
      const attacking = minion.attackAt >= 0
      const goalX = attacking
        ? pointerX
        : reflect(pointerX + Math.cos(angle) * minion.radius, 14, window.innerWidth - 14)
      const goalY = attacking
        ? pointerY
        : reflect(pointerY + Math.sin(angle) * minion.radius, 14, window.innerHeight - 14)
      const dx = goalX - minion.x
      const dy = goalY - minion.y
      const distance = Math.hypot(dx, dy)
      if (distance > 0 && minionDt > 0) {
        const speed = attacking ? 420 : distance > 250 ? Math.max(360, distance * 1.5) : 240
        const step = Math.min(distance, speed * minionDt)
        minion.x += (dx / distance) * step
        minion.y += (dy / distance) * step
        minion.dx = dx < 0 ? -1 : 1
      }
      if (attacking) {
        const contact = segmentDistance(pointerX, pointerY, previousX, previousY, minion.x, minion.y) <= 16
        if (contact) {
          const hit = onHit('minion', pointerX - previousX, pointerY - previousY)
          if (!active()) {
            return
          }
          if (hit) {
            const mark = this.damageMarks[this.damageMarkIndex]!
            this.damageMarkIndex = (this.damageMarkIndex + 1) % this.damageMarks.length
            mark.x = pointerX + (this.damageMarkIndex % 2 === 0 ? 18 : -28)
            mark.y = pointerY - 18
            mark.at = now
          }
        }
        if (contact || now - minion.attackAt > 1200) {
          minion.attackAt = -1
          minion.readyAt = now + 1400
        }
      }
    }
    this.renderTime = now
    this.sync()
  }

  setWarning(visible: boolean, x = 0, y = 0, dx = 0, dy = 0) {
    this.warning = visible
    this.warningX = x
    this.warningY = y
    this.warningDx = dx
    this.warningDy = dy
  }

  burst(x: number, y: number, size: number) {
    this.burstAt = performance.now()
    this.burstX = x
    this.burstY = y
    this.burstSize = size
  }

  clear() {
    for (const minion of this.minions) {
      minion.active = false
    }
    for (const shot of this.shots) {
      shot.active = false
    }
    this.minionCount = 0
    this.shotCount = 0
    for (const mark of this.damageMarks) {
      mark.at = -1
    }
    this.warning = false
    this.accumulated = 0
    this.sampleTime = 0
    this.sampleFrames = 0
    this.lowRate = false
    this.sync()
    this.hide()
  }

  hide() {
    if (this.dirty && this.context) {
      this.context.setTransform(1, 0, 0, 1, 0, 0)
      this.context.clearRect(0, 0, this.canvas.width, this.canvas.height)
    }
    this.dirty = false
  }

  render() {
    const ctx = this.context
    if (!ctx) {
      return
    }
    const burstAge = this.burstAt < 0 ? BURST_MS : performance.now() - this.burstAt
    const bursting = burstAge < BURST_MS
    if (!bursting) {
      this.burstAt = -1
    }
    if (this.minionCount === 0 && this.shotCount === 0 && !this.warning && !bursting) {
      this.hide()
      return
    }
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
    ctx.imageSmoothingEnabled = false
    this.dirty = true

    if (this.warning) {
      ctx.strokeStyle = this.shotColor
      ctx.globalAlpha = 0.8
      ctx.lineWidth = 2
      ctx.setLineDash([8, 6])
      ctx.beginPath()
      ctx.moveTo(this.warningX, this.warningY)
      ctx.lineTo(this.warningX + this.warningDx * 405, this.warningY + this.warningDy * 405)
      ctx.stroke()
      ctx.setLineDash([])
    }

    ctx.globalAlpha = 0.9
    for (const minion of this.minions) {
      if (minion.active) {
        ctx.drawImage(this.sprite, Math.round(minion.x - MINION_SIZE / 2), Math.round(minion.y - MINION_SIZE / 2))
      }
    }

    ctx.font = 'bold 12px "IBM Plex Mono", monospace'
    ctx.textAlign = 'center'
    for (const mark of this.damageMarks) {
      const age = this.renderTime - mark.at
      if (mark.at >= 0 && age >= 0 && age < 700) {
        ctx.globalAlpha = 1 - age / 700
        ctx.fillStyle = this.shotColor
        ctx.fillText('-2', Math.round(mark.x), Math.round(mark.y - age / 35))
      }
    }

    ctx.globalAlpha = 1
    ctx.fillStyle = this.shotColor
    for (const shot of this.shots) {
      if (shot.active) {
        ctx.fillRect(Math.round(shot.x - 5), Math.round(shot.y - 2), 10, 4)
        ctx.fillRect(Math.round(shot.x - 2), Math.round(shot.y - 5), 4, 10)
      }
    }

    if (bursting) {
      const t = burstAge / BURST_MS
      ctx.globalAlpha = 1 - t
      for (let i = 0; i < 24; i += 1) {
        const angle = i * 2.399963
        const distance = (0.15 + t) * this.burstSize * (0.45 + (i % 4) * 0.15)
        const size = 4 + (i % 3) * 2
        ctx.fillStyle = i % 3 === 0 ? this.spriteColor : this.shotColor
        ctx.fillRect(
          Math.round(this.burstX + Math.cos(angle) * distance),
          Math.round(this.burstY + Math.sin(angle) * distance),
          size,
          size,
        )
      }
    }
    ctx.globalAlpha = 1
  }

  destroy() {
    this.clear()
    this.canvas.remove()
  }
}
