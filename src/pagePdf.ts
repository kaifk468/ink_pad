import { chosenSheetSize, knownPageSize, normalizeOrient, type PageSpec, type SheetSize } from './pageSize'

/**
 * Page-sized PDF export (round 13, #331): one PDF page per diagram page, in the page's shape. Pure helpers only; the drawing
 * and the PDF file itself are made in useDocuments (with buildPdf from pdfExport).
 */

/** PDF points (1/72 inch) of the paper sizes, portrait. */
export const PAPER_POINTS: Record<string, SheetSize> = {
  a4: { width: 595.28, height: 841.89 },
  a5: { width: 419.53, height: 595.28 },
  letter: { width: 612, height: 792 },
}
/** The longer side of a PDF page of any other size, in points (about A4's height). */
export const PDF_LONG_SIDE = 842
/** Pixel density of a page picture on paper. */
export const PDF_DPI = 150
/** A page picture is kept under this many pixels, so a tablet's canvas memory is never exhausted. */
export const PDF_MAX_PIXELS = 4_000_000
export const PDF_MAX_SIDE = 6000

const round2 = (value: number) => Math.round(value * 100) / 100

/**
 * The PDF page (in points) for a sheet. Paper sizes (A4, A5, Letter) are their real paper size, swapped for landscape; when the
 * sheet was enlarged beyond the chosen size the page grows with it at the same scale. Every other size, and the standard page,
 * keeps the sheet's aspect with the longer side at PDF_LONG_SIDE.
 */
export function pdfPageSize(spec: PageSpec, sheet: SheetSize): SheetSize {
  const size = knownPageSize(spec.size)
  const paper = size ? PAPER_POINTS[size] : undefined
  if (size && paper) {
    const landscape = normalizeOrient(size, spec.orient) === 'landscape'
    const base = landscape ? { width: paper.height, height: paper.width } : paper
    const chosen = chosenSheetSize(spec)
    return { width: round2(base.width * (sheet.width / chosen.width)), height: round2(base.height * (sheet.height / chosen.height)) }
  }
  const long = Math.max(sheet.width, sheet.height, 1)
  const scale = PDF_LONG_SIDE / long
  return { width: round2(sheet.width * scale), height: round2(sheet.height * scale) }
}

/** Pixels per sheet unit for a page picture: PDF_DPI on paper, reduced to stay within PDF_MAX_PIXELS and PDF_MAX_SIDE. */
export function pdfPixelRatio(pdfPage: SheetSize, sheet: SheetSize): number {
  const wanted = (PDF_DPI / 72) * (pdfPage.width / Math.max(1, sheet.width))
  const byArea = Math.sqrt(PDF_MAX_PIXELS / Math.max(1, sheet.width * sheet.height))
  const bySide = PDF_MAX_SIDE / Math.max(1, sheet.width, sheet.height)
  return Math.min(wanted, byArea, bySide)
}

/** The picture's pixel size for a ratio. */
export function pdfPixelSize(sheet: SheetSize, ratio: number): SheetSize {
  return { width: Math.max(1, Math.round(sheet.width * ratio)), height: Math.max(1, Math.round(sheet.height * ratio)) }
}
