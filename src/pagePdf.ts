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

/** Footer text colour on a white page (Transparent background, or a light board). */
export const PDF_FOOTER_GREY = '#6b7280'
/** The longest diagram title shown in the footer before it is ellipsised. */
export const PDF_FOOTER_TITLE_MAX = 48

/** The footer's page counter, "n / N" (1-based). */
export function pdfFooterCounter(pageIndex: number, pageCount: number): string {
  return `${pageIndex + 1} / ${pageCount}`
}

/** The diagram title for the footer: trimmed, whitespace collapsed, ellipsised past PDF_FOOTER_TITLE_MAX characters. */
export function pdfFooterTitle(title: string): string {
  const clean = title.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/\s+/g, ' ').trim()
  const chars = Array.from(clean)
  return chars.length > PDF_FOOTER_TITLE_MAX ? `${chars.slice(0, PDF_FOOTER_TITLE_MAX - 1).join('').trimEnd()}…` : clean
}

/**
 * The footer's ink: the board's ink on a dark board, mid grey on white (a light board or Transparent background, where the PDF page is white).
 * `boardInk` is the palette ink of a dark board, or null for light / transparent.
 */
export function pdfFooterInk(boardInk: string | null): string {
  return boardInk ?? PDF_FOOTER_GREY
}

const xmlEscape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * The footer as SVG text in sheet units, to be put just before the closing </svg> of a full-sheet page picture (so it is drawn
 * onto the page picture before it is encoded; no PDF font is needed). Title at the left, "n / N" at the right, in the bottom margin.
 */
export function pdfFooterMarkup(sheet: SheetSize, pageIndex: number, pageCount: number, title: string, ink: string): string {
  const fontSize = Math.round(Math.min(18, Math.max(10, sheet.width * 0.0105)) * 10) / 10
  const inset = Math.round(fontSize * 2.4)
  const y = Math.round(sheet.height - fontSize * 1.1)
  const style = `font-family="Helvetica, Arial, sans-serif" font-size="${fontSize}" fill="${ink}"`
  const name = pdfFooterTitle(title)
  return `<g class="pdf-footer" opacity="0.9">${name ? `<text x="${inset}" y="${y}" text-anchor="start" ${style}>${xmlEscape(name)}</text>` : ''}<text x="${Math.round(sheet.width - inset)}" y="${y}" text-anchor="end" ${style}>${pdfFooterCounter(pageIndex, pageCount)}</text></g>`
}

/** Puts the footer into a page picture's SVG; with `markup` empty the SVG is returned untouched. */
export function withPdfFooter(svg: string, markup: string): string {
  if (!markup) return svg
  const end = svg.lastIndexOf('</svg>')
  return end < 0 ? svg : `${svg.slice(0, end)}${markup}${svg.slice(end)}`
}

/** The picture's pixel size for a ratio. */
export function pdfPixelSize(sheet: SheetSize, ratio: number): SheetSize {
  return { width: Math.max(1, Math.round(sheet.width * ratio)), height: Math.max(1, Math.round(sheet.height * ratio)) }
}
