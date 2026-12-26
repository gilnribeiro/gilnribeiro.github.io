import type { StageFigure as StageFigureId } from '../content'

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
      <p className="label">Published worked path</p>
      <ol className="figure-flow">
        <li>Product code checked against reference tables</li>
        <li>Missing or invalid code is a finding</li>
        <li>Critical finding stops the pipeline</li>
        <li>Correctable finding goes to Corrections</li>
      </ol>
    </figure>
  )
}

function IndicatorsFigure() {
  return (
    <figure className="stage-figure">
      <p className="label">Published indicator path</p>
      <ol className="figure-flow">
        <li>Trade Concentration</li>
        <li>Mode of Transport</li>
        <li>Revealed Comparative Advantage</li>
        <li>Seasonality</li>
        <li>Tax Revenues</li>
        <li>Border Crossing Time</li>
        <li>Trader Type</li>
        <li>TradeMap family</li>
      </ol>
      <p className="label">Published dependency</p>
      <div className="figure-deps">
        <span className="figure-chip">Trader Type</span>
        <span className="figure-join" aria-hidden="true">
          then
        </span>
        <span className="figure-chip">Tax Revenue</span>
        <span className="figure-chip">Border Crossing Time</span>
        <span className="figure-chip">Seasonality</span>
        <span className="figure-chip">RUP</span>
      </div>
      <p>If Trader Type fails, those dependent indicators are skipped.</p>
      <p className="label">Published Trader Type example</p>
      <ul className="figure-outcomes">
        <li>Age: New, Young with 1-3 years of history, Established with 4 or more years</li>
        <li>Size: Very Small, Small, Large, Very Large, from trade-value quartiles</li>
      </ul>
    </figure>
  )
}

function CorrectFigure() {
  return (
    <figure className="stage-figure">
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

function HarmonizeFigure() {
  return (
    <figure className="stage-figure">
      <p className="label">Published transformation kinds</p>
      <ul className="figure-outcomes">
        <li>Schema</li>
        <li>Country codes</li>
        <li>Product codes</li>
        <li>Transport codes</li>
        <li>Regimes</li>
        <li>Dates</li>
      </ul>
    </figure>
  )
}

export function StageFigure({ figure }: { figure: StageFigureId }) {
  switch (figure) {
    case 'quality':
      return <QualityFigure />
    case 'indicators':
      return <IndicatorsFigure />
    case 'correct':
      return <CorrectFigure />
    case 'harmonize':
      return <HarmonizeFigure />
    default: {
      const exhaustive: never = figure
      return exhaustive
    }
  }
}
