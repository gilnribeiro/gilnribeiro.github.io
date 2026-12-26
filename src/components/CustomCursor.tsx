import { useEffect, useRef, useSyncExternalStore } from 'react'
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

    function draw() {
      ringX += (x - ringX) * 0.22
      ringY += (y - ringY) * 0.22
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`
      frame = window.requestAnimationFrame(draw)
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
    }

    function onLeave() {
      visible = false
      document.documentElement.classList.remove('cursor-on')
      layer.classList.remove('is-active')
    }

    frame = window.requestAnimationFrame(draw)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerleave', onLeave)
    document.addEventListener('mouseleave', onLeave)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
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
