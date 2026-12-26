import { useState } from 'react'

export function PlatformLogo({
  src,
  kind,
}: {
  src?: string
  kind?: 'mark' | 'official'
}) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return <span className="platform-logo-slot" aria-hidden="true" />
  }

  return (
    <span className="platform-logo-slot">
      <img
        className={kind === 'official' ? 'platform-logo is-official' : 'platform-logo'}
        src={src}
        alt=""
        width={22}
        height={22}
        onError={() => setFailed(true)}
      />
    </span>
  )
}
