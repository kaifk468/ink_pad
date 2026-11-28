import type { CanvasItem } from './canvasModel'
import { rotatedItemBounds } from './canvasModel'
import { sheetHeightForItems } from './sheetGrowth'
import { SHEET_HEIGHT, SHEET_MAX_HEIGHT, SHEET_MIN_HEIGHT, SHEET_WIDTH, WORKSPACE_MARGIN_RATIO } from './viewport'

/**
 * Page sizes (round 13). A diagram has one page size shared by all its pages. No size = the standard page (2500 wide,
 * 1500 high growing to 3000); every named size is a fixed sheet. Units are sheet units, about 150 per inch.
 */
export type PageSizeWord = 'a4' | 'a5' | 'letter' | 'wide' | 'slide' | 'slide43' | 'tall' | 'custom'
export type PageOrient = 'portrait' | 'landscape'
export type SheetSize = { width: number; height: number }
/** The page settings as stored in a document; unknown words from a newer InkPad stay as they are. */
export type PageSpec = { size?: string; orient?: string; width?: number; height?: number }

export const CUSTOM_WIDTH_MIN = 600
export const CUSTOM_WIDTH_MAX = 5000
export const CUSTOM_HEIGHT_MIN = 600
export const CUSTOM_HEIGHT_MAX = 6000
export const CUSTOM_STEP = 10
/** An enlarged sheet is rounded up to a multiple of this. */
export const ENLARGE_STEP = 50

type SizeInfo = { label: string; portrait: SheetSize; defaultOrient: PageOrient }

/** Portrait dimensions (width < height); landscape swaps them. Custom has no table entry (see normalizeCustom). */
export const PAGE_SIZES: Record<Exclude<PageSizeWord, 'custom'>, SizeInfo> = {
  a4: { label: 'A4', portrait: { width: 1240, height: 1754 }, defaultOrient: 'portrait' },
  a5: { label: 'A5', portrait: { width: 874, height: 1240 }, defaultOrient: 'portrait' },
  letter: { label: 'Letter', portrait: { width: 1275, height: 1650 }, defaultOrient: 'portrait' },
  wide: { label: 'Wide', portrait: { width: 2000, height: 3500 }, defaultOrient: 'landscape' },
  slide: { label: 'Slide 16:9', portrait: { width: 1080, height: 1920 }, defaultOrient: 'landscape' },
  slide43: { label: 'Slide 4:3', portrait: { width: 1200, height: 1600 }, defaultOrient: 'landscape' },
  tall: { label: 'Tall', portrait: { width: 1400, height: 4200 }, defaultOrient: 'portrait' },
}
export const PAGE_SIZE_WORDS: PageSizeWord[] = ['a4', 'a5', 'letter', 'wide', 'slide', 'slide43', 'tall', 'custom']
export const DEFAULT_CUSTOM_SIZE: SheetSize = { width: 1500, height: 1000 }

/** The known size word, or undefined for no size and for words from a newer InkPad (drawn as the standard page). */
export function knownPageSize(size: unknown): PageSizeWord | undefined {
  return typeof size === 'string' && (PAGE_SIZE_WORDS as string[]).includes(size) ? (size as PageSizeWord) : undefined
}

/** True when the spec describes a fixed sheet (a known size word); false for the standard growing page. */
export function isFixedPageSize(size: unknown): boolean {
  return knownPageSize(size) !== undefined
}

export function defaultOrient(size: PageSizeWord): PageOrient {
  return size === 'custom' ? 'portrait' : PAGE_SIZES[size].defaultOrient
}

/** Orientation words other than the two known ones are ignored (the size's default is used). */
export function normalizeOrient(size: PageSizeWord, orient: unknown): PageOrient {
  return orient === 'portrait' || orient === 'landscape' ? orient : defaultOrient(size)
}

/** A custom width / height forced into the limits, a whole number of CUSTOM_STEP. Missing / invalid values use the default. */
export function normalizeCustom(custom?: { width?: unknown; height?: unknown }): SheetSize {
  const fix = (value: unknown, min: number, max: number, fallback: number) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
    return Math.max(min, Math.min(max, Math.round(value / CUSTOM_STEP) * CUSTOM_STEP))
  }
  return {
    width: fix(custom?.width, CUSTOM_WIDTH_MIN, CUSTOM_WIDTH_MAX, DEFAULT_CUSTOM_SIZE.width),
    height: fix(custom?.height, CUSTOM_HEIGHT_MIN, CUSTOM_HEIGHT_MAX, DEFAULT_CUSTOM_SIZE.height),
  }
}

/** Dimensions of a size word in an orientation (custom: exactly its own width / height). */
export function pageSizeDims(size: PageSizeWord, orient?: unknown, custom?: { width?: unknown; height?: unknown }): SheetSize {
  if (size === 'custom') return normalizeCustom(custom)
  const { portrait } = PAGE_SIZES[size]
  return normalizeOrient(size, orient) === 'portrait' ? { ...portrait } : { width: portrait.height, height: portrait.width }
}

