/**
 * The "Pages" field of the multi-page exports (round 16, #406): "All", "Current", or a list like "2-4, 7".
 * Pure parsing only; the exports render just the chosen pages and keep the original page numbers in file names and PDF footers.
 */

export type PageRangeResult = { ok: true; indices: number[] } | { ok: false; reason: string }

/** The text the quick chips put into the field. */
export const PAGE_RANGE_ALL = 'All'
export const PAGE_RANGE_CURRENT = 'Current page'

/** Shown when the text is not a list of numbers. */
export const PAGE_RANGE_JUNK_REASON = 'Use numbers like 2-4, 7'

export function pageRangeOutOfRangeReason(pageCount: number): string {
  return `Pages 1-${Math.max(1, Math.floor(pageCount))} only`
}

/**
 * Parses the field into 0-based, sorted, unique page indices. Empty text and "all" mean every page; "current" (or "current page")
 * means `currentIndex`. Spaces, an en dash or hyphen, and reversed ranges ("4-2" is 2, 3, 4) are accepted; commas or semicolons separate items.
 */
export function parsePageRange(text: string, pageCount: number, currentIndex: number): PageRangeResult {
  const count = Math.max(1, Math.floor(pageCount))
  const all = Array.from({ length: count }, (_, index) => index)
  const clean = text.replace(/\s+/g, ' ').trim().toLowerCase()
  if (clean === '' || clean === 'all') return { ok: true, indices: all }
  if (clean === 'current' || clean === 'current page') return { ok: true, indices: [Math.min(count - 1, Math.max(0, Math.floor(currentIndex)))] }
  const tokens = clean.split(/[,;]/).map((token) => token.trim()).filter((token) => token !== '')
  if (tokens.length === 0) return { ok: false, reason: PAGE_RANGE_JUNK_REASON }
  const picked = new Set<number>()
  let outOfRange = false
  for (const token of tokens) {
    const match = /^(\d{1,9})(?:\s*[-–—]\s*(\d{1,9}))?$/.exec(token)
    if (!match) return { ok: false, reason: PAGE_RANGE_JUNK_REASON }
    const first = Number(match[1])
    const last = match[2] === undefined ? first : Number(match[2])
    const low = Math.min(first, last)
    const high = Math.max(first, last)
    if (low < 1 || high > count) { outOfRange = true; continue }
    for (let page = low; page <= high; page += 1) picked.add(page - 1)
  }
  if (outOfRange) return { ok: false, reason: pageRangeOutOfRangeReason(count) }
  return { ok: true, indices: [...picked].sort((a, b) => a - b) }
}
