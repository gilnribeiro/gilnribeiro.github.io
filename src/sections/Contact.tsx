import { links } from '../content'
import { openMail } from '../mail'

export function Contact() {
  return (
    <section id="contact" className="stack-block contact">
      <p className="label">Contact</p>
      <p className="panel-lead">Get in touch about data engineering, software projects, or consulting.</p>
      <div className="hero-actions">
        <button className="button" type="button" onClick={openMail}>
          Send an email
        </button>
        <a className="button button-ghost" href={links.github}>
          GitHub
        </a>
        <a className="button button-ghost" href={links.linkedin}>
          LinkedIn
        </a>
      </div>
    </section>
  )
}