/** The chosen sheet of a stored spec: the size's dimensions, or the standard page's first height for no / unknown size. */
export function chosenSheetSize(spec: PageSpec): SheetSize {
  const size = knownPageSize(spec.size)
  return size ? pageSizeDims(size, spec.orient, spec) : { width: SHEET_WIDTH, height: SHEET_HEIGHT }
}

/** The spec to store for a choice: `orient` only when it differs from the default, `width` / `height` only for custom. */
export function pageSpecFor(size: PageSizeWord | undefined, orient?: PageOrient, custom?: { width?: number; height?: number }): PageSpec {
  if (!size) return {}
  if (size === 'custom') return { size, ...normalizeCustom(custom) }
  return orient && orient !== defaultOrient(size) ? { size, orient } : { size }
}

/** The page-size fields of a stored page (the `page` of a document), nothing else. */
export function pageSpecOf(page: PageSpec): PageSpec {
  const spec: PageSpec = {}
  if (page.size !== undefined) spec.size = page.size
  if (page.orient !== undefined) spec.orient = page.orient
  if (page.width !== undefined) spec.width = page.width
  if (page.height !== undefined) spec.height = page.height
  return spec
}

/** The orientation shown for a spec (the stored one, else the size's default). */
export function specOrient(spec: PageSpec): PageOrient | undefined {
  const size = knownPageSize(spec.size)
  return size ? normalizeOrient(size, spec.orient) : undefined
}

/** "A4 portrait", "Slide 16:9 landscape", "Custom 1500 × 1000", "Current (2500 × 1500)". */
export function pageSizeLabel(size: PageSizeWord | undefined, orient?: PageOrient, custom?: { width?: number; height?: number }): string {
  if (!size) return `Current (${SHEET_WIDTH} × ${SHEET_HEIGHT})`
  if (size === 'custom') {
    const dims = normalizeCustom(custom)
    return `Custom ${dims.width} × ${dims.height}`
  }
  return `${PAGE_SIZES[size].label} ${normalizeOrient(size, orient)}`
}

export function pageSpecLabel(spec: PageSpec): string {
  const size = knownPageSize(spec.size)
  return pageSizeLabel(size, size ? normalizeOrient(size, spec.orient) : undefined, spec)
}

/** How far content reaches left of / above the sheet's origin; present only when it passes the 5% workspace margin. */
export type SheetReach = { left: number; top: number }
export type EffectiveSheet = SheetSize & { enlarged: boolean; reach?: SheetReach }

type Extent = { minX: number; minY: number; maxX: number; maxY: number }
const extents = new WeakMap<object, Extent | null>()
/**
 * Where an item reaches on the sheet, measured the way the workspace clamp measures it (ink points and box edges, no pen
 * half-width), so ink clipped to the workspace edge never counts as passing it. Rotated boxes use their rotated bounds;
 * connectors add their bend. Erasers reach nothing.
 */
function extentOf(item: CanvasItem): Extent | null {
  if (item.kind === 'stroke') {
    // A finished stroke never changes, so its extent is measured once.
    let cached = extents.get(item)
    if (cached === undefined) {
      cached = null
      if (!item.erase && item.points.length) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
        for (const point of item.points) {
          if (point.x < minX) minX = point.x
          if (point.x > maxX) maxX = point.x
          if (point.y < minY) minY = point.y
          if (point.y > maxY) maxY = point.y
        }
        cached = { minX, minY, maxX, maxY }
      }
      extents.set(item, cached)
    }
    return cached
  }
  if (item.kind === 'connector') {
    const bend = typeof item.bend === 'number' && Number.isFinite(item.bend) ? Math.abs(item.bend) : 0
    return {
      minX: Math.min(item.start.x, item.end.x) - bend, minY: Math.min(item.start.y, item.end.y) - bend,
      maxX: Math.max(item.start.x, item.end.x) + bend, maxY: Math.max(item.start.y, item.end.y) + bend,
    }
  }
  if (item.kind === 'opaque') return item.box ? { minX: item.box.x, minY: item.box.y, maxX: item.box.x + item.box.width, maxY: item.box.y + item.box.height } : null
  const box = rotatedItemBounds(item)
  return { minX: box.x, minY: box.y, maxX: box.x + box.width, maxY: box.y + box.height }
}

const roundUpStep = (value: number) => Math.ceil(value / ENLARGE_STEP) * ENLARGE_STEP

/** The outer extent of the content of every page (min of the near side, max of the far side); empty content reaches nothing. */
function contentExtent(pagesItems: ReadonlyArray<readonly CanvasItem[]>): Extent {
  const all: Extent = { minX: Infinity, minY: Infinity, maxX: 0, maxY: 0 }
  for (const items of pagesItems) {
    for (const item of items) {
      const extent = extentOf(item)
      if (!extent) continue
      if (extent.minX < all.minX) all.minX = extent.minX
      if (extent.minY < all.minY) all.minY = extent.minY
      if (extent.maxX > all.maxX) all.maxX = extent.maxX
      if (extent.maxY > all.maxY) all.maxY = extent.maxY
    }
  }
  return all
}

