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
