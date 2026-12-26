import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export function Sheet({
  titleId,
  title,
  meta,
  onClose,
  onPrev,
  onNext,
  children,
}: {
  titleId: string
  title: string
  meta: string
  onClose: () => void
  onPrev: () => void
  onNext: () => void
  children: ReactNode
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const markerRef = useRef<HTMLSpanElement>(null)
  const onCloseRef = useRef(onClose)
  const [host, setHost] = useState<HTMLElement | null>(null)

  useEffect(() => {
    const panel = markerRef.current?.closest('.panel')
    setHost(panel instanceof HTMLElement ? panel : null)
  }, [])

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!host) {
      return
    }
    closeRef.current?.focus()

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onCloseRef.current()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [host])

  const sheet = (
    <div className="sheet-layer">
      <button className="sheet-backdrop" type="button" aria-label="Close details" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="sheet-handle" aria-hidden="true" />
        <h2 id={titleId}>{title}</h2>
        <p className="sheet-meta">{meta}</p>
        <div className="sheet-copy">{children}</div>
        <div className="sheet-actions">
          <button type="button" onClick={onPrev} aria-label="Previous item">
            ‹
          </button>
          <button ref={closeRef} type="button" onClick={onClose}>
            Close
          </button>
          <button type="button" onClick={onNext} aria-label="Next item">
            ›
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <span ref={markerRef} hidden />
      {host ? createPortal(sheet, host) : null}
    </>
  )
}
