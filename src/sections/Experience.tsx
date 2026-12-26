import { useState } from 'react'
import { Sheet } from '../components/Sheet'
import { timeline, timelineEndYear, timelineStartYear, type TimelineId, type TimelineItem } from '../content'
import { Certificates } from './Certificates'

function monogram(place: string): string {
  if (place.includes('International Trade Centre')) {
    return 'ITC'
  }
  if (place.includes('Contribution')) {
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

const years = Array.from({ length: timelineEndYear - timelineStartYear + 1 }, (_, index) => timelineEndYear - index)
const railYears = timelineEndYear - timelineStartYear

function yearToPercent(year: number): number {
  const clamped = Math.min(timelineEndYear, Math.max(timelineStartYear, year))
  return ((timelineEndYear - clamped) / railYears) * 100
}

function layoutFor(id: TimelineId): { lane: number; span: number } {
  switch (id) {
    case 'itc':
    case 'bachelors':
      return { lane: 0, span: 2 }
    case 'fellow':
      return { lane: 0, span: 1 }
    case 'inner-choice':
      return { lane: 1, span: 1 }
    case 'alfie':
    case 'masters':
      return { lane: 2, span: 1 }
    default: {
      const exhaustive: never = id
      return exhaustive
    }
  }
}

function visualEnd(entry: TimelineItem): number {
  switch (entry.id) {
    case 'bachelors': {
      const fellow = timeline.find((item) => item.id === 'fellow')
      return fellow ? Math.min(entry.end, fellow.start) : entry.end
    }
    case 'alfie':
    case 'itc':
    case 'fellow':
    case 'inner-choice':
    case 'masters':
      return entry.end
    default: {
      const exhaustive: never = entry.id
      return exhaustive
    }
  }
}

function roleStyle(entry: TimelineItem): { top: string; height: string; left: string; width: string } {
  const { lane, span } = layoutFor(entry.id)
  const top = yearToPercent(visualEnd(entry))
  const bottom = yearToPercent(entry.start)
  return {
    top: `${top}%`,
    height: `${Math.max(bottom - top, 0)}%`,
    left: `calc(${lane} * 33.333% + 0.12rem)`,
    width: `calc(${span} * 33.333% - 0.46rem)`,
  }
}

export function Experience() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const item = openIndex === null ? null : timeline[openIndex]

  function move(step: number) {
    setOpenIndex((current) => {
      if (current === null) {
        return current
      }
      return (current + step + timeline.length) % timeline.length
    })
  }

  return (
    <>
      <span id="experience" className="hash-anchor" />
      <p className="panel-lead">Contractor work at the International Trade Centre, and contribution work on Alfie.</p>
      <p className="timeline-span">2017 — present</p>
      <div className="career-timeline">
        <div className="timeline-grid" aria-hidden="true">
          {years.map((year) => (
            <span key={year} className="timeline-grid-line" style={{ top: `${yearToPercent(year)}%` }} />
          ))}
        </div>
        <div className="timeline-years" aria-hidden="true">
          {years.map((year) => (
            <span key={year} className="timeline-year" style={{ top: `${yearToPercent(year)}%` }}>
              {year}
            </span>
          ))}
        </div>
        <div className="timeline-rail" aria-hidden="true">
          <span className="timeline-bar" />
        </div>
        <ol className="timeline-roles">
          {timeline.map((entry, index) => (
            <li
              key={entry.id}
              className={layoutFor(entry.id).span === 1 ? 'timeline-slot is-compact' : 'timeline-slot'}
              data-role={entry.id}
              style={roleStyle(entry)}
            >
              <button type="button" className="timeline-card" onClick={() => setOpenIndex(index)}>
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
          ))}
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
          {item.cicd ? <p>{item.cicd}</p> : null}
          {item.note ? <p className="sheet-note">{item.note}</p> : null}
        </Sheet>
      ) : null}
    </>
  )
}
