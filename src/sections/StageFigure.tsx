import type { HighlightFigure } from '../content'
import { SectionFlow } from './SectionFlows'
import './DataFlowMap.css'

function QualityFigure() {
  return (
    <figure className="stage-figure">
      <p className="label">Published check families</p>
      <ol className="figure-flow">
        <li>Structural conformance</li>
        <li>Absolute anomalies</li>
        <li>Cross-field validations</li>
        <li>Temporal validations</li>
      </ol>
      <p className="label">Published severity outcomes</p>
      <ul className="figure-outcomes">
        <li>
          <strong>Critical</strong> halts processing
        </li>
        <li>
          <strong>Error</strong> must be corrected before indicators
        </li>
        <li>
          <strong>Warning</strong> proceeds but is flagged
        </li>
        <li>
          <strong>Info</strong> documents edge cases
        </li>
      </ul>
      <p className="label">Published correction flow</p>
      <ol className="figure-flow">
        <li>Quality findings</li>
        <li>Correction rules</li>
        <li>Dependent-field updates</li>
        <li>Audit of what changed</li>
      </ol>
    </figure>
  )
}

function IndicatorsGraph({ wide }: { wide?: boolean }) {
  return (
    <div className={wide ? 'indicator-graph is-wide' : 'indicator-graph'}>
      <div className="indicator-graph-row">
        <span className="figure-chip">Country customs files</span>
        <span className="figure-chip">Tariff reference snapshots</span>
      </div>
      <p className="indicator-graph-join" aria-hidden="true">
        then
      </p>
      <div className="indicator-graph-row">
        <span className="figure-chip">Harmonized transactions</span>
        <span className="figure-chip">Tariff Measures</span>
        <span className="figure-chip">Preferential Margin</span>
      </div>
      <p className="indicator-graph-join" aria-hidden="true">
        then
      </p>
      <div className="indicator-graph-row">
        <span className="figure-chip">Shared monthly load</span>
      </div>
      <p className="indicator-graph-join" aria-hidden="true">
        then
      </p>
      <div className="indicator-graph-row">
        <span className="figure-chip">Trader Type</span>
        <span className="figure-chip">Mode of Transportation</span>
        <span className="figure-chip">Transportation Cost</span>
        <span className="figure-chip">TradeMap family</span>
      </div>
      <p className="indicator-graph-join" aria-hidden="true">
        then
      </p>
      <div className="indicator-graph-row">
        <span className="figure-chip">Tax Revenue</span>
        <span className="figure-chip">Border Crossing Time</span>
        <span className="figure-chip">Seasonality</span>
        <span className="figure-chip">Rate of Utilization of Preferences</span>
      </div>
      <p className="indicator-graph-join" aria-hidden="true">
        then
      </p>
      <div className="indicator-graph-row">
        <span className="figure-chip">Published indicator results</span>
      </div>
    </div>
  )
}

function IndicatorsFigure() {
  return (
    <figure className="stage-figure">
      <p className="label">Indicator path</p>
      <IndicatorsGraph />
      <p className="label">Published dependency</p>
      <div className="figure-deps">
        <span className="figure-chip">Trader Type</span>
        <span className="figure-join" aria-hidden="true">
          then
        </span>
        <span className="figure-chip">Tax Revenue</span>
        <span className="figure-chip">Border Crossing Time</span>
        <span className="figure-chip">Seasonality</span>
        <span className="figure-chip">Rate of Utilization of Preferences</span>
      </div>
      <p>If Trader Type fails or is skipped, those dependent indicators skip.</p>
      <p className="label">Published Trader Type example</p>
      <ul className="figure-outcomes">
        <li>Age: New, Young with 1-3 years of history, Established with 4 or more years</li>
        <li>Size: Very Small, Small, Large, Very Large, from trade-value quartiles</li>
      </ul>
    </figure>
  )
}

function LoadsFigure() {
  return (
    <figure className="stage-figure">
      <p className="label">Warehouse load path</p>
      <ol className="figure-flow">
        <li>Country-specific corrected files become comparable tables</li>
        <li>Harmonized results are written to SQL Server</li>
        <li>Indicator results are written to the warehouse</li>
        <li>An indicator reload can replace the relevant published slice</li>
      </ol>
    </figure>
  )
}

function RatesFigure() {
  return (
    <figure className="stage-figure">
      <p className="label">Daily exchange-rate path</p>
      <ol className="figure-flow">
        <li>Collect commercial quotes</li>
        <li>Set them beside recent warehouse history</li>
        <li>Handle isolated spikes</li>
        <li>Load SQL Server</li>
      </ol>
    </figure>
  )
}

export function IndicatorsDiagram({ wide }: { wide?: boolean }) {
  return <SectionFlow figure="indicators" wide={wide} />
}

function ReferenceFigure({ figure }: { figure: HighlightFigure }) {
  switch (figure) {
    case 'quality':
      return <QualityFigure />
    case 'indicators':
      return <IndicatorsFigure />
    case 'loads':
      return <LoadsFigure />
    case 'rates':
      return <RatesFigure />
    case 'history':
      return (
        <figure className="stage-figure">
          <p className="label">Historical reference path</p>
          <ol className="figure-flow">
            <li>Receive a dated reference snapshot</li>
            <li>Compare it with the versions valid at that time</li>
            <li>Preserve previous versions and record changes</li>
            <li>Retrieve the reference data valid on a given date</li>
          </ol>
          <p>Validity dates are inclusive. When a value changes, the previous version ends the day before the new version begins.</p>
        </figure>
      )
    default: {
      const exhaustive: never = figure
      return exhaustive
    }
  }
}

export function StageFigure({
  figure,
  onExpand,
}: {
  figure: HighlightFigure
  onExpand?: () => void
}) {
  return (
    <div className="stage-figure">
      <SectionFlow figure={figure} />
      {onExpand ? (
        <button type="button" className="diagram-expand" onClick={onExpand}>
          Expand diagram
        </button>
      ) : null}
      <details className="pipeline-reference">
        <summary>Pipeline reference details</summary>
        <ReferenceFigure figure={figure} />
      </details>
    </div>
  )
}
