/**
 * Vertical scroll layout (round 14, #337): pure geometry of pages stacked in one column.
 *
 * Every page keeps its own coordinates; the page on screen (the active one) is at offset 0 and page j sits at
 * (j - active) * stride, so nothing stored ever moves. stride = sheet height + gap, gap = the workspace's top and
 * bottom margins + PAGE_GAP_EXTRA, so the drawable margins of two neighbours never overlap.
 */
import type { ViewBounds } from './viewport'

/** Desk between the bottom margin of one page's workspace and the top margin of the next (sheet units). */
export const PAGE_GAP_EXTRA = 48
/** Neighbour sheets (the CSS layer) are drawn this many pages either side of the active one. */
export const SHEET_NEIGHBOUR_RANGE = 3

/** Distance from the top of one page to the top of the next: the sheet plus the gap. `workspace` is workspaceBoundsFor for that sheet. */
export function stackStride(sheetHeight: number, workspace: ViewBounds): number {
  const topMargin = -workspace.y
  const bottomMargin = workspace.y + workspace.height - sheetHeight
  return sheetHeight + topMargin + bottomMargin + PAGE_GAP_EXTRA
}

/** The y offset of page `index` in the coordinates of the active page. */
export function pageOffsetY(index: number, active: number, stride: number): number {
  return (index - active) * stride
}

/** The whole stack (first sheet top to last sheet bottom) in the active page's coordinates. */
export function stackBounds(active: number, count: number, sheetWidth: number, sheetHeight: number, stride: number): ViewBounds {
  const pages = Math.max(1, count)
  return { x: 0, y: 0 - active * stride, width: sheetWidth, height: (pages - 1) * stride + sheetHeight }
}

/** The page a y (active coordinates) belongs to: each page owns its sheet and half of the gap on either side. Clamped to 0..count-1. */
export function pageIndexAtY(y: number, active: number, count: number, sheetHeight: number, stride: number): number {
  const last = Math.max(0, count - 1)
  if (!Number.isFinite(y) || stride <= 0) return Math.max(0, Math.min(last, active))
  const gap = stride - sheetHeight
  const index = Math.floor((y + active * stride + gap / 2) / stride + 1e-9) // 1e-9: a boundary that is only a rounding error away still belongs to the next page
  return Math.max(0, Math.min(last, index))
}

/**
 * The neighbour pages (never the active one) whose workspace band intersects `view` (active coordinates).
 * `workspace` is the active page's workspace; every page shares the sheet, so every band is that rectangle shifted.
 */
export function visibleStackPages(view: ViewBounds, active: number, count: number, _sheetHeight: number, stride: number, workspace: ViewBounds): number[] {
  const out: number[] = []
  if (!(stride > 0) || view.x > workspace.x + workspace.width || view.x + view.width < workspace.x) return out
  // Candidate range from the band maths (padded by one page); the loop checks each band exactly.
  const first = Math.max(0, Math.floor(active + (view.y - workspace.y - workspace.height) / stride) - 1)
  const last = Math.min(count - 1, Math.ceil(active + (view.y + view.height - workspace.y) / stride) + 1)
  for (let index = first; index <= last; index += 1) {
    if (index === active) continue
    const top = pageOffsetY(index, active, stride) + workspace.y
    if (top < view.y + view.height && top + workspace.height > view.y) out.push(index)
  }
  return out
}

/**
 * Pages whose CSS sheet (and page-break label) is drawn: within SHEET_NEIGHBOUR_RANGE of the active page, the active page included
 * (its copy sits under the real sheet layer, so a page switch never leaves a gap before React has rendered the new set).
 */
export function stackSheetPages(active: number, count: number, range = SHEET_NEIGHBOUR_RANGE): number[] {
  const out: number[] = []
  for (let index = Math.max(0, active - range); index <= Math.min(count - 1, active + range); index += 1) out.push(index)
  return out
}

/**
 * The offsetY change (screen px) that keeps the screen unchanged when page `target` becomes the active one: the origin of the coordinates
 * moves down by the page's offset, so a point at active y is at y - offset afterwards and screen = offsetY + scale * y needs offsetY + scale * offset.
 */
export function activeSwitchShift(target: number, active: number, stride: number, scale: number): number {
  return (target - active) * stride * scale
}

/** "Page 3 of 7" for the transient pill. */
export function pagePillText(index: number, count: number): string {
  return `Page ${index + 1} of ${count}`
}

/** The label above a page's sheet: "Page 2" or "Page 2 · Name". */
export function pageBreakLabel(index: number, name?: string): string {
  const trimmed = name?.trim()
  return trimmed ? `Page ${index + 1} · ${trimmed}` : `Page ${index + 1}`
}

/**
 * What the saved page picture (historyCacheRef) depends on besides the active page items, in the scroll layout: the identity of the
 * pages array (a reorder / delete / insert makes a new one), the active index, and the item lists of the neighbours drawn.
 * `null` is the separate-pages layout (nothing extra), so that layout compares exactly as it did before.
 */
export type StackKey = { pages: unknown; page: number; indexes: readonly number[]; items: ReadonlyArray<unknown> }

export function sameStackKey(a: StackKey | null, b: StackKey | null): boolean {
  if (a === null || b === null) return a === b
  if (a.pages !== b.pages || a.page !== b.page || a.indexes.length !== b.indexes.length) return false
  for (let i = 0; i < a.indexes.length; i += 1) if (a.indexes[i] !== b.indexes[i] || a.items[i] !== b.items[i]) return false
  return true
}

/** Colour of the page-break label on the desk around the sheets, per board theme (all readable on that desk, see tests/pageStack.test.mjs). */
export function pageBreakLabelColor(theme: string): string {
  switch (theme) {
    case 'dark': return '#aeb5c2'
    case 'chalk': return '#b7c7bd'
    case 'chalkblack': return '#b4bdb8'
    default: return '#4b505b'
  }
}
