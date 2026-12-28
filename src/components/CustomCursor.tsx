import { useEffect, useRef, useSyncExternalStore } from 'react'
import { DASH_HIT_EVENT, followAllowed, type DashHitDetail } from '../mascotMode'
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

  useEffect(() => {
    if (!allowed) {
      document.documentElement.classList.remove('cursor-on')
      layerRef.current?.classList.remove('is-active')
      return
    }

    const layerNode = layerRef.current
    const ringNode = ringRef.current
    const dotNode = dotRef.current
    if (!layerNode || !ringNode || !dotNode) {
      return
    }
    const layer: HTMLDivElement = layerNode
    const ring: HTMLDivElement = ringNode
    const dot: HTMLDivElement = dotNode

    let frame = 0
    let x = window.innerWidth / 2
    let y = window.innerHeight / 2
    let ringX = x
    let ringY = y
    let visible = false
    let slideX = 0
    let slideY = 0
    let slideUntil = 0

    function wake() {
      if (!frame && !document.hidden) {
        frame = window.requestAnimationFrame(draw)
      }
    }

    function draw() {
      frame = 0
      const now = performance.now()
      let ox = 0
      let oy = 0
      if (now < slideUntil) {
        const remain = (slideUntil - now) / 420
        ox = slideX * remain
        oy = slideY * remain
      }
      ringX += (x - ringX) * 0.22
      ringY += (y - ringY) * 0.22
      const settled = Math.abs(x - ringX) < 0.1 && Math.abs(y - ringY) < 0.1
      if (settled) {
        ringX = x
        ringY = y
      }
      ring.style.transform = `translate3d(${ringX + ox}px, ${ringY + oy}px, 0)`
      dot.style.transform = `translate3d(${x + ox}px, ${y + oy}px, 0)`
      if (!settled || now < slideUntil) {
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
      slideX = detail.dx
      slideY = detail.dy
      slideUntil = performance.now() + 420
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
      const host = target instanceof Element ? target.closest('.panel, [data-accent]') : null
      if (host instanceof HTMLElement) {
        const style = getComputedStyle(host)
        layer.style.setProperty('--accent', style.getPropertyValue('--accent'))
        layer.style.setProperty('--secondary', style.getPropertyValue('--secondary'))
      }
      wake()
    }

    function onLeave() {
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
    document.addEventListener('mouseleave', onLeave)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener(DASH_HIT_EVENT, onDashHit)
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
      <div ref={dotRef} className="cursor-dot" />
    </div>
  )
}
