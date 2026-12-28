export const accentChoices = ['off', 'on'] as const

export type AccentChoice = (typeof accentChoices)[number]

const storageKey = 'review-pixel-accents'
const accentEvent = 'pixelaccentschange'

export function isAccentChoice(value: string): value is AccentChoice {
  return (accentChoices as readonly string[]).includes(value)
}

export function readAccents(): AccentChoice {
  try {
    const stored = window.localStorage.getItem(storageKey)
    if (stored && isAccentChoice(stored)) {
      return stored
    }
  } catch {
    return 'off'
  }
  return 'off'
}

export function applyAccents(choice: AccentChoice): void {
  document.documentElement.dataset.accents = choice
  try {
    window.localStorage.setItem(storageKey, choice)
  } catch {
    // Review preference only. Ignore storage failures.
  }
  window.dispatchEvent(new Event(accentEvent))
}

export function applyStoredAccents(): AccentChoice {
  const choice = readAccents()
  document.documentElement.dataset.accents = choice
  return choice
}

export function subscribeAccents(onStoreChange: () => void): () => void {
  window.addEventListener(accentEvent, onStoreChange)
  window.addEventListener('storage', onStoreChange)
  return () => {
    window.removeEventListener(accentEvent, onStoreChange)
    window.removeEventListener('storage', onStoreChange)
  }
}
