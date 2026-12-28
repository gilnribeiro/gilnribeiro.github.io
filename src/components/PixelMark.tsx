type PixelTone = 'cyan' | 'magenta' | 'lime' | 'amber'

const toneFill: Record<PixelTone, string> = {
  cyan: 'var(--mix-cyan)',
  magenta: 'var(--mix-magenta)',
  lime: 'var(--mix-lime)',
  amber: 'var(--mix-amber)',
}

function PixelSvg({ rows, className }: { rows: readonly string[]; className: string }) {
  const cells = []
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y] ?? ''
    for (let x = 0; x < row.length; x += 1) {
      const tone = row[x]
      if (tone !== 'c' && tone !== 'm' && tone !== 'l' && tone !== 'a') {
        continue
      }
      const fill =
        tone === 'c' ? toneFill.cyan : tone === 'm' ? toneFill.magenta : tone === 'l' ? toneFill.lime : toneFill.amber
      cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={fill} />)
    }
  }
  return (
    <svg className={className} viewBox={`0 0 ${rows[0]?.length ?? 8} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {cells}
    </svg>
  )
}

const platformCorner = ['cc....', 'c.....', 'c.....', '......', '.....m', '....mm'] as const
const pipelineTick = ['c.', 'cc', '.c', '.m'] as const
const interestMarks: Record<string, readonly string[]> = {
  ocean: ['..cc..', '.cccc.', 'cc..cc', '.c..c.'],
  outdoor: ['..l...', '.lll..', 'l.l.l.', '..l...'],
  climbing: ['..a...', '.a.a..', 'a...a.', 'a...a.'],
  travel: ['m...m.', '.mmm..', '..m...', '.m.m..'],
}

export function PlatformAccent() {
  return <PixelSvg className="pixel-accent pixel-accent-platform" rows={platformCorner} />
}

export function PipelineAccent() {
  return <PixelSvg className="pixel-accent pixel-accent-pipeline" rows={pipelineTick} />
}

export function InterestAccent({ id }: { id: string }) {
  const rows = interestMarks[id] ?? interestMarks.ocean
  return <PixelSvg className="pixel-accent pixel-accent-interest" rows={rows} />
}
