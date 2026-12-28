import { useEffect, useRef, useSyncExternalStore } from 'react'
import { BOSS_CURSOR_EVENT, CURSOR_RESET_EVENT, DASH_HIT_EVENT, followAllowed, type CursorHitKind, type DashHitDetail } from '../mascotMode'
import { readPalette, subscribePalette } from '../theme'

function subscribePointer(onStoreChange: () => void): () => void {
  const fine = window.matchMedia('(pointer: fine)')
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  fine.addEventListener('change', onStoreChange)
  reduce.addEventListener('change', onStoreChange)
  return () => {
    fine.removeEventListener('change', onStoreChange)
    reduce.removeEventListener('change', onStoreChange)
  }
}

function cursorAllowed(): boolean {
  return window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function CustomCursor() {
  const allowed = useSyncExternalStore(subscribePointer, cursorAllowed, () => false)
  const palette = useSyncExternalStore(subscribePalette, readPalette, () => 'night-grid' as const)
  const layerRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!allowed) {
      document.documentElement.classList.remove('cursor-on')
      layerRef.current?.classList.remove('is-active')
      return
    }

    const layerNode = layerRef.current
    const ringNode = ringRef.current
    const dotNode = dotRef.current
    const anchorNode = anchorRef.current
    if (!layerNode || !ringNode || !dotNode || !anchorNode) {
      return
    }
    const layer: HTMLDivElement = layerNode
    const ring: HTMLDivElement = ringNode
    const dot: HTMLDivElement = dotNode
    const anchor: HTMLDivElement = anchorNode

    let frame = 0
    let x = window.innerWidth / 2
    let y = window.innerHeight / 2
    let ringX = x
    let ringY = y
    let visible = false
    let effect: CursorHitKind | 'none' = 'none'
    let effectAt = 0
    let slideX = 0
    let slideY = 0
    let fromX = 0
    let fromY = 0
    let exitX = 0
    let exitY = 0
    let dotX = x
    let dotY = y
    let bossActive = false

    function onBossCursor(event: Event) {
      bossActive = (event as CustomEvent<boolean>).detail
    }

    function reset() {
      effect = 'none'
      slideX = 0
      slideY = 0
      anchor.style.opacity = '0'
      dotX = x
      dotY = y
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`
      layer.dataset.cursorEffect = 'none'
    }

    function wake() {
      if (!frame && !document.hidden) {
        frame = window.requestAnimationFrame(draw)
      }
    }

    function draw() {
      frame = 0
      const now = performance.now()
      const elapsed = now - effectAt
      ringX += (x - ringX) * 0.22
      ringY += (y - ringY) * 0.22
      const settled = Math.abs(x - ringX) < 0.1 && Math.abs(y - ringY) < 0.1
      if (settled) {
        ringX = x
        ringY = y
      }
      let ringDrawX = ringX
      let ringDrawY = ringY
      dotX = x
      dotY = y
      let showAnchor = false

      switch (effect) {
        case 'none':
          break
        case 'shot': {
          if (elapsed >= 280) {
            effect = 'none'
          } else {
            const remain = 1 - Math.max(0, elapsed) / 280
            dotX += slideX * remain
            dotY += slideY * remain
            ringDrawX += slideX * remain
            ringDrawY += slideY * remain
          }
          break
        }
        case 'dash': {
          if (elapsed >= 850) {
            effect = 'none'
            ringX = x
            ringY = y
            ringDrawX = x
            ringDrawY = y
          } else {
            if (elapsed < 220) {
              const t = Math.max(0, elapsed) / 220
              const eased = 1 - (1 - t) * (1 - t)
              dotX = fromX + (exitX - fromX) * eased
              dotY = fromY + (exitY - fromY) * eased
            } else if (elapsed < 400) {
              dotX = exitX
              dotY = exitY
            } else {
              const t = (elapsed - 400) / 450
              const eased = t * t * (3 - 2 * t)
              dotX = exitX + (x - exitX) * eased
              dotY = exitY + (y - exitY) * eased
            }
            ringDrawX = dotX
            ringDrawY = dotY
            showAnchor = dotX < 0 || dotY < 0 || dotX >= window.innerWidth || dotY >= window.innerHeight
          }
          break
        }
        default: {
          const exhaustive: never = effect
          throw new Error(`Unknown cursor effect: ${String(exhaustive)}`)
        }
      }

      ring.style.transform = `translate3d(${ringDrawX}px, ${ringDrawY}px, 0)`
      dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0)`
      if (showAnchor) {
        anchor.style.transform = `translate3d(${x}px, ${y}px, 0)`
      }
      anchor.style.opacity = showAnchor ? '0.45' : '0'
      if (layer.dataset.cursorEffect !== effect) {
        layer.dataset.cursorEffect = effect
      }
      if (!settled || effect !== 'none') {
        wake()
      }
    }

    function onDashHit(event: Event) {
      if (!followAllowed() || !document.documentElement.classList.contains('cursor-on')) {
        return
      }
      const detail = (event as CustomEvent<DashHitDetail>).detail
      if (!detail) {
        return
      }
      const now = performance.now()
      const length = Math.hypot(detail.dx, detail.dy)
      const ux = length > 0 ? detail.dx / length : 1
      const uy = length > 0 ? detail.dy / length : 0
      switch (detail.kind) {
        case 'shot':
          if (effect === 'dash' && now - effectAt < 850) {
            return
          }
          slideX = ux * 16
          slideY = uy * 16
          effect = 'shot'
          effectAt = now
          break
        case 'dash': {
          const tx = ux > 0 ? (window.innerWidth - x) / ux : ux < 0 ? -x / ux : Number.POSITIVE_INFINITY
          const ty = uy > 0 ? (window.innerHeight - y) / uy : uy < 0 ? -y / uy : Number.POSITIVE_INFINITY
          const horizontal = tx <= ty
          const distance = Math.max(0, horizontal ? tx : ty)
          // Extend far enough along the perpendicular axis to hide the whole ring.
          const extra = 48 / Math.max(0.0001, Math.abs(horizontal ? ux : uy))
          fromX = dotX
          fromY = dotY
          exitX = x + ux * (distance + extra)
          exitY = y + uy * (distance + extra)
          effect = 'dash'
          effectAt = now
          break
        }
        default: {
          const exhaustive: never = detail.kind
          throw new Error(`Unknown cursor hit: ${String(exhaustive)}`)
        }
      }
      layer.dataset.cursorEffect = effect
      wake()
    }

    function onMove(event: PointerEvent) {
      if (event.pointerType !== 'mouse') {
        return
      }
      x = event.clientX
      y = event.clientY
      if (!visible) {
        visible = true
        ringX = x
        ringY = y
        document.documentElement.classList.add('cursor-on')
        layer.classList.add('is-active')
      }
      const target = event.target
      const interactive =
        target instanceof Element && Boolean(target.closest('a, button, [role="button"], input, textarea, select, label'))
      ring.classList.toggle('is-hot', interactive)
      if (interactive && effect !== 'none' && !bossActive) {
        reset()
      }
      const host = target instanceof Element ? target.closest('.panel, [data-accent]') : null
      if (host instanceof HTMLElement) {
        const style = getComputedStyle(host)
        layer.style.setProperty('--accent', style.getPropertyValue('--accent'))
        layer.style.setProperty('--secondary', style.getPropertyValue('--secondary'))
      }
      wake()
    }

    function onLeave() {
      reset()
      visible = false
      document.documentElement.classList.remove('cursor-on')
      layer.classList.remove('is-active')
    }

    function onVisibilityChange() {
      if (document.hidden) {
        window.cancelAnimationFrame(frame)
        frame = 0
      } else {
        wake()
      }
    }

    window.addEventListener('pointermove', onMove)
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pointerleave', onLeave)
    window.addEventListener(DASH_HIT_EVENT, onDashHit)
    window.addEventListener(CURSOR_RESET_EVENT, reset)
    window.addEventListener(BOSS_CURSOR_EVENT, onBossCursor)
    document.addEventListener('mouseleave', onLeave)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener(DASH_HIT_EVENT, onDashHit)
      window.removeEventListener(CURSOR_RESET_EVENT, reset)
      window.removeEventListener(BOSS_CURSOR_EVENT, onBossCursor)
      document.removeEventListener('mouseleave', onLeave)
      document.documentElement.classList.remove('cursor-on')
    }
  }, [allowed])

  if (!allowed) {
    return null
  }

  return (
    <div ref={layerRef} className="cursor-layer" data-palette={palette} aria-hidden="true">
      <div ref={ringRef} className="cursor-ring" />
      <div ref={anchorRef} className="cursor-dot cursor-anchor" />
      <div ref={dotRef} className="cursor-dot" />
    </div>
  )
}
