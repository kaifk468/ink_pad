import { PAGE_SIZES, isFixedPageSize, knownPageSize, normalizeCustom, type PageSizeWord } from './pageSize'

/**
 * The page fields a Library card needs for its badge: a compact copy of the document's page size and layout.
 * Optional and additive in every library summary; a summary without it simply shows no badge.
 */
export type PageBadgeInfo = { size?: string; orient?: string; width?: number; height?: number; layout?: 'scroll' }

/** The badge fields of a document's `page` (undefined for the standard page, which has no badge). */
export function pageBadgeInfoOf(page: { size?: string; orient?: string; width?: number; height?: number; layout?: string } | undefined | null): PageBadgeInfo | undefined {
  if (!page) return undefined
  const info: PageBadgeInfo = {}
  const size = knownPageSize(page.size)
  if (size) {
    info.size = size
    if (size === 'custom') {
      const dims = normalizeCustom(page)
      info.width = dims.width
      info.height = dims.height
    }
  }
  if (page.layout === 'scroll') info.layout = 'scroll'
  return info.size || info.layout ? info : undefined
}

/** Badge texts, in order: the size ("A4", "Slide 16:9", "Custom 1500 × 1000") then "Scroll". Empty for the standard page. */
export function pageBadgeLabels(info: PageBadgeInfo | undefined | null): string[] {
  if (!info) return []
  const labels: string[] = []
  if (isFixedPageSize(info.size)) {
    const size = knownPageSize(info.size) as PageSizeWord
    if (size === 'custom') {
      const dims = normalizeCustom(info)
      labels.push(`Custom ${dims.width} × ${dims.height}`)
    } else {
      labels.push(PAGE_SIZES[size].label)
    }
  }
  if (info.layout === 'scroll') labels.push('Scroll')
  return labels
}

/** Reads badge info back from untrusted text (a Drive app property); undefined when it is not valid. */
export function parsePageBadgeInfo(text: unknown): PageBadgeInfo | undefined {
  if (typeof text !== 'string' || text.length > 120) return undefined
  try {
    const raw = JSON.parse(text) as Record<string, unknown>
    if (!raw || typeof raw !== 'object') return undefined
    return pageBadgeInfoOf({
      size: typeof raw.size === 'string' ? raw.size : undefined,
      width: typeof raw.width === 'number' ? raw.width : undefined,
      height: typeof raw.height === 'number' ? raw.height : undefined,
      layout: typeof raw.layout === 'string' ? raw.layout : undefined,
    })
  } catch {
    return undefined
  }
}

/** Compact text for a Drive app property (Drive limits key plus value to 124 bytes); undefined when there is no badge. */
export function stringifyPageBadgeInfo(info: PageBadgeInfo | undefined): string | undefined {
  if (!info) return undefined
  const compact: Record<string, unknown> = {}
  if (info.size) compact.size = info.size
  if (info.size === 'custom') { compact.width = info.width; compact.height = info.height }
  if (info.layout) compact.layout = info.layout
  return JSON.stringify(compact)
}

/**
 * #410 Badges known from a diagram that was opened: id -> badge computed from the loaded document (`undefined` = standard page, no badge).
 * Kept in memory only; an older diagram saved before badges existed has no cached badge until its next save, so the Library fills it in from here.
 */
export type LoadedBadges = ReadonlyMap<string, PageBadgeInfo | undefined>

/**
 * The library entries with a missing badge filled in from `loaded`. Only an entry without `page` gets one; `updatedAt` and every other field stay as they are
 * (nothing is saved). Returns the same array when nothing changes.
 */
export function withLoadedBadges<T extends { id: string; page?: PageBadgeInfo }>(entries: T[], loaded: LoadedBadges): T[] {
  if (loaded.size === 0) return entries
  let changed = false
  const next = entries.map((entry) => {
    const info = entry.page ? undefined : loaded.get(entry.id)
    if (!info) return entry
    changed = true
    return { ...entry, page: info }
  })
  return changed ? next : entries
}
