import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { processSample, recordsAt, stages, type SampleKind } from './sampleCustoms'
import './DataFlowMap.css'

type Status = 'idle' | 'running' | 'paused' | 'done'
type Point = { x: number; y: number }

const TRAVEL_MS = 1100
const HOLD_MS = 900
const SEGMENT_MS = TRAVEL_MS + HOLD_MS
const REDUCED = '(prefers-reduced-motion: reduce)'

function subscribeReduced(callback: () => void) {
  const query = window.matchMedia(REDUCED)
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}

function reducedSnapshot() {
  return window.matchMedia(REDUCED).matches
}

function money(value: number) {
  return `${value < 0 ? '-' : ''}$${Math.abs(value).toLocaleString('en-US')}`
}

function reachedAt(elapsed: number, last: number) {
  const segment = Math.floor(elapsed / SEGMENT_MS)
  if (segment >= last) {
    return last
  }
  return Math.min(last, segment + (elapsed % SEGMENT_MS >= TRAVEL_MS ? 1 : 0))
}

function positionAt(points: Point[], elapsed: number, last: number): Point | null {
  if (points.length < 4) {
    return null
  }
  const segment = Math.floor(elapsed / SEGMENT_MS)
  if (segment >= last) {
    return points[last] ?? null
  }
  const from = points[segment]
  const to = points[segment + 1]
  if (!from || !to) {
    return null
  }
  const t = Math.min(1, (elapsed % SEGMENT_MS) / TRAVEL_MS)
  const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
  return { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased }
}

