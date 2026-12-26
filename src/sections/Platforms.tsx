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
        {platforms.map((platform) => (
          <div key={platform.name} className="platform-row">
            <PlatformLogo
              src={'logo' in platform ? platform.logo : undefined}
              kind={'logoKind' in platform ? platform.logoKind : undefined}
            />
            <div>
              <dt>{platform.name}</dt>
              <dd>{platform.note}</dd>
            </div>
          </div>
        ))}
      </dl>
    </>
  )
}
