import {
  timeline,
  timelineEndYear,
  timelineStartYear,
  type TimelineId,
  type TimelineItem,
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
  spanHeight?: number
}

export type TimelineYearLayout = {
  year: number
  top: number
}

export type TimelineSpanLayout = {
  id: TimelineId
  top: number
  height: number
  left: number
  width: number
}

export type TimelineLayout = {
  height: number
  years: TimelineYearLayout[]
  cards: TimelineCardLayout[]
  spans: TimelineSpanLayout[]
}

type Stretch = {
  newer: number
  older: number
  extra: number
}

type Band = {
  newer: number
  older: number
  items: TimelineItem[]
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

function timelineIndex(id: TimelineId): number {
  return timeline.findIndex((item) => item.id === id)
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

function usesSpanRail(id: TimelineId): boolean {
  switch (id) {
    case 'itc':
    case 'bachelors':
      return true
    case 'alfie':
    case 'masters':
    case 'fellow':
    case 'inner-choice':
      return false
    default: {
      const exhaustive: never = id
      return exhaustive
    }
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
    if (usesSpanRail(item.id)) {
      return {
        key: item.id,
        id: item.id,
        index,
        top,
        height: minCardHeight,
        left: box.left,
        width: box.width,
        compact: true,
        spanHeight: height,
      }
    }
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
    ...cards.map((card) => card.top + (card.spanHeight ?? card.height)),
    lastYear?.top ?? 0,
  )
  return { height, years, cards, spans: [] }
}

function mobileBandYear(id: TimelineId): number {
  switch (id) {
    case 'alfie':
    case 'itc':
      return 2026
    case 'masters':
      return 2022
    case 'fellow':
    case 'inner-choice':
      return 2021
    case 'bachelors':
      return 2019
    default: {
      const exhaustive: never = id
      return exhaustive
    }
  }
}

function coversYear(item: TimelineItem, year: number): boolean {
  const start = layoutYear(item.start)
  const end = layoutYear(item.end)
  return start < year + 1 && end >= year
}

function mobileBands(): Band[] {
  const bands: Band[] = []
  for (let year = timelineEndYear; year >= timelineStartYear; year -= 1) {
    const older = year === timelineStartYear ? timelineStartYear : year - 1
    const items = timeline
      .filter((item) => mobileBandYear(item.id) === year)
      .sort((left, right) => left.start - right.start || timelineIndex(left.id) - timelineIndex(right.id))
    for (const item of items) {
      if (!coversYear(item, year)) {
        throw new Error(`Career item ${item.id} does not cover ${year}`)
      }
    }
    bands.push({ newer: year, older, items })
  }
  return bands
}

function layoutMobile(baseHeight: number, minCardHeight: number, stackGap: number): TimelineLayout {
  const stretches: Stretch[] = []
  const bands = mobileBands()
  for (const band of bands) {
    if (band.items.length === 0 || band.newer === band.older) {
      continue
    }
    const needed = band.items.length * minCardHeight + (band.items.length - 1) * stackGap
    ensureSpan(band.newer, band.older, needed, baseHeight, stretches)
  }
  for (const item of timeline) {
    ensureSpan(item.end, item.start, minCardHeight, baseHeight, stretches)
  }

  const cards: TimelineCardLayout[] = []
  for (const band of bands) {
    if (band.items.length === 0) {
      continue
    }
    const top = stretchedY(band.newer, baseHeight, stretches)
    band.items.forEach((item, stackIndex) => {
      cards.push({
        key: item.id,
        id: item.id,
        index: timelineIndex(item.id),
        top: top + stackIndex * (minCardHeight + stackGap),
        height: minCardHeight,
        left: 0,
        width: 0,
        compact: false,
      })
    })
  }

  const spans = timeline.map((item) => {
    const top = stretchedY(item.end, baseHeight, stretches)
    const bottom = stretchedY(item.start, baseHeight, stretches)
    return {
      id: item.id,
      top,
      height: Math.max(minCardHeight, bottom - top),
      left: 0,
      width: 0,
    }
  })

  const years = yearMarks(baseHeight, stretches)
  const lastYear = years[years.length - 1]
  const height = Math.max(
    stretchedY(timelineStartYear, baseHeight, stretches),
    ...cards.map((card) => card.top + card.height),
    ...spans.map((span) => span.top + span.height),
    lastYear?.top ?? 0,
  )
  return { height, years, cards, spans }
}

export function layoutTimeline(options: {
  mobile: boolean
  areaWidth: number
  baseHeight: number
  minCardHeight: number
  stackGap: number
}): TimelineLayout {
  if (options.mobile) {
    const layout = layoutMobile(options.baseHeight, options.minCardHeight, options.stackGap)
    return {
      ...layout,
      cards: layout.cards.map((card) => ({ ...card, width: options.areaWidth })),
      spans: layout.spans.map((span) => ({
        ...span,
        width: options.areaWidth,
        left: 10 + laneFor(span.id) * 12,
      })),
    }
  }
  return layoutDesktop(options.areaWidth, options.baseHeight, options.minCardHeight)
}
