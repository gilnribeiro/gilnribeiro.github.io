import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { PipelineAccent } from '../components/PixelMark'
import { pipelines, type Pipeline, type PipelineId } from '../content'
import { StageFigure } from './StageFigure'

function pipelineById(id: PipelineId): Pipeline {
  const pipeline = pipelines.find((item) => item.id === id)
  if (!pipeline) {
    throw new Error(`Unknown pipeline: ${id}`)
  }
  return pipeline
}

function PipelineDiagram({
  pipeline,
  activeId,
  litId,
  onHighlight,
  onOpen,
}: {
  pipeline: Pipeline
  activeId: string
  litId: string
  onHighlight: (id: string) => void
  onOpen: (id: string) => void
}) {
  function onKeyDown(event: KeyboardEvent<HTMLOListElement>) {
    const focused = event.target
    const focusedId =
      focused instanceof HTMLElement && focused.id.startsWith(`stage-${pipeline.id}-`)
        ? focused.id.slice(`stage-${pipeline.id}-`.length)
        : activeId
    const current = pipeline.stages.findIndex((stage) => stage.id === focusedId)
    if (current < 0) {
      return
    }
    let next = current
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = (current + 1) % pipeline.stages.length
        break
      case 'ArrowLeft':
      case 'ArrowUp':
        next = (current - 1 + pipeline.stages.length) % pipeline.stages.length
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = pipeline.stages.length - 1
        break
      case 'Enter':
      case ' ':
        return
      default:
        return
    }
    event.preventDefault()
    const stage = pipeline.stages[next]
    if (!stage) {
      return
    }
    onHighlight(stage.id)
    window.requestAnimationFrame(() => {
      const button = document.getElementById(`stage-${pipeline.id}-${stage.id}`)
      button?.focus()
    })
  }

  return (
    <ol className="pipeline-diagram" aria-label={`${pipeline.name} stages`} onKeyDown={onKeyDown}>
      {pipeline.stages.map((stage, index) => {
        const active = stage.id === activeId
        const lit = stage.id === litId
        const showRefs = pipeline.id === 'observatory' && (stage.id === 'harmonize' || stage.id === 'indicators')
        return (
          <li key={stage.id} className={active ? 'pipeline-step is-active' : 'pipeline-step'}>
            <span className="pipeline-spine" aria-hidden="true">
              <span className={active ? 'pipeline-dot is-active' : 'pipeline-dot'}>
                {String(index + 1).padStart(2, '0')}
              </span>
              {index < pipeline.stages.length - 1 ? <span className="pipeline-link" /> : null}
              <PipelineAccent />
            </span>
            <div className="pipeline-node-wrap">
              {showRefs ? <p className="pipeline-side">Reference tables</p> : null}
              <button
                type="button"
                id={`stage-${pipeline.id}-${stage.id}`}
                className={['pipeline-node', active ? 'is-active' : '', lit ? 'is-lit' : ''].filter(Boolean).join(' ')}
                aria-pressed={active}
                onClick={() => onOpen(stage.id)}
              >
                <strong>{stage.name}</strong>
                <em>{stage.summary}</em>
              </button>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function RatesInputs() {
  return (
    <div className="rates-inputs" aria-hidden="true">
      <span>Commercial quotes</span>
      <span>Recent warehouse history</span>
    </div>
  )
}

function panelBody(): HTMLElement | null {
  const body = document.querySelector('#pipelines .panel-body')
  return body instanceof HTMLElement ? body : null
}

export function Pipelines() {
  const observatory = pipelineById('observatory')
  const rates = pipelineById('rates')
  const [open, setOpen] = useState<{ pipelineId: PipelineId; stageId: string } | null>(null)
  const [highlight, setHighlight] = useState<{ pipelineId: PipelineId; stageId: string } | null>(null)
  const [litId, setLitId] = useState('')
  const savedScroll = useRef(0)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const pipeline = open ? pipelineById(open.pipelineId) : null
  const stage = pipeline?.stages.find((item) => item.id === open?.stageId) ?? null
  const stageIndex = pipeline && stage ? pipeline.stages.findIndex((item) => item.id === stage.id) : -1

  function showDiagrams() {
    const returnId = open ? `stage-${open.pipelineId}-${open.stageId}` : null
    setOpen(null)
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

  function openStage(pipelineId: PipelineId, stageId: string) {
    const body = panelBody()
    if (!open && body) {
      savedScroll.current = body.scrollTop
    }
    setOpen({ pipelineId, stageId })
    setHighlight({ pipelineId, stageId })
    setLitId(stageId)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduce) {
      window.setTimeout(() => {
        setLitId((current) => (current === stageId ? '' : current))
      }, 420)
    } else {
      setLitId('')
    }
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

  function moveStage(step: number) {
    if (!pipeline || stageIndex < 0) {
      return
    }
    const next = pipeline.stages[(stageIndex + step + pipeline.stages.length) % pipeline.stages.length]
    if (!next) {
      return
    }
    openStage(pipeline.id, next.id)
  }

  useEffect(() => {
    if (!open) {
      return
    }
    const opened = open
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Escape') {
        return
      }
      event.preventDefault()
      const returnId = `stage-${opened.pipelineId}-${opened.stageId}`
      setOpen(null)
      window.requestAnimationFrame(() => {
        const body = panelBody()
        if (body && window.matchMedia('(min-width: 901px)').matches) {
          body.scrollTop = savedScroll.current
        }
        document.getElementById(returnId)?.focus()
      })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (pipeline && stage) {
    return (
      <div className="stage-detail" aria-live="polite">
        <div className="stage-detail-bar">
          <button type="button" className="stage-back" onClick={showDiagrams}>
            Back to pipelines
          </button>
          <div className="stage-stepper">
            <button type="button" onClick={() => moveStage(-1)} aria-label="Previous stage">
              Previous
            </button>
            <button type="button" onClick={() => moveStage(1)} aria-label="Next stage">
              Next
            </button>
          </div>
        </div>
        <h2 className="stage-heading" ref={headingRef} tabIndex={-1}>
          {pipeline.name} · {String(stageIndex + 1).padStart(2, '0')} / {String(pipeline.stages.length).padStart(2, '0')}{' '}
          · {stage.name}
        </h2>
        {stage.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        {stage.figure ? <StageFigure figure={stage.figure} /> : null}
        {stage.sourceHref && stage.sourceLabel ? (
          <p className="stage-source">
            Source:{' '}
            <a href={stage.sourceHref} target="_blank" rel="noreferrer">
              {stage.sourceLabel}
            </a>
          </p>
        ) : null}
      </div>
    )
  }

  return (
    <>
      <p className="panel-lead">{observatory.intro}</p>

      <div className="pipeline-block">
        <p className="label">{observatory.name}</p>
        {observatory.tools ? <p className="pipeline-tools">{observatory.tools.join(' · ')}</p> : null}
        <PipelineDiagram
          pipeline={observatory}
          activeId={highlight?.pipelineId === 'observatory' ? highlight.stageId : ''}
          litId={litId}
          onHighlight={(id) => setHighlight({ pipelineId: 'observatory', stageId: id })}
          onOpen={(id) => openStage('observatory', id)}
        />
      </div>

      <div className="pipeline-block">
        <p className="label">{rates.name}</p>
        {rates.tools ? <p className="pipeline-tools">{rates.tools.join(' · ')}</p> : null}
        <RatesInputs />
        <PipelineDiagram
          pipeline={rates}
          activeId={highlight?.pipelineId === 'rates' ? highlight.stageId : ''}
          litId={litId}
          onHighlight={(id) => setHighlight({ pipelineId: 'rates', stageId: id })}
          onOpen={(id) => openStage('rates', id)}
        />
      </div>
    </>
  )
}
