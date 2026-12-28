import { useLayoutEffect, useRef, useState } from 'react'
import { Sheet } from '../components/Sheet'
import { timeline, type TimelineItem } from '../content'
import { layoutTimeline, type TimelineLayout } from '../timelineLayout'
import './Experience.css'
import { Certificates } from './Certificates'

function monogram(place: string): string {
  if (place.includes('International Trade Centre')) {
    return 'ITC'
  }
  if (place.includes('Full-stack')) {
    return 'AL'
  }
  if (place.includes('INNER CHOICE')) {
    return 'IC'
  }
  if (place.includes('Knowledge Center')) {
    return 'DOT'
  }
  if (place.includes('Nova SBE')) {
    return 'SBE'
  }
  return place.slice(0, 2).toUpperCase()
}

const PHONE_QUERY = '(max-width: 900px), (pointer: coarse) and (orientation: landscape) and (max-height: 600px)'

function remPx(): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
}

function isPhone(): boolean {
  return window.matchMedia(PHONE_QUERY).matches
}

function readLayout(areaWidth: number): TimelineLayout | null {
  if (isPhone() || (areaWidth > 0 && areaWidth < 280)) {
    return null
  }
  const rem = remPx()
  return layoutTimeline({
    areaWidth,
    baseHeight: 64 * rem,
    minCardHeight: (areaWidth < 340 ? 8 : areaWidth < 400 ? 7.6 : 7) * rem,
  })
}

function overlapping(entry: TimelineItem): string[] {
  return timeline
    .filter((other) => other.id !== entry.id && other.start < entry.end && entry.start < other.end)
    .map((other) => other.title)
}

export function Experience() {
  const containerRef = useRef<HTMLParagraphElement>(null)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [layout, setLayout] = useState<TimelineLayout | null>(null)
  const [stacked, setStacked] = useState(isPhone)
  const item = openIndex === null ? null : timeline[openIndex]

  useLayoutEffect(() => {
    const node = containerRef.current
    if (!node) {
      return
    }

    function update() {
      if (!node) {
        return
      }
      // The desktop timeline reserves space for its year labels and rail.
      const desktopRoles = node.parentElement?.querySelector<HTMLElement>('.timeline-roles')
      const areaWidth = desktopRoles
        ? desktopRoles.clientWidth
        : node.clientWidth - (2.7 + 0.7 + 0.9) * remPx()
      const next = readLayout(areaWidth)
      setLayout(next)
      setStacked(next === null)
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    const media = window.matchMedia(PHONE_QUERY)
    media.addEventListener('change', update)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', update)
    }
  }, [])

  function move(step: number) {
    setOpenIndex((current) => {
      if (current === null) {
        return current
      }
      return (current + step + timeline.length) % timeline.length
    })
  }

  function openItem(index: number) {
    setOpenIndex(index)
  }

  return (
    <>
      <span id="experience" className="hash-anchor" />
      <p className="panel-lead" ref={containerRef}>
        Lead engineer on the African Trade Observatory at the International Trade Centre, and full-stack product work
        on Alfie.
      </p>
      <p className="timeline-span">2017 — present</p>
      {stacked ? (
        <div className="career-stack">
          <ol className="career-stack-list">
            {timeline.map((entry, index) => {
              const overlaps = overlapping(entry)
              return (
                <li key={entry.id} className="timeline-slot" data-role={entry.id}>
                  <button type="button" className="timeline-card" onClick={() => openItem(index)}>
                    <span className="timeline-mark" aria-hidden="true">
                      {monogram(entry.place)}
                    </span>
                    <span className="timeline-copy">
                      <span className="when">{entry.when}</span>
                      <strong>{entry.title}</strong>
                      <span className="place">{entry.place}</span>
                      {overlaps.length > 0 ? (
                        <span className="career-stack-overlap">Overlaps with: {overlaps.join('; ')}</span>
                      ) : null}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      ) : (
      <div className="career-timeline" style={layout ? { height: `${layout.height + 18}px` } : undefined}>
        <div className="timeline-grid" aria-hidden="true">
          {layout?.years.map((mark) => (
            <span key={mark.year} className="timeline-grid-line" style={{ top: `${mark.top}px` }} />
          ))}
        </div>
        <div className="timeline-years" aria-hidden="true">
          {layout?.years.map((mark) => (
            <span key={mark.year} className="timeline-year" style={{ top: `${mark.top}px` }}>
              {mark.year}
            </span>
          ))}
        </div>
        <div className="timeline-rail" aria-hidden="true">
          <span className="timeline-bar" />
        </div>
        <ol className="timeline-roles" style={layout ? { height: `${layout.height}px` } : undefined}>
          {layout?.cards.map((card) => {
            const entry: TimelineItem | undefined = timeline[card.index]
            if (!entry) {
              return null
            }
            return (
              <li
                key={card.key}
                className={[
                  'timeline-slot',
                  card.compact ? 'is-compact' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                data-role={entry.id}
                style={{
                  top: `${card.top}px`,
                  height: `${card.height}px`,
                  left: `${card.left}px`,
                  width: `${card.width}px`,
                }}
              >
                <button
                  type="button"
                  className="timeline-card"
                  onClick={() => openItem(card.index)}
                >
                  <span className="timeline-mark" aria-hidden="true">
                    {monogram(entry.place)}
                  </span>
                  <span className="timeline-copy">
                    <strong>{entry.title}</strong>
                    <span className="place">{entry.place}</span>
                    <span className="when">{entry.when}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>
      )}
      <Certificates />
      {item ? (
        <Sheet
          titleId="career-sheet-title"
          title={item.title}
          meta={`${item.place} · ${item.when}`}
          onClose={() => setOpenIndex(null)}
          onPrev={() => move(-1)}
          onNext={() => move(1)}
        >
          {item.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {item.bullets ? (
            <ul>
              {item.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          ) : null}
        </Sheet>
      ) : null}
    </>
  )
}
