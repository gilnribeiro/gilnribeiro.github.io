import { useId, useState } from 'react'
import { FlowPlayer, type FlowScenario, type FlowStep } from './FlowPlayer'

type Version = {
  key: string
  id: string
  value: string
  from: string
  until: string
  latest: boolean
}

type Change = {
  key: string
  date: string
  id: string
  text: string
}

type State = {
  versions: Version[]
  changes: Change[]
}

type Incoming = {
  date: string
  rows: { id: string; value: string }[]
}

type HistoricalKind =
  | 'first'
  | 'change'
  | 'add'
  | 'remove'
  | 'unchanged'
  | 'repeat'
  | 'late'
  | 'late-skipped'

const JAN = '2025-01-01'
const MAR = '2025-03-01'
const JUN = '2025-06-01'
const SEP = '2025-09-01'
const DEC = '2025-12-01'

const original = [
  { id: 'P-01', value: 'Dried beans' },
  { id: 'P-02', value: 'Green coffee' },
  { id: 'P-03', value: 'Raw cotton' },
]

function version(id: string, value: string, from: string, until = from, latest = true): Version {
  return { key: `${id}-${from}`, id, value, from, until, latest }
}

function change(date: string, id: string, text: string): Change {
  return { key: `${id}-${date}`, date, id, text }
}

