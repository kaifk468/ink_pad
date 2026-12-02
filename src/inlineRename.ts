/** Desktop inline rename by double-click (#382): where the page labels and lane headers are, in the active page's coordinates. Pure geometry, no DOM. */
import { LANE_MAX_COUNT, laneRects, type LaneSettings } from './canvasLanes'
import { pageBreakLabel, pageOffsetY } from './pageStack'

const LABEL_FONT = 26
const LABEL_GAP = 14
const LABEL_CHAR_WIDTH = 0.6
const LABEL_MIN_WIDTH = 140
const LABEL_SLACK = 10

export type LabelBox = { x: number; y: number; width: number; height: number }

/** The page-break label of page `index` (the text above its sheet in the scroll layout), generously sized so a double-click near it counts. */
export function pageLabelBox(index: number, active: number, stride: number, name?: string): LabelBox {
  const width = Math.max(LABEL_MIN_WIDTH, pageBreakLabel(index, name).length * LABEL_FONT * LABEL_CHAR_WIDTH) + LABEL_SLACK * 2
  const bottom = pageOffsetY(index, active, stride) - LABEL_GAP + LABEL_SLACK
  return { x: -LABEL_SLACK, y: bottom - LABEL_FONT - LABEL_SLACK * 2, width, height: LABEL_FONT + LABEL_SLACK * 2 }
}

const inside = (box: LabelBox, point: { x: number; y: number }) => point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.height

/** The page whose label is under `point`, or null. */
export function pageLabelAt(point: { x: number; y: number }, active: number, count: number, stride: number, nameOf: (index: number) => string | undefined): number | null {
  for (let index = 0; index < count; index += 1) if (inside(pageLabelBox(index, active, stride, nameOf(index)), point)) return index
  return null
}

/** The lane name slot (0-based, as in LaneSettings.names) whose header is under `point`, or null. */
export function laneHeaderAt(lanes: LaneSettings | undefined, sheetWidth: number, sheetHeight: number, baseHeight: number, frameWidth: number, point: { x: number; y: number }): number | null {
  for (const rect of laneRects(lanes, sheetWidth, sheetHeight, baseHeight, frameWidth)) if (inside(rect.header, point)) return rect.index
  return null
}

/** The names list with lane `index` set to `value` (padded to the maximum lane count, as the lane settings panel does). */
export function laneNamesWith(lanes: LaneSettings | undefined, index: number, value: string): string[] {
  const stored: unknown = lanes?.names
  const next: string[] = Array.isArray(stored) ? stored.map((name) => (typeof name === 'string' ? name : '')) : []
  while (next.length < LANE_MAX_COUNT) next.push('')
  next[index] = value
  return next
}
