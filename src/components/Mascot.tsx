import { useEffect, useRef, useSyncExternalStore } from 'react'
import { emitDashHit, followAllowed, subscribeMotion } from '../mascotMode'
import { PanelDestruction } from './panelDestruction'
import { mascotMarkup, paintMascot, type MascotPose } from './pixelMascot'
import './panelDestruction.css'

const SIZE = 24
const ATTACK_SIZE = 27
const BOSS_SIZE = 40
const MINION_SIZE = 14
const GRID = 16
const CLICK_PAD = 8
const CLICK_GAP_MS = 1200
const ATTACK_CLICKS = 3
const BOSS_CLICKS = 7
const ATTACK_IDLE_MS = 5500
const BOSS_IDLE_MS = 8000
const READING =
  'p, li, dt, dd, h1, h2, h3, strong, em, figcaption, .label, .panel-lead, .facts, .identity, .lede, .career-timeline, .timeline-card, .timeline-year, .work-card, .work-cards, .work-preview, .portrait-frame, .interest-photo, .pipeline-node, .highlight-card, .highlight-list, .stage-figure, .stage-detail, .diagram-popout, .platform-row, .certificates, .site-nav, .brand, .palette-toggle, .accent-toggle, .sheet, button, a'
const BLOCKING =
  'a, button, [role="button"], input, textarea, select, label, .sheet, .sheet-layer, .diagram-popout, .timeline-card, .work-card, .highlight-card, .site-nav, .nav-toggle, .skip-link, .palette-toggle, .accent-toggle, .rail-controls'

type Point = { x: number; y: number }

type Mode = 'walk' | 'idle' | 'seek' | 'shoot' | 'attack' | 'boss' | 'repair'

type BossKind = 'hunter' | 'brood'

type Graph = {
  cells: Point[]
  neighbors: Map<string, Point[]>
}

type Minion = {
  x: number
  y: number
  facing: number
  node: HTMLDivElement
  svg: SVGSVGElement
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

function pointerOverPanel(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('.panel') instanceof HTMLElement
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

function lineClear(from: Point, to: Point, rects: DOMRect[], size: number): boolean {
  const dist = Math.hypot(to.x - from.x, to.y - from.y)
  const steps = Math.max(1, Math.ceil(dist / 8))
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps
    const x = from.x + (to.x - from.x) * t
    const y = from.y + (to.y - from.y) * t
    if (hitsReading(x, y, rects, size, 2)) {
      return false
    }
  }
  return true
}

function makeMinion(layer: HTMLDivElement): Minion {
  const node = document.createElement('div')
  node.className = 'mascot-minion'
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'mascot-mark')
  svg.setAttribute('viewBox', '0 0 16 16')
  svg.setAttribute('shape-rendering', 'crispEdges')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  node.appendChild(svg)
  layer.appendChild(node)
  paintMascot(svg, 'minion', 0, 0)
  return { x: 0, y: 0, facing: 1, node, svg }
}