/**
 * One axis of a sheet. `chosen` is the size picked, `current` the size in use now (default: chosen), `extent` how far content reaches.
 * Needed = chosen, or the extent rounded up to ENLARGE_STEP once content passes chosen plus the workspace margin. The sheet grows to
 * that only when content lies beyond the current workspace (load, size change, paste, undo, move-to-page); ordinary edits are clamped
 * to the current workspace so they can only shrink it back toward the chosen size. This keeps the size from creeping with every stroke.
 */
export function axisSize(chosen: number, current: number | undefined, extent: number): number {
  const needed = extent <= chosen * (1 + WORKSPACE_MARGIN_RATIO) ? chosen : roundUpStep(extent)
  const now = current ?? chosen
  return Math.max(chosen, extent > now * (1 + WORKSPACE_MARGIN_RATIO) ? needed : Math.min(now, needed))
}

/** Content further left / up than the 5% workspace margin of a sheet (never moved; the workspace reaches out to it). */
function reachOf(extent: Extent, width: number, height: number): SheetReach | undefined {
  const left = Number.isFinite(extent.minX) && -extent.minX > width * WORKSPACE_MARGIN_RATIO ? Math.ceil(-extent.minX) : 0
  const top = Number.isFinite(extent.minY) && -extent.minY > height * WORKSPACE_MARGIN_RATIO ? Math.ceil(-extent.minY) : 0
  return left || top ? { left, top } : undefined
}

/**
 * The sheet actually used for a fixed page size: the chosen size, enlarged per axis (rounded up to ENLARGE_STEP) so it holds
 * the content of every page, but only once content passes the chosen size plus the workspace margin (see axisSize for when it grows
 * and shrinks; pass `current` for ordinary edits). Nothing is moved; `enlarged` tells the UI to say the page stays larger, and
 * `reach` says how far the workspace extends left / up for content in the margin.
 */
export function effectiveSheetSize(chosen: SheetSize, pagesItems: ReadonlyArray<readonly CanvasItem[]>, current?: SheetSize): EffectiveSheet {
  const extent = contentExtent(pagesItems)
  const width = axisSize(chosen.width, current?.width, extent.maxX)
  const height = axisSize(chosen.height, current?.height, extent.maxY)
  const reach = reachOf(extent, width, height)
  return { width, height, enlarged: width > chosen.width || height > chosen.height, ...(reach ? { reach } : {}) }
}

/**
 * The sheet of the standard page: 2500 wide and `height` (it grows by strips up to SHEET_MAX_HEIGHT), enlarged only for content that
 * lies beyond that page's workspace (for example drawn on a Wide page, then switched back), so nothing becomes unreachable.
 * Content of a standard diagram is clamped to its workspace, so default diagrams never change.
 */
export function standardSheetSize(height: number, pagesItems: ReadonlyArray<readonly CanvasItem[]>, current?: SheetSize): EffectiveSheet {
  const extent = contentExtent(pagesItems)
  const width = axisSize(SHEET_WIDTH, current?.width, extent.maxX)
  const sheetHeight = extent.maxY > SHEET_MAX_HEIGHT * (1 + WORKSPACE_MARGIN_RATIO) ? axisSize(SHEET_MAX_HEIGHT, current?.height, extent.maxY) : height
  const reach = reachOf(extent, width, sheetHeight)
  return { width, height: sheetHeight, enlarged: false, ...(reach ? { reach } : {}) }
}

/** The sheet of a stored document (for thumbnails of diagrams that are not open): the standard page grown for its content, or the fixed size enlarged for its content. */
export function sheetSizeOfDocument(doc: { page?: PageSpec & { sheetHeight?: number }; items: CanvasItem[]; pages?: Array<{ items: CanvasItem[] }> }): EffectiveSheet {
  const pagesItems = [doc.items, ...(doc.pages ?? []).map((page) => page.items)]
  const page = doc.page ?? {}
  if (!isFixedPageSize(page.size)) {
    let height = SHEET_MIN_HEIGHT
    for (const items of pagesItems) height = Math.max(height, sheetHeightForItems(items, page.sheetHeight ?? SHEET_MIN_HEIGHT))
    return standardSheetSize(height, pagesItems)
  }
  return effectiveSheetSize(chosenSheetSize(page), pagesItems)
}

/** True when two page specs describe the same size (so a reload keeps the previous object and nothing re-renders or re-saves). */
export function samePageSpec(a: PageSpec, b: PageSpec): boolean {
  return a.size === b.size && a.orient === b.orient && a.width === b.width && a.height === b.height
}

/** The spec of a diagram with no page size; one shared object so opening a default diagram never looks like a change. */
export const EMPTY_PAGE_SPEC: PageSpec = Object.freeze({}) as PageSpec

/** `pageSpecOf(page)`, but the previous object when nothing changed and the shared empty spec for no size. */
export function stablePageSpec(previous: PageSpec, page: PageSpec): PageSpec {
  const next = pageSpecOf(page)
  if (samePageSpec(next, previous)) return previous
  return Object.keys(next).length === 0 ? EMPTY_PAGE_SPEC : next
}
