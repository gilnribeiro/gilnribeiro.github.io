export type MascotPose = 'idle' | 'walk' | 'blink' | 'angry' | 'shoot' | 'attack' | 'boss' | 'brood' | 'minion'

const fills: Record<string, string> = {
  c: 'var(--mix-cyan)',
  m: 'var(--mix-magenta)',
  l: 'var(--mix-lime)',
  a: 'var(--mix-amber)',
  d: '#07080d',
  k: '#07080d',
}

const idleRows = [
  '................',
  '................',
  '......cccc......',
  '.....cccccc.....',
  '....cccllccc....',
  '...cccccccccc...',
  'm.cccccccccccc.m',
  'mmccccccccccccmm',
  '.cccccccccccccc.',
  '..cccccccccccc..',
  '...ccc....ccc...',
  '...cc......cc...',
  '...c........c...',
  '................',
  '................',
  '................',
] as const

const walkRows = [
  '................',
  '................',
  '......cccc......',
  '.....cccccc.....',
  '....cccllccc....',
  '...cccccccccc...',
  'm.cccccccccccc.m',
  'mmccccccccccccmm',
  '.cccccccccccccc.',
  '..cccccccccccc..',
  '..ccc......ccc..',
  '.cc..........cc.',
  '.c............c.',
  '................',
  '................',
  '................',
] as const

const blinkRows = [
  '................',
  '................',
  '......cccc......',
  '.....cccccc.....',
  '....cccccccc....',
  '...cccccccccc...',
  'm.cccccccccccc.m',
  'mmccccccccccccmm',
  '.cccccccccccccc.',
  '..cccccccccccc..',
  '...ccc....ccc...',
  '...cc......cc...',
  '...c........c...',
  '................',
  '................',
  '................',
] as const

const angryRows = [
  'm..............m',
  'mm............mm',
  '.m....mmmm....m.',
  '.....mmmmmm.....',
  '....mmmkkmmm....',
  '...mmmmmmmmmm...',
  'mmmmmmmmmmmmmmmm',
  '.mmmmmmmmmmmmmm.',
  '..mmmmmmmmmmmm..',
  '...mmm....mmm...',
  '...mm......mm...',
  '..mm........mm..',
  '..m..........m..',
  '................',
  '................',
  '................',
] as const

const shootRows = [
  '................',
  '.......cccc.....',
  '......cccccc....',
  '.....cccllccc...',
  '....cccccccccc..',
  'm.ccccccccccccmm',
  'mmcccccccccccc.m',
  '.cccccccccccccc.',
  '..cccccccccccc..',
  '...ccc....ccc...',
  '...cc......cc...',
  '...c........c...',
  '................',
  '................',
  '................',
  '................',
] as const

const attackRows = [
  'm..............m',
  '.m............m.',
  '..m...mmmm...m..',
  '.....mmmmmm.....',
  '....mmmllmmm....',
  '...mmmmmmmmmm...',
  'mmmmmmmmmmmmmmmm',
  '.mmmmmmmmmmmmmm.',
  '..mmmmmmmmmmmm..',
  '...mmm....mmm...',
  '..mm........mm..',
  '.mm..........mm.',
  '.m............m.',
  '................',
  '................',
  '................',
] as const

const bossRows = [
  'mm............mm',
  'mmm..........mmm',
  '.mm...mmmm...mm.',
  '....mmmmmmmm....',
  '...mmmmkkmmmm...',
  '..mmmmmmmmmmmm..',
  'mmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmm',
  '.mmmmmmmmmmmmmm.',
  '..mmmm....mmmm..',
  '.mmm........mmm.',
  'mmm..........mmm',
  'mm............mm',
  '................',
  '................',
  '................',
] as const

const broodRows = [
  'mm............mm',
  'm.m..........m.m',
  '.mm...mmmm...mm.',
  '....mmmmmmmm....',
  '...mmmllllmmm...',
  '..mmmmmmmmmmmm..',
  'mmmmmmmmmmmmmmmm',
  '.mmmmmmmmmmmmmm.',
  '..mmmccccccmmm..',
  '...mm......mm...',
  '..mm........mm..',
  '.mm..........mm.',
  'm..............m',
  '................',
  '................',
  '................',
] as const

const minionRows = [
  '................',
  '................',
  '................',
  '......cccc......',
  '.....ccllcc.....',
  '....cccccccc....',
  '...cccccccccc...',
  '....cccccccc....',
  '.....cc..cc.....',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
] as const

function rowsFor(pose: MascotPose, frame: number): readonly string[] {
  switch (pose) {
    case 'idle':
      return idleRows
    case 'walk':
      return frame % 2 === 0 ? idleRows : walkRows
    case 'blink':
      return blinkRows
    case 'angry':
      return angryRows
    case 'shoot':
      return shootRows
    case 'attack':
      return attackRows
    case 'boss':
      return bossRows
    case 'brood':
      return broodRows
    case 'minion':
      return minionRows
    default: {
      const exhaustive: never = pose
      return exhaustive
    }
  }
}

export function paintMascot(svg: SVGSVGElement, pose: MascotPose, frame: number, eyeX: number): void {
  const rows = rowsFor(pose, frame)
  const shift = Math.max(-1, Math.min(1, Math.round(eyeX)))
  while (svg.firstChild) {
    svg.removeChild(svg.firstChild)
  }
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y] ?? ''
    for (let x = 0; x < row.length; x += 1) {
      const key = row[x] ?? '.'
      const fill = fills[key]
      if (!fill) {
        continue
      }
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      const drawX = key === 'l' || key === 'k' ? x + shift : x
      rect.setAttribute('x', String(drawX))
      rect.setAttribute('y', String(y))
      rect.setAttribute('width', '1')
      rect.setAttribute('height', '1')
      rect.setAttribute('fill', fill)
      svg.appendChild(rect)
    }
  }
}

export function mascotMarkup(pose: MascotPose = 'idle'): string {
  const rows = rowsFor(pose, 0)
  let markup = ''
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y] ?? ''
    for (let x = 0; x < row.length; x += 1) {
      const key = row[x] ?? '.'
      const fill = fills[key]
      if (!fill) {
        continue
      }
      markup += `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"></rect>`
    }
  }
  return markup
}

export function minionPixels(): { x: number; y: number; color: string }[] {
  const pixels: { x: number; y: number; color: string }[] = []
  minionRows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const color = fills[row[x] ?? '.']
      if (color) {
        pixels.push({ x, y, color })
      }
    }
  })
  return pixels
}
