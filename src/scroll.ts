export type PanelId = 'about' | 'career' | 'work' | 'platforms' | 'pipelines' | 'elsewhere'

export function panelIdForHash(hash: string): PanelId | null {
  switch (hash) {
    case 'about':
      return 'about'
    case 'career':
    case 'experience':
    case 'certificates':
      return 'career'
    case 'work':
      return 'work'
    case 'platforms':
      return 'platforms'
    case 'pipelines':
      return 'pipelines'
    case 'notes':
    case 'interests':
    case 'contact':
    case 'elsewhere':
      return 'elsewhere'
    default:
      return null
  }
}

export function scrollToHash(hash: string): void {
  const panelId = panelIdForHash(hash)
  if (!panelId) {
    return
  }

  const panel = document.getElementById(panelId)
  const target = document.getElementById(hash) ?? panel
  const desktop = window.matchMedia('(min-width: 901px)').matches
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth'

  if (desktop && panel) {
    panel.scrollIntoView({ inline: 'start', block: 'nearest', behavior })
    const body = panel.querySelector('.panel-body')
    if (body instanceof HTMLElement && target instanceof HTMLElement && target !== panel) {
      const top = target.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop
      body.scrollTo({ top: Math.max(0, top - 8), behavior })
    }
    return
  }

  target?.scrollIntoView({ behavior, block: 'start' })
}
