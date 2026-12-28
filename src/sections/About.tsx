import { PortraitCanvas } from '../components/PortraitCanvas'
import { links } from '../content'
import { scrollToHash } from '../scroll'

export function About() {
  return (
    <>
      <figure className="portrait-frame">
        <PortraitCanvas />
      </figure>
      <h1>João Gil Ribeiro</h1>
      <p className="identity">Data engineer · Economist · Consultant</p>
      <p className="lede">
        Lead engineer on the African Trade Observatory at the International Trade Centre, and main architecture owner
        and developer for the platform. I design and operate high‑performance data pipelines that turn customs data
        into trade indicators. I also build full-stack products, including Alfie.
      </p>
      <div className="hero-links">
        <a href={links.github}>GitHub</a>
        <a href={links.linkedin}>LinkedIn</a>
        <a
          href="#contact"
          onClick={(event) => {
            event.preventDefault()
            history.replaceState(null, '', '#contact')
            scrollToHash('contact')
          }}
        >
          Contact
        </a>
      </div>
      <dl className="facts">
        <div>
          <dt>Stack</dt>
          <dd>Python, Polars, SQL Server, Dagster, AWS, Supabase, Docker, GitHub Actions.</dd>
        </div>
      </dl>
    </>
  )
}
