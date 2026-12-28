import { useState } from 'react'
import { Sheet } from '../components/Sheet'
import { timeline, type TimelineId } from '../content'
import { Certificates } from './Certificates'

const order: TimelineId[] = ['itc', 'alfie', 'fellow', 'inner-choice', 'masters', 'bachelors']
const entries = order.map((id) => {
  const entry = timeline.find((item) => item.id === id)
  if (!entry) {
    throw new Error(`Missing career entry: ${id}`)
  }
  return entry
})

export function Experience() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const item = openIndex === null ? null : entries[openIndex]

  function move(step: number) {
    setOpenIndex((current) => {
      if (current === null) {
        return current
      }
      return (current + step + entries.length) % entries.length
    })
  }

  return (
    <>
      <span id="experience" className="hash-anchor" />
      <p className="panel-lead">
        Lead engineer on the African Trade Observatory at the International Trade Centre, and full-stack product work
        on Alfie.
      </p>
      <ol className="career-timeline">
        {entries.map((entry, index) => (
          <li key={entry.id} className="timeline-slot" data-role={entry.id}>
            <button type="button" className="timeline-card" onClick={() => setOpenIndex(index)}>
              <span className="timeline-copy">
                <span className="when">{entry.when}</span>
                <strong>{entry.title}</strong>
                <span className="place">{entry.place}</span>
                <span className="timeline-summary">{entry.summary}</span>
                <span className="timeline-more">View details</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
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
