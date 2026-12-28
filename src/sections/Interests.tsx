import { InterestAccent } from '../components/PixelMark'
import { interests } from '../content'

export function Interests() {
  return (
    <section id="interests" className="stack-block">
      <p className="label">Interests</p>
      <figure className="interest-photo">
        <img src="/photos/surf-wave.webp" alt="Ocean and surfing" width="1024" height="682" loading="lazy" decoding="async" />
      </figure>
      <ul className="interest-list">
        {interests.map((interest) => (
          <li key={interest.id}>
            <InterestAccent id={interest.id} />
            {interest.title}
          </li>
        ))}
      </ul>
    </section>
  )
}
