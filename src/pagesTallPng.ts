import { documentFileName } from './documentFormat'
import { stackStride } from './pageStack'
import { workspaceBoundsFor } from './viewport'

/**
 * "PNG (all pages, one image)" (round 15, #379): every page of the diagram stacked top to bottom in one tall picture. Pure
 * geometry and naming only; the drawing is done in useDocuments with one page picture at a time.
 */

/** The longest side of the picture, in pixels. */
export const TALL_PNG_MAX_SIDE = 16384
/** The most pixels (width x height) the picture may have. */
export const TALL_PNG_MAX_PIXELS = 16_000_000

/** The download name: `<diagram name>-all-pages.png`. */
export function tallPngFileName(title: string): string {
  return `${documentFileName(title).replace(/\.inkpad$/, '')}-all-pages.png`
}

/** The gap between two stacked pages in sheet units: the scroll layout's gap (workspace margins plus the page-break extra). */
export function tallPngGap(sheet: { width: number; height: number }): number {
  return stackStride(sheet.height, workspaceBoundsFor(sheet.height, sheet.width)) - sheet.height
}

export type TallPngLayout = {
  /** Pixels per sheet unit actually used (the requested scale, or less when scaled to fit). */
  ratio: number
  /** True when the requested scale did not fit the caps and was reduced. */
  scaled: boolean
  /** The picture's size in pixels. */
  width: number
  height: number
  /** One page's size in pixels. */
  pageWidth: number
  pageHeight: number
  /** The top of each page in pixels. */
  tops: number[]
}

/**
 * Where every page goes. `pageCount` is the number of pages stacked (all of them, blank ones too, or just the chosen range; tops[k] is the k-th stacked page). The requested
 * `scale` (1 or 2 pixels per sheet unit) is reduced uniformly when the picture would pass TALL_PNG_MAX_SIDE or TALL_PNG_MAX_PIXELS.
 */
export function tallPngLayout(sheet: { width: number; height: number }, pageCount: number, gap: number, scale: number): TallPngLayout {
  const count = Math.max(1, Math.floor(pageCount))
  const unitWidth = Math.max(1, sheet.width)
  const unitHeight = count * Math.max(1, sheet.height) + (count - 1) * Math.max(0, gap)
  const bySide = TALL_PNG_MAX_SIDE / Math.max(unitWidth, unitHeight)
  const byArea = Math.sqrt(TALL_PNG_MAX_PIXELS / (unitWidth * unitHeight))
  const fit = Math.min(bySide, byArea)
  const scaled = fit < scale
  const ratio = scaled ? fit : scale
  const pageWidth = Math.max(1, Math.floor(sheet.width * ratio))
  const pageHeight = Math.max(1, Math.floor(sheet.height * ratio))
  const step = pageHeight + Math.max(0, Math.floor(gap * ratio))
  const tops = Array.from({ length: count }, (_, index) => index * step)
  // Floors keep the picture inside both caps even after rounding.
  return { ratio, scaled, width: pageWidth, height: tops[count - 1] + pageHeight, pageWidth, pageHeight, tops }
}

/** Width of the thin edge drawn around each stacked page, in pixels at scale 1 (scaled with the picture). */
export const TALL_PNG_EDGE_WIDTH = 2

/** The edge line's width in pixels for a layout ratio (at least 1 pixel). */
export function tallPngEdgeWidth(ratio: number): number {
  return Math.max(1, Math.round(TALL_PNG_EDGE_WIDTH * ratio))
}

/** Progress text while the pages are drawn into the picture. */
export function tallPngProgressText(done: number, total: number): string {
  return `Drawing page ${Math.min(done + 1, total)} of ${total}…`
}

/** What the status says when the picture was reduced. */
export const TALL_PNG_SCALED_TEXT = 'PNG (all pages) scaled to fit'

/** The desktop toast after the export. */
export function tallPngToastText(error: string | null, scaled: boolean): string {
  return error ?? (scaled ? 'PNG downloaded (scaled to fit)' : 'PNG downloaded')
}
