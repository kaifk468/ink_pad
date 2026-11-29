/**
 * #407 Insert page list: the text of one ordinary text item with a line per page ("1. Contents", "2. Requirements", unnamed pages "3. Page 3").
 * Pure (no DOM). The item is placed and undone like any other text insert; it is a plain list, not kept in sync with later page changes.
 */

/** One line per page, in page order. `pageNames[i]` is the name of page i + 1 ('' or missing = unnamed); names are kept on one line. */
export function pageListText(pageNames: readonly (string | undefined)[], pageCount: number): string {
  const lines: string[] = []
  for (let index = 0; index < Math.max(1, Math.floor(pageCount)); index++) {
    const name = (pageNames[index] ?? '').replace(/\s+/g, ' ').trim()
    lines.push(`${index + 1}. ${name || `Page ${index + 1}`}`)
  }
  return lines.join('\n')
}
