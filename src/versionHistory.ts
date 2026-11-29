import { DEFAULT_DOCUMENT_TITLE, MAX_TITLE_LENGTH, cleanTitle, documentItemCount, documentPageCount, parseDocument } from './documentFormat'

/**
 * Local version history (#405): a few earlier copies of each diagram, kept in this browser's IndexedDB so an autosaved mistake can be
 * undone after the diagram was closed. Best effort only: every failure is swallowed, and a version is never written inside the save
 * path or while the pen is down. The record text is stringifyDocument output, or the storage's own raw text for a diagram this version only partly reads.
 * No React and no DOM; IndexedDB, the clock and the scheduler are injected.
 */

export type VersionKind = 'browser' | 'device' | 'drive'
export type VersionReason = 'opened' | 'autosave' | 'before-restore'

export type VersionMeta = {
  /** `${storageKind}:${docId}` */
  key: string
  id: string
  savedAt: string
  bytes: number
  pageCount: number
  itemCount: number
  title: string
  reason: VersionReason
}
export type VersionRecord = VersionMeta & { /** stringifyDocument output, never re-sanitised. */ text: string }

export type VersionStore = {
  put(record: VersionRecord): Promise<void>
  get(id: string): Promise<VersionRecord | null>
  remove(ids: string[]): Promise<void>
  /** Versions without their text; one diagram's when a key is given, otherwise all. */
  listMeta(key?: string): Promise<VersionMeta[]>
}

export const VERSION_MIN_INTERVAL_MS = 10 * 60 * 1000
export const VERSION_MAX_PER_DIAGRAM = 30
export const VERSION_MAX_BYTES_PER_DIAGRAM = 20 * 1024 * 1024
export const VERSION_MAX_BYTES_TOTAL = 150 * 1024 * 1024

export const versionKey = (kind: VersionKind, docId: string) => `${kind}:${docId}`

/** The time of the last edit is stored in the text; it alone does not make a different version. */
const withoutEditTime = (text: string) => text.replace(/"updatedAt":"[^"]*"/, '"updatedAt":""')
export const sameVersionContent = (a: string, b: string) => a === b || withoutEditTime(a) === withoutEditTime(b)

const byNewest = (a: VersionMeta, b: VersionMeta) => (a.savedAt < b.savedAt ? 1 : a.savedAt > b.savedAt ? -1 : a.id < b.id ? 1 : a.id > b.id ? -1 : 0)

/** Newest first. */
export const sortVersions = <T extends VersionMeta>(versions: readonly T[]): T[] => [...versions].sort(byNewest)

/** An autosave version is due when the newest one is at least ten minutes old (or there is none). */
export function autosaveDue(newestSavedAtMs: number | null, nowMs: number): boolean {
  return newestSavedAtMs === null || !Number.isFinite(newestSavedAtMs) || nowMs - newestSavedAtMs >= VERSION_MIN_INTERVAL_MS
}

type PruneLimits = { perDiagram: number; bytesPerDiagram: number; total: number }
const DEFAULT_LIMITS: PruneLimits = { perDiagram: VERSION_MAX_PER_DIAGRAM, bytesPerDiagram: VERSION_MAX_BYTES_PER_DIAGRAM, total: VERSION_MAX_BYTES_TOTAL }

/**
 * Which versions to delete. Per diagram the oldest go first until at most 30 versions and 20 MB remain; then, while all together are
 * over 150 MB, the oldest versions of the diagrams go on being deleted, keeping each diagram's newest for last. The total is a hard cap:
 * when only newest versions are left and the total is still over, those go too, oldest first, except the diagram open right now (openKey).
 */
