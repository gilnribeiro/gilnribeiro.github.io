import { interests } from '../content'

export function Interests() {
  return (
    <section id="interests" className="stack-block">
      <p className="label">Interests</p>
      <ul className="interest-list">
        {interests.map((interest) => (
          <li key={interest.id}>{interest.title}</li>
        ))}
      </ul>
    </section>
  )
}
