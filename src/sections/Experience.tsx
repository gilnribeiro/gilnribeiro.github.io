import { useLayoutEffect, useRef, useState } from 'react'
import { Sheet } from '../components/Sheet'
import { timeline, type TimelineItem } from '../content'
import { layoutTimeline, type TimelineLayout } from '../timelineLayout'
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

function remPx(): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
}

function readLayout(areaWidth: number): TimelineLayout {
  const rem = remPx()
  const mobile = !window.matchMedia('(min-width: 901px)').matches || (areaWidth > 0 && areaWidth < 280)
  return layoutTimeline({
    mobile,
    areaWidth,
    baseHeight: (mobile ? 68 : 64) * rem,
    minCardHeight: (mobile ? (areaWidth < 185 ? 8 : areaWidth < 240 ? 6.8 : 5.8) : areaWidth < 340 ? 8 : areaWidth < 400 ? 7.6 : 7) * rem,
    stackGap: 0.4 * rem,
  })
}

export function Experience() {
  const rolesRef = useRef<HTMLOListElement>(null)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [layout, setLayout] = useState<TimelineLayout | null>(null)
  const item = openIndex === null ? null : timeline[openIndex]

  useLayoutEffect(() => {
    const roles = rolesRef.current
    if (!roles) {
      return
    }
    const node = roles

    function update() {
      const next = readLayout(node.clientWidth)
      setLayout(next)
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    const media = window.matchMedia('(min-width: 901px)')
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
      <p className="panel-lead">
        Lead engineer on the African Trade Observatory at the International Trade Centre, and full-stack product work
        on Alfie.
      </p>
      <p className="timeline-span">2017 — present</p>
      <div className={layout && layout.spans.length > 0 ? 'career-timeline is-stacked' : 'career-timeline'} style={layout ? { height: `${layout.height + 18}px` } : undefined}>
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
        <div className="timeline-spans" aria-hidden="true">
          {layout?.spans.map((span) => (
            <span
              key={span.id}
              className="timeline-span-rail is-mobile"
              data-role={span.id}
              style={{
                top: `${span.top}px`,
                height: `${span.height}px`,
                left: `${span.left}px`,
              }}
            />
          ))}
        </div>
        <ol className="timeline-roles" ref={rolesRef} style={layout ? { height: `${layout.height}px` } : undefined}>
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
                  card.spanHeight ? 'has-span' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                data-role={entry.id}
                style={{
                  top: `${card.top}px`,
                  height: `${card.spanHeight ?? card.height}px`,
                  left: `${card.left}px`,
                  width: `${card.width}px`,
                }}
              >
                {card.spanHeight ? <span className="timeline-span-rail" aria-hidden="true" /> : null}
                <button
                  type="button"
                  className="timeline-card"
                  style={card.spanHeight ? { height: `${card.height}px` } : undefined}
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
