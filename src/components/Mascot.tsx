import { useEffect, useRef, useSyncExternalStore } from 'react'
import { followAllowed, subscribeMotion } from '../mascotMode'
import { mascotMarkup, paintMascot, type MascotPose } from './pixelMascot'

const SIZE = 24
const GRID = 16
const READING =
  'p, li, dt, dd, h1, h2, h3, strong, em, figcaption, .label, .panel-lead, .facts, .career-timeline, .timeline-card, .timeline-year, .work-card, .work-cards, .work-preview, .portrait-frame, .interest-photo, .pipeline-node, .platform-row, .certificates, .site-nav, .brand, .palette-toggle, .accent-toggle, .sheet, button, a'

type Point = { x: number; y: number }

type Mode = 'walk' | 'idle' | 'seek' | 'shoot'

type Graph = {
  cells: Point[]
  neighbors: Map<string, Point[]>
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

function sheetOpen(): boolean {
  return document.querySelector('.sheet-layer') instanceof HTMLElement
}

function controlAt(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) {
    return null
  }
  const control = target.closest('a, button, [role="button"], input, textarea, select, label')
  return control instanceof HTMLElement ? control : null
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

function hitsReading(x: number, y: number, rects: DOMRect[], pad = 6): boolean {
  const left = x - pad
  const top = y - pad
  const right = x + SIZE + pad
  const bottom = y + SIZE + pad
  return rects.some((rect) => left < rect.right && right > rect.left && top < rect.bottom && bottom > rect.top)
}

function clampPoint(point: Point): Point {
  return {
    x: Math.min(window.innerWidth - SIZE - 8, Math.max(8, point.x)),
    y: Math.min(window.innerHeight - SIZE - 8, Math.max(8, point.y)),
  }
}

function safeWaypoints(rects: DOMRect[]): Point[] {
  const points: Point[] = []
  const seen = new Set<string>()
  const width = window.innerWidth
  const height = window.innerHeight

  function add(x: number, y: number) {
    const point = clampPoint({ x, y })
    const key = `${Math.round(point.x)}:${Math.round(point.y)}`
    if (seen.has(key) || hitsReading(point.x, point.y, rects, 3)) {
      return
    }
    seen.add(key)
    points.push(point)
  }

  for (let y = 52; y < height - 12; y += GRID) {
    for (let x = 8; x < width - SIZE - 4; x += GRID) {
      add(x, y)
    }
  }

  for (const panel of document.querySelectorAll('.panel')) {
    if (!(panel instanceof HTMLElement)) {
      continue
    }
    const rect = panel.getBoundingClientRect()
    const bridgeX = rect.right - 4
    for (let y = Math.max(52, rect.top + 8); y < Math.min(height - 12, rect.bottom - SIZE); y += GRID) {
      add(bridgeX, y)
      add(rect.left + 4, y)
    }
  }

  return points
}

function nearestSafe(from: Point, rects: DOMRect[], maxDist = Number.POSITIVE_INFINITY): Point {
  if (!hitsReading(from.x, from.y, rects, 2) && maxDist === Number.POSITIVE_INFINITY) {
    return clampPoint(from)
  }
  const candidates = safeWaypoints(rects)
  let best = clampPoint(from)
  let bestDist = Number.POSITIVE_INFINITY
  for (const point of candidates) {
    const dist = Math.hypot(point.x - from.x, point.y - from.y)
    if (dist < bestDist && dist <= maxDist) {
      best = point
      bestDist = dist
    }
  }
  if (bestDist === Number.POSITIVE_INFINITY && maxDist !== Number.POSITIVE_INFINITY) {
    return nearestSafe(from, rects)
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

function linked(a: Point, b: Point, rects: DOMRect[]): boolean {
  const dist = Math.hypot(b.x - a.x, b.y - a.y)
  if (dist < 1 || dist > GRID * 1.6) {
    return false
  }
  return !hitsReading((a.x + b.x) / 2, (a.y + b.y) / 2, rects, 1)
}

function buildGraph(rects: DOMRect[]): Graph {
  const cells = safeWaypoints(rects)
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
          if (cellKey(other) <= cellKey(cell) || !linked(cell, other, rects)) {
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

function pathTo(from: Point, goal: Point, graph: Graph, rects: DOMRect[]): Point[] {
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
  if (!hitsReading(goal.x, goal.y, rects, 4)) {
    path.push(clampPoint(goal))
  }
  return path
}

function hitsSpark(x: number, y: number, rects: DOMRect[]): boolean {
  return rects.some((rect) => x >= rect.left - 2 && x <= rect.right + 2 && y >= rect.top - 2 && y <= rect.bottom + 2)
}

function sparkStop(origin: Point, pointerX: number, pointerY: number, rects: DOMRect[]): Point | null {
  const dx = pointerX - origin.x
  const dy = pointerY - origin.y
  const length = Math.hypot(dx, dy) || 1
  const limit = Math.max(0, length - 10)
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

function standOffNear(pointerX: number, pointerY: number, from: Point, rects: DOMRect[]): Point {
  const dx = pointerX - (from.x + SIZE / 2)
  const dy = pointerY - (from.y + SIZE / 2)
  const base = Math.atan2(dy, dx)
  for (const radius of [36, 52, 68, 88]) {
    for (const turn of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, 3.14]) {
      const angle = base + Math.PI + turn
      const point = clampPoint({
        x: pointerX + Math.cos(angle) * radius - SIZE / 2,
        y: pointerY + Math.sin(angle) * radius - SIZE / 2,
      })
      if (!hitsReading(point.x, point.y, rects, 4)) {
        return point
      }
    }
  }
  return nearestSafe({ x: pointerX - SIZE / 2, y: pointerY - SIZE / 2 }, rects)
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
    let rects = readingRects()
    let graph = buildGraph(rects)
    let rectsAt = last
    let x = 18
    let y = window.innerHeight - 36
    let target = nearestSafe({ x: 64, y: window.innerHeight - 36 }, rects)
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

    function refreshRects(now: number) {
      if (now - rectsAt < 360) {
        return
      }
      rects = readingRects()
      graph = buildGraph(rects)
      rectsAt = now
    }

    function setRoute(goal: Point) {
      target = goal
      route = pathTo({ x, y }, goal, graph, rects)
      routeIndex = 0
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
      if (!pointerSeen || sheetOpen()) {
        nextNoticeAt = now + 2500
        return
      }
      noticeShoots = !pointerOnControl
      mode = 'seek'
      noticeUntil = now + 14000
      setRoute(standOffNear(pointerX, pointerY, { x, y }, rects))
      layer.dataset.mascotMode = 'seek'
    }

    function resumeWalk(now: number, delay: number) {
      mode = 'walk'
      pickWaypoint()
      nextNoticeAt = now + delay
      layer.dataset.mascotMode = 'walk'
    }

    function fireSpark(now: number) {
      if (!noticeShoots) {
        resumeWalk(now, 9000 + Math.random() * 4000)
        return
      }
      const origin = { x: x + SIZE / 2, y: y + SIZE / 2 }
      const closeEnough = Math.hypot(pointerX - origin.x, pointerY - origin.y) < 180
      const reachedStandOff = Math.hypot(target.x - x, target.y - y) < 18
      if ((!closeEnough && !reachedStandOff) || sheetOpen() || pointerOnControl) {
        resumeWalk(now, 4000)
        return
      }
      const end = sparkStop(origin, pointerX, pointerY, rects)
      if (!end) {
        resumeWalk(now, 4000)
        return
      }
      mode = 'shoot'
      pose = angry ? 'angry' : 'shoot'
      shotUntil = now + 520
      sparkUntil = now + 520
      sparkFrom = origin
      sparkTo = end
      spark.classList.add('is-live')
      layer.dataset.mascotMode = 'shoot'
      nextNoticeAt = now + 12000 + Math.random() * 4000
    }

    function draw(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      refreshRects(now)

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
        const nearPointer = Math.hypot(pointerX - (x + SIZE / 2), pointerY - (y + SIZE / 2)) < 90
        if ((dist < 10 && nearPointer) || now >= noticeUntil) {
          fireSpark(now)
        }
      }

      if (mode === 'shoot' && now >= shotUntil) {
        resumeWalk(now, nextNoticeAt - now)
      }

      if (angry && !angryShotUsed && angrySince > 0 && now - angrySince > 2000 && mode !== 'shoot') {
        angryShotUsed = true
        startNotice(now)
      }

      const moving = mode === 'walk' || mode === 'seek'
      if (moving) {
        const speed = mode === 'seek' ? 120 : 42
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
          if (!hitsReading(nextX, nextY, rects, 2)) {
            x = nextX
            y = nextY
            facing = dx < 0 ? -1 : 1
            walkFrame = Math.floor(now / 180)
          } else {
            setRoute(target)
          }
        }
        if (hitsReading(x, y, rects, 2)) {
          const nearby = nearestSafe({ x, y }, rects, GRID * 1.6)
          if (Math.hypot(nearby.x - x, nearby.y - y) <= GRID * 1.8) {
            x = nearby.x
            y = nearby.y
          }
          setRoute(target)
        }
      }

      const lookX = mode === 'seek' || mode === 'shoot' ? pointerX : target.x + SIZE / 2
      eyeX += ((lookX >= x + SIZE / 2 ? 1 : -1) - eyeX) * 0.2

      if (angry) {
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
      layer.classList.toggle('is-angry', angry)
      layer.classList.toggle('is-paused', pointerOnControl)
    }

    function onLeave() {
      pointerSeen = false
      pointerOnControl = false
      angry = false
      angrySince = 0
      angryShotUsed = false
      layer.classList.remove('is-angry', 'is-paused')
    }

    layer.classList.add('is-active')
    layer.dataset.mascotMode = 'walk'
    const open = reachableFrom({ x: 620, y: 180 }, graph)
    const start =
      open.find((point) => point.x > 980 && point.y > 760) ??
      open.find((point) => point.y > 720) ??
      nearestSafe({ x: 1100, y: 800 }, rects)
    x = start.x
    y = start.y
    pickWaypoint()
    paintMascot(svg, 'walk', 0, 0)
    frame = window.requestAnimationFrame(draw)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerleave', onLeave)
    document.addEventListener('mouseleave', onLeave)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('mouseleave', onLeave)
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
