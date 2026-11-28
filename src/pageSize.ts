import type { CanvasItem } from './canvasModel'
import { itemBottom, itemRight, sheetHeightForItems } from './sheetGrowth'
import { SHEET_HEIGHT, SHEET_MIN_HEIGHT, SHEET_WIDTH, WORKSPACE_MARGIN_RATIO } from './viewport'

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

export type EffectiveSheet = SheetSize & { enlarged: boolean }

const extents = new WeakMap<object, { right: number; bottom: number }>()
function extentOf(item: CanvasItem): { right: number; bottom: number } {
  // A finished stroke never changes, so its extent is measured once.
  if (item.kind === 'stroke') {
    let cached = extents.get(item)
    if (!cached) {
      cached = { right: itemRight(item), bottom: itemBottom(item) }
      extents.set(item, cached)
    }
    return cached
  }
  return { right: itemRight(item), bottom: itemBottom(item) }
}

const roundUpStep = (value: number) => Math.ceil(value / ENLARGE_STEP) * ENLARGE_STEP

/**
 * The sheet actually used for a fixed page size: the chosen size, enlarged per axis (rounded up to ENLARGE_STEP) so it holds
 * the content of every page, but only once content passes the chosen size plus the workspace margin. Nothing is moved; `enlarged` tells the UI to say the page stays larger.
 */
export function effectiveSheetSize(chosen: SheetSize, pagesItems: ReadonlyArray<readonly CanvasItem[]>): EffectiveSheet {
  let right = 0
  let bottom = 0
  for (const items of pagesItems) {
    for (const item of items) {
      const extent = extentOf(item)
      if (extent.right > right) right = extent.right
      if (extent.bottom > bottom) bottom = extent.bottom
    }
  }
  // Ink in the workspace margin (5% of the chosen size on each side, where drawing is allowed) does not enlarge the sheet.
  const width = right > chosen.width * (1 + WORKSPACE_MARGIN_RATIO) ? roundUpStep(right) : chosen.width
  const height = bottom > chosen.height * (1 + WORKSPACE_MARGIN_RATIO) ? roundUpStep(bottom) : chosen.height
  return { width, height, enlarged: width > chosen.width || height > chosen.height }
}

/** The sheet of a stored document (for thumbnails of diagrams that are not open): the standard page grown for its content, or the fixed size enlarged for its content. */
export function sheetSizeOfDocument(doc: { page?: PageSpec & { sheetHeight?: number }; items: CanvasItem[]; pages?: Array<{ items: CanvasItem[] }> }): EffectiveSheet {
  const pagesItems = [doc.items, ...(doc.pages ?? []).map((page) => page.items)]
  const page = doc.page ?? {}
  if (!isFixedPageSize(page.size)) {
    let height = SHEET_MIN_HEIGHT
    for (const items of pagesItems) height = Math.max(height, sheetHeightForItems(items, page.sheetHeight ?? SHEET_MIN_HEIGHT))
    return { width: SHEET_WIDTH, height, enlarged: false }
  }
  return effectiveSheetSize(chosenSheetSize(page), pagesItems)
}