function previousDay(date: string): string {
  const day = new Date(`${date}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() - 1)
  return day.toISOString().slice(0, 10)
}

function shortDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}

function baseline(until: string): State {
  return {
    versions: original.map((row) => version(row.id, row.value, JAN, until)),
    changes: [],
  }
}

function extend(state: State, date: string): Version[] {
  return state.versions.map((item) => item.latest ? { ...item, until: date } : item)
}

function sortVersions(versions: Version[]): Version[] {
  return [...versions].sort((a, b) => a.id.localeCompare(b.id) || a.from.localeCompare(b.from))
}

const startOfYear = Date.UTC(2025, 0, 1)
const endOfYear = Date.UTC(2026, 0, 1)

function offset(date: string): number {
  return ((Date.parse(`${date}T00:00:00Z`) - startOfYear) / (endOfYear - startOfYear)) * 100
}

function Timeline({ state, marker }: { state: State; marker?: string }) {
  const ids = [...new Set(state.versions.map((item) => item.id))].sort()
  return (
    <div className="history-timeline">
      <div className="history-axis" aria-hidden="true">
        <span />
        <div>
          {[JAN, '2025-04-01', '2025-07-01', '2025-10-01'].map((date) => (
            <span key={date} style={{ left: `${offset(date)}%` }}>{shortDate(date).split(' ')[1]}</span>
          ))}
        </div>
      </div>
      {ids.length === 0 ? <p className="flow-empty">No history recorded yet.</p> : null}
      {ids.map((id) => (
        <div className="history-lane" key={id}>
          <span className="history-lane-id">{id}</span>
          <div className="history-track" aria-hidden="true">
            {state.versions.filter((item) => item.id === id).map((item) => {
              const left = offset(item.from)
              const right = Math.min(100, offset(item.until) + (86400000 / (endOfYear - startOfYear)) * 100)
              return (
                <span
                  key={item.key}
                  className={`history-bar ${item.latest ? 'is-latest' : 'is-archived'}`}
                  style={{ left: `${left}%`, width: `${Math.max(0.8, right - left)}%` }}
                  title={`${item.value}: ${shortDate(item.from)} – ${shortDate(item.until)}`}
                />
              )
            })}
            {marker ? <span className="history-marker" style={{ left: `${offset(marker)}%` }} /> : null}
          </div>
        </div>
      ))}
      {ids.length > 0 ? (
        <div className="history-legend">
          <span><i className="is-latest" />Latest version</span>
          <span><i className="is-archived" />Archived version</span>
          {marker ? <span><i className="is-marker" />Selected date</span> : null}
        </div>
      ) : null}
    </div>
  )
}

function Lookup({ state, dates }: { state: State; dates: string[] }) {
  const id = useId()
  const [date, setDate] = useState(dates[0]!)
  const valid = sortVersions(state.versions.filter((item) => item.from <= date && date <= item.until))
  return (
    <div className="history-lookup">
      <div className="flow-player-select">
        <label htmlFor={id}>View data as of</label>
        <select id={id} value={date} onChange={(event) => setDate(event.target.value)}>
          {dates.map((item) => <option key={item} value={item}>{shortDate(item)} 2025</option>)}
        </select>
      </div>
      <Timeline state={state} marker={date} />
      <ul className="history-result" aria-live="polite">
        {valid.length > 0 ? valid.map((item) => (
          <li key={item.key}><strong>{item.id}</strong> {item.value}</li>
        )) : <li>No entries were valid on this date.</li>}
      </ul>
    </div>
  )
}

function HistoryView({
  state,
  incoming,
  previous,
  lookup,
}: {
  state: State
  incoming?: Incoming
  previous?: State
  lookup?: string[]
}) {
  return (
    <div className="history-view">
      {incoming ? (
        <div className="history-incoming">
          <p className="flow-caption">Incoming snapshot · {shortDate(incoming.date)} 2025</p>
          <ul>
            {incoming.rows.map((row) => (
              <li key={row.id}><strong>{row.id}</strong> {row.value}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {lookup ? <Lookup state={state} dates={lookup} /> : (
        <>
          <p className="flow-caption">Validity timeline · 2025</p>
          <Timeline state={state} marker={incoming?.date} />
        </>
      )}
      <div className="flow-table-wrap">
        <table className="flow-table history-table">
          <caption>Stored versions</caption>
          <thead>
            <tr><th scope="col">Entry</th><th scope="col">Valid from – until</th><th scope="col">Status</th></tr>
          </thead>
          <tbody>
            {state.versions.length === 0 ? (
              <tr><td colSpan={3}>No versions</td></tr>
            ) : sortVersions(state.versions).map((item) => {
              const before = previous?.versions.find((old) => old.key === item.key)
              const changed = previous && (!before || before.until !== item.until || before.latest !== item.latest || before.value !== item.value)
              return (
                <tr key={item.key} className={changed ? 'is-changed' : undefined}>
                  <td><strong>{item.id}</strong><span className="flow-sub">{item.value}</span></td>
                  <td>{shortDate(item.from)} – {shortDate(item.until)}</td>
                  <td>{item.latest ? 'Latest' : 'Archived'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="history-audit">
        <p className="flow-caption">Change log</p>
        {state.changes.length === 0 ? <p className="flow-empty">No changes recorded.</p> : (
          <ul>
            {[...state.changes].sort((a, b) => a.date.localeCompare(b.date)).map((item) => {
              const before = previous?.changes.find((old) => old.key === item.key)
              const changed = previous && (!before || before.text !== item.text)
              return (
                <li key={item.key} className={changed ? 'is-changed' : undefined}>
                  <time dateTime={item.date}>{shortDate(item.date)}</time>
                  <span><strong>{item.id}</strong> {item.text}</span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

function frame(
  title: string,
  description: string,
  state: State,
  options: { incoming?: Incoming; previous?: State; lookup?: string[]; tone?: FlowStep['tone'] } = {},
): FlowStep {
  return {
    title,
    description,
    tone: options.tone,
    content: (
      <HistoryView
        state={state}
        incoming={options.incoming}
        previous={options.previous}
        lookup={options.lookup}
      />
    ),
  }
}

function scenario(kind: HistoricalKind): FlowScenario {
  const base = baseline(MAR)
  switch (kind) {
    case 'first': {
      const empty: State = { versions: [], changes: [] }
      const incoming = { date: JAN, rows: original }
      const result: State = { versions: original.map((row) => version(row.id, row.value, JAN)), changes: [] }
      return {
        id: kind,
        name: 'First load',
        steps: [
          frame('Empty history', 'The historical reference table has no entries yet.', empty),
          frame('Receive first snapshot', 'The first snapshot arrives, dated 1 January 2025, with three product classifications.', empty, { incoming }),
          frame('Create initial versions', 'Each entry gets an initial version starting on the snapshot date. Its validity covers only the date confirmed by this snapshot.', result, { previous: empty }),
          frame('Look up a date', 'Choose a date to see the classifications that applied then. Dates after the latest processed snapshot are not covered.', result, { lookup: [JAN, '2025-01-02'], tone: 'success' }),
        ],
      }
    }
    case 'change': {
      const incoming = { date: JUN, rows: [{ id: 'P-01', value: 'Dried legumes' }, original[1]!, original[2]!] }
      const closed: State = {
        versions: base.versions.map((item) => item.id === 'P-01' ? { ...item, until: previousDay(JUN), latest: false } : item),
        changes: [],
      }
      const result: State = {
        versions: [
          ...extend(closed, JUN),
          version('P-01', 'Dried legumes', JUN),
        ],
        changes: [change(JUN, 'P-01', 'Dried beans → Dried legumes')],
      }
      return {
        id: kind,
        name: 'Changed value',
        steps: [
          frame('Existing history', 'Three product classifications have been confirmed through 1 March 2025.', base),
          frame('Detect a change', 'The June snapshot changes P-01 from “Dried beans” to “Dried legumes”.', base, { incoming, tone: 'warning' }),
          frame('Close previous version', 'The old P-01 version is archived. It remains valid through 31 May, the day before the change.', closed, { previous: base }),
          frame('Add new version', 'A new P-01 version starts on 1 June. The change log records the old and new values, and unchanged entries are confirmed through June.', result, { previous: closed }),
          frame('Look up a date', 'Analyses use the classification that was valid on the date of each transaction.', result, { lookup: ['2025-05-31', JUN], tone: 'success' }),
        ],
      }
    }
    case 'add': {
      const added = { id: 'P-04', value: 'Cocoa beans' }
      const incoming = { date: JUN, rows: [...original, added] }
      const result: State = {
        versions: [...extend(base, JUN), version(added.id, added.value, JUN)],
        changes: [change(JUN, added.id, 'Added “Cocoa beans”')],
      }
      return {
        id: kind,
        name: 'Added entry',
        steps: [
          frame('Existing history', 'Three product classifications have been confirmed through 1 March 2025.', base),
          frame('Detect a new entry', 'The June snapshot contains P-04, which has never appeared in this history.', base, { incoming }),
          frame('Create new entry', 'P-04 starts on 1 June. Existing entries keep their versions and are confirmed through the new date.', result, { previous: base }),
          frame('Look up a date', 'P-04 is absent from earlier dates and appears from 1 June onward.', result, { lookup: ['2025-05-31', JUN], tone: 'success' }),
        ],
      }
    }
    case 'remove': {
      const removedIncoming = { date: JUN, rows: original.slice(0, 2) }
      const removed: State = {
        versions: base.versions.map((item) => item.id === 'P-03'
          ? { ...item, until: previousDay(JUN), latest: false }
          : { ...item, until: JUN }),
        changes: [change(JUN, 'P-03', 'Removed')],
      }
      const returnedIncoming = { date: SEP, rows: original }
      const returned: State = {
        versions: [...extend(removed, SEP), version('P-03', 'Raw cotton', SEP)],
        changes: [...removed.changes, change(SEP, 'P-03', 'Returned as “Raw cotton”')],
      }
      return {
        id: kind,
        name: 'Removed and returned entry',
        steps: [
          frame('Existing history', 'Three product classifications have been confirmed through 1 March 2025.', base),
          frame('Detect a missing entry', 'The June snapshot no longer contains P-03.', base, { incoming: removedIncoming, tone: 'warning' }),
          frame('Archive removed entry', 'P-03 ends on 31 May and stays in the history. It is not valid from 1 June.', removed, { previous: base }),
          frame('Receive returning entry', 'In September, P-03 appears again.', removed, { incoming: returnedIncoming }),
          frame('Create returning version', 'P-03 gets a new version starting on 1 September. The gap between June and September remains visible.', returned, { previous: removed }),
          frame('Look up a date', 'Choose dates before, during, and after the gap to see whether P-03 was valid.', returned, { lookup: ['2025-07-01', '2025-05-31', SEP], tone: 'success' }),
        ],
      }
    }
    case 'unchanged': {
      const incoming = { date: JUN, rows: original }
      const result: State = { versions: extend(base, JUN), changes: [] }
      return {
        id: kind,
        name: 'Newer snapshot, no changes',
        steps: [
          frame('Existing history', 'Three product classifications have been confirmed through 1 March 2025.', base),
          frame('Compare newer snapshot', 'The June snapshot contains exactly the same classifications.', base, { incoming }),
          frame('Extend validity', 'The existing versions are extended through 1 June. No new versions or change-log entries are created.', result, { previous: base }),
          frame('Look up a date', 'The same classifications now cover dates through 1 June.', result, { lookup: [JUN, MAR], tone: 'success' }),
        ],
      }
    }
    case 'repeat': {
      const incoming = { date: MAR, rows: original }
      return {
        id: kind,
        name: 'Repeated identical snapshot',
        steps: [
          frame('Existing history', 'The snapshot from 1 March 2025 has already been processed.', base),
          frame('Receive the same snapshot', 'The 1 March snapshot is processed again with identical data.', base, { incoming }),
          frame('Skip writing', 'The date and data match what is already stored, so the pipeline makes no changes.', base, { previous: base }),
          frame('Look up a date', 'The history remains exactly as it was before the repeated run.', base, { lookup: [MAR, JAN], tone: 'success' }),
        ],
      }
    }
    case 'late':
    case 'late-skipped': {
      const existing: State = {
        versions: [
          version('P-01', 'Dried beans', JAN, previousDay(DEC), false),
          version('P-01', 'Preserved legumes', DEC),
          version('P-02', 'Green coffee', JAN, DEC),
        ],
        changes: [change(DEC, 'P-01', 'Dried beans → Preserved legumes')],
      }
      const incoming = {
        date: JUN,
        rows: [{ id: 'P-01', value: 'Dried legumes' }, { id: 'P-02', value: 'Green coffee' }],
      }
      if (kind === 'late-skipped') {
        return {
          id: kind,
          name: 'Out-of-order snapshot, backfill disabled',
          steps: [
            frame('Existing history', 'January and December snapshots have already been processed.', existing),
            frame('Receive older snapshot', 'A snapshot dated 1 June arrives after the December snapshot.', existing, { incoming, tone: 'warning' }),
            frame('Skip older snapshot', 'With backfilling disabled, the pipeline warns and skips the older snapshot. Existing history and the change log stay unchanged.', existing, { previous: existing, tone: 'warning' }),
            frame('Look up a date', 'The previously stored history is still available for date-based lookups.', existing, { lookup: [JUN, DEC] }),
          ],
        }
      }
      const split: State = {
        versions: [
          version('P-01', 'Dried beans', JAN, previousDay(JUN), false),
          version('P-01', 'Dried legumes', JUN, previousDay(DEC), false),
          version('P-01', 'Preserved legumes', DEC),
          version('P-02', 'Green coffee', JAN, DEC),
        ],
        changes: existing.changes,
      }
      const result: State = {
        versions: split.versions,
        changes: [
          change(JUN, 'P-01', 'Dried beans → Dried legumes'),
          change(DEC, 'P-01', 'Dried legumes → Preserved legumes'),
        ],
      }
      return {
        id: kind,
        name: 'Out-of-order snapshot',
        steps: [
          frame('Existing history', 'January and December snapshots have already been processed. P-01 changed in December.', existing),
          frame('Receive older snapshot', 'A June snapshot arrives after December. The pipeline compares it with the history as it stood on 31 May.', existing, { incoming, tone: 'warning' }),
          frame('Insert earlier version', 'The June version is inserted between January and December. December remains the latest version, and P-02 is unchanged.', split, { previous: existing }),
          frame('Correct change log', 'The June change is added. The December change now starts from the June value, and the validity periods are checked for overlaps.', result, { previous: split }),
          frame('Look up a date', 'Each period now returns the classification that applied at that time.', result, { lookup: ['2025-05-31', JUN, '2025-11-30', DEC], tone: 'success' }),
        ],
      }
    }
    default: {
      const exhaustive: never = kind
      return exhaustive
    }
  }
}

const scenarios = ([
  'first',
  'change',
  'add',
  'remove',
  'unchanged',
  'repeat',
  'late',
  'late-skipped',
] as const).map(scenario)

export function HistoricalReferenceFlow() {
  return <FlowPlayer kind="history" title="Historical reference tables" scenarios={scenarios} />
}
