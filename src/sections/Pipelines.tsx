import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { PipelineAccent } from '../components/PixelMark'
import { workHighlights, type HighlightFigure } from '../content'
import { DataFlowMap } from './DataFlowMap'
import { IndicatorsDiagram, StageFigure } from './StageFigure'

function highlightById(id: HighlightFigure) {
  const highlight = workHighlights.find((item) => item.id === id)
  if (!highlight) {
    throw new Error(`Unknown highlight: ${id}`)
  }
  return highlight
}

function panelBody(): HTMLElement | null {
  const body = document.querySelector('#pipelines .panel-body')
  return body instanceof HTMLElement ? body : null
}

function DiagramPopout({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const previous = document.activeElement
    closeRef.current?.focus()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.body.classList.add('diagram-popout-open')
    if (reduce) {
      document.body.classList.add('diagram-popout-reduce')
    }

    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Escape') {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      onCloseRef.current()
    }

    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.classList.remove('diagram-popout-open', 'diagram-popout-reduce')
      if (previous instanceof HTMLElement) {
        previous.focus()
      }
    }
  }, [])

  return createPortal(
    <div className="diagram-popout">
      <button className="diagram-popout-backdrop" type="button" aria-label="Close diagram" onClick={onClose} />
      <div className="diagram-popout-panel" role="dialog" aria-modal="true" aria-labelledby="diagram-popout-title">
        <div className="diagram-popout-bar">
          <h2 id="diagram-popout-title">Indicator generation</h2>
          <button ref={closeRef} type="button" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="diagram-popout-scroll">
          <IndicatorsDiagram wide />
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function Pipelines() {
  const [openId, setOpenId] = useState<HighlightFigure | null>(null)
  const [diagramOpen, setDiagramOpen] = useState(false)
  const savedScroll = useRef(0)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const highlight = openId ? highlightById(openId) : null
  const highlightIndex = highlight ? workHighlights.findIndex((item) => item.id === highlight.id) : -1

  function showHighlights() {
    const returnId = openId ? `highlight-${openId}` : null
    setDiagramOpen(false)
    setOpenId(null)
    window.requestAnimationFrame(() => {
      const body = panelBody()
      if (body && window.matchMedia('(min-width: 901px)').matches) {
        body.scrollTop = savedScroll.current
      }
      if (returnId) {
        document.getElementById(returnId)?.focus()
      }
    })
  }

  function openHighlight(id: HighlightFigure) {
    const body = panelBody()
    if (!openId && body) {
      savedScroll.current = body.scrollTop
    }
    setDiagramOpen(false)
    setOpenId(id)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.requestAnimationFrame(() => {
      if (body) {
        body.scrollTop = 0
      }
      if (!window.matchMedia('(min-width: 901px)').matches) {
        document.getElementById('pipelines')?.scrollIntoView({
          block: 'start',
          behavior: reduce ? 'auto' : 'smooth',
        })
      }
      headingRef.current?.focus()
    })
  }

  function moveHighlight(step: number) {
    if (highlightIndex < 0) {
      return
    }
    const next = workHighlights[(highlightIndex + step + workHighlights.length) % workHighlights.length]
    if (!next) {
      return
    }
    openHighlight(next.id)
  }

  function onListKeyDown(event: KeyboardEvent<HTMLOListElement>) {
    const focused = event.target
    const focusedId =
      focused instanceof HTMLElement && focused.id.startsWith('highlight-')
        ? focused.id.slice('highlight-'.length)
        : workHighlights[0]?.id
    const current = workHighlights.findIndex((item) => item.id === focusedId)
    if (current < 0) {
      return
    }
    let next = current
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        next = (current + 1) % workHighlights.length
        break
      case 'ArrowUp':
      case 'ArrowLeft':
        next = (current - 1 + workHighlights.length) % workHighlights.length
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = workHighlights.length - 1
        break
      case 'Enter':
      case ' ':
        return
      default:
        return
    }
    event.preventDefault()
    const item = workHighlights[next]
    if (!item) {
      return
    }
    window.requestAnimationFrame(() => {
      document.getElementById(`highlight-${item.id}`)?.focus()
    })
  }

  useEffect(() => {
    if (!openId || diagramOpen) {
      return
    }
    const opened = openId
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Escape') {
        return
      }
      event.preventDefault()
      setDiagramOpen(false)
      setOpenId(null)
      window.requestAnimationFrame(() => {
        const body = panelBody()
        if (body && window.matchMedia('(min-width: 901px)').matches) {
          body.scrollTop = savedScroll.current
        }
        document.getElementById(`highlight-${opened}`)?.focus()
      })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openId, diagramOpen])

  if (highlight) {
    return (
      <div className="stage-detail" aria-live="polite">
        <div className="stage-detail-bar">
          <button type="button" className="stage-back" onClick={showHighlights}>
            Back
          </button>
          <div className="stage-stepper">
            <button type="button" onClick={() => moveHighlight(-1)} aria-label="Previous highlight">
              Previous
            </button>
            <button type="button" onClick={() => moveHighlight(1)} aria-label="Next highlight">
              Next
            </button>
            <button type="button" className="stage-back" onClick={showHighlights}>
              Close
            </button>
          </div>
        </div>
        <h2 className="stage-heading" ref={headingRef} tabIndex={-1}>
          {highlight.name}
        </h2>
        {highlight.tools ? <p className="pipeline-tools">{highlight.tools.join(' · ')}</p> : null}
        {highlight.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <StageFigure
          key={highlight.id}
          figure={highlight.figure}
          onExpand={highlight.figure === 'indicators' ? () => setDiagramOpen(true) : undefined}
        />
        {highlight.sourceHref && highlight.sourceLabel ? (
          <p className="stage-source">
            Source:{' '}
            <a href={highlight.sourceHref} target="_blank" rel="noreferrer">
              {highlight.sourceLabel}
            </a>
          </p>
        ) : null}
        {diagramOpen ? <DiagramPopout onClose={() => setDiagramOpen(false)} /> : null}
      </div>
    )
  }

  return (
    <>
      <p className="panel-lead">
        Observatory work highlights, from indicator generation through warehouse updates.
      </p>
      <ol className="highlight-list" aria-label="Work highlights" onKeyDown={onListKeyDown}>
        {workHighlights.map((item, index) => (
          <li key={item.id}>
            <button
              type="button"
              id={`highlight-${item.id}`}
              className="highlight-card"
              onClick={() => openHighlight(item.id)}
            >
              <PipelineAccent />
              <span className="highlight-index">{String(index + 1).padStart(2, '0')}</span>
              <span className="highlight-copy">
                <strong>{item.name}</strong>
                <em>{item.summary}</em>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="stage-figure">
        <DataFlowMap />
      </div>
    </>
  )
}
