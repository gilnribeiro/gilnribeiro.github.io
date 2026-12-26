import { PortraitCanvas } from '../components/PortraitCanvas'
import { links } from '../content'

export function About() {
  return (
    <>
      <figure className="portrait-frame">
        <PortraitCanvas />
      </figure>
      <h1>João Gil Ribeiro</h1>
      <p className="identity">Data engineer · Contractor</p>
      <p className="lede">
        Pipelines and warehouse loads for the African Trade Observatory, and recent product engineering on Alfie.
      </p>
      <div className="hero-links">
        <a href={links.github}>GitHub</a>
        <a href={links.linkedin}>LinkedIn</a>
      </div>
      <dl className="facts">
        <div>
          <dt>Role</dt>
          <dd>Data engineer. Contractor at the International Trade Centre.</dd>
        </div>
        <div>
          <dt>Focus</dt>
          <dd>Observatory pipelines, warehouse loads, and the backend that feeds the public monitor.</dd>
        </div>
        <div>
          <dt>Stack</dt>
          <dd>Python, Polars, SQL Server, Dagster, AWS, Docker, GitHub Actions.</dd>
        </div>
      </dl>
    </>
  )
}
