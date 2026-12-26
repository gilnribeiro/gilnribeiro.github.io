export const palettes = ['night-grid', 'acid-terminal', 'violet-signal'] as const

export type PaletteId = (typeof palettes)[number]

export const paletteLabels: Record<PaletteId, string> = {
  'night-grid': 'Night Grid',
  'acid-terminal': 'Acid Terminal',
  'violet-signal': 'Violet Signal',
}

const storageKey = 'review-palette'
const paletteEvent = 'palettechange'

export function isPaletteId(value: string): value is PaletteId {
  return (palettes as readonly string[]).includes(value)
}

export function readPalette(): PaletteId {
  try {
    const stored = window.localStorage.getItem(storageKey)
    if (stored && isPaletteId(stored)) {
      return stored
    }
  } catch {
    return 'night-grid'
  }
  return 'night-grid'
}

export function applyPalette(id: PaletteId): void {
  document.documentElement.dataset.theme = id
  document.documentElement.style.colorScheme = 'dark'
  try {
    window.localStorage.setItem(storageKey, id)
  } catch {
    // Review preference only. Ignore storage failures.
  }
  window.dispatchEvent(new Event(paletteEvent))
}

export function applyStoredPalette(): PaletteId {
  const id = readPalette()
  document.documentElement.dataset.theme = id
  document.documentElement.style.colorScheme = 'dark'
  return id
}

export function subscribePalette(onStoreChange: () => void): () => void {
  window.addEventListener(paletteEvent, onStoreChange)
  window.addEventListener('storage', onStoreChange)
  return () => {
    window.removeEventListener(paletteEvent, onStoreChange)
    window.removeEventListener('storage', onStoreChange)
  }
}

export function readThemeColor(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

export function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace('#', '')
  if (normalized.length !== 6) {
    return [0.24, 0.94, 1]
  }
  return [
    Number.parseInt(normalized.slice(0, 2), 16) / 255,
    Number.parseInt(normalized.slice(2, 4), 16) / 255,
    Number.parseInt(normalized.slice(4, 6), 16) / 255,
  ]
}
