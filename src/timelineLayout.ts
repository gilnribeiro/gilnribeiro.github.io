import {
  timeline,
  timelineEndYear,
  timelineStartYear,
  type TimelineId,
} from './content'

export type TimelineCardLayout = {
  key: string
  id: TimelineId
  index: number
  top: number
  height: number
  left: number
  width: number
  compact: boolean
}

export type TimelineYearLayout = {
  year: number
  top: number
}

export type TimelineLayout = {
  height: number
  years: TimelineYearLayout[]
  cards: TimelineCardLayout[]
}

type Stretch = {
  newer: number
  older: number
  extra: number
}

const LANE_COUNT = 4
const LANE_GAP = 4.5

function laneFor(id: TimelineId): number {
  switch (id) {
    case 'bachelors':
    case 'itc':
      return 0
    case 'masters':
    case 'alfie':
      return 1
    case 'fellow':
      return 2
    case 'inner-choice':
      return 3
    default: {
      const exhaustive: never = id
      return exhaustive
    }
  }
}

function scaleTop(): number {
  return timelineEndYear
}

function layoutYear(year: number): number {
  return Math.min(scaleTop(), Math.max(timelineStartYear, year))
}

function baseY(year: number, baseHeight: number): number {
  const top = scaleTop()
  const clamped = layoutYear(year)
  return ((top - clamped) / (top - timelineStartYear)) * baseHeight
}

function stretchedY(year: number, baseHeight: number, stretches: Stretch[]): number {
  const clamped = layoutYear(year)
  let y = baseY(clamped, baseHeight)
  for (const stretch of stretches) {
    if (clamped >= stretch.newer) {
      continue
    }
    if (clamped <= stretch.older) {
      y += stretch.extra
      continue
    }
    y += stretch.extra * ((stretch.newer - clamped) / (stretch.newer - stretch.older))
  }
  return y
}

function ensureSpan(
  newer: number,
  older: number,
  minHeight: number,
  baseHeight: number,
  stretches: Stretch[],
): void {
  const top = layoutYear(newer)
  const bottom = layoutYear(older)
  const height = stretchedY(bottom, baseHeight, stretches) - stretchedY(top, baseHeight, stretches)
  if (height + 0.5 < minHeight) {
    stretches.push({ newer: top, older: bottom, extra: minHeight - height })
  }
}

function yearMarks(baseHeight: number, stretches: Stretch[]): TimelineYearLayout[] {
  const years: TimelineYearLayout[] = []
  for (let year = timelineEndYear; year >= timelineStartYear; year -= 1) {
    years.push({ year, top: stretchedY(year, baseHeight, stretches) })
  }
  return years
}

function laneBox(lane: number, areaWidth: number): { left: number; width: number } {
  const width = (areaWidth - LANE_GAP * (LANE_COUNT - 1)) / LANE_COUNT
  return {
    left: lane * (width + LANE_GAP),
    width,
  }
}

function layoutDesktop(
  areaWidth: number,
  baseHeight: number,
  minCardHeight: number,
): TimelineLayout {
  const stretches: Stretch[] = []
  const ordered = [...timeline].sort((left, right) => right.end - left.end || left.start - right.start)
  for (const item of ordered) {
    ensureSpan(item.end, item.start, minCardHeight, baseHeight, stretches)
  }

  const cards = timeline.map((item, index) => {
    const top = stretchedY(item.end, baseHeight, stretches)
    const bottom = stretchedY(item.start, baseHeight, stretches)
    const height = Math.max(minCardHeight, bottom - top)
    const box = laneBox(laneFor(item.id), areaWidth)
    return {
      key: item.id,
      id: item.id,
      index,
      top,
      height,
      left: box.left,
      width: box.width,
      compact: box.width < 148,
    }
  })

  cards.sort((left, right) => left.top - right.top || left.left - right.left)
  const years = yearMarks(baseHeight, stretches)
  const lastYear = years[years.length - 1]
  const height = Math.max(
    stretchedY(timelineStartYear, baseHeight, stretches),
    ...cards.map((card) => card.top + card.height),
    lastYear?.top ?? 0,
  )
  return { height, years, cards }
}

export function layoutTimeline(options: {
  areaWidth: number
  baseHeight: number
  minCardHeight: number
}): TimelineLayout {
  return layoutDesktop(options.areaWidth, options.baseHeight, options.minCardHeight)
}
