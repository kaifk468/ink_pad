/**
 * Pure helpers for the page size picker (round 13): the tile list, labels, the portrait / landscape switch and the custom
 * width / height input. Rendering is in app/PageSizePicker.tsx; nothing here touches the document or the canvas.
 */
import {
  CUSTOM_HEIGHT_MAX, CUSTOM_HEIGHT_MIN, CUSTOM_STEP, CUSTOM_WIDTH_MAX, CUSTOM_WIDTH_MIN, PAGE_SIZES, defaultOrient, knownPageSize, normalizeCustom,
  normalizeOrient, pageSizeDims, pageSizeLabel, type PageOrient, type PageSizeWord, type PageSpec, type SheetSize,
} from './pageSize'
import { SHEET_HEIGHT, SHEET_WIDTH } from './viewport'

/** 'current' is the standard page (2500 wide, growing); the others are the fixed size words. */
export type PageTileId = 'current' | PageSizeWord
/** What the picker shows as chosen. `size` undefined = Current. `orient` only for paper sizes, `custom` only for custom. */
export type PageChoice = { size?: PageSizeWord; orient?: PageOrient; custom?: SheetSize }
export type PageTile = { id: PageTileId; label: string; dims: SheetSize; /** "A4 · 1240 × 1754" */ caption: string; /** "1240 × 1754" */ sub: string; /** Desktop caption in words people know: "210 × 297 mm", "16:9", "Grows" */ hint: string; selected: boolean }

/** Tile order in every picker. */
export const PAGE_TILE_IDS: PageTileId[] = ['current', 'wide', 'a4', 'a5', 'letter', 'slide', 'slide43', 'tall', 'custom']

/** Words that find the Page section in the menu search. */
export const PAGE_PICKER_KEYWORDS = 'page size paper sheet current standard wide a4 a5 letter slide slides 16:9 4:3 tall custom width height portrait landscape orientation print'
export const PAGE_LAYOUT_KEYWORDS = 'page layout vertical scroll continuous stack separate pages one at a time long notes'

export type CustomAxis = 'width' | 'height'
export const CUSTOM_LIMITS: Record<CustomAxis, { min: number; max: number }> = {
  width: { min: CUSTOM_WIDTH_MIN, max: CUSTOM_WIDTH_MAX },
  height: { min: CUSTOM_HEIGHT_MIN, max: CUSTOM_HEIGHT_MAX },
}

/** The choice a stored page spec shows (a size word from a newer InkPad is the standard page). */
export function pageChoiceOf(spec: PageSpec | undefined): PageChoice {
  const size = knownPageSize(spec?.size)
  if (!size) return {}
  if (size === 'custom') return { size, custom: normalizeCustom(spec) }
  return { size, orient: normalizeOrient(size, spec?.orient) }
}

/** Orientation applies to paper and slide sizes; not to Current or Custom. */
export function hasOrientation(size: PageSizeWord | undefined): boolean {
  return size !== undefined && size !== 'custom'
}

export function pageTileLabel(id: PageTileId): string {
  return id === 'current' ? 'Current' : id === 'custom' ? 'Custom' : PAGE_SIZES[id].label
}

/** Size of a tile: the selected tile shows the actual orientation / custom size, the others their default. */
export function pageTileDims(id: PageTileId, choice: PageChoice = {}): SheetSize {
  if (id === 'current') return { width: SHEET_WIDTH, height: SHEET_HEIGHT }
  const selected = (choice.size ?? 'current') === id
  if (id === 'custom') return normalizeCustom(selected ? choice.custom : undefined)
  return pageSizeDims(id, selected ? choice.orient : undefined)
}

const PAPER_HINTS: Partial<Record<PageTileId, [number, number, string]>> = { a4: [210, 297, 'mm'], a5: [148, 210, 'mm'], letter: [8.5, 11, 'in'] }

/** Desktop tile caption (round 11 UI): paper in mm / inches following the shown orientation, slides as a ratio, the rest in a word. */
export function pageTileHint(id: PageTileId, dims: SheetSize): string {
  const paper = PAPER_HINTS[id]
  if (paper) {
    const [short, long, unit] = paper
    return dims.width > dims.height ? `${long} × ${short} ${unit}` : `${short} × ${long} ${unit}`
  }
  if (id === 'slide') return dims.width >= dims.height ? '16:9' : '9:16'
  if (id === 'slide43') return dims.width >= dims.height ? '4:3' : '3:4'
  if (id === 'current') return 'Grows'
  if (id === 'wide') return 'Big board'
  if (id === 'tall') return 'Long page'
  return `${dims.width} × ${dims.height}`
}

