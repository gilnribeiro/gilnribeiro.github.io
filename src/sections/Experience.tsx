import { useState } from 'react'
import { Sheet } from '../components/Sheet'
import { timeline, timelineEndYear, timelineStartYear } from '../content'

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
        <div className="timeline-years" aria-hidden="true">
          {years.map((year) => (
            <span key={year} className="timeline-year">
              {year}
            </span>
          ))}
        </div>
        <div className="timeline-rail" aria-hidden="true">
          <span className="timeline-bar" />
        </div>
        <ol className="timeline-roles">
          {timeline.map((entry, index) => (
            <li key={entry.id}>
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
      {item ? (
        <Sheet
          titleId="career-sheet-title"
          title={item.title}
          meta={`${item.place} · ${item.when}`}
          onClose={() => setOpenIndex(null)}
          onPrev={() => move(-1)}
          onNext={() => move(1)}
        >
          <p>{item.detail}</p>
        </Sheet>
      ) : null}
    </>
  )
}
