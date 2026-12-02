/**
 * #408 Copy page to a new diagram: the document to store for a diagram that holds only one page of another.
 * Pure (no DOM, no storage). The page keeps its items (same ids, so connectors and groups stay valid), its name and the diagram-level page settings
 * (page size, board, sketchy, canvas / template, lanes, marks, layout, sheet colour and height). The source document is never changed.
 */
import { DEFAULT_DOCUMENT_TITLE, MAX_TITLE_LENGTH, cleanTitle, createDocument, documentPageCount, type InkPadDocument } from './documentFormat'

/** "<title> – <page name>", or "<title> – page n" for an unnamed page. Long titles are shortened so the suffix always fits. */
export function pageCopyTitle(title: string, pageIndex: number, pageName?: string): string {
  const suffix = ` – ${pageName?.trim() ? pageName.trim() : `page ${pageIndex + 1}`}`.slice(0, 60)
  const base = cleanTitle(title || DEFAULT_DOCUMENT_TITLE)
  return cleanTitle(`${base.slice(0, MAX_TITLE_LENGTH - suffix.length).trimEnd()}${suffix}`)
}

/** The one-page document for page `pageIndex` (0-based) of `doc`; null when the page does not exist. Fresh created / edited times, no other pages. */
export function pageCopyDocument(doc: InkPadDocument, pageIndex: number, now: string = new Date().toISOString()): InkPadDocument | null {
  if (!Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= documentPageCount(doc)) return null
  const items = pageIndex === 0 ? doc.items : doc.pages?.[pageIndex - 1]?.items
  if (!items) return null
  const name = doc.pageNames?.[pageIndex] ?? ''
  const { sketchy, ...page } = doc.page
  return createDocument({
    ...page,
    ...(sketchy ? { sketchy: true } : {}),
    title: pageCopyTitle(doc.title, pageIndex, name),
    items,
    pageNames: [name],
  }, now)
}
