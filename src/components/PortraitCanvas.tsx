import { useEffect, useRef, useState } from 'react'
import './PortraitCanvas.css'

type BaseView = 'original' | 'pixel'
type TrailPoint = { x: number; y: number; time: number }

const TRAIL_MS = 1400

export function PortraitCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const viewRef = useRef<BaseView>('original')
  const redrawRef = useRef<(() => void) | null>(null)
  const [failed, setFailed] = useState(false)
  const [view, setView] = useState<BaseView>('original')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }
    const ctx = canvas.getContext('2d')
    const original = document.createElement('canvas')
    const pixel = document.createElement('canvas')
    const small = document.createElement('canvas')
    const mask = document.createElement('canvas')
    const alternate = document.createElement('canvas')
    const originalCtx = original.getContext('2d')
    const pixelCtx = pixel.getContext('2d')
    const smallCtx = small.getContext('2d')
    const maskCtx = mask.getContext('2d')
    const alternateCtx = alternate.getContext('2d')
    if (!ctx || !originalCtx || !pixelCtx || !smallCtx || !maskCtx || !alternateCtx) {
      setFailed(true)
      return
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const image = new Image()
    let ready = false
    let disposed = false
    let frame = 0
    let trail: TrailPoint[] = []
    let previous: { x: number; y: number } | null = null

    function prepare() {
      if (!canvas || !originalCtx || !pixelCtx || !smallCtx) {
        return
      }
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.max(1, Math.round(rect.width * dpr))
      const height = Math.max(1, Math.round(rect.height * dpr))
      canvas.width = width
      canvas.height = height
      original.width = width
      original.height = height
      pixel.width = width
      pixel.height = height
      alternate.width = width
      alternate.height = height

      const canvasAspect = width / height
      const imageAspect = image.naturalWidth / image.naturalHeight
      const sx = canvasAspect > imageAspect ? 1 : canvasAspect / imageAspect
      const sy = canvasAspect > imageAspect ? imageAspect / canvasAspect : 1
      const cy = canvasAspect > imageAspect ? 0.4 : 0.5
      const zoom = 3.05
      const left = (-0.5 * sx + 0.5 - 0.5) / zoom + 0.465
      const top = (-0.5 * sy + cy - 0.5) / zoom + 0.385
      const spanX = sx / zoom
      const spanY = sy / zoom

      originalCtx.fillStyle = '#07080d'
      originalCtx.fillRect(0, 0, width, height)
      originalCtx.drawImage(
        image,
        (-left / spanX) * width,
        (-top / spanY) * height,
        width / spanX,
        height / spanY,
      )

      small.width = 48
      small.height = Math.max(1, Math.round(48 * height / width))
      smallCtx.drawImage(original, 0, 0, small.width, small.height)
      pixelCtx.imageSmoothingEnabled = false
      pixelCtx.drawImage(small, 0, 0, width, height)
      mask.width = small.width
      mask.height = small.height
    }

    function draw(now: number) {
      if (!ctx || !maskCtx || !alternateCtx || !ready || !canvas) {
        return
      }
      if (!reduced.matches) {
        trail = trail.filter((point) => now - point.time < TRAIL_MS)
      }
      let base: HTMLCanvasElement
      let reveal: HTMLCanvasElement
      switch (viewRef.current) {
        case 'original':
          base = original
          reveal = pixel
          break
        case 'pixel':
          base = pixel
          reveal = original
          break
        default: {
          const exhaustive: never = viewRef.current
          return exhaustive
        }
      }
      ctx.drawImage(base, 0, 0)
      if (trail.length > 0) {
        maskCtx.clearRect(0, 0, mask.width, mask.height)
        const radius = 7.5
        for (const point of trail) {
          const age = reduced.matches ? 0 : Math.max(0, now - point.time)
          const progress = age / TRAIL_MS
          const alpha = progress < 0.55 ? 1 : Math.max(0, 1 - (progress - 0.55) / 0.45)
          maskCtx.fillStyle = `rgba(255, 255, 255, ${alpha})`
          const cx = point.x * mask.width
          const cy = point.y * mask.height
          for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y += 1) {
            for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x += 1) {
              if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= radius) {
                maskCtx.fillRect(x, y, 1, 1)
              }
            }
          }
        }
        alternateCtx.globalCompositeOperation = 'source-over'
        alternateCtx.clearRect(0, 0, alternate.width, alternate.height)
        alternateCtx.drawImage(reveal, 0, 0)
        alternateCtx.globalCompositeOperation = 'destination-in'
        alternateCtx.imageSmoothingEnabled = false
        alternateCtx.drawImage(mask, 0, 0, alternate.width, alternate.height)
        alternateCtx.globalCompositeOperation = 'source-over'
        ctx.drawImage(alternate, 0, 0)
      }
      canvas.dataset.revealed = trail.length > 0 ? 'true' : 'false'
    }

    function schedule() {
      if (!frame && !disposed) {
        frame = requestAnimationFrame((now) => {
          frame = 0
          draw(now)
          if (!reduced.matches && trail.length > 0) {
            schedule()
          }
        })
      }
    }

    function addPoint(event: PointerEvent) {
      if (!canvas || !ready) {
        return
      }
      const rect = canvas.getBoundingClientRect()
      const point = {
        x: (event.clientX - rect.left) / rect.width,
        y: (event.clientY - rect.top) / rect.height,
      }
      const now = performance.now()
      if (reduced.matches) {
        trail = [{ ...point, time: now }]
      } else {
        const start = previous ?? point
        const distance = Math.hypot((point.x - start.x) * rect.width, (point.y - start.y) * rect.height)
        const steps = Math.max(1, Math.ceil(distance / Math.max(8, rect.width / 16)))
        for (let i = 1; i <= steps; i += 1) {
          const t = i / steps
          trail.push({
            x: start.x + (point.x - start.x) * t,
            y: start.y + (point.y - start.y) * t,
            time: now,
          })
        }
        if (trail.length > 80) {
          trail = trail.slice(-80)
        }
      }
      previous = point
      schedule()
    }

    function onMove(event: PointerEvent) {
      addPoint(event)
    }

    function onDown(event: PointerEvent) {
      previous = null
      addPoint(event)
    }

    function onLeave(event: PointerEvent) {
      previous = null
      if (reduced.matches && event.pointerType !== 'touch') {
        trail = []
        schedule()
      }
    }

    function onEnd(event: PointerEvent) {
      if (event.pointerType === 'touch') {
        previous = null
      }
    }

    function onOutside(event: PointerEvent) {
      if (reduced.matches && event.target !== canvas && trail.length > 0) {
        trail = []
        schedule()
      }
    }

    function onMotionChange() {
      trail = []
      previous = null
      schedule()
    }

    redrawRef.current = () => {
      trail = []
      previous = null
      schedule()
    }

    image.onload = () => {
      if (disposed) {
        return
      }
      try {
        prepare()
        ready = true
        draw(performance.now())
      } catch {
        setFailed(true)
      }
    }
    image.onerror = () => setFailed(true)
    image.src = '/photos/surf-portrait.jpg'

    const observer = new ResizeObserver(() => {
      if (!ready || disposed) {
        return
      }
      try {
        prepare()
        draw(performance.now())
      } catch {
        setFailed(true)
      }
    })
    observer.observe(canvas)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('pointerup', onEnd)
    canvas.addEventListener('pointercancel', onEnd)
    document.addEventListener('pointerdown', onOutside)
    reduced.addEventListener('change', onMotionChange)

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      image.onload = null
      image.onerror = null
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('pointerup', onEnd)
      canvas.removeEventListener('pointercancel', onEnd)
      document.removeEventListener('pointerdown', onOutside)
      reduced.removeEventListener('change', onMotionChange)
      redrawRef.current = null
    }
  }, [failed])

  function toggle() {
    let next: BaseView
    switch (view) {
      case 'original':
        next = 'pixel'
        break
      case 'pixel':
        next = 'original'
        break
      default: {
        const exhaustive: never = view
        return exhaustive
      }
    }
    viewRef.current = next
    setView(next)
    redrawRef.current?.()
  }

  if (failed) {
    return <img src="/photos/surf-portrait.jpg" alt="João Gil Ribeiro" width="420" height="560" />
  }

  return (
    <div className="portrait-interactive">
      <canvas ref={canvasRef} role="img" aria-label="João Gil Ribeiro" data-view={view}>
        João Gil Ribeiro
      </canvas>
      <div className="portrait-controls">
        <span className="portrait-hint-mouse">{view === 'original' ? 'Move across to reveal pixel art' : 'Move across to reveal the photo'}</span>
        <span className="portrait-hint-touch">{view === 'original' ? 'Tap to reveal pixel art' : 'Tap to reveal the photo'}</span>
        <button type="button" onClick={toggle}>
          {view === 'original' ? 'Show pixel art' : 'Show original photo'}
        </button>
      </div>
    </div>
  )
}