export function DataFlowMap({ wide = false }: { wide?: boolean }) {
  const reduced = useSyncExternalStore(subscribeReduced, reducedSnapshot, () => false)
  const [kind, setKind] = useState<SampleKind>('mixed')
  const [status, setStatus] = useState<Status>('idle')
  const [elapsed, setElapsed] = useState(0)
  const [inspected, setInspected] = useState<number | null>(null)
  const [points, setPoints] = useState<Point[]>([])
  const [branch, setBranch] = useState<Point | null>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([])
  const branchRef = useRef<HTMLDivElement>(null)
  const elapsedRef = useRef(0)
  const selectId = useId()
  const data = useMemo(() => processSample(kind), [kind])
  const last = data.halted ? 2 : 3
  const reached = reachedAt(elapsed, last)
  const endTime = last * SEGMENT_MS
  const viewed = inspected ?? reached
  const stage = stages[viewed]!

  useLayoutEffect(() => {
    const map = mapRef.current
    if (!map) {
      return
    }
    function measure() {
      if (!map) {
        return
      }
      const base = map.getBoundingClientRect()
      const first = nodeRefs.current[0]?.getBoundingClientRect()
      const second = nodeRefs.current[1]?.getBoundingClientRect()
      const vertical = Boolean(first && second && second.top > first.bottom)
      const centers = nodeRefs.current.map((node) => {
        const rect = node?.getBoundingClientRect()
        if (!rect) {
          return { x: 0, y: 0 }
        }
        return vertical
          ? { x: rect.right - base.left, y: rect.top - base.top + rect.height / 2 }
          : { x: rect.left - base.left + rect.width / 2, y: rect.top - base.top }
      })
      setPoints(centers)
      const quarantine = branchRef.current?.getBoundingClientRect()
      setBranch(quarantine ? {
        x: quarantine.left - base.left + quarantine.width / 2,
        y: quarantine.top - base.top + quarantine.height / 2,
      } : null)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(map)
    for (const node of nodeRefs.current) {
      if (node) {
        observer.observe(node)
      }
    }
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (status !== 'running') {
      return
    }
    if (reduced) {
      return
    }
    let frame = 0
    let previous = performance.now()
    function tick(now: number) {
      const delta = Math.min(100, Math.max(0, now - previous))
      previous = now
      const next = Math.min(endTime, elapsedRef.current + delta)
      elapsedRef.current = next
      setElapsed(next)
      if (next >= endTime) {
        setStatus('done')
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [status, reduced, endTime, last])

  useEffect(() => {
    return subscribeReduced(() => {
      if (reducedSnapshot()) {
        setStatus((current) => current === 'running' ? 'paused' : current)
      }
    })
  }, [])

  function setTime(value: number) {
    elapsedRef.current = value
    setElapsed(value)
  }

  function reset() {
    setTime(0)
    setStatus('idle')
    setInspected(null)
  }

  function step() {
    const next = Math.min(last, reached + 1)
    setTime(next * SEGMENT_MS)
    setInspected(null)
    setStatus(next === last ? 'done' : 'paused')
  }

  function primary() {
    setInspected(null)
    switch (status) {
      case 'idle':
      case 'done':
        if (reduced) {
          setTime(SEGMENT_MS)
          setStatus('paused')
        } else {
          setTime(0)
          setStatus('running')
        }
        return
      case 'running':
        setStatus('paused')
        return
      case 'paused':
        if (reduced) {
          step()
        } else {
          setStatus('running')
        }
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
      primaryLabel = 'Send sample packet'
      break
    case 'running':
      primaryLabel = 'Pause'
      break
    case 'paused':
      primaryLabel = reduced ? 'Next step' : 'Resume'
      break
    case 'done':
      primaryLabel = 'Send again'
      break
    default: {
      const exhaustive: never = status
      return exhaustive
    }
  }

  function summary(index: number): string {
    const current = stages[index]!.id
    switch (current) {
      case 'source':
        return `${data.source.length} synthetic records are ready to send.`
      case 'cleaning':
        return `Standardized country names and product codes. Removed ${data.source.length - data.cleaned.length} duplicate${data.source.length - data.cleaned.length === 1 ? '' : 's'}.`
      case 'quality':
        return data.halted
          ? 'Critical error: C-02 has no country. Processing stopped and no indicators were published.'
          : `${data.accepted.length} records passed. ${data.quarantined.length} record with a negative value was quarantined.`
      case 'publication':
        return `Published synthetic indicators from ${data.accepted.length} accepted records.`
      default: {
        const exhaustive: never = current
        return exhaustive
      }
    }
  }

  const moving = status !== 'idle' && !reduced
  const packet = moving ? positionAt(points, elapsed, last) : null
  const records = recordsAt(data, stage.id)
  const quality = points[2]
  const branchPath = quality && branch
    ? `M ${quality.x} ${quality.y} L ${quality.x} ${(quality.y + branch.y) / 2} L ${branch.x} ${(quality.y + branch.y) / 2} L ${branch.x} ${branch.y}`
    : ''

  return (
    <div className={wide ? 'data-flow is-wide' : 'data-flow'} data-status={status} data-stage={stages[reached]!.id}>
      <div className="data-flow-head">
        <span className="label">Customs data flow</span>
        <span className="data-flow-badge">Synthetic sample data</span>
      </div>
      <div className="data-flow-controls">
        <label htmlFor={selectId}>Sample</label>
        <select
          id={selectId}
          value={kind}
          onChange={(event) => {
            const value = event.target.value
            if (value === 'mixed' || value === 'critical') {
              setKind(value)
              reset()
            }
          }}
        >
          <option value="mixed">Mixed records</option>
          <option value="critical">Critical error</option>
        </select>
        <button type="button" className="data-flow-primary" onClick={primary}>
          {primaryLabel}
        </button>
        {status !== 'idle' && status !== 'done' && !(reduced && status === 'paused') ? (
          <button
            type="button"
            onClick={(event) => {
              if (reached + 1 >= last) {
                event.currentTarget.parentElement?.querySelector<HTMLButtonElement>('.data-flow-primary')?.focus()
              }
              step()
            }}
          >
            Next step
          </button>
        ) : null}
        {status !== 'idle' ? (
          <button
            type="button"
            onClick={(event) => {
              reset()
              event.currentTarget.parentElement?.querySelector<HTMLButtonElement>('.data-flow-primary')?.focus()
            }}
          >
            Reset
          </button>
        ) : null}
      </div>

      <div className="data-flow-map" ref={mapRef}>
        <svg className="data-flow-lines" aria-hidden="true">
          {points.slice(0, -1).map((point, index) => {
            const next = points[index + 1]!
            return (
              <line
                key={index}
                x1={point.x}
                y1={point.y}
                x2={next.x}
                y2={next.y}
                className={reached > index ? 'is-complete' : undefined}
              />
            )
          })}
          {branchPath ? <path d={branchPath} className={reached >= 2 ? 'data-flow-branch-line is-quarantined' : 'data-flow-branch-line'} /> : null}
        </svg>
        <ol className="data-flow-nodes" aria-label="Pipeline stages">
          {stages.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                ref={(node) => {
                  nodeRefs.current[index] = node
                }}
                className={[
                  'data-flow-node',
                  index <= reached && status !== 'idle' ? 'is-reached' : '',
                  viewed === index ? 'is-viewed' : '',
                  data.halted && reached >= 2 && index === 2 ? 'is-error' : '',
                ].filter(Boolean).join(' ')}
                disabled={index > reached}
                aria-pressed={viewed === index}
                onClick={() => {
                  if (status === 'running') {
                    setStatus('paused')
                  }
                  setInspected(index)
                }}
              >
                <span className="data-flow-number">0{index + 1}</span>
                <span>{item.name}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="data-flow-branch-row">
          <div ref={branchRef} className={reached >= 2 ? 'data-flow-quarantine is-active' : 'data-flow-quarantine'}>
            Quarantine{reached >= 2 ? ` · ${data.quarantined.length}` : ''}
          </div>
        </div>
        {packet ? (
          <span
            className={data.halted && reached >= 2 ? 'data-flow-packet is-error' : 'data-flow-packet'}
            aria-hidden="true"
            style={{ transform: `translate(${packet.x}px, ${packet.y}px)` }}
          />
        ) : null}
      </div>

      <div className="data-flow-preview">
        <p className="label">{stage.name}</p>
        <p className="data-flow-summary" role="status" aria-live="polite">
          {viewed <= reached ? summary(viewed) : stage.description}
        </p>
        {stage.id === 'publication' ? (
          <>
            <dl className="data-flow-indicators">
              <div><dt>Total trade</dt><dd>{money(data.total)}</dd></div>
              <div><dt>Shipments</dt><dd>{data.accepted.length}</dd></div>
              <div><dt>Average shipment</dt><dd>{money(data.average)}</dd></div>
            </dl>
            <div className="data-flow-bars">
              {data.byCountry.map((item) => (
                <div key={item.country}>
                  <span>{item.country}</span>
                  <span className="data-flow-bar" aria-hidden="true">
                    <span style={{ width: `${(item.value / data.total) * 100}%` }} />
                  </span>
                  <span>{money(item.value)}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <table className="data-flow-table">
              <caption className="data-flow-caption">Synthetic customs records</caption>
              <thead>
                <tr><th scope="col">Record</th><th scope="col">Country</th><th scope="col">Product</th><th scope="col">Value</th></tr>
              </thead>
              <tbody>
                {records.map((record, index) => (
                  <tr key={`${record.id}-${index}`}>
                    <td>{record.id}</td>
                    <td>{record.country ? (viewed === 0 ? JSON.stringify(record.country) : record.country) : 'Missing'}</td>
                    <td>{record.product}</td>
                    <td>{money(record.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {stage.id === 'quality' && data.quarantined.length > 0 ? (
              <p className="data-flow-rejected">
                Quarantined: {data.quarantined.map((record) => `${record.id} (${record.country ? money(record.value) : 'missing country'})`).join(', ')}
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
