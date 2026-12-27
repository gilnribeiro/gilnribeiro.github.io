import { PlatformAccent } from '../components/PixelMark'
import { PlatformLogo } from '../components/PlatformLogo'
import { platforms } from '../content'

export function Platforms() {
  return (
    <>
      <p className="panel-lead">
        Contractor work at the International Trade Centre, on the African Trade Observatory: pipelines, warehouse
        loads, and the backend that feeds the public monitor.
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
