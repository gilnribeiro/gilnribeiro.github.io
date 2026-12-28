import { useEffect, useRef, useSyncExternalStore } from 'react'
import { emitDashHit, followAllowed, resetCursor, setBossCursor, subscribeMotion } from '../mascotMode'
import { BossResults, RESULT_DURATION } from './bossResults'
import { BossCombat, segmentDistance, type CombatHit } from './bossMinions'
import { PanelDestruction } from './panelDestruction'
import { mascotMarkup, paintMascot, type MascotPose } from './pixelMascot'
import './panelDestruction.css'

const SIZE = 24
const ATTACK_SIZE = 27
const GRID = 16
const CLICK_PAD = 8
const CLICK_GAP_MS = 2000
const ATTACK_CLICKS = 2
const BOSS_CLICKS = 3
const ATTACK_IDLE_MS = 5500
const BOSS_IDLE_MS = 20000
const BOSS_LIMIT_MS = 90000
const READING =
  'p, li, dt, dd, h1, h2, h3, strong, em, figcaption, .label, .panel-lead, .facts, .identity, .lede, .career-timeline, .timeline-card, .timeline-year, .work-card, .work-cards, .work-preview, .portrait-frame, .interest-photo, .pipeline-node, .highlight-card, .highlight-list, .stage-figure, .stage-detail, .flow-player, .diagram-popout, .platform-row, .certificates, .site-nav, .brand, .palette-toggle, .accent-toggle, .sheet, button, a'
const BLOCKING =
  'a, button, [role="button"], input, textarea, select, label, .sheet, .sheet-layer, .diagram-popout, .timeline-card, .work-card, .highlight-card, .site-nav, .nav-toggle, .skip-link, .palette-toggle, .accent-toggle, .rail-controls'

type Point = { x: number; y: number }

type Mode = 'walk' | 'idle' | 'seek' | 'shoot' | 'attack' | 'boss' | 'repair'

type BossKind = 'hunter' | 'brood'

type Graph = {
  cells: Point[]
  neighbors: Map<string, Point[]>
}

type DashPhase = 'none' | 'warning' | 'dashing'
type FightResult = 'victory' | 'defeat' | 'draw' | 'escape'

const BOSSES: Record<BossKind, {
  name: string
  health: number
  dashInterval: number
  dashDamage: number
  shotInterval: number
  shotDamage: number
}> = {
  hunter: { name: 'Hunter', health: 150, dashInterval: 2200, dashDamage: 20, shotInterval: 1100, shotDamage: 5 },
  brood: { name: 'Brood', health: 120, dashInterval: 2800, dashDamage: 15, shotInterval: 1500, shotDamage: 4 },
}

function bossSize(): number {
  return window.innerWidth < 1024 || window.innerHeight < 600 ? 96 : 120
}

export function MascotMark() {
  return (
    <svg
      className="mascot-mark"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: mascotMarkup('idle') }}
    />
  )
}

export function MascotStill() {
  const follow = useSyncExternalStore(subscribeMotion, followAllowed, () => false)
  if (follow) {
    return null
  }
  return (
    <span className="mascot-still" aria-hidden="true">
      <MascotMark />
    </span>
  )
}

function overlayOpen(): boolean {
  return (
    document.querySelector('.sheet-layer') instanceof HTMLElement ||
    document.querySelector('.diagram-popout') instanceof HTMLElement
  )
}

function controlAt(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) {
    return null
  }
  const control = target.closest('a, button, [role="button"], input, textarea, select, label')
  return control instanceof HTMLElement ? control : null
}

function blockingAt(x: number, y: number): boolean {
  const node = document.elementFromPoint(x, y)
  return node instanceof Element && node.closest(BLOCKING) instanceof Element
}

function readingRects(): DOMRect[] {
  return [...document.querySelectorAll(READING)].flatMap((node) => {
    if (!(node instanceof HTMLElement)) {
      return []
    }
    const rect = node.getBoundingClientRect()
    if (rect.width < 2 || rect.height < 2) {
      return []
    }
    return [rect]
  })
}

function hitsReading(x: number, y: number, rects: DOMRect[], size: number, pad = 6): boolean {
  const left = x - pad
  const top = y - pad
  const right = x + size + pad
  const bottom = y + size + pad
  return rects.some((rect) => left < rect.right && right > rect.left && top < rect.bottom && bottom > rect.top)
}

function clampPoint(point: Point, size: number): Point {
  return {
    x: Math.min(window.innerWidth - size - 8, Math.max(8, point.x)),
    y: Math.min(window.innerHeight - size - 8, Math.max(8, point.y)),
  }
}

function safeWaypoints(rects: DOMRect[], size: number): Point[] {
  const points: Point[] = []
  const seen = new Set<string>()
  const width = window.innerWidth
  const height = window.innerHeight

  function add(x: number, y: number) {
    const point = clampPoint({ x, y }, size)
    const key = `${Math.round(point.x)}:${Math.round(point.y)}`
    if (seen.has(key) || hitsReading(point.x, point.y, rects, size, 3)) {
      return
    }
    seen.add(key)
    points.push(point)
  }

  for (let y = 52; y < height - 12; y += GRID) {
    for (let x = 8; x < width - size - 4; x += GRID) {
      add(x, y)
    }
  }

  for (let x = 8; x < width - size - 4; x += GRID) {
    add(x, 52)
    add(x, height - size - 8)
  }
  for (let y = 52; y < height - 12; y += GRID) {
    add(8, y)
    add(width - size - 8, y)
  }

  for (const panel of document.querySelectorAll('.panel')) {
    if (!(panel instanceof HTMLElement)) {
      continue
    }
    const rect = panel.getBoundingClientRect()
    const bridgeX = rect.right - 4
    for (let y = Math.max(52, rect.top + 8); y < Math.min(height - 12, rect.bottom - size); y += GRID) {
      add(bridgeX, y)
      add(rect.left + 4, y)
    }
  }

  return points
}

