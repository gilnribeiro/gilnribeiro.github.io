import { useEffect, useRef, useSyncExternalStore } from 'react'
import { followAllowed, subscribeMotion } from '../mascotMode'

export function MascotMark({ eyeX = 0, eyeY = 0 }: { eyeX?: number; eyeY?: number }) {
  return (
    <svg className="mascot-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <polygon className="mascot-shell" points="16,3.5 27.5,11.5 24,27 8,27 4.5,11.5" />
      <path className="mascot-fin" d="M6.2 14.2 2.4 18.4" />
      <path className="mascot-fin" d="M25.8 14.2 29.6 18.4" />
      <circle className="mascot-aperture" cx="16" cy="15.2" r="4.1" />
      <circle className="mascot-eye" cx={16 + eyeX} cy={15.2 + eyeY} r="1.55" />
    </svg>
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

function pointerOverPanel(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('.panel') instanceof HTMLElement
}

export function Mascot() {
  const follow = useSyncExternalStore(subscribeMotion, followAllowed, () => false)
  const layerRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!follow) {
      return
    }
    const layerNode = layerRef.current
    const bodyNode = bodyRef.current
    if (!layerNode || !bodyNode) {
      return
    }
    const layer: HTMLDivElement = layerNode
    const body: HTMLDivElement = bodyNode

    let frame = 0
    let pointerX = window.innerWidth / 2
    let pointerY = window.innerHeight / 2
    let x = pointerX + 22
    let y = pointerY + 18
    let eyeX = 0
    let eyeY = 0
    let visible = false
    let paused = false
    let angry = false
    let lookX = pointerX
    let lookY = pointerY
    let lungeUntil = 0
    let nextLungeAt = performance.now() + 7000 + Math.random() * 8000

    function draw(now: number) {
      if (visible && !paused && !angry && now >= nextLungeAt) {
        lungeUntil = now + 280
        nextLungeAt = now + 11000 + Math.random() * 9000
      }
      const lunging = now < lungeUntil
      layer.classList.toggle('is-lunging', lunging)
      const targetX = lunging ? pointerX : pointerX + 22
      const targetY = lunging ? pointerY : pointerY + 18
      const ease = lunging ? 0.28 : paused ? 0.045 : 0.11
      x += (targetX - x) * ease
      y += (targetY - y) * ease
      const dx = lookX - x
      const dy = lookY - y
      const length = Math.hypot(dx, dy) || 1
      const reach = angry ? 0.7 : paused ? 2.4 : 1.3
      eyeX += ((dx / length) * reach - eyeX) * 0.18
      eyeY += ((dy / length) * reach - eyeY) * 0.18
      body.style.transform = `translate3d(${x}px, ${y}px, 0)`
      const eye = body.querySelector('.mascot-eye')
      if (eye instanceof SVGCircleElement) {
        eye.setAttribute('cx', String(16 + eyeX))
        eye.setAttribute('cy', String(15.2 + eyeY))
        eye.setAttribute('r', angry ? '1.15' : '1.55')
      }
      frame = window.requestAnimationFrame(draw)
    }

    function onMove(event: PointerEvent) {
      if (event.pointerType !== 'mouse') {
        return
      }
      pointerX = event.clientX
      pointerY = event.clientY
      if (!visible) {
        visible = true
        x = pointerX + 22
        y = pointerY + 18
        layer.classList.add('is-active')
      }
      const target = event.target
      const control =
        target instanceof Element ? target.closest('a, button, [role="button"], input, textarea, select, label') : null
      paused = control instanceof HTMLElement
      angry = !pointerOverPanel(target)
      layer.classList.toggle('is-paused', paused)
      layer.classList.toggle('is-angry', angry)
      if (control instanceof HTMLElement) {
        const rect = control.getBoundingClientRect()
        lookX = rect.left + rect.width / 2
        lookY = rect.top + rect.height / 2
      } else {
        lookX = pointerX
        lookY = pointerY
      }
    }

    function onLeave() {
      visible = false
      paused = false
      angry = false
      lungeUntil = 0
      layer.classList.remove('is-active', 'is-paused', 'is-angry', 'is-lunging')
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
    }
  }, [follow])

  if (!follow) {
    return null
  }

  return (
    <div ref={layerRef} className="mascot-layer" aria-hidden="true">
      <div ref={bodyRef} className="mascot-body">
        <MascotMark />
      </div>
    </div>
  )
}
