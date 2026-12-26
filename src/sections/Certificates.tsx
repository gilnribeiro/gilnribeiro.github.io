import { certificates } from '../content'

export function Certificates() {
  return (
    <section id="certificates" className="stack-block">
      <p className="label">Certificates</p>
      <ul className="certificate-list">
        {certificates.map((certificate) => (
          <li key={certificate.id}>
            <a href={certificate.href} target="_blank" rel="noreferrer">
              {certificate.name}
            </a>
            <span className="certificate-meta">
              {certificate.issuer} · {certificate.date}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