export function Mascot() {
  const follow = useSyncExternalStore(subscribeMotion, followAllowed, () => false)
  const layerRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const sparkRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!follow) {
      return
    }
    const layerNode = layerRef.current
    const bodyNode = bodyRef.current
    const sparkNode = sparkRef.current
    const svgNode = svgRef.current
    if (!layerNode || !bodyNode || !sparkNode || !svgNode) {
      return
    }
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
    let blinkUntil = 0
    let idleUntil = 0
    let nextIdleAt = last + 2200 + Math.random() * 1800
    let nextBlinkAt = last + 1400 + Math.random() * 1600
    let nextNoticeAt = last + 7000 + Math.random() * 3000
    let noticeUntil = 0
    let noticeShoots = true
    let shotUntil = 0
    let sparkUntil = 0
    let sparkFrom = { x, y }
    let sparkTo = { x, y }
    let pointerX = window.innerWidth / 2
    let pointerY = window.innerHeight / 2
    let pointerSeen = false
    let pointerOnControl = false
    let angry = false
    let angrySince = 0
    let angryShotUsed = false
    let clickCount = 0
    let lastClickAt = 0
    let fightUntil = 0
    let bossKind: BossKind | null = null
    let nextShotAt = 0
    let nextDashAt = 0
    let dashUntil = 0
    let dashHit = false
    let dashDx = 0
    let dashDy = 0
    let nextSpawnAt = 0
    let nextChaseAt = 0
    let minions: Minion[] = []
    const destruction = new PanelDestruction(layer)

    function refreshRects(now: number) {
      if (now - rectsAt < 360) {
        return
      }
      rects = readingRects()
      graph = buildGraph(rects, size)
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

    function reachableWaypoints() {
      return reachableFrom({ x, y }, graph)
    }

    function pickWaypoint() {
      const options = reachableWaypoints()
      if (options.length === 0) {
        route = []
        target = { x, y }
        return
      }
      const nearby = options.filter((point) => {
        const dist = Math.hypot(point.x - x, point.y - y)
        return dist > 48 && dist < 280
      })
      const far = options.filter((point) => Math.hypot(point.x - x, point.y - y) >= 220)
      const pool = Math.random() < 0.45 && far.length > 0 ? far : nearby.length > 0 ? nearby : options
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const choice = pool[Math.floor(Math.random() * pool.length)]
        if (!choice) {
          continue
        }
        setRoute(choice)
        if (route.length > 0) {
          return
        }
      }
      const fallback = pool[0] ?? options[0]
      if (fallback) {
        setRoute(fallback)
      }
    }

    function startNotice(now: number) {
      if (!pointerSeen || overlayOpen()) {
        nextNoticeAt = now + 2500
        return
      }
      noticeShoots = !pointerOnControl
      mode = 'seek'
      noticeUntil = now + 14000
      setRoute(standOffNear(pointerX, pointerY, { x, y }, rects, size))
      layer.dataset.mascotMode = 'seek'
    }

    function clearMinions() {
      for (const minion of minions) {
        minion.node.remove()
      }
      minions = []
    }

    function resumeWalk(now: number, delay: number) {
      mode = 'walk'
      bossKind = null
      clickCount = 0
      fightUntil = 0
      dashUntil = 0
      size = SIZE
      clearMinions()
      layer.classList.remove('is-attack', 'is-boss', 'is-brood', 'is-paused-fight')
      graph = buildGraph(rects, size)
      pickWaypoint()
      nextNoticeAt = now + delay
      layer.dataset.mascotMode = 'walk'
      layer.dataset.mascotClicks = '0'
      layer.dataset.bossKind = ''
      layer.dataset.minionCount = '0'
    }

    function fireSpark(now: number, reachPointer: boolean) {
      if (!noticeShoots && !reachPointer) {
        resumeWalk(now, 9000 + Math.random() * 4000)
        return
      }
      const origin = { x: x + size / 2, y: y + size / 2 }
      const closeEnough = Math.hypot(pointerX - origin.x, pointerY - origin.y) < 180
      const reachedStandOff = Math.hypot(target.x - x, target.y - y) < 18
      if ((!closeEnough && !reachedStandOff && !reachPointer) || overlayOpen() || pointerOnControl) {
        if (reachPointer) {
          return
        }
        resumeWalk(now, 4000)
        return
      }
      const end = sparkStop(origin, pointerX, pointerY, rects, reachPointer)
      if (!end) {
        if (reachPointer) {
          return
        }
        resumeWalk(now, 4000)
        return
      }
      if (!reachPointer) {
        mode = 'shoot'
        pose = angry ? 'angry' : 'shoot'
        shotUntil = now + 520
      }
      sparkUntil = now + 520
      sparkFrom = origin
      sparkTo = end
      spark.classList.add('is-live')
      if (!reachPointer) {
        layer.dataset.mascotMode = 'shoot'
        nextNoticeAt = now + 12000 + Math.random() * 4000
      }
    }

    function spawnMinions(now: number) {
      if (bossKind !== 'brood' || overlayOpen()) {
        return
      }
      const want = 6 + Math.floor(Math.random() * 5)
      while (minions.length < want) {
        const minion = makeMinion(layer)
        const spot = nearestSafe(
          {
            x: x + (Math.random() - 0.5) * 80,
            y: y + (Math.random() - 0.5) * 80,
          },
          rects,
          MINION_SIZE,
        )
        minion.x = spot.x
        minion.y = spot.y
        minions.push(minion)
      }
      nextSpawnAt = now + 1600
      layer.dataset.minionCount = String(minions.length)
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

    function startBoss(now: number, kind: BossKind) {
      mode = 'boss'
      bossKind = kind
      size = BOSS_SIZE
      fightUntil = now + BOSS_IDLE_MS
      nextShotAt = now + 240
      nextDashAt = now + 360
      nextChaseAt = now
      dashUntil = 0
      graph = buildGraph(rects, size)
      layer.classList.add('is-attack', 'is-angry', 'is-boss')
      layer.classList.toggle('is-brood', kind === 'brood')
      layer.dataset.mascotMode = 'boss'
      layer.dataset.bossKind = kind
      if (kind === 'brood') {
        spawnMinions(now)
      } else {
        clearMinions()
        layer.dataset.minionCount = '0'
      }
      unstick()
      setRoute(standOffNear(pointerX, pointerY, { x, y }, rects, size))
    }

    function startDash(now: number) {
      if (overlayOpen() || pointerOnControl || !pointerSeen) {
        nextDashAt = now + 400
        return
      }
      const goal = clampPoint(
        {
          x: pointerX - size / 2,
          y: pointerY - size / 2,
        },
        size,
      )
      if (!lineClear({ x, y }, goal, rects, size)) {
        setRoute(standOffNear(pointerX, pointerY, { x, y }, rects, size))
        nextDashAt = now + 280
        return
      }
      dashDx = goal.x - x
      dashDy = goal.y - y
      dashUntil = now + 420
      dashHit = false
      target = goal
      route = [goal]
      routeIndex = 0
    }

    function endFight(now: number) {
      const repairing = destruction.finishFight(now, { x: x + size / 2, y: y + size / 2 })
      resumeWalk(now, 7000 + Math.random() * 3000)
      if (repairing) {
        mode = 'repair'
        angry = false
        sparkUntil = 0
        layer.classList.remove('is-angry')
        layer.dataset.mascotMode = 'repair'
      }
    }

    function onMascotClick(now: number) {
      if (mode === 'repair') {
        destruction.clear()
        resumeWalk(now, 7000)
      }
      if (now - lastClickAt > CLICK_GAP_MS) {
        clickCount = 0
      }
      lastClickAt = now
      clickCount += 1
      layer.dataset.mascotClicks = String(clickCount)
      if (mode === 'boss') {
        fightUntil = now + BOSS_IDLE_MS
        if (bossKind === 'hunter') {
          startBoss(now, 'brood')
        }
        return
      }
      if (clickCount >= BOSS_CLICKS) {
        startBoss(now, 'hunter')
        return
      }
      if (clickCount >= ATTACK_CLICKS) {
        startAttack(now)
      }
    }

    function draw(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      refreshRects(now)

      const paused = overlayOpen()
      if (paused && (destruction.repairing || layer.dataset.panelEffect !== 'idle')) {
        destruction.clear()
        if (mode === 'repair') {
          resumeWalk(now, 7000)
        }
      }
      layer.classList.toggle('is-paused-fight', paused && (mode === 'attack' || mode === 'boss'))

      if ((mode === 'attack' || mode === 'boss') && now >= fightUntil) {
        endFight(now)
      }

      if (now >= nextBlinkAt && now >= blinkUntil) {
        blinkUntil = now + 140
        nextBlinkAt = now + 1800 + Math.random() * 2200
      }

      if (mode === 'walk' && now >= nextIdleAt) {
        mode = 'idle'
        idleUntil = now + 700 + Math.random() * 900
        nextIdleAt = now + 2800 + Math.random() * 2400
        layer.dataset.mascotMode = 'idle'
      }

      if ((mode === 'walk' || mode === 'idle') && now >= nextNoticeAt) {
        startNotice(now)
      }

      if (mode === 'idle' && now >= idleUntil) {
        mode = 'walk'
        pickWaypoint()
        layer.dataset.mascotMode = 'walk'
      }

      if (mode === 'seek') {
        const dist = Math.hypot(target.x - x, target.y - y)
        const nearPointer = Math.hypot(pointerX - (x + size / 2), pointerY - (y + size / 2)) < 90
        if ((dist < 10 && nearPointer) || now >= noticeUntil) {
          fireSpark(now, false)
        }
      }

      if (mode === 'shoot' && now >= shotUntil) {
        resumeWalk(now, nextNoticeAt - now)
      }

      if (angry && !angryShotUsed && angrySince > 0 && now - angrySince > 2000 && mode !== 'shoot' && mode !== 'attack' && mode !== 'boss') {
        angryShotUsed = true
        startNotice(now)
      }

      if ((mode === 'attack' || mode === 'boss') && !paused) {
        if (mode === 'attack' && now >= nextChaseAt) {
          setRoute(standOffNear(pointerX, pointerY, { x, y }, rects, size))
          nextChaseAt = now + 180
        } else if (mode === 'boss' && now >= dashUntil && now >= nextDashAt) {
          startDash(now)
          nextDashAt = now + 900
        } else if (mode === 'boss' && now >= dashUntil && now >= nextChaseAt) {
          setRoute(standOffNear(pointerX, pointerY, { x, y }, rects, size))
          nextChaseAt = now + 180
        }
        if (now >= nextShotAt && !pointerOnControl) {
          fireSpark(now, true)
          nextShotAt = now + (mode === 'boss' ? 700 : 900)
        }
        if (mode === 'boss' && bossKind === 'brood' && now >= nextSpawnAt) {
          spawnMinions(now)
        }
      }

      const dashing = mode === 'boss' && now < dashUntil && !dashHit
      if (dashing && !paused) {
        const goal = clampPoint({ x: pointerX - size / 2, y: pointerY - size / 2 }, size)
        dashDx = goal.x - x
        dashDy = goal.y - y
        target = goal
        route = [goal]
        routeIndex = 0
      }
      const moving = mode === 'walk' || mode === 'seek' || mode === 'attack' || mode === 'boss'
      if (moving && !paused) {
        const speed = dashing ? 340 : mode === 'boss' ? 140 : mode === 'attack' ? 110 : mode === 'seek' ? 120 : 42
        const waypoint = route[routeIndex] ?? target
        const dx = waypoint.x - x
        const dy = waypoint.y - y
        const dist = Math.hypot(dx, dy)
        if (dist < 3) {
          if (routeIndex < route.length - 1) {
            routeIndex += 1
          } else if (mode === 'walk') {
            pickWaypoint()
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
          } else if (dashing) {
            dashUntil = now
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

      if (dashing && !dashHit && !pointerOnControl) {
        const hit = Math.hypot(pointerX - (x + size / 2), pointerY - (y + size / 2)) < size / 2 + 10
        if (hit) {
          dashHit = true
          dashUntil = now
          const length = Math.hypot(dashDx, dashDy) || 1
          emitDashHit((dashDx / length) * 28, (dashDy / length) * 28)
        }
      }

      if (!paused) {
        for (const minion of minions) {
          const goalX = pointerX - MINION_SIZE / 2
          const goalY = pointerY - MINION_SIZE / 2
          const dx = goalX - minion.x
          const dy = goalY - minion.y
          const dist = Math.hypot(dx, dy) || 1
          const step = Math.min(dist, 78 * dt)
          const nextX = minion.x + (dx / dist) * step
          const nextY = minion.y + (dy / dist) * step
          if (!hitsReading(nextX, nextY, rects, MINION_SIZE, 2)) {
            minion.x = nextX
            minion.y = nextY
            minion.facing = dx < 0 ? -1 : 1
          } else {
            const slides = [
              { x: minion.x + 12, y: minion.y },
              { x: minion.x - 12, y: minion.y },
              { x: minion.x, y: minion.y + 12 },
              { x: minion.x, y: minion.y - 12 },
            ]
            for (const slide of slides) {
              const point = clampPoint(slide, MINION_SIZE)
              if (!hitsReading(point.x, point.y, rects, MINION_SIZE, 2)) {
                minion.x = point.x
                minion.y = point.y
                break
              }
            }
          }
        }
      }

      const lookX = mode === 'seek' || mode === 'shoot' || mode === 'attack' || mode === 'boss' ? pointerX : target.x + size / 2
      eyeX += ((lookX >= x + size / 2 ? 1 : -1) - eyeX) * 0.2

      const worker = destruction.update(
        now,
        mode === 'boss' ? bossKind : null,
        { x: x + size / 2, y: y + size / 2 },
        paused,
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
          resumeWalk(now, 7000)
          unstick()
        }
      }

      if (mode === 'boss') {
        pose = bossKind === 'brood' ? 'brood' : 'boss'
      } else if (mode === 'repair') {
        pose = 'walk'
      } else if (mode === 'attack') {
        pose = 'attack'
      } else if (angry) {
        pose = 'angry'
      } else if (mode === 'shoot') {
        pose = 'shoot'
      } else if (now < blinkUntil) {
        pose = 'blink'
      } else if (moving) {
        pose = 'walk'
      } else {
        pose = 'idle'
      }

      paintMascot(svg, pose, walkFrame, eyeX)
      body.style.transform = `translate3d(${x}px, ${y}px, 0) scaleX(${facing})`
      body.dataset.pose = pose
      layer.dataset.mascotX = String(Math.round(x))
      layer.dataset.mascotY = String(Math.round(y))
      layer.dataset.mascotSize = String(size)

      for (const minion of minions) {
        minion.node.style.transform = `translate3d(${minion.x}px, ${minion.y}px, 0) scaleX(${minion.facing})`
      }

      if (now < sparkUntil) {
        const t = 1 - (sparkUntil - now) / 520
        const sx = sparkFrom.x + (sparkTo.x - sparkFrom.x) * Math.min(1, t)
        const sy = sparkFrom.y + (sparkTo.y - sparkFrom.y) * Math.min(1, t)
        spark.style.transform = `translate3d(${sx}px, ${sy}px, 0)`
        spark.style.opacity = String(t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25)
      } else {
        spark.classList.remove('is-live')
        spark.style.opacity = '0'
      }

      frame = window.requestAnimationFrame(draw)
    }

    function onMove(event: PointerEvent) {
      if (event.pointerType !== 'mouse') {
        return
      }
      pointerSeen = true
      pointerX = event.clientX
      pointerY = event.clientY
      pointerOnControl = controlAt(event.target) instanceof HTMLElement
      const nextAngry = !pointerOverPanel(event.target)
      if (nextAngry && !angry) {
        angrySince = performance.now()
        angryShotUsed = false
      }
      if (!nextAngry) {
        angrySince = 0
        angryShotUsed = false
      }
      angry = nextAngry
      layer.classList.toggle('is-angry', angry || mode === 'attack' || mode === 'boss')
      layer.classList.toggle('is-paused', pointerOnControl)
    }

    function onLeave() {
      pointerSeen = false
      pointerOnControl = false
      angry = false
      angrySince = 0
      angryShotUsed = false
      layer.classList.remove('is-angry', 'is-paused')
      if (mode === 'attack' || mode === 'boss') {
        endFight(performance.now())
      }
    }

    function onDown(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || event.button !== 0) {
        return
      }
      const pad = CLICK_PAD
      const inside =
        event.clientX >= x - pad &&
        event.clientX <= x + size + pad &&
        event.clientY >= y - pad &&
        event.clientY <= y + size + pad
      if (!inside || blockingAt(event.clientX, event.clientY)) {
        return
      }
      onMascotClick(performance.now())
    }

    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape' || overlayOpen()) {
        return
      }
      if (mode === 'attack' || mode === 'boss') {
        endFight(performance.now())
      } else if (mode === 'repair') {
        destruction.clear()
        resumeWalk(performance.now(), 7000)
        unstick()
      }
    }

    layer.classList.add('is-active')
    layer.dataset.mascotMode = 'walk'
    layer.dataset.mascotClicks = '0'
    const open = reachableFrom({ x: 620, y: 180 }, graph)
    const start =
      open.find((point) => point.x > 980 && point.y > 760) ??
      open.find((point) => point.y > 720) ??
      nearestSafe({ x: 1100, y: 800 }, rects, size)
    x = start.x
    y = start.y
    pickWaypoint()
    paintMascot(svg, 'walk', 0, 0)
    frame = window.requestAnimationFrame(draw)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerleave', onLeave)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    document.addEventListener('mouseleave', onLeave)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mouseleave', onLeave)
      clearMinions()
      destruction.destroy()
    }
  }, [follow])

  if (!follow) {
    return null
  }

  return (
    <div ref={layerRef} className="mascot-layer" aria-hidden="true">
      <div ref={bodyRef} className="mascot-body">
        <svg ref={svgRef} className="mascot-mark" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" focusable="false" />
      </div>
      <div ref={sparkRef} className="mascot-spark" />
    </div>
  )
}