export function pageTiles(choice: PageChoice = {}): PageTile[] {
  return PAGE_TILE_IDS.map((id) => {
    const dims = pageTileDims(id, choice)
    const sub = `${dims.width} × ${dims.height}`
    const label = pageTileLabel(id)
    return { id, label, dims, sub, hint: pageTileHint(id, dims), caption: `${label} · ${sub}`, selected: (choice.size ?? 'current') === id }
  })
}

/** The choice after tapping a tile: paper sizes start in their default orientation, Custom starts from the sheet that is shown now. */
export function choiceForTile(id: PageTileId, from: PageChoice = {}, shown?: SheetSize): PageChoice {
  if (id === 'current') return {}
  if (id === 'custom') return { size: 'custom', custom: normalizeCustom(from.size === 'custom' ? from.custom : shown) }
  return { size: id, orient: defaultOrient(id) }
}

/** The choice after the Portrait / Landscape switch (ignored when the size has no orientation). */
export function choiceWithOrient(choice: PageChoice, orient: PageOrient): PageChoice {
  return hasOrientation(choice.size) ? { size: choice.size, orient } : choice
}

/**
 * A typed custom width or height. Returns the whole number (a multiple of 10, inside the limits) or null when the text is not a
 * number (empty, letters, negative, NaN); a null input is never applied. Numbers outside the limits are clamped.
 */
export function parseCustomInput(text: string, axis: CustomAxis): number | null {
  const trimmed = text.trim()
  if (!/^\d{1,7}(\.\d+)?$/.test(trimmed)) return null
  const value = Number(trimmed)
  if (!Number.isFinite(value)) return null
  const { min, max } = CUSTOM_LIMITS[axis]
  return Math.max(min, Math.min(max, Math.round(value / CUSTOM_STEP) * CUSTOM_STEP))
}

/** The choice after an edited custom field, or null when the text is invalid or changes nothing (so nothing is applied). */
export function choiceWithCustomAxis(choice: PageChoice, axis: CustomAxis, text: string): PageChoice | null {
  if (choice.size !== 'custom') return null
  const value = parseCustomInput(text, axis)
  const current = normalizeCustom(choice.custom)
  if (value === null || value === current[axis]) return null
  return { size: 'custom', custom: { ...current, [axis]: value } }
}

/** "A4 portrait", "Slide 16:9 landscape", "Custom 1000 × 1000", or "Current". */
export function pageChoiceLabel(choice: PageChoice): string {
  return choice.size ? pageSizeLabel(choice.size, choice.orient, choice.custom) : 'Current'
}

/** The short summary of a collapsed Page section. */
export function pageSummary(spec: PageSpec | undefined, layout?: string): string {
  const size = pageChoiceLabel(pageChoiceOf(spec))
  return layout === 'scroll' ? `${size} · Scroll` : size
}

/** The notice under the Page picker while content keeps the sheet larger than the chosen size. */
export function enlargedNotice(spec: PageSpec | undefined): string {
  return `Some content is outside ${pageChoiceLabel(pageChoiceOf(spec))}; the page stays larger until you move it.`
}

/** Arguments for App's setPageSize for a choice. */
export function setPageSizeArgs(choice: PageChoice): [PageSizeWord | undefined, PageOrient | undefined, { width: number; height: number } | undefined] {
  return [choice.size, choice.orient, choice.size === 'custom' ? normalizeCustom(choice.custom) : undefined]
}

/** Preview rectangle of a tile inside a w x h box: proportional to the sheet, centred, at most (w - 2 * pad) wide and (h - 2 * pad) high. */
export function pagePreviewRect(dims: SheetSize, w = 72, h = 48, pad = 4): { x: number; y: number; width: number; height: number } {
  const scale = Math.min((w - pad * 2) / dims.width, (h - pad * 2) / dims.height)
  const width = Math.round(dims.width * scale * 10) / 10
  const height = Math.round(dims.height * scale * 10) / 10
  return { x: Math.round((w - width) * 5) / 10, y: Math.round((h - height) * 5) / 10, width, height }
}
