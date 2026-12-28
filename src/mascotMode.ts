export function subscribeMotion(onStoreChange: () => void): () => void {
  const fine = window.matchMedia('(pointer: fine)')
  const hover = window.matchMedia('(hover: hover)')
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  fine.addEventListener('change', onStoreChange)
  hover.addEventListener('change', onStoreChange)
  reduce.addEventListener('change', onStoreChange)
  return () => {
    fine.removeEventListener('change', onStoreChange)
    hover.removeEventListener('change', onStoreChange)
    reduce.removeEventListener('change', onStoreChange)
  }
}

export function followAllowed(): boolean {
  return (
    window.matchMedia('(pointer: fine)').matches &&
    window.matchMedia('(hover: hover)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export const DASH_HIT_EVENT = 'mascot-dash-hit'
export const CURSOR_RESET_EVENT = 'mascot-cursor-reset'

export type CursorHitKind = 'dash' | 'shot'

export type DashHitDetail = {
  dx: number
  dy: number
  kind: CursorHitKind
}

export function emitDashHit(dx: number, dy: number, kind: CursorHitKind = 'dash'): void {
  if (!followAllowed()) {
    return
  }
  window.dispatchEvent(new CustomEvent<DashHitDetail>(DASH_HIT_EVENT, { detail: { dx, dy, kind } }))
}

export function resetCursor(): void {
  window.dispatchEvent(new Event(CURSOR_RESET_EVENT))
}

export const BOSS_CURSOR_EVENT = 'mascot-boss-cursor'

export function setBossCursor(active: boolean): void {
  window.dispatchEvent(new CustomEvent<boolean>(BOSS_CURSOR_EVENT, { detail: active }))
}
