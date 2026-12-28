import { PlatformAccent } from '../components/PixelMark'
import { PlatformLogo } from '../components/PlatformLogo'
import { platforms } from '../content'

export function Platforms() {
  return (
    <>
      <p className="panel-lead">
        Consultant economist and data engineer for the African Trade Observatory. I automate data work with Python,
        Dagster, and AWS.
      </p>
      <dl className="platform-list">
        {platforms.map((platform) => {
          const hasLogo = 'logo' in platform
          return (
            <div key={platform.name} className={hasLogo ? 'platform-row' : 'platform-row is-text'}>
              <PlatformAccent />
              {hasLogo ? <PlatformLogo src={platform.logo} kind={platform.logoKind} /> : null}
              <div>
                <dt>{platform.name}</dt>
                <dd>{platform.note}</dd>
              </div>
            </div>
          )
        })}
      </dl>
    </>
  )
}