export function planPrune(all: readonly VersionMeta[], limits: PruneLimits = DEFAULT_LIMITS, openKey: string | null = null): string[] {
  const groups = new Map<string, VersionMeta[]>()
  for (const version of all) groups.set(version.key, [...(groups.get(version.key) ?? []), version])
  const remove = new Set<string>()
  const newestIds = new Set<string>()
  for (const versions of groups.values()) {
    const sorted = sortVersions(versions)
    newestIds.add(sorted[0].id)
    let count = 0
    let bytes = 0
    for (const [index, version] of sorted.entries()) {
      count += 1
      bytes += version.bytes
      if (index > 0 && (count > limits.perDiagram || bytes > limits.bytesPerDiagram)) { remove.add(version.id); count -= 1; bytes -= version.bytes }
    }
  }
  let total = all.filter((version) => !remove.has(version.id)).reduce((sum, version) => sum + version.bytes, 0)
  if (total > limits.total) {
    const candidates = all.filter((version) => !remove.has(version.id) && !newestIds.has(version.id)).sort((a, b) => -byNewest(a, b))
    for (const version of candidates) {
      if (total <= limits.total) break
      remove.add(version.id)
      total -= version.bytes
    }
    if (total > limits.total) {
      // hard cap: the newest versions of the other diagrams (oldest first) go too; the open diagram's versions stay
      const rest = all.filter((version) => !remove.has(version.id) && version.key !== openKey).sort((a, b) => -byNewest(a, b))
      for (const version of rest) {
        if (total <= limits.total) break
        remove.add(version.id)
        total -= version.bytes
      }
    }
  }
  return [...remove]
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const two = (n: number) => String(n).padStart(2, '0')
/** "29 Nov 10:32" in the viewer's local time. */
export function versionStamp(savedAt: string): string {
  const date = new Date(savedAt)
  if (Number.isNaN(date.getTime())) return savedAt
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${two(date.getHours())}:${two(date.getMinutes())}`
}

/** "<title> (version 29 Nov 10:32)"; a long title is shortened so the suffix always fits. */
export function versionCopyTitle(title: string, savedAt: string): string {
  const suffix = ` (version ${versionStamp(savedAt)})`
  const base = cleanTitle(title || DEFAULT_DOCUMENT_TITLE)
  return `${base.slice(0, Math.max(1, MAX_TITLE_LENGTH - suffix.length)).trimEnd()}${suffix}`
}

export const REASON_LABELS: Record<VersionReason, string> = { opened: 'Opened', autosave: 'Autosave', 'before-restore': 'Before restore' }

/** The summary figures of a text; zeros when it cannot be read (the version is still kept). */
function describeText(text: string): { title: string; pageCount: number; itemCount: number } {
  try {
    const parsed = parseDocument(text)
    if (parsed.ok) return { title: parsed.document.title, pageCount: documentPageCount(parsed.document), itemCount: documentItemCount(parsed.document) }
  } catch { /* fall through */ }
  return { title: DEFAULT_DOCUMENT_TITLE, pageCount: 1, itemCount: 0 }
}

export function createMemoryVersionStore(): VersionStore {
  const records = new Map<string, VersionRecord>()
  const strip = ({ text: _text, ...meta }: VersionRecord): VersionMeta => meta
  return {
    async put(record) { records.set(record.id, { ...record }) },
    async get(id) { const found = records.get(id); return found ? { ...found } : null },
    async remove(ids) { for (const id of ids) records.delete(id) },
    async listMeta(key) { return [...records.values()].filter((record) => key === undefined || record.key === key).map(strip) },
  }
}

const DB_NAME = 'inkpad-versions'
const DB_VERSION = 1
const TEXT_STORE = 'versions'
const META_STORE = 'meta'

/** A separate IndexedDB database. Text and summary are kept in two stores so listing never reads every text. Memory where IndexedDB is missing. */
export function createIndexedDbVersionStore(): VersionStore {
  if (typeof indexedDB === 'undefined') return createMemoryVersionStore()
  let opened: Promise<IDBDatabase> | null = null
  const open = () => (opened ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(TEXT_STORE)) db.createObjectStore(TEXT_STORE, { keyPath: 'id' })
      if (!db.objectStoreNames.contains(META_STORE)) db.createObjectStore(META_STORE, { keyPath: 'id' }).createIndex('key', 'key')
    }
    request.onsuccess = () => {
      const db = request.result
      // another tab upgrading the database, or the browser closing the connection: drop it and open a fresh one next time
      db.onversionchange = () => { try { db.close() } catch { /* ignore */ } opened = null }
      db.onclose = () => { opened = null }
      resolve(db)
    }
    request.onerror = () => { opened = null; reject(request.error ?? new Error('Could not open the version store.')) }
    request.onblocked = () => { opened = null; reject(new Error('The version store is blocked by another tab.')) }
  }))
  const run = async <T,>(mode: IDBTransactionMode, work: (tx: IDBTransaction) => IDBRequest<T> | null): Promise<T | undefined> => {
    const db = await open()
    return new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction([TEXT_STORE, META_STORE], mode)
      const request = work(tx)
      tx.oncomplete = () => resolve(request?.result)
      tx.onerror = () => reject(tx.error ?? request?.error ?? new Error('Version store failed.'))
      tx.onabort = () => reject(tx.error ?? new Error('Version store aborted.'))
    })
  }
  return {
    async put(record) {
      const { text: _text, ...meta } = record
      await run('readwrite', (tx) => { tx.objectStore(META_STORE).put(meta); return tx.objectStore(TEXT_STORE).put(record) })
    },
    async get(id) { return ((await run('readonly', (tx) => tx.objectStore(TEXT_STORE).get(id))) as VersionRecord | undefined) ?? null },
    async remove(ids) {
      if (ids.length === 0) return
      await run('readwrite', (tx) => { for (const id of ids) { tx.objectStore(META_STORE).delete(id); tx.objectStore(TEXT_STORE).delete(id) } return null })
    },
    async listMeta(key) {
      const found = await run('readonly', (tx) => (key === undefined ? tx.objectStore(META_STORE).getAll() : tx.objectStore(META_STORE).index('key').getAll(key)))
      return (found ?? []) as VersionMeta[]
    },
  }
}

export type VersionKeeperDeps = {
  store: VersionStore
  now: () => number
  /** Runs `work` later, off the save path (setTimeout or idle callback). */
  schedule: (work: () => void) => void
  /** True while the pen or touch is drawing; the write then waits. */
  isInputActive?: () => boolean
  randomId?: () => string
  /** The key of the diagram open right now (see versionKey): its versions are the last to go when the shared cap is hit. */
  openKey?: () => string | null
  /** navigator.storage.estimate, best effort: no new version is taken while the origin is more than 80% full. */
  estimate?: () => Promise<{ usage?: number; quota?: number } | undefined>
  /** A write that has not finished after this long stops holding its key (default 30 s). */
  busyTimeoutMs?: number
  totalLimit?: number
}

export const isQuotaError = (error: unknown): boolean => Boolean(error) && typeof error === 'object' && ((error as { name?: unknown }).name === 'QuotaExceededError' || (error as { code?: unknown }).code === 22)
export const STORAGE_FULL_FRACTION = 0.8

type Job = { key: string }

/** Keeps the policy: a version when a diagram is opened, then at most one per ten minutes on a successful save. Never throws. */
export function createVersionKeeper(deps: VersionKeeperDeps) {
  const { store, now, schedule } = deps
  const randomId = deps.randomId ?? (() => Math.random().toString(36).slice(2, 8))
  const totalLimit = deps.totalLimit ?? VERSION_MAX_BYTES_TOTAL
  const limits: PruneLimits = { ...DEFAULT_LIMITS, total: totalLimit }
  const lastTaken = new Map<string, number>()
  const busy = new Set<string>()
  /** Versions scheduled but not written yet: a rename moves their key so they are not written under the old one. */
  const pending = new Set<Job>()

  const prune = async (cap: number) => {
    const remove = planPrune(await store.listMeta(), { ...limits, total: cap }, deps.openKey?.() ?? null)
    if (remove.length > 0) await store.remove(remove)
  }

  const storageTooFull = async (): Promise<boolean> => {
    try {
      const estimate = await deps.estimate?.()
      return Boolean(estimate?.usage && estimate.quota && estimate.usage > estimate.quota * STORAGE_FULL_FRACTION)
    } catch { return false }
  }

  const take = async (job: Job, getText: () => string | Promise<string>, reason: VersionReason): Promise<boolean> => {
    try {
      const newest = sortVersions(await store.listMeta(job.key))[0] ?? null
      if (reason === 'autosave' && newest) {
        const newestAt = Date.parse(newest.savedAt)
        if (!autosaveDue(newestAt, now())) {
          if (Number.isFinite(newestAt)) lastTaken.set(job.key, newestAt) // later saves are then cheap, with no stringify
          return false
        }
      }
      if (reason !== 'before-restore' && await storageTooFull()) return false
      const text = await getText()
      if (newest) {
        const previous = await store.get(newest.id)
        if (previous && sameVersionContent(previous.text, text)) return false
      }
      const stamp = now()
      const record: VersionRecord = { key: job.key, id: `${String(stamp).padStart(14, '0')}-${randomId()}`, savedAt: new Date(stamp).toISOString(), text, bytes: text.length, ...describeText(text), reason }
      try {
        await store.put(record)
      } catch (error) {
        // the origin is full (the drawings share it): make room, but never retry this write
        if (isQuotaError(error)) { try { await prune(Math.floor(totalLimit / 2)) } catch { /* ignore */ } }
        return false
      }
      lastTaken.set(record.key, stamp)
      await prune(totalLimit)
      return true
    } catch {
      return false // versions are best effort: a full disk or a blocked store must never reach the person
    }
  }

  const later = (initialKey: string, getText: () => string | Promise<string>, reason: VersionReason) => {
    const job: Job = { key: initialKey }
    pending.add(job)
    const run = () => {
      try {
        if (deps.isInputActive?.()) { schedule(run); return }
        pending.delete(job)
        const key = job.key
        if (busy.has(key)) return
        busy.add(key)
        let timer: ReturnType<typeof setTimeout> | undefined
        const guard = new Promise<boolean>((resolve) => { timer = setTimeout(() => resolve(false), deps.busyTimeoutMs ?? 30_000) })
        void Promise.race([take(job, getText, reason), guard]).finally(() => { clearTimeout(timer); busy.delete(key) })
      } catch { pending.delete(job) }
    }
    try { schedule(run) } catch { pending.delete(job) }
  }

  return {
    /** A stored diagram was opened with this text (it may come from the storage's raw text, hence async). */
    opened(kind: VersionKind, docId: string | null, getText: () => string | Promise<string>) {
      if (!docId) return
      later(versionKey(kind, docId), getText, 'opened')
    },
    /** A save succeeded. Cheap when a version was taken less than ten minutes ago. */
    saved(kind: VersionKind, docId: string | null, getText: () => string | Promise<string>) {
      if (!docId) return
      const key = versionKey(kind, docId)
      const last = lastTaken.get(key)
      if (last !== undefined && !autosaveDue(last, now())) return
      later(key, getText, 'autosave')
    },
    /** A device file was renamed or moved: its versions follow it, and a version still waiting to be written goes under the new key. */
    async rekey(kind: VersionKind, fromId: string, toId: string): Promise<void> {
      const from = versionKey(kind, fromId)
      const to = versionKey(kind, toId)
      for (const job of pending) if (job.key === from) job.key = to
      const last = lastTaken.get(from)
      if (last !== undefined) lastTaken.set(to, last)
      lastTaken.delete(from)
      try {
        for (const meta of await store.listMeta(from)) {
          const record = await store.get(meta.id)
          if (record) await store.put({ ...record, key: to })
        }
      } catch { /* ignore */ }
    },
    /** A device folder was renamed or moved: every key below it follows. */
    async rekeyPrefix(kind: VersionKind, fromFolder: string, toFolder: string): Promise<void> {
      const from = `${versionKey(kind, fromFolder)}/`
      const to = `${versionKey(kind, toFolder)}/`
      const swap = (key: string) => to + key.slice(from.length)
      for (const job of pending) if (job.key.startsWith(from)) job.key = swap(job.key)
      for (const [key, last] of [...lastTaken]) if (key.startsWith(from)) { lastTaken.set(swap(key), last); lastTaken.delete(key) }
      try {
        for (const meta of await store.listMeta()) {
          if (!meta.key.startsWith(from)) continue
          const record = await store.get(meta.id)
          if (record) await store.put({ ...record, key: swap(meta.key) })
        }
      } catch { /* ignore */ }
    },
    /** This diagram's versions, newest first; empty when the store cannot be read. */
    async list(kind: VersionKind, docId: string): Promise<VersionMeta[]> {
      try { return sortVersions(await store.listMeta(versionKey(kind, docId))) } catch { return [] }
    },
    async text(id: string): Promise<string | null> {
      try { return (await store.get(id))?.text ?? null } catch { return null }
    },
  }
}
export type VersionKeeper = ReturnType<typeof createVersionKeeper>
