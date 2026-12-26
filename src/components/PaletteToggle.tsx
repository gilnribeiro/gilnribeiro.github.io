import { useSyncExternalStore } from 'react'
import { applyPalette, paletteLabels, palettes, readPalette, subscribePalette, type PaletteId } from '../theme'

function paletteButtonClass(active: boolean): string {
  return active ? 'palette-option is-active' : 'palette-option'
}

export function PaletteToggle() {
  const palette = useSyncExternalStore(subscribePalette, readPalette, () => 'night-grid' as const)

  function choose(id: PaletteId) {
    applyPalette(id)
  }

  return (
    <div className="palette-toggle" role="group" aria-label="Review palette">
      <span className="palette-label">Review</span>
      {palettes.map((id) => (
        <button
          key={id}
          type="button"
          className={paletteButtonClass(palette === id)}
          aria-pressed={palette === id}
          onClick={() => choose(id)}
        >
          {paletteLabels[id]}
        </button>
      ))}
    </div>
  )
}
