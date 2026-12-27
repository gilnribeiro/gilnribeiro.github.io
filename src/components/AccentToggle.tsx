import { useSyncExternalStore } from 'react'
import { applyAccents, readAccents, subscribeAccents, type AccentChoice } from '../pixelAccents'

function accentButtonClass(active: boolean): string {
  return active ? 'palette-option is-active' : 'palette-option'
}

export function AccentToggle() {
  const accents = useSyncExternalStore(subscribeAccents, readAccents, () => 'off' as const)

  function choose(choice: AccentChoice) {
    applyAccents(choice)
  }

  return (
    <div className="accent-toggle" role="group" aria-label="Review pixel accents">
      <span className="palette-label">Accents</span>
      <button type="button" className={accentButtonClass(accents === 'off')} aria-pressed={accents === 'off'} onClick={() => choose('off')}>
        Off
      </button>
      <button type="button" className={accentButtonClass(accents === 'on')} aria-pressed={accents === 'on'} onClick={() => choose('on')}>
        On
      </button>
    </div>
  )
}
