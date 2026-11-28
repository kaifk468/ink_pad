import { documentFileName } from './documentFormat'
import type { ZipFile } from './zipStore'

/** Name of the page picture inside the zip: page-1.png, page-2.png ... (1-based, by the page's place in the diagram). */
export function pagePngEntryName(pageIndex: number): string {
  return `page-${pageIndex + 1}.png`
}

/** The zip's download name: `<diagram name>-pages.zip`. */
export function pagesZipFileName(title: string): string {
  return `${documentFileName(title).replace(/\.inkpad$/, '')}-pages.zip`
}

/** Zip entries for the rendered pages (blank pages are skipped and keep their numbers free). */
export function pagePngZipEntries(pages: ReadonlyArray<{ pageIndex: number; png: Uint8Array }>): ZipFile[] {
  return pages.map((page) => ({ name: pagePngEntryName(page.pageIndex), data: page.png }))
}

/** Progress text while the pages are drawn. */
export function pagePngProgressText(done: number, total: number): string {
  return `Rendering page ${Math.min(done + 1, total)} of ${total}…`
}