function nearestSafe(from: Point, rects: DOMRect[], size: number, maxDist = Number.POSITIVE_INFINITY): Point {
  if (!hitsReading(from.x, from.y, rects, size, 2) && maxDist === Number.POSITIVE_INFINITY) {
    return clampPoint(from, size)
  }
  const candidates = safeWaypoints(rects, size)
  let best = clampPoint(from, size)
  let bestDist = Number.POSITIVE_INFINITY
  for (const point of candidates) {
    const dist = Math.hypot(point.x - from.x, point.y - from.y)
    if (dist < bestDist && dist <= maxDist) {
      best = point
      bestDist = dist
    }
  }
  if (bestDist === Number.POSITIVE_INFINITY && maxDist !== Number.POSITIVE_INFINITY) {
    return nearestSafe(from, rects, size)
  }
  return best
}

function cellKey(point: Point): string {
  return `${Math.round(point.x)}:${Math.round(point.y)}`
}

function nearestCell(from: Point, cells: Point[]): Point | null {
  let best: Point | null = null
  let bestDist = Number.POSITIVE_INFINITY
  for (const cell of cells) {
    const dist = Math.hypot(cell.x - from.x, cell.y - from.y)
    if (dist < bestDist) {
      best = cell
      bestDist = dist
    }
  }
  return best
}

function linked(a: Point, b: Point, rects: DOMRect[], size: number): boolean {
  const dist = Math.hypot(b.x - a.x, b.y - a.y)
  if (dist < 1 || dist > GRID * 1.6) {
    return false
  }
  return !hitsReading((a.x + b.x) / 2, (a.y + b.y) / 2, rects, size, 1)
}

function buildGraph(rects: DOMRect[], size: number): Graph {
  const cells = safeWaypoints(rects, size)
  const neighbors = new Map<string, Point[]>()
  const buckets = new Map<string, Point[]>()
  const bucketSize = GRID * 2

  function bucketKey(point: Point): string {
    return `${Math.floor(point.x / bucketSize)}:${Math.floor(point.y / bucketSize)}`
  }

  for (const cell of cells) {
    neighbors.set(cellKey(cell), [])
    const key = bucketKey(cell)
    const list = buckets.get(key) ?? []
    list.push(cell)
    buckets.set(key, list)
  }

  for (const cell of cells) {
    const near: Point[] = []
    const bx = Math.floor(cell.x / bucketSize)
    const by = Math.floor(cell.y / bucketSize)
    for (let ix = bx - 1; ix <= bx + 1; ix += 1) {
      for (let iy = by - 1; iy <= by + 1; iy += 1) {
        for (const other of buckets.get(`${ix}:${iy}`) ?? []) {
          if (cellKey(other) <= cellKey(cell) || !linked(cell, other, rects, size)) {
            continue
          }
          near.push(other)
          neighbors.get(cellKey(other))?.push(cell)
        }
      }
    }
    neighbors.get(cellKey(cell))?.push(...near)
  }
  return { cells, neighbors }
}

function reachableFrom(from: Point, graph: Graph): Point[] {
  const start = nearestCell(from, graph.cells)
  if (!start) {
    return []
  }
  const seen = new Set<string>([cellKey(start)])
  const queue = [start]
  const found = [start]
  let index = 0
  while (index < queue.length) {
    const current = queue[index]
    index += 1
    if (!current) {
      continue
    }
    for (const next of graph.neighbors.get(cellKey(current)) ?? []) {
      if (seen.has(cellKey(next))) {
        continue
      }
      seen.add(cellKey(next))
      queue.push(next)
      found.push(next)
    }
  }
  return found
}

function pathTo(from: Point, goal: Point, graph: Graph, rects: DOMRect[], size: number): Point[] {
  if (graph.cells.length === 0) {
    return []
  }
  const byKey = new Map(graph.cells.map((cell) => [cellKey(cell), cell]))
  const start = nearestCell(from, graph.cells)
  const end = nearestCell(goal, graph.cells)
  if (!start || !end) {
    return []
  }
  const previous = new Map<string, string | null>()
  const queue = [start]
  previous.set(cellKey(start), null)
  let index = 0
  while (index < queue.length) {
    const current = queue[index]
    index += 1
    if (!current) {
      continue
    }
    if (cellKey(current) === cellKey(end)) {
      break
    }
    for (const next of graph.neighbors.get(cellKey(current)) ?? []) {
      if (previous.has(cellKey(next))) {
        continue
      }
      previous.set(cellKey(next), cellKey(current))
      queue.push(next)
    }
  }

  if (!previous.has(cellKey(end))) {
    return []
  }
  const path: Point[] = []
  let cursor: string | null = cellKey(end)
  while (cursor) {
    const cell = byKey.get(cursor)
    if (cell) {
      path.push(cell)
    }
    cursor = previous.get(cursor) ?? null
  }
  path.reverse()
  if (!hitsReading(goal.x, goal.y, rects, size, 4)) {
    path.push(clampPoint(goal, size))
  }
  return path
}

function hitsSpark(x: number, y: number, rects: DOMRect[]): boolean {
  return rects.some((rect) => x >= rect.left - 2 && x <= rect.right + 2 && y >= rect.top - 2 && y <= rect.bottom + 2)
}

function sparkStop(origin: Point, pointerX: number, pointerY: number, rects: DOMRect[], reachPointer: boolean): Point | null {
  const dx = pointerX - origin.x
  const dy = pointerY - origin.y
  const length = Math.hypot(dx, dy) || 1
  const limit = reachPointer ? length : Math.max(0, length - 10)
  let last: Point | null = null
  for (let dist = 8; dist <= limit; dist += 4) {
    const point = {
      x: origin.x + (dx / length) * dist,
      y: origin.y + (dy / length) * dist,
    }
    if (hitsSpark(point.x, point.y, rects)) {
      break
    }
    last = point
  }
  if (!last || Math.hypot(last.x - origin.x, last.y - origin.y) < 12) {
    return null
  }
  return last
}

