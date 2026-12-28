import { useState } from 'react'
import { Sheet } from '../components/Sheet'
import { earlierWork, rateFlow, recentWork, type WorkItem } from '../content'

function WorkPreview({ item }: { item: WorkItem }) {
  switch (item.id) {
    case 'ato-monitor':
      return (
        <figure className="work-preview">
          <img
            src="/previews/ato-home.webp"
            alt="Public landing page of the African Trade Observatory at ato.africa/en"
            width={1280}
            height={800}
            loading="lazy"
            decoding="async"
          />
          <figcaption>Public page · ato.africa/en</figcaption>
        </figure>
      )
    case 'alfie':
      return (
        <figure className="work-preview">
          <img
            src="/previews/alfie-home.webp"
            alt="Public homepage of Alfie"
            width={1280}
            height={800}
            loading="lazy"
            decoding="async"
          />
          <figcaption>Public page · textalfie.com</figcaption>
        </figure>
      )
    case 'exchange-rates':
      return (
        <div className="work-preview work-preview-card">
          <p className="label">Daily pipeline</p>
          <ol>
            {rateFlow.map((step) => (
              <li key={step.id}>
                <strong>{step.name}</strong>
                <span>{step.summary}</span>
              </li>
            ))}
          </ol>
          <p className="tool-line">{item.tools.join(' · ')}</p>
        </div>
      )
    case 'border-monitoring':
      return (
        <div className="work-preview work-preview-card">
          <p className="label">Data sources</p>
          <ul>
            <li>Satellite activity metrics</li>
            <li>Open weather</li>
            <li>Aggregated customs indicators</li>
          </ul>
          <p className="tool-line">{item.tools.join(' · ')}</p>
        </div>
      )
    case 'quality-report':
      return (
        <div className="work-preview work-preview-card">
          <p className="label">Data quality</p>
          <p className="tool-line">{item.tools.join(' · ')}</p>
        </div>
      )
    default:
      return null
  }
}

export function Work() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const item = openIndex === null ? null : recentWork[openIndex]

  function move(step: number) {
    setOpenIndex((current) => {
      if (current === null) {
        return current
      }
      return (current + step + recentWork.length) % recentWork.length
    })
  }

  return (
    <>
      <p className="panel-lead">Data engineering for the African Trade Observatory and full-stack product work on Alfie.</p>
      <ol className="work-cards">
        {recentWork.map((entry, index) => (
          <li key={entry.id}>
            <button type="button" className="work-card" onClick={() => setOpenIndex(index)}>
              <WorkPreview item={entry} />
              <span className="work-index">{String(index + 1).padStart(2, '0')}</span>
              <span className="label">{entry.kicker}</span>
              <strong>{entry.title}</strong>
              <span className="work-summary">{entry.body}</span>
              <span className="tool-line">{entry.tools.join(' · ')}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="side-projects">
        <p className="label">Side projects</p>
        <ul>
          {earlierWork.map((entry) => (
            <li key={entry.id}>
              <a className="side-project" href={entry.href} target="_blank" rel="noreferrer">
                <img className="side-project-icon" src="/logos/github.svg" alt="" width={28} height={28} />
                <span className="side-project-copy">
                  <strong>{entry.title}</strong>
                  <span>{entry.body}</span>
                  <em>github.com/gilnribeiro</em>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      {item ? (
        <Sheet
          titleId="work-sheet-title"
          title={item.title}
          meta={item.kicker}
          onClose={() => setOpenIndex(null)}
          onPrev={() => move(-1)}
          onNext={() => move(1)}
        >
          <p>{item.body}</p>
          <p className="tool-line">{item.tools.join(' · ')}</p>
          {item.href && item.hrefLabel ? (
            <a className="text-link" href={item.href} target="_blank" rel="noreferrer">
              {item.hrefLabel}
            </a>
          ) : null}
        </Sheet>
      ) : null}
    </>
  )
}
