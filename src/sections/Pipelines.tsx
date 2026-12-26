import { useState, type KeyboardEvent } from 'react'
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
  onSelect,
}: {
  pipeline: Pipeline
  activeId: string
  litId: string
  onSelect: (id: string) => void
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
      default:
        return
    }
    event.preventDefault()
    const stage = pipeline.stages[next]
    if (!stage) {
      return
    }
    onSelect(stage.id)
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
            </span>
            <div className="pipeline-node-wrap">
              {showRefs ? <p className="pipeline-side">Reference tables</p> : null}
              <button
                type="button"
                id={`stage-${pipeline.id}-${stage.id}`}
                className={['pipeline-node', active ? 'is-active' : '', lit ? 'is-lit' : ''].filter(Boolean).join(' ')}
                aria-pressed={active}
                onClick={() => onSelect(stage.id)}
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

export function Pipelines() {
  const observatory = pipelineById('observatory')
  const rates = pipelineById('rates')
  const [pipelineId, setPipelineId] = useState<PipelineId>('observatory')
  const pipeline = pipelineById(pipelineId)
  const [stageId, setStageId] = useState(observatory.stages[0]?.id ?? '')
  const [litId, setLitId] = useState('')
  const stage = pipeline.stages.find((item) => item.id === stageId) ?? pipeline.stages[0]
  const stageIndex = pipeline.stages.findIndex((item) => item.id === stage?.id)

  function selectStage(nextPipeline: PipelineId, nextStage: string) {
    setPipelineId(nextPipeline)
    setStageId(nextStage)
    setLitId(nextStage)
    window.setTimeout(() => {
      setLitId((current) => (current === nextStage ? '' : current))
    }, 420)
    window.requestAnimationFrame(() => {
      const detail = document.querySelector('.stage-detail')
      const body = document.querySelector('#pipelines .panel-body')
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth'
      if (window.matchMedia('(min-width: 901px)').matches && body instanceof HTMLElement) {
        const active = body.querySelector('.pipeline-node.is-active')
        if (active instanceof HTMLElement) {
          const top = active.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop
          body.scrollTo({ top: Math.max(0, top - 12), behavior })
        }
        return
      }
      detail?.scrollIntoView({ block: 'nearest', behavior })
    })
  }

  if (!stage) {
    return null
  }

  return (
    <>
      <p className="panel-lead">{pipeline.intro}</p>

      <div className="pipeline-block">
        <p className="label">{observatory.name}</p>
        {observatory.tools ? <p className="pipeline-tools">{observatory.tools.join(' · ')}</p> : null}
        <PipelineDiagram
          pipeline={observatory}
          activeId={pipelineId === 'observatory' ? stage.id : ''}
          litId={pipelineId === 'observatory' ? litId : ''}
          onSelect={(id) => selectStage('observatory', id)}
        />
      </div>

      <div className="pipeline-block">
        <p className="label">{rates.name}</p>
        {rates.tools ? <p className="pipeline-tools">{rates.tools.join(' · ')}</p> : null}
        <RatesInputs />
        <PipelineDiagram
          pipeline={rates}
          activeId={pipelineId === 'rates' ? stage.id : ''}
          litId={pipelineId === 'rates' ? litId : ''}
          onSelect={(id) => selectStage('rates', id)}
        />
      </div>

      <div className="stage-detail" aria-live="polite">
        <p className="label">
          {pipeline.name} · {String(stageIndex + 1).padStart(2, '0')} / {String(pipeline.stages.length).padStart(2, '0')}{' '}
          · {stage.name}
        </p>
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
    </>
  )
}
