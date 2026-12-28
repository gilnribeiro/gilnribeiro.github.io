import type { ReactNode } from 'react'
import type { HighlightFigure } from '../content'
import { FlowPlayer, type FlowScenario } from './FlowPlayer'
import { HistoricalReferenceFlow } from './HistoricalReferenceFlow'

type Tone = 'normal' | 'active' | 'muted' | 'warning' | 'success'

function Node({
  title,
  detail,
  tone = 'normal',
}: {
  title: string
  detail?: ReactNode
  tone?: Tone
}) {
  return (
    <div className={`flow-node tone-${tone}`}>
      <strong>{title}</strong>
      {detail ? <span>{detail}</span> : null}
    </div>
  )
}

function Connector({ active = false }: { active?: boolean }) {
  return <div className={`flow-connector${active ? ' is-active' : ''}`} aria-hidden="true"><span /></div>
}

function Table({
  caption,
  headers,
  rows,
}: {
  caption: string
  headers: string[]
  rows: { key: string; cells: ReactNode[]; tone?: Tone }[]
}) {
  return (
    <div className="flow-table-wrap">
      <table className="flow-table">
        <caption>{caption}</caption>
        <thead>
          <tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className={row.tone ? `tone-${row.tone}` : undefined}>
              {row.cells.map((cell, index) => <td key={index}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const declarations = [
  { id: 'T-01', version: 1, trader: 'Trader A', mode: 'Sea', value: 100, tax: 10, cost: 8, hours: 20 },
  { id: 'T-01', version: 2, trader: 'Trader A', mode: 'Sea', value: 120, tax: 12, cost: 6, hours: 18 },
  { id: 'T-02', version: 1, trader: 'Trader B', mode: 'Air', value: 300, tax: 30, cost: 30, hours: 6 },
  { id: 'T-03', version: 1, trader: 'Trader A', mode: 'Sea', value: 180, tax: 18, cost: 12, hours: 12 },
]

const latest = declarations.filter((item) =>
  !declarations.some((other) => other.id === item.id && other.version > item.version),
)

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

const tax = sum(latest.map((item) => item.tax))
const transportCost = sum(latest.map((item) => item.cost))
const borderHours = sum(latest.map((item) => item.hours)) / latest.length
const sea = latest.filter((item) => item.mode === 'Sea').length
const air = latest.filter((item) => item.mode === 'Air').length

function IndicatorGraph({ phase, failed }: { phase: number; failed: boolean }) {
  const independent: Tone = phase >= 5 ? 'success' : phase >= 2 ? 'active' : 'normal'
  const trader: Tone = phase >= 2 ? (failed ? 'warning' : phase >= 5 ? 'success' : 'active') : 'normal'
  const dependent: Tone = phase >= 3
    ? (failed ? 'warning' : phase >= 5 ? 'success' : 'active')
    : 'normal'

  return (
    <div className="indicator-flow">
      <Node
        title="Shared monthly input"
        detail={phase >= 1 ? `${latest.length} latest transactions · loaded once` : 'Waiting for latest transactions'}
        tone={phase >= 1 ? 'active' : 'normal'}
      />
      <Connector active={phase >= 2} />
      <div className="indicator-branches">
        <div className="indicator-branch">
          <Node
            title="Trader type"
            detail={phase >= 2 ? (failed ? 'Classification failed' : '2 traders classified') : 'Waiting'}
            tone={trader}
          />
          <Connector active={phase >= 3 && !failed} />
          <div className="indicator-dependent">
            <Node
              title="Tax revenue"
              detail={phase >= 3 ? (failed ? 'Skipped' : `$${tax}`) : 'Needs trader type'}
              tone={dependent}
            />
            <Node
              title="Border crossing time"
              detail={phase >= 3 ? (failed ? 'Skipped' : `${borderHours} h average`) : 'Needs trader type'}
              tone={dependent}
            />
          </div>
        </div>
        <div className="indicator-branch">
          <Node
            title="Mode of transport"
            detail={phase >= 2 ? `${sea} sea · ${air} air` : 'Waiting'}
            tone={independent}
          />
          <Node
            title="Transportation cost"
            detail={phase >= 2 ? `$${transportCost}` : 'Waiting'}
            tone={independent}
          />
        </div>
      </div>
      <Connector active={phase >= 4} />
      <Node
        title={phase >= 5 ? 'Published indicators' : 'Publication'}
        detail={phase >= 5
          ? (failed ? '2 independent calculations completed · run failed' : '4 indicators published')
          : phase >= 4
            ? 'Collecting calculated results'
            : 'Waiting for calculations'}
        tone={phase >= 5 ? (failed ? 'warning' : 'success') : 'normal'}
      />
    </div>
  )
}

function indicatorScenario(failed: boolean): FlowScenario {
  const input = (
    <Table
      caption="Declaration versions"
      headers={['Transaction', 'Version', 'Mode', 'Value']}
      rows={declarations.map((item) => ({
        key: `${item.id}-${item.version}`,
        cells: [item.id, `v${item.version}`, item.mode, `$${item.value}`],
        tone: latest.includes(item) ? 'normal' : 'muted',
      }))}
    />
  )
  return {
    id: failed ? 'failed' : 'success',
    name: failed ? 'Trader classification fails' : 'All indicators succeed',
    steps: [
      {
        title: 'Receive transactions',
        description: 'Four harmonized records arrive. T-01 has two versions, and the older version is superseded.',
        content: input,
      },
      {
        title: 'Share monthly input',
        description: 'The pipeline keeps the latest version of each transaction and loads the month once for all indicators.',
        content: (
          <>
            <Table
              caption="Latest transactions"
              headers={['Transaction', 'Trader', 'Value', 'Tax']}
              rows={latest.map((item) => ({
                key: item.id,
                cells: [item.id, item.trader, `$${item.value}`, `$${item.tax}`],
                tone: 'active',
              }))}
            />
            <IndicatorGraph phase={1} failed={failed} />
          </>
        ),
      },
      {
        title: 'Calculate parallel branches',
        description: failed
          ? 'Trader classification fails. The independent transport calculations still complete.'
          : 'The shared input feeds trader classification and two independent transport indicators.',
        content: <IndicatorGraph phase={2} failed={failed} />,
        tone: failed ? 'warning' : 'normal',
      },
      {
        title: failed ? 'Skip dependent indicators' : 'Calculate dependent indicators',
        description: failed
          ? 'Tax revenue and border crossing time depend on trader classification, so both are skipped.'
          : 'Once traders are classified, the pipeline calculates tax revenue and average border crossing time.',
        content: <IndicatorGraph phase={3} failed={failed} />,
        tone: failed ? 'warning' : 'normal',
      },
      {
        title: 'Collect results',
        description: failed
          ? 'Only the independent indicators produced results.'
          : 'Results from all branches are collected for publication.',
        content: <IndicatorGraph phase={4} failed={failed} />,
      },
      {
        title: 'Publish indicators',
        description: failed
          ? 'The independent calculations completed, but the run is reported as failed because trader classification failed.'
          : 'All four indicators are published to the warehouse.',
        content: <IndicatorGraph phase={5} failed={failed} />,
        tone: failed ? 'warning' : 'success',
      },
    ],
  }
}

function QualityView({ phase, critical }: { phase: number; critical: boolean }) {
  const corrected = !critical && phase >= 2
  const dependent = !critical && phase >= 3
  return (
    <div className="quality-flow">
      <div className="quality-records">
        <div className={`quality-record ${phase >= 1 ? 'tone-success' : ''}`}>
          <div className="quality-record-head"><strong>Q-01</strong><span>{phase >= 1 ? 'Passed' : 'Received'}</span></div>
          <div className="quality-fields"><span>P-01</span><span>Beans</span><span>20 kg</span></div>
        </div>
        <div className={`quality-record ${phase >= 1 ? (dependent ? 'tone-success' : 'tone-active') : ''}`}>
          <div className="quality-record-head">
            <strong>Q-02</strong>
            <span>{phase === 0 ? 'Received' : dependent ? 'Corrected' : corrected ? 'Correcting' : 'Needs correction'}</span>
          </div>
          <div className="quality-fields">
            <span className={corrected ? 'flow-pop' : phase >= 1 ? 'flow-flag' : undefined}>{corrected ? 'P-02' : 'Unknown code'}</span>
            <span className={dependent ? 'flow-pop' : undefined}>{dependent ? 'Coffee' : 'Unknown product'}</span>
            <span className={corrected ? 'flow-pop' : phase >= 1 ? 'flow-flag' : undefined}>{corrected ? 'Weight missing' : '-5 kg'}</span>
          </div>
        </div>
        <div className={`quality-record ${phase >= 1 ? 'tone-warning' : ''}`}>
          <div className="quality-record-head">
            <strong>Q-03</strong>
            <span>{phase === 0 ? 'Received' : critical ? 'Critical' : 'Warning'}</span>
          </div>
          <div className="quality-fields">
            <span>P-03</span><span>Cotton</span>
            <span className={phase >= 1 ? 'flow-flag' : undefined}>{critical ? 'Country missing' : '900 kg · unusual'}</span>
          </div>
        </div>
      </div>

      {phase >= 1 ? (
        <div className="quality-lanes">
          <div className="quality-lane tone-success">
            <strong>{phase >= 4 ? 'Released' : 'Ready'}</strong>
            <span>Q-01</span>
            {dependent ? <span className="flow-pop">Q-02</span> : null}
          </div>
          <div className="quality-lane tone-active">
            <strong>Corrections</strong>
            {!dependent && !critical ? <span>Q-02</span> : <span className="flow-empty-inline">—</span>}
          </div>
          <div className="quality-lane tone-warning">
            <strong>{critical ? 'Manual review' : 'Flagged'}</strong>
            <span>Q-03</span>
          </div>
        </div>
      ) : null}

      {critical && phase >= 2 ? (
        <div className="flow-stop">Processing stopped before corrections. The file was sent for review.</div>
      ) : null}

      {corrected ? (
        <Table
          caption="Correction audit"
          headers={['Field', 'Before', 'After']}
          rows={[
            { key: 'code', cells: ['Product code', 'Unknown code', 'P-02'], tone: 'active' },
            { key: 'weight', cells: ['Weight', '-5 kg', 'Missing'], tone: 'active' },
            ...(dependent ? [{ key: 'description', cells: ['Description', 'Unknown product', 'Coffee'], tone: 'active' as const }] : []),
          ]}
        />
      ) : null}
    </div>
  )
}

const qualityScenarios: FlowScenario[] = [
  {
    id: 'correctable',
    name: 'Correctable issues',
    steps: [
      { title: 'Receive records', description: 'Three customs records arrive for quality checks.', content: <QualityView phase={0} critical={false} /> },
      { title: 'Check records', description: 'Q-01 passes. Q-02 has an unknown product code and a negative weight. Q-03 has an unusually high weight and is flagged with a warning.', content: <QualityView phase={1} critical={false} /> },
      { title: 'Apply corrections', description: 'Correction rules replace the unknown product code and clear the invalid weight. Each change is recorded with its previous value.', content: <QualityView phase={2} critical={false} /> },
      { title: 'Update dependent fields', description: 'The corrected product code updates the product description, keeping related fields consistent.', content: <QualityView phase={3} critical={false} /> },
      { title: 'Release checked records', description: 'The records continue to harmonization. Q-03 remains flagged, and the correction audit preserves every change.', content: <QualityView phase={4} critical={false} />, tone: 'success' },
    ],
  },
  {
    id: 'critical',
    name: 'Critical issue',
    steps: [
      { title: 'Receive records', description: 'Three customs records arrive for quality checks.', content: <QualityView phase={0} critical /> },
      { title: 'Check records', description: 'Q-03 has no country, which is a critical issue.', content: <QualityView phase={1} critical />, tone: 'warning' },
      { title: 'Stop processing', description: 'Processing stops before corrections, and the file is sent for review.', content: <QualityView phase={2} critical />, tone: 'warning' },
    ],
  },
]

const sourceA = [
  { id: 'A-1', product: 'P-01', value: 250 },
  { id: 'A-2', product: 'P-02', value: 200 },
]
const sourceB = [
  { id: 'B-1', product: 'P-01', value: 350 },
  { id: 'B-2', product: 'P-03', value: 100 },
]

function LoadView({ phase }: { phase: number }) {
  const batches = [
    { name: 'Batch 1', country: 'Country A', rows: sourceA },
    { name: 'Batch 2', country: 'Country B', rows: sourceB },
  ]
  const written = phase >= 4 ? 2 : phase >= 3 ? 1 : 0
  return (
    <div className="load-flow">
      {phase < 2 ? (
        <>
          <div className="load-sources">
            <div className="load-source">
              <p className="flow-caption">Country A file</p>
              <div className="load-fields"><span>nation</span><span>goods</span><span>amount</span></div>
              {sourceA.map((row) => <div className="load-fields" key={row.id}><span>A</span><span>{row.product}</span><span>{row.value}</span></div>)}
            </div>
            <div className="load-source">
              <p className="flow-caption">Country B file</p>
              <div className="load-fields"><span>country</span><span>code</span><span>total</span></div>
              {sourceB.map((row) => <div className="load-fields" key={row.id}><span>B</span><span>{row.product}</span><span>{row.value}</span></div>)}
            </div>
          </div>
          <div className={`load-merge${phase >= 1 ? ' is-active' : ''}`} aria-hidden="true"><span /><span /></div>
        </>
      ) : null}

      {phase >= 1 ? (
        <div className="load-batches">
          {batches.map((batch, index) => {
            const done = index < written
            return (
              <div key={batch.name} className={`load-batch ${done ? 'is-written' : ''} ${phase === index + 3 ? 'is-current' : ''}`}>
                <div className="load-batch-head">
                  <strong>{phase === 1 ? batch.country : `${batch.name} · ${batch.country}`}</strong>
                  <span>{done ? 'Written' : phase === 1 ? 'Harmonized' : 'Queued'}</span>
                </div>
                <div className="load-fields load-fields-head"><span>Country</span><span>Product</span><span>Value (USD)</span></div>
                {batch.rows.map((row) => (
                  <div className="load-fields" key={row.id}>
                    <span>{batch.country === 'Country A' ? 'A' : 'B'}</span><span>{row.product}</span><span>${row.value}</span>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      ) : null}

      {phase >= 2 ? (
        <div className="load-warehouse">
          <div className="load-warehouse-head">
            <span className="load-cylinder" aria-hidden="true" />
            <strong>SQL Server warehouse</strong>
            <span>{written * 2}/4 transactions</span>
          </div>
          <div className="load-progress" aria-hidden="true"><span style={{ width: `${written * 50}%` }} /></div>
          <Table
            caption="Monthly indicator results"
            headers={['Country', 'Month', 'Trade value']}
            rows={[
              { key: 'a-may', cells: ['Country A', 'May', '$400'], tone: phase >= 5 ? 'muted' : 'normal' },
              { key: 'a-jun', cells: ['Country A', 'June', phase >= 5 ? '$450' : '$700'], tone: phase >= 5 ? 'active' : 'normal' },
              { key: 'b-jun', cells: ['Country B', 'June', phase >= 5 ? '$450' : '$300'], tone: phase >= 5 ? 'active' : 'normal' },
            ]}
          />
        </div>
      ) : null}
    </div>
  )
}

const loadScenarios: FlowScenario[] = [
  {
    id: 'reload',
    name: 'Load and refresh a month',
    steps: [
      { title: 'Receive country files', description: 'Two countries submit June data using different column names.', content: <LoadView phase={0} /> },
      { title: 'Harmonize fields', description: 'Both files are mapped to the same columns and value format.', content: <LoadView phase={1} /> },
      { title: 'Prepare batches', description: 'The harmonized transactions are divided into batches to limit memory use during loading.', content: <LoadView phase={2} /> },
      { title: 'Write first batch', description: 'The first two transactions are written to SQL Server.', content: <LoadView phase={3} /> },
      { title: 'Write second batch', description: 'The remaining two transactions are written to SQL Server.', content: <LoadView phase={4} /> },
      { title: 'Refresh monthly indicators', description: 'June indicator results are replaced with the new totals. May remains unchanged.', content: <LoadView phase={5} />, tone: 'success' },
    ],
  },
]

function RateChart({ phase, spike }: { phase: number; spike: boolean }) {
  const day3 = spike ? (phase >= 3 ? 1.13 : 1.9) : 1.13
  const values = [1.1, 1.12, day3, 1.14]
  const x = (index: number) => 38 + index * 88
  const y = (value: number) => 132 - ((value - 1) / 1) * 112
  const visible = phase === 0 ? 0 : values.length
  const points = values.map((value, index) => `${x(index)},${y(value)}`).join(' ')
  return (
    <svg className="rate-chart" viewBox="0 0 340 164" role="img" aria-label={`Exchange rates: ${(phase === 0 ? values.slice(0, 2) : values).map((value, index) => `Day ${index + 1}, ${value.toFixed(2)}`).join('; ')}`}>
      {[1, 1.5, 2].map((tick) => (
        <g key={tick}>
          <line x1="30" x2="326" y1={y(tick)} y2={y(tick)} className="rate-grid" />
          <text x="4" y={y(tick) + 4}>{tick.toFixed(1)}</text>
        </g>
      ))}
      {visible > 0 ? <polyline points={points} className="rate-line" /> : (
        <polyline points={values.slice(0, 2).map((value, index) => `${x(index)},${y(value)}`).join(' ')} className="rate-line" />
      )}
      {spike && phase >= 3 ? (
        <>
          <circle cx={x(2)} cy={y(1.9)} r="5" className="rate-ghost" />
          <line x1={x(2)} x2={x(2)} y1={y(1.9) + 7} y2={y(1.13) - 7} className="rate-correction" />
          <text x={x(2) + 10} y={y(1.9) + 4}>1.90 spike</text>
        </>
      ) : null}
      {values.map((value, index) => {
        const shown = index < 2 || phase >= 1
        return (
          <g key={index}>
            <text x={x(index)} y="155" textAnchor="middle">Day {index + 1}</text>
            {shown ? (
              <circle
                cx={x(index)}
                cy={y(value)}
                r="5"
                className={index === 2 && spike && phase === 2 ? 'rate-point is-warning' : index >= 2 ? 'rate-point is-new' : 'rate-point'}
              />
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}

function RateView({ phase, spike }: { phase: number; spike: boolean }) {
  const incoming = spike ? '1.90' : '1.13'
  const final = '1.13'
  return (
    <div className="rate-flow">
      {phase < 4 ? (
        <div className="rate-sources">
          <Node title="Source A" detail={<><span className="flow-sub">Day 3: {incoming}</span><span className="flow-sub">Day 4: 1.14</span></>} tone="active" />
          <Node title="Source B" detail={<><span className="flow-sub">Day 3: {spike ? '1.92' : '1.13'}</span><span className="flow-sub">Day 4: 1.14</span></>} />
        </div>
      ) : null}
      <p className="flow-caption">Currency X per unit of Currency Y</p>
      <RateChart phase={phase} spike={spike} />
      <Table
        caption={phase >= 4 ? 'Stored in SQL Server' : phase >= 1 ? 'Selected quotes and warehouse history' : 'Warehouse history'}
        headers={['Day', 'Rate', 'Status']}
        rows={[
          { key: '1', cells: ['Day 1', '1.10', 'Existing'] },
          { key: '2', cells: ['Day 2', '1.12', 'Existing'] },
          ...(phase >= 1 ? [
            {
              key: '3',
              cells: [
                'Day 3',
                phase >= 3 ? final : incoming,
                phase >= 4 ? 'Stored' : phase >= 3 && spike ? 'Interpolated' : phase >= 2 && spike ? 'Isolated spike' : phase >= 2 ? 'Passed' : 'Selected',
              ],
              tone: (phase >= 4 ? 'success' : phase === 2 && spike ? 'warning' : 'active') as Tone,
            },
            {
              key: '4',
              cells: ['Day 4', '1.14', phase >= 4 ? 'Stored' : phase >= 2 ? 'Passed' : 'Selected'],
              tone: (phase >= 4 ? 'success' : 'active') as Tone,
            },
          ] : []),
        ]}
      />
    </div>
  )
}

function rateScenario(spike: boolean): FlowScenario {
  return {
    id: spike ? 'spike' : 'normal',
    name: spike ? 'Isolated spike' : 'Normal daily rates',
    steps: [
      { title: 'Collect quotes', description: 'The daily pipeline downloads missing exchange rates from two sources.', content: <RateView phase={0} spike={spike} /> },
      { title: 'Compare with history', description: 'One quote is selected for each day and compared with recent rates already in the warehouse.', content: <RateView phase={1} spike={spike} /> },
      {
        title: spike ? 'Flag isolated spike' : 'Check daily changes',
        description: spike
          ? 'Day 3 jumps to 1.90 and Day 4 returns to 1.14, so Day 3 is flagged as an isolated spike.'
          : 'Both new rates are close to recent history and pass the checks.',
        content: <RateView phase={2} spike={spike} />,
        tone: spike ? 'warning' : 'normal',
      },
      {
        title: spike ? 'Interpolate spike' : 'Keep checked rates',
        description: spike
          ? 'Day 3 is replaced by the value halfway between Day 2 and Day 4: 1.13.'
          : 'Both rates remain unchanged because neither is an outlier.',
        content: <RateView phase={3} spike={spike} />,
      },
      { title: 'Store exchange rates', description: 'The checked rates are written to SQL Server together in one transaction.', content: <RateView phase={4} spike={spike} />, tone: 'success' },
    ],
  }
}

const indicatorScenarios = [indicatorScenario(false), indicatorScenario(true)]
const rateScenarios = [rateScenario(true), rateScenario(false)]

export function SectionFlow({ figure, wide = false }: { figure: HighlightFigure; wide?: boolean }) {
  switch (figure) {
    case 'indicators':
      return <FlowPlayer kind="indicators" title="Indicator generation flow" scenarios={indicatorScenarios} wide={wide} />
    case 'quality':
      return <FlowPlayer kind="quality" title="Quality and correction flow" scenarios={qualityScenarios} wide={wide} />
    case 'loads':
      return <FlowPlayer kind="loads" title="Warehouse loading flow" scenarios={loadScenarios} wide={wide} />
    case 'rates':
      return <FlowPlayer kind="rates" title="Exchange-rate flow" scenarios={rateScenarios} wide={wide} />
    case 'history':
      return <HistoricalReferenceFlow />
    default: {
      const exhaustive: never = figure
      return exhaustive
    }
  }
}
