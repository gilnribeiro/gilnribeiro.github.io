import { useState } from 'react'
import { pipelines, type Pipeline, type PipelineId } from '../content'

function pipelineById(id: PipelineId): Pipeline {
  const pipeline = pipelines.find((item) => item.id === id)
  if (!pipeline) {
    throw new Error(`Unknown pipeline: ${id}`)
  }
  return pipeline
}

function StageList({
  pipeline,
  activeId,
  onSelect,
}: {
  pipeline: Pipeline
  activeId: string
  onSelect: (id: string) => void
}) {
  return (
    <ol className="stage-list">
      {pipeline.stages.map((stage, index) => {
        const active = stage.id === activeId
        return (
          <li key={stage.id}>
            <button
              type="button"
              className={active ? 'stage-button is-active' : 'stage-button'}
              aria-pressed={active}
              onClick={() => onSelect(stage.id)}
            >
              <span>{String(index + 1).padStart(2, '0')}</span>
              <strong>{stage.name}</strong>
              <em>{stage.summary}</em>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

export function Pipelines() {
  const observatory = pipelineById('observatory')
  const rates = pipelineById('rates')
  const [pipelineId, setPipelineId] = useState<PipelineId>('observatory')
  const pipeline = pipelineById(pipelineId)
  const [stageId, setStageId] = useState(observatory.stages[0]?.id ?? '')
  const stage = pipeline.stages.find((item) => item.id === stageId) ?? pipeline.stages[0]
  const stageIndex = pipeline.stages.findIndex((item) => item.id === stage?.id)

  function selectStage(nextPipeline: PipelineId, nextStage: string) {
    setPipelineId(nextPipeline)
    setStageId(nextStage)
    window.requestAnimationFrame(() => {
      const detail = document.querySelector('.stage-detail')
      const body = document.querySelector('#pipelines .panel-body')
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth'
      if (window.matchMedia('(min-width: 901px)').matches && body instanceof HTMLElement) {
        const active = body.querySelector('.stage-button.is-active')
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
        <StageList
          pipeline={observatory}
          activeId={pipelineId === 'observatory' ? stage.id : ''}
          onSelect={(id) => selectStage('observatory', id)}
        />
      </div>

      <div className="pipeline-block">
        <p className="label">{rates.name}</p>
        <StageList
          pipeline={rates}
          activeId={pipelineId === 'rates' ? stage.id : ''}
          onSelect={(id) => selectStage('rates', id)}
        />
      </div>

      <div className="stage-detail" aria-live="polite">
        <p className="label">
          {pipeline.name} · {String(stageIndex + 1).padStart(2, '0')} / {String(pipeline.stages.length).padStart(2, '0')}{' '}
          · {stage.name}
        </p>
        <p>{stage.detail}</p>
      </div>
    </>
  )
}
