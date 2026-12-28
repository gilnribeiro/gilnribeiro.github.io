import { PortraitCanvas } from '../components/PortraitCanvas'
import { links } from '../content'

export function About() {
  return (
    <>
      <figure className="portrait-frame">
        <PortraitCanvas />
      </figure>
      <h1>João Gil Ribeiro</h1>
      <p className="identity">Economist · Data engineer · Consultant</p>
      <p className="lede">
        Economist and data engineer for the African Trade Observatory, well versed in Python and Dagster. I automate
        observatory data work on AWS, and I also do full-stack product work on Alfie.
      </p>
      <div className="hero-links">
        <a href={links.github}>GitHub</a>
        <a href={links.linkedin}>LinkedIn</a>
      </div>
      <dl className="facts">
        <div>
          <dt>Role</dt>
          <dd>Economist and data engineer for the African Trade Observatory. Consultant at the International Trade Centre.</dd>
        </div>
        <div>
          <dt>Focus</dt>
          <dd>
            Economist, data engineer, and responsible for automation on the African Trade Observatory, with Python,
            Dagster, and AWS.
          </dd>
        </div>
        <div>
          <dt>Stack</dt>
          <dd>Python, Polars, SQL Server, Dagster, AWS, Supabase, Docker, GitHub Actions.</dd>
        </div>
      </dl>
    </>
  )
}