function standOffNear(pointerX: number, pointerY: number, from: Point, rects: DOMRect[], size: number): Point {
  const dx = pointerX - (from.x + size / 2)
  const dy = pointerY - (from.y + size / 2)
  const base = Math.atan2(dy, dx)
  for (const radius of [36, 52, 68, 88]) {
    for (const turn of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, 3.14]) {
      const angle = base + Math.PI + turn
      const point = clampPoint(
        {
          x: pointerX + Math.cos(angle) * radius - size / 2,
          y: pointerY + Math.sin(angle) * radius - size / 2,
        },
        size,
      )
      if (!hitsReading(point.x, point.y, rects, size, 4)) {
        return point
      }
    }
  }
  return nearestSafe({ x: pointerX - size / 2, y: pointerY - size / 2 }, rects, size)
}

function overlapArea(x: number, y: number, size: number, rects: DOMRect[]): number {
  let area = 0
  for (const rect of rects) {
    const width = Math.min(x + size, rect.right) - Math.max(x, rect.left)
    const height = Math.min(y + size, rect.bottom) - Math.max(y, rect.top)
    if (width > 0 && height > 0) {
      area += width * height
    }
  }
  return area
}

export function Mascot() {
  const follow = useSyncExternalStore(subscribeMotion, followAllowed, () => false)
  const layerRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const sparkRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const hudRef = useRef<HTMLDivElement>(null)
  const barsRef = useRef<HTMLDivElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)
  const bossNameRef = useRef<HTMLSpanElement>(null)
  const bossValueRef = useRef<HTMLSpanElement>(null)
  const mouseValueRef = useRef<HTMLSpanElement>(null)
  const bossFillRef = useRef<HTMLDivElement>(null)
  const mouseFillRef = useRef<HTMLDivElement>(null)
  const liveRef = useRef<HTMLDivElement>(null)
  const nextBossRef = useRef<BossKind>('hunter')

  useEffect(() => {
    if (!follow) {
      return
    }
    const layerNode = layerRef.current
    const bodyNode = bodyRef.current
    const sparkNode = sparkRef.current
    const svgNode = svgRef.current
    const hudNode = hudRef.current
    const barsNode = barsRef.current
    const resultNode = resultRef.current
    const bossNameNode = bossNameRef.current
    const bossValueNode = bossValueRef.current
    const mouseValueNode = mouseValueRef.current
    const bossFillNode = bossFillRef.current
    const mouseFillNode = mouseFillRef.current
    const liveNode = liveRef.current
    if (
      !layerNode || !bodyNode || !sparkNode || !svgNode || !hudNode || !barsNode ||
      !resultNode || !bossNameNode || !bossValueNode || !mouseValueNode ||
      !bossFillNode || !mouseFillNode || !liveNode
    ) {
      return
    }
    const hud: HTMLDivElement = hudNode
    const bars: HTMLDivElement = barsNode
    const resultBox: HTMLDivElement = resultNode
    const bossName: HTMLSpanElement = bossNameNode
    const bossValue: HTMLSpanElement = bossValueNode
    const mouseValue: HTMLSpanElement = mouseValueNode
    const bossFill: HTMLDivElement = bossFillNode
    const mouseFill: HTMLDivElement = mouseFillNode
    const live: HTMLDivElement = liveNode
    const layer: HTMLDivElement = layerNode
    const body: HTMLDivElement = bodyNode
    const spark: HTMLDivElement = sparkNode
    const svg: SVGSVGElement = svgNode

    let frame = 0
    let last = performance.now()
    let size = SIZE
    let rects = readingRects()
    let graph = buildGraph(rects, size)
    let rectsAt = last
    let x = 18
    let y = window.innerHeight - 36
    let target = nearestSafe({ x: 64, y: window.innerHeight - 36 }, rects, size)
    let route: Point[] = []
    let routeIndex = 0
    let mode: Mode = 'walk'
    let pose: MascotPose = 'walk'
    let walkFrame = 0
    let facing = 1
    let eyeX = 0
    let sparkUntil = 0
    let sparkFrom = { x, y }
    let sparkTo = { x, y }
    let pointerX = window.innerWidth / 2
    let pointerY = window.innerHeight / 2
    let pointerSeen = false
    let pointerOnControl = false
    let clickCount = 0
    let lastClickAt = 0
    let fightUntil = 0
    let bossKind: BossKind | null = null
    let nextShotAt = 0
    let nextDashAt = 0
    let dashUntil = 0
    let dashPhase: DashPhase = 'none'
    let dashWarningUntil = 0
    let dashTravel = 0
    let dashRange = 405
    let dashDx = 0
    let dashDy = 0
    let nextSpawnAt = 0
    let nextChaseAt = 0
    let bossHealth = 0
    let mouseHealth = 100
    let bossStartedAt = 0
    let lastActivityAt = 0
    let lastDamageClickAt = -Infinity
    let protectedUntil = 0
    let flashUntil = 0
    let lastFlashAt = -Infinity
    let graceUntil = 0
    let resultUntil = 0
    let pausedTotal = 0
    let pauseStarted: number | null = null
    let paintedPose: MascotPose | null = null
    let paintedFrame = -1
    let paintedEye = 0
    let attackShot = false
    let attackShotX = 0
    let attackShotY = 0
    const destruction = new PanelDestruction(layer)
    const combat = new BossCombat(layer)
    const results = new BossResults()
    let suppressNextClick = false

    function combatTime(real = performance.now()): number {
      return (pauseStarted ?? real) - pausedTotal
    }

    function renderHealth() {
      if (!bossKind) {
        return
      }
      const max = BOSSES[bossKind].health
      bossHealth = Math.max(0, Math.min(max, bossHealth))
      mouseHealth = Math.max(0, Math.min(100, mouseHealth))
      bossName.textContent = BOSSES[bossKind].name
      bossValue.textContent = `${bossHealth} / ${max}`
      mouseValue.textContent = `${mouseHealth} / 100`
      bossFill.style.transform = `scaleX(${bossHealth / max})`
      mouseFill.style.transform = `scaleX(${mouseHealth / 100})`
      hud.classList.toggle('is-low', mouseHealth <= 30)
    }

    function dismissResult() {
      resultUntil = 0
      results.clear()
      if (mode !== 'boss') {
        hud.hidden = true
      }
    }

    function syncPause(real: number): boolean {
      const overlay = overlayOpen()
      const shouldPause = mode === 'boss' && (overlay || document.hidden)
      if (shouldPause && pauseStarted === null) {
        pauseStarted = real
        dashPhase = 'none'
        combat.setWarning(false)
        combat.hide()
        resetCursor()
        hud.hidden = true
      }
      if (overlay && mode === 'boss' && layer.dataset.panelEffect !== 'idle') {
        destruction.clear()
      }
      if (!shouldPause && pauseStarted !== null) {
        const elapsed = Math.max(0, real - pauseStarted)
        pausedTotal += elapsed
        pauseStarted = null
        destruction.shiftTime(elapsed)
        graceUntil = combatTime(real) + 500
        nextShotAt = Math.max(nextShotAt, graceUntil)
        nextDashAt = Math.max(nextDashAt, graceUntil)
        protectedUntil = Math.max(protectedUntil, graceUntil)
        if (mode === 'boss') {
          hud.hidden = false
        }
      }
      return pauseStarted !== null
    }

    function refreshRects(now: number) {
      if (now - rectsAt < 360) {
        return
      }
      rects = readingRects()
      if (mode === 'boss') {
        combat.refreshColors()
      } else {
        graph = buildGraph(rects, size)
      }
      rectsAt = now
    }

    function setRoute(goal: Point) {
      target = goal
      route = pathTo({ x, y }, goal, graph, rects, size)
      routeIndex = 0
      if (route.length === 0) {
        const hop = nearestSafe({ x, y }, rects, size)
        route = pathTo({ x, y }, hop, graph, rects, size)
        if (route.length === 0 && !hitsReading(hop.x, hop.y, rects, size, 2)) {
          route = [hop]
        }
      }
    }

    function unstick() {
      if (!hitsReading(x, y, rects, size, 2) && route.length > 0) {
        return
      }
      const safe = nearestSafe({ x, y }, rects, size)
      x = safe.x
      y = safe.y
      setRoute(target)
    }

    function clearMinions() {
      combat.clear()
    }

    function resumeWalk() {
      if (mode === 'boss') {
        const center = clampPoint({ x: x + size / 2 - SIZE / 2, y: y + size / 2 - SIZE / 2 }, SIZE)
        x = center.x
        y = center.y
        layer.classList.remove('is-angry')
        resetCursor()
        setBossCursor(false)
      }
      if (pauseStarted !== null) {
        pausedTotal += Math.max(0, performance.now() - pauseStarted)
        pauseStarted = null
      }
      mode = 'walk'
      dashPhase = 'none'
      attackShot = false
      body.style.opacity = ''
      body.classList.remove('is-hit')
      hud.hidden = true
      bossKind = null
      clickCount = 0
      fightUntil = 0
      dashUntil = 0
      size = SIZE
      clearMinions()
      layer.classList.remove('is-attack', 'is-boss', 'is-brood', 'is-paused-fight')
      graph = buildGraph(rects, size)
      layer.dataset.mascotMode = 'idle'
      layer.dataset.mascotClicks = '0'
      layer.dataset.bossKind = ''
      layer.dataset.minionCount = '0'
    }

    function fireSpark(now: number) {
      if (overlayOpen() || pointerOnControl) {
        return
      }
      const origin = { x: x + size / 2, y: y + size / 2 }
      const end = sparkStop(origin, pointerX, pointerY, rects, true)
      if (!end) {
        return
      }
      sparkUntil = now + 520
      sparkFrom = origin
      sparkTo = end
      attackShot = Math.hypot(end.x - pointerX, end.y - pointerY) < 12
      attackShotX = origin.x
      attackShotY = origin.y
      spark.classList.add('is-live')
    }

    function spawnMinions(now: number) {
      if (bossKind !== 'brood' || overlayOpen() || document.hidden) {
        return
      }
      combat.spawn(now, x + size / 2, y + size / 2, size)
      nextSpawnAt = now + 8000
    }

    function startAttack(now: number) {
      mode = 'attack'
      bossKind = null
      size = ATTACK_SIZE
      fightUntil = now + ATTACK_IDLE_MS
      nextShotAt = now + 280
      nextChaseAt = now
      dashUntil = 0
      clearMinions()
      graph = buildGraph(rects, size)
      layer.classList.add('is-attack', 'is-angry')
      layer.classList.remove('is-boss', 'is-brood')
      layer.dataset.mascotMode = 'attack'
      layer.dataset.bossKind = ''
      unstick()
      setRoute(standOffNear(pointerX, pointerY, { x, y }, rects, size))
    }

    function bossRestPoint(): Point {
      const cx = x + size / 2
      const cy = y + size / 2
      const distance = Math.hypot(cx - pointerX, cy - pointerY)
      const hudWidth = Math.min(480, window.innerWidth - 24)
      const hudLeft = (window.innerWidth - hudWidth) / 2
      const hudTop = window.innerHeight - 72

      function coversHud(px: number, py: number): boolean {
        return px + size > hudLeft && px < hudLeft + hudWidth && py + size > hudTop
      }

      if (distance >= 100 && distance <= 160 && !hitsReading(x, y, rects, size, 2) && !coversHud(x, y)) {
        return { x, y }
      }
      const base = distance > 0 ? Math.atan2(cy - pointerY, cx - pointerX) : Math.PI
      let best = clampPoint({ x, y }, size)
      let bestScore = Number.POSITIVE_INFINITY
      for (const radius of [130, 110, 150, 100, 160]) {
        for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, Math.PI]) {
          const angle = base + turn
          const point = clampPoint({
            x: pointerX + Math.cos(angle) * radius - size / 2,
            y: pointerY + Math.sin(angle) * radius - size / 2,
          }, size)
          const actual = Math.hypot(point.x + size / 2 - pointerX, point.y + size / 2 - pointerY)
          const rangeError = actual < 100 ? 100 - actual : actual > 160 ? actual - 160 : 0
          const score =
            overlapArea(point.x, point.y, size, rects) / (size * size) * 300 +
            Math.hypot(point.x - x, point.y - y) * 0.35 +
            rangeError * 10 +
            (coversHud(point.x, point.y) ? 1000 : 0)
          if (score < bestScore) {
            bestScore = score
            best = point
          }
        }
      }
      return best
    }

    function startBoss(real: number, kind: BossKind) {
      const now = combatTime(real)
      const cx = x + size / 2
      const cy = y + size / 2
      mode = 'boss'
      bossKind = kind
      size = bossSize()
      const point = clampPoint({ x: cx - size / 2, y: cy - size / 2 }, size)
      x = point.x
      y = point.y
      route = []
      routeIndex = 0
      target = { x, y }
      fightUntil = 0
      bossStartedAt = now
      lastActivityAt = now
      lastDamageClickAt = -Infinity
      protectedUntil = 0
      graceUntil = 0
      flashUntil = 0
      lastFlashAt = -Infinity
      bossHealth = BOSSES[kind].health
      mouseHealth = 100
      nextShotAt = now + 1000
      nextDashAt = now + 1000
      nextSpawnAt = now + 1000
      nextChaseAt = now + 1000
      dashUntil = 0
      dashPhase = 'none'
      sparkUntil = 0
      attackShot = false
      clearMinions()
      combat.refreshColors()
      nextBossRef.current = kind === 'hunter' ? 'brood' : 'hunter'
      layer.classList.add('is-attack', 'is-angry', 'is-boss')
      layer.classList.toggle('is-brood', kind === 'brood')
      layer.dataset.mascotMode = 'boss'
      layer.dataset.bossKind = kind
      layer.dataset.minionCount = '0'
      resultUntil = 0
      bars.hidden = false
      resultBox.hidden = true
      hud.hidden = false
      results.clear()
      setBossCursor(true)
      renderHealth()
      live.textContent = `${BOSSES[kind].name} boss fight started.`
    }

    function aimDash() {
      const dx = pointerX - (x + size / 2)
      const dy = pointerY - (y + size / 2)
      const length = Math.hypot(dx, dy)
      dashDx = length > 0 ? dx / length : facing
      dashDy = length > 0 ? dy / length : 0
    }

    function damageMouse(now: number, kind: CombatHit | 'dash', dx: number, dy: number): boolean {
      if (mode !== 'boss' || !bossKind || !pointerSeen || now < graceUntil) {
        return false
      }
      if (kind !== 'minion' && now < protectedUntil) {
        return false
      }
      const boss = BOSSES[bossKind]
      let damage = 0
      switch (kind) {
        case 'dash':
          damage = boss.dashDamage
          break
        case 'shot':
          damage = boss.shotDamage
          break
        case 'minion':
          damage = 2
          break
        default: {
          const exhaustive: never = kind
          return exhaustive
        }
      }
      mouseHealth -= damage
      if (kind !== 'minion') {
        protectedUntil = now + (kind === 'dash' ? 900 : 350)
      }
      renderHealth()
      if (mouseHealth <= 0) {
        endFight(performance.now(), 'defeat')
        return true
      }
      if (kind === 'dash' || kind === 'shot') {
        emitDashHit(dx, dy, kind)
      }
      return true
    }

    function updateBoss(now: number, dt: number, frameMs: number) {
      if (!bossKind) {
        return
      }
      const boss = BOSSES[bossKind]
      if (now - bossStartedAt >= BOSS_LIMIT_MS) {
        endFight(performance.now(), 'draw')
        return
      }
      if (now - lastActivityAt >= BOSS_IDLE_MS) {
        endFight(performance.now(), 'escape')
        return
      }

      switch (dashPhase) {
        case 'none':
          if (now >= nextDashAt) {
            if (!pointerSeen) {
              nextDashAt = now + 400
            } else {
              dashPhase = 'warning'
              dashWarningUntil = now + 450
              nextDashAt = now + boss.dashInterval
              aimDash()
            }
          }
          break
        case 'warning':
          if (!pointerSeen) {
            dashPhase = 'none'
          } else {
            aimDash()
            if (now >= dashWarningUntil) {
              dashPhase = 'dashing'
              const distance = Math.hypot(pointerX - (x + size / 2), pointerY - (y + size / 2))
              dashRange = Math.max(405, distance + 40)
              dashUntil = now + (dashRange / 900) * 1000
              dashTravel = 0
            }
          }
          break
        case 'dashing':
          break
        default: {
          const exhaustive: never = dashPhase
          return exhaustive
        }
      }

      if (now >= nextShotAt) {
        nextShotAt = now + boss.shotInterval
        if (pointerSeen) {
          combat.fire(now, x + size / 2, y + size / 2, pointerX, pointerY)
        }
      }
      if (bossKind === 'brood' && now >= nextSpawnAt) {
        spawnMinions(now)
      }

      switch (dashPhase) {
        case 'warning':
          combat.setWarning(true, x + size / 2, y + size / 2, dashDx, dashDy)
          break
        case 'dashing': {
          combat.setWarning(false)
          const previousX = x + size / 2
          const previousY = y + size / 2
          const step = Math.min(900 * dt, dashRange - dashTravel)
          const point = clampPoint({ x: x + dashDx * step, y: y + dashDy * step }, size)
          dashTravel += Math.hypot(point.x - x, point.y - y)
          const blocked = point.x === x && point.y === y && step > 0
          x = point.x
          y = point.y
          if (dashDx !== 0) {
            facing = dashDx < 0 ? -1 : 1
          }
          walkFrame = Math.floor(now / 180)
          const reachable = clampPoint({ x: pointerX - size / 2, y: pointerY - size / 2 }, size)
          const dashContact =
            segmentDistance(reachable.x + size / 2, reachable.y + size / 2, previousX, previousY, x + size / 2, y + size / 2) < size / 2 + 10 ||
            segmentDistance(pointerX, pointerY, previousX, previousY, x + size / 2, y + size / 2) < size / 2 + 10 ||
            (pointerX >= x - 10 && pointerX <= x + size + 10 && pointerY >= y - 10 && pointerY <= y + size + 10)
          if (dashContact && now < protectedUntil && now < dashUntil) {
            // Keep contact briefly if a smaller hit just granted protection.
            x = previousX - size / 2
            y = previousY - size / 2
          } else if (dashContact) {
            dashPhase = 'none'
            nextChaseAt = now + 350
            damageMouse(now, 'dash', dashDx, dashDy)
            if (mode !== 'boss') {
              return
            }
          } else if (now >= dashUntil || dashTravel >= dashRange || blocked) {
            dashPhase = 'none'
            nextChaseAt = now
          }
          break
        }
        case 'none': {
          combat.setWarning(false)
          if (now >= nextChaseAt) {
            target = bossRestPoint()
            nextChaseAt = now + 360
          }
          const dx = target.x - x
          const dy = target.y - y
          const distance = Math.hypot(dx, dy)
          if (distance >= 3) {
            const speed = distance > 300 ? 420 : 180
            const step = Math.min(distance, speed * dt)
            x += (dx / distance) * step
            y += (dy / distance) * step
            facing = dx < 0 ? -1 : 1
            walkFrame = Math.floor(now / 180)
          }
          break
        }
        default: {
          const exhaustive: never = dashPhase
          return exhaustive
        }
      }

      combat.update(
        now,
        dt,
        frameMs,
        pointerX,
        pointerY,
        (kind, dx, dy) => damageMouse(now, kind, dx, dy),
        () => mode === 'boss',
      )
    }

    function endFight(now = performance.now(), result: FightResult = 'escape') {
      const wasBoss = mode === 'boss'
      const center = { x: x + size / 2, y: y + size / 2 }
      const previousSize = size
      const repairing = destruction.finishFight(now, center)
      resumeWalk()
      if (repairing) {
        mode = 'repair'
        sparkUntil = 0
        layer.classList.remove('is-angry')
        layer.dataset.mascotMode = 'repair'
      } else if (wasBoss) {
        unstick()
      }
      if (wasBoss) {
        let label = ''
        switch (result) {
          case 'victory':
            label = 'Victory'
            combat.burst(center.x, center.y, previousSize)
            break
          case 'defeat':
            label = 'Defeat'
            break
          case 'draw':
            label = 'Draw'
            break
          case 'escape':
            live.textContent = 'Boss fight ended.'
            break
          default: {
            const exhaustive: never = result
            return exhaustive
          }
        }
        if (result === 'victory' || result === 'defeat') {
          results.start(result, pointerX, pointerY, center.x, center.y)
        }
        if (label) {
          resultUntil = now + (result === 'victory' || result === 'defeat' ? RESULT_DURATION[result] : 1500)
          bars.hidden = true
          resultBox.hidden = false
          resultBox.textContent = label
          hud.hidden = overlayOpen()
          live.textContent = `${label}. Boss fight ended.`
        }
      }
    }

    function onMascotClick(now: number, shift: boolean) {
      if (mode === 'boss') {
        const time = combatTime(now)
        if (time - lastDamageClickAt < 100) {
          return
        }
        lastDamageClickAt = time
        bossHealth -= 10
        renderHealth()
        if (bossHealth <= 0) {
          endFight(now, 'victory')
          return
        }
        if (time - lastFlashAt >= 150) {
          lastFlashAt = time
          flashUntil = time + 100
          body.classList.add('is-hit')
        }
        return
      }
      if (mode === 'repair') {
        destruction.clear()
        resumeWalk()
      }
      if (now - lastClickAt > CLICK_GAP_MS) {
        clickCount = 0
      }
      lastClickAt = now
      clickCount += 1
      layer.dataset.mascotClicks = String(clickCount)
      if (clickCount >= BOSS_CLICKS) {
        startBoss(now, shift ? 'brood' : nextBossRef.current)
        return
      }
      if (clickCount >= ATTACK_CLICKS) {
        startAttack(now)
      }
    }

    let restTimer = 0

    function wake() {
      if (!frame && !document.hidden) {
        last = performance.now()
        frame = window.requestAnimationFrame(draw)
      }
    }

    function draw(frameTime: number) {
      frame = 0
      const now = Math.max(frameTime, performance.now())
      const frameMs = Math.max(0, now - last)
      const dt = Math.min(0.05, frameMs / 1000)
      last = now

      if (mode !== 'attack' && mode !== 'boss' && mode !== 'repair') {
        if (now >= sparkUntil) {
          spark.classList.remove('is-live')
          spark.style.opacity = '0'
        }
        rects = readingRects()
        rectsAt = now
        const clamped = clampPoint({ x, y }, size)
        if (clamped.x !== x || clamped.y !== y || hitsReading(x, y, rects, size, 2)) {
          const safe = nearestSafe(clamped, rects, size)
          x = safe.x
          y = safe.y
        }
        mode = 'idle'
        layer.dataset.mascotMode = 'idle'
        layer.classList.remove('is-angry', 'is-paused-fight')
        if (paintedPose !== 'idle' || paintedEye !== 0) {
          paintMascot(svg, 'idle', 0, 0)
          paintedPose = 'idle'
          paintedFrame = 0
          paintedEye = 0
        }
        body.style.transform = `translate3d(${x}px, ${y}px, 0) scaleX(${facing})`
        body.dataset.pose = 'idle'
        layer.dataset.mascotX = String(Math.round(x))
        layer.dataset.mascotY = String(Math.round(y))
        layer.dataset.mascotSize = String(size)
        if (resultUntil > 0) {
          if (now >= resultUntil) {
            dismissResult()
          } else {
            hud.hidden = overlayOpen()
          }
        }
        combat.render()
        results.updatePointer(pointerX, pointerY)
        if (overlayOpen()) {
          results.clear()
        } else {
          results.render()
        }
        if ((now < sparkUntil || resultUntil > 0) && !document.hidden) {
          frame = window.requestAnimationFrame(draw)
        }
        return
      }
      const bossPaused = syncPause(now)
      refreshRects(now)

      const overlay = overlayOpen()
      const paused = overlay || bossPaused
      if (resultUntil > 0) {
        if (now >= resultUntil) {
          dismissResult()
        } else {
          hud.hidden = overlay
        }
      }
      if (paused && (destruction.repairing || layer.dataset.panelEffect !== 'idle')) {
        destruction.clear()
        if (mode === 'repair') {
          resumeWalk()
        }
      }
      layer.classList.toggle('is-paused-fight', paused && (mode === 'attack' || mode === 'boss'))

      if (mode === 'attack' && now >= fightUntil) {
        endFight(now)
      }

      if (mode === 'attack' && !paused) {
        if (now >= nextChaseAt) {
          setRoute(standOffNear(pointerX, pointerY, { x, y }, rects, size))
          nextChaseAt = now + 180
        }
        if (now >= nextShotAt && !pointerOnControl) {
          fireSpark(now)
          nextShotAt = now + 900
        }
      } else if (mode === 'boss' && !paused) {
        updateBoss(combatTime(now), dt, frameMs)
      }

      const moving = mode === 'attack' || mode === 'boss'
      if (mode === 'attack' && !paused) {
        const speed = 110
        const waypoint = route[routeIndex] ?? target
        const dx = waypoint.x - x
        const dy = waypoint.y - y
        const dist = Math.hypot(dx, dy)
        if (dist < 3) {
          if (routeIndex < route.length - 1) {
            routeIndex += 1
          }
        } else {
          const step = Math.min(dist, speed * dt)
          const nextX = x + (dx / dist) * step
          const nextY = y + (dy / dist) * step
          if (!hitsReading(nextX, nextY, rects, size, 2)) {
            x = nextX
            y = nextY
            facing = dx < 0 ? -1 : 1
            walkFrame = Math.floor(now / 180)
          } else if (routeIndex < route.length - 1) {
            routeIndex += 1
          } else {
            unstick()
          }
        }
        if (hitsReading(x, y, rects, size, 2)) {
          unstick()
        }
      }

      const lookX = mode === 'attack' || mode === 'boss' ? pointerX : target.x + size / 2
      eyeX += ((lookX >= x + size / 2 ? 1 : -1) - eyeX) * 0.2

      const worker = document.hidden && mode === 'boss' && !overlay
        ? null
        : destruction.update(
            now,
            mode === 'boss' ? bossKind : null,
            { x: x + size / 2, y: y + size / 2 },
            overlay,
          )
      if (mode === 'repair') {
        if (worker) {
          const nextX = worker.x - size / 2
          const nextY = worker.y - size + 2
          if (Math.abs(nextX - x) > 0.5) {
            facing = nextX < x ? -1 : 1
          }
          x = nextX
          y = nextY
          walkFrame = Math.floor(now / 180)
        } else {
          resumeWalk()
          unstick()
        }
      }

      if (mode === 'boss') {
        pose = bossKind === 'brood' ? 'brood' : 'boss'
      } else if (mode === 'repair') {
        pose = 'walk'
      } else if (mode === 'attack') {
        pose = 'attack'
      } else if (moving) {
        pose = 'walk'
      } else {
        pose = 'idle'
      }

      const paintFrame = pose === 'walk' ? walkFrame % 2 : 0
      const paintEye = Math.max(-1, Math.min(1, Math.round(eyeX)))
      if (pose !== paintedPose || paintFrame !== paintedFrame || paintEye !== paintedEye) {
        paintMascot(svg, pose, walkFrame, eyeX)
        paintedPose = pose
        paintedFrame = paintFrame
        paintedEye = paintEye
      }
      body.style.transform = `translate3d(${x}px, ${y}px, 0) scaleX(${facing})`
      body.dataset.pose = pose
      const opacity = mode === 'boss' && hitsReading(x, y, rects, size, 0) ? '0.75' : ''
      if (body.style.opacity !== opacity) {
        body.style.opacity = opacity
      }
      if (flashUntil > 0 && combatTime(now) >= flashUntil) {
        flashUntil = 0
        body.classList.remove('is-hit')
      }
      layer.dataset.mascotX = String(Math.round(x))
      layer.dataset.mascotY = String(Math.round(y))
      layer.dataset.mascotSize = String(size)

      if (bossPaused) {
        combat.hide()
      } else {
        combat.render()
      }
      results.updatePointer(pointerX, pointerY)
      if (overlay) {
        results.clear()
      } else {
        results.render()
      }

      if (now < sparkUntil) {
        const t = 1 - (sparkUntil - now) / 520
        const sx = sparkFrom.x + (sparkTo.x - sparkFrom.x) * Math.min(1, t)
        const sy = sparkFrom.y + (sparkTo.y - sparkFrom.y) * Math.min(1, t)
        spark.style.transform = `translate3d(${sx}px, ${sy}px, 0)`
        spark.style.opacity = String(t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25)
        if (attackShot && mode === 'attack' && !paused) {
          if (segmentDistance(pointerX, pointerY, attackShotX, attackShotY, sx, sy) <= 10) {
            attackShot = false
            if (!pointerOnControl) {
              emitDashHit(sparkTo.x - sparkFrom.x, sparkTo.y - sparkFrom.y, 'shot')
            }
          }
          attackShotX = sx
          attackShotY = sy
        }
      } else {
        spark.classList.remove('is-live')
        spark.style.opacity = '0'
      }

      if (!document.hidden) {
        frame = window.requestAnimationFrame(draw)
      }
    }

    function onMove(event: PointerEvent) {
      if (event.pointerType !== 'mouse') {
        return
      }
      pointerSeen = true
      pointerX = event.clientX
      pointerY = event.clientY
      if (mode === 'boss' && pauseStarted === null) {
        lastActivityAt = combatTime()
      }
      pointerOnControl = controlAt(event.target) instanceof HTMLElement
      layer.classList.toggle('is-angry', mode === 'attack' || mode === 'boss')
      layer.classList.toggle('is-paused', pointerOnControl)
    }

    function onLeave() {
      pointerSeen = false
      pointerOnControl = false
      layer.classList.remove('is-angry', 'is-paused')
      if (mode === 'attack' || mode === 'boss') {
        endFight()
        wake()
      }
    }

    function onDown(event: PointerEvent) {
      if (event.pointerType !== 'mouse') {
        return
      }
      const now = performance.now()
      suppressNextClick = false
      const bossPaused = syncPause(now)
      if (mode === 'boss' && !bossPaused) {
        lastActivityAt = combatTime(now)
      }
      if (event.button !== 0 || now < resultUntil || bossPaused || overlayOpen()) {
        return
      }
      pointerSeen = true
      pointerX = event.clientX
      pointerY = event.clientY
      pointerOnControl = controlAt(event.target) instanceof HTMLElement
      const pad = mode === 'boss' ? 0 : CLICK_PAD
      const inside =
        event.clientX >= x - pad &&
        event.clientX <= x + size + pad &&
        event.clientY >= y - pad &&
        event.clientY <= y + size + pad
      const under = document.elementFromPoint(event.clientX, event.clientY)
      const card = under?.closest('.timeline-card, .work-card, .highlight-card')
      const cardClick = mode === 'boss' && Boolean(card) && !under?.closest('.sheet, .sheet-layer, .diagram-popout')
      if (blockingAt(event.clientX, event.clientY) && !cardClick) {
        return
      }
      if (inside) {
        onMascotClick(now, event.shiftKey)
        if (cardClick) {
          suppressNextClick = true
        }
      } else if (mode === 'boss') {
        if (combat.removeMinionAt(event.clientX, event.clientY)) {
          if (cardClick) {
            suppressNextClick = true
          }
        } else {
          destruction.clickContent(now, event.clientX, event.clientY)
          if (cardClick) {
            suppressNextClick = true
          }
        }
      }
      if (inside) {
        wake()
      }
    }

    function onClickCapture(event: MouseEvent) {
      if (suppressNextClick && event.detail > 0) {
        suppressNextClick = false
        event.preventDefault()
        event.stopPropagation()
      }
    }

    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape' || overlayOpen()) {
        return
      }
      if (mode === 'attack' || mode === 'boss') {
        endFight(performance.now())
        wake()
      } else {
        dismissResult()
        if (mode === 'repair') {
          destruction.clear()
          resumeWalk()
          unstick()
          wake()
        }
      }
    }

    function onLayoutChange() {
      window.clearTimeout(restTimer)
      restTimer = window.setTimeout(wake, 120)
    }

    function onVisibilityChange() {
      syncPause(performance.now())
      if (document.hidden) {
        window.cancelAnimationFrame(frame)
        frame = 0
      } else {
        wake()
      }
    }

    function onResize() {
      if (mode !== 'boss') {
        return
      }
      const cx = x + size / 2
      const cy = y + size / 2
      size = bossSize()
      const point = clampPoint({ x: cx - size / 2, y: cy - size / 2 }, size)
      x = point.x
      y = point.y
      target = { x, y }
      nextChaseAt = 0
      dashPhase = 'none'
      combat.setWarning(false)
    }

    layer.classList.add('is-active')
    layer.dataset.mascotMode = 'idle'
    layer.dataset.mascotClicks = '0'
    const open = reachableFrom({ x: 620, y: 180 }, graph)
    const start =
      open.find((point) => point.x > 980 && point.y > 760) ??
      open.find((point) => point.y > 720) ??
      nearestSafe({ x: 1100, y: 800 }, rects, size)
    x = start.x
    y = start.y
    paintMascot(svg, 'idle', 0, 0)
    frame = window.requestAnimationFrame(draw)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerleave', onLeave)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('click', onClickCapture, true)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    document.addEventListener('mouseleave', onLeave)
    window.addEventListener('resize', onLayoutChange)
    window.addEventListener('scroll', onLayoutChange, true)
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(restTimer)
      window.removeEventListener('resize', onLayoutChange)
      window.removeEventListener('scroll', onLayoutChange, true)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('click', onClickCapture, true)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('mouseleave', onLeave)
      clearMinions()
      combat.destroy()
      results.destroy()
      setBossCursor(false)
      destruction.destroy()
      hud.hidden = true
      resetCursor()
    }
  }, [follow])

  if (!follow) {
    return null
  }

  return (
    <>
      <div ref={layerRef} className="mascot-layer" aria-hidden="true">
        <div ref={bodyRef} className="mascot-body">
          <svg ref={svgRef} className="mascot-mark" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" focusable="false" />
        </div>
        <div ref={sparkRef} className="mascot-spark" />
      </div>
      <div ref={hudRef} className="boss-hud" aria-hidden="true" hidden>
        <div ref={barsRef} className="boss-hud-bars">
          <div className="boss-hud-item boss-hud-enemy">
            <div className="boss-hud-label">
              <span ref={bossNameRef}>Hunter</span>
              <span ref={bossValueRef} />
            </div>
            <div className="boss-hud-track">
              <div ref={bossFillRef} className="boss-hud-fill" />
            </div>
          </div>
          <div className="boss-hud-item boss-hud-mouse">
            <div className="boss-hud-label">
              <span>Mouse</span>
              <span ref={mouseValueRef} />
            </div>
            <div className="boss-hud-track">
              <div ref={mouseFillRef} className="boss-hud-fill" />
            </div>
          </div>
        </div>
        <div ref={resultRef} className="boss-hud-result" hidden />
      </div>
      <div ref={liveRef} className="boss-live" role="status" aria-live="polite" aria-atomic="true" />
    </>
  )
}
