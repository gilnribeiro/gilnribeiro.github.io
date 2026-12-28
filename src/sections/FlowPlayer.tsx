import { useEffect, useId, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { HighlightFigure } from '../content'
import './FlowPlayer.css'

export type FlowStep = {
  title: string
  description: string
  content: ReactNode
  tone?: 'normal' | 'warning' | 'success'
}

export type FlowScenario = {
  id: string
  name: string
  steps: FlowStep[]
}

type Status = 'idle' | 'running' | 'paused' | 'done'

const REDUCED = '(prefers-reduced-motion: reduce)'
const STEP_MS = 2400

function subscribeReduced(callback: () => void) {
  const query = window.matchMedia(REDUCED)
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}

function reducedSnapshot() {
  return window.matchMedia(REDUCED).matches
}

export function FlowPlayer({
  kind,
  title,
  scenarios,
  wide = false,
}: {
  kind: HighlightFigure
  title: string
  scenarios: FlowScenario[]
  wide?: boolean
}) {
  const [selected, setSelected] = useState(scenarios[0]!.id)
  const selectId = useId()
  const scenario = scenarios.find((item) => item.id === selected) ?? scenarios[0]!
  const reduced = useSyncExternalStore(subscribeReduced, reducedSnapshot, () => false)
  const [index, setIndex] = useState(0)
  const [status, setStatus] = useState<Status>('idle')
  const last = scenario.steps.length - 1
  const step = scenario.steps[index]!

  useEffect(() => {
    if (status !== 'running' || reduced) {
      return
    }
    const timer = window.setTimeout(() => {
      const next = Math.min(last, index + 1)
      setIndex(next)
      if (next === last) {
        setStatus('done')
      }
    }, STEP_MS)
    return () => window.clearTimeout(timer)
  }, [status, reduced, index, last])

  useEffect(() => {
    return subscribeReduced(() => {
      if (reducedSnapshot()) {
        setStatus((current) => current === 'running' ? 'paused' : current)
      }
    })
  }, [])

  function go(next: number) {
    const bounded = Math.max(0, Math.min(last, next))
    setIndex(bounded)
    setStatus(bounded === last ? 'done' : 'paused')
  }

  function primary() {
    switch (status) {
      case 'idle':
      case 'done':
        setIndex(0)
        setStatus('running')
        return
      case 'running':
        setStatus('paused')
        return
      case 'paused':
        setStatus('running')
        return
      default: {
        const exhaustive: never = status
        return exhaustive
      }
    }
  }

  let primaryLabel: string
  switch (status) {
    case 'idle':
      primaryLabel = 'Play'
      break
    case 'running':
      primaryLabel = 'Pause'
      break
    case 'paused':
      primaryLabel = 'Resume'
      break
    case 'done':
      primaryLabel = 'Replay'
      break
    default: {
      const exhaustive: never = status
      return exhaustive
    }
  }

  const running = status === 'running' && !reduced

  return (
    <div
      className={`flow-player${wide ? ' is-wide' : ''}`}
      data-flow={kind}
      data-scenario={scenario.id}
      data-step={index}
      data-status={status}
      data-running={running ? 'true' : 'false'}
      data-tone={step.tone ?? 'normal'}
    >
      <div className="flow-player-head">
        <p className="flow-player-title">{title}</p>
        <span className="flow-player-badge">Synthetic sample data</span>
      </div>
      <div className="flow-player-controls">
        {scenarios.length > 1 ? (
          <div className="flow-player-select">
            <label htmlFor={selectId}>Scenario</label>
            <select
              id={selectId}
              value={scenario.id}
              onChange={(event) => {
                setSelected(event.target.value)
                setIndex(0)
                setStatus('idle')
              }}
            >
              {scenarios.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="flow-player-buttons">
          {!reduced ? (
            <button type="button" className="flow-player-primary" onClick={primary}>
              {primaryLabel}
            </button>
          ) : null}
          <button
            type="button"
            aria-disabled={index === 0}
            onClick={() => {
              if (index > 0) {
                go(index - 1)
              }
            }}
          >
            Previous step
          </button>
          <button
            type="button"
            className={reduced ? 'flow-player-primary' : undefined}
            aria-disabled={index === last}
            onClick={() => {
              if (index < last) {
                go(index + 1)
              }
            }}
          >
            Next step
          </button>
          <button
            type="button"
            onClick={() => {
              setIndex(0)
              setStatus('idle')
            }}
          >
            Reset
          </button>
        </div>
      </div>
      <ol className="flow-player-steps" aria-label={`${title} steps`}>
        {scenario.steps.map((item, position) => (
          <li key={item.title}>
            <button
              type="button"
              aria-current={position === index ? 'step' : undefined}
              aria-label={`Step ${position + 1}: ${item.title}`}
              title={item.title}
              className={position < index ? 'is-complete' : undefined}
              onClick={() => go(position)}
            >
              <span>{position + 1}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="flow-player-summary" role="status" aria-live="polite">
        <p className="flow-player-step-title">
          {index + 1}/{scenario.steps.length} · {step.title}
        </p>
        <p>{step.description}</p>
      </div>
      <div className="flow-player-stage" key={`${scenario.id}-${index}`}>
        {step.content}
      </div>
    </div>
  )
}

