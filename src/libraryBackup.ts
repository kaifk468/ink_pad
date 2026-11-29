import { DOCUMENT_FILE_EXTENSION, isLossyParse, parseDocument, stringifyDocument, type InkPadDocument } from './documentFormat'
import type { DocumentSummary, FolderRecord } from './documentStore'
import { sanitizeName, stripCopySuffix, uniqueName } from './deviceStore'
import { cleanFolderName } from './folderTree'
import type { StorageBackend, UnlistedFile } from './storageBackend'
import { scopeBackup } from './restoreSelection'
import { ZIP_MAX_ENTRIES, ZipError, openZip, writeZip } from './zipStore'

/**
 * Library backup and restore (pure logic against the StorageBackend interface; no DOM).
 *
 * A backup is a plain zip `InkPad-backup-<date>.inkpadbackup`:
 *   manifest.json                    format 'inkpad-backup', version 1, date, source, counts, folder tree, one record per diagram
 *   diagrams/<folder>/<sub>/<title>.inkpad   the stored text of each diagram, exactly as the storage holds it
 * Data-safety rules: backing up only reads (never save / remove / move on the source); restoring never calls remove or
 * deleteFolder, never overwrites unless asked and the backup is strictly newer, and running it twice adds nothing.
 */

export const BACKUP_FORMAT = 'inkpad-backup'
export const BACKUP_VERSION = 1
export const BACKUP_EXTENSION = '.inkpadbackup'
export const MANIFEST_NAME = 'manifest.json'
export const NEWER_INKPAD_MESSAGE = 'Saved by a newer InkPad — update InkPad to restore it; it stays in the backup.'

const MAX_DIAGRAMS = 100_000
const MAX_PATH_DEPTH = 24
const MAX_NAME_CHARS = 300

export type BackupIssue = { title: string; reason: string }
export type BackupDiagramRecord = { file: string; path: string[]; title: string; updatedAt: string; createdAt?: string; starred?: boolean; pageCount?: number }
export type BackupFolderRecord = { path: string[]; createdAt: string }
export type BackupManifest = {
  format: typeof BACKUP_FORMAT
  version: number
  createdAt: string
  app: 'InkPad'
  source: { kind: string; label: string }
  counts: { folders: number; diagrams: number; failed: number }
  folders: BackupFolderRecord[]
  diagrams: BackupDiagramRecord[]
  failed: BackupIssue[]
  /** Round 14, additive: present only on a one-folder backup. `folder` is that folder's FULL path (see BackupOptions.folderId). Older readers ignore it. */
  scope?: { folder: string[] }
}
export type BackupReport = {
  folders: number
  diagrams: number
  failed: BackupIssue[]
  /** Diagrams stored as they are because this InkPad cannot fully read them (newer format, damaged parts). */
  keptAsIs: BackupIssue[]
  verified: boolean
}

const defaultYield = () => new Promise<void>((resolve) => { setTimeout(resolve, 0) })
const defaultSleep = (ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms) })
const errorMessage = (error: unknown, fallback = 'Unknown error') => (error instanceof Error && error.message ? error.message : fallback)

/** `InkPad-backup-2026-11-28.inkpadbackup` (local date); a one-folder backup is `InkPad-backup-<folder>-2026-11-28.inkpadbackup`. */
export function backupFileName(date: Date = new Date(), folderName?: string): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const part = folderName ? `-${sanitizeName(folderName, 'Folder').slice(0, 60).replace(/\.+$/, '').trim() || 'Folder'}` : ''
  return `InkPad-backup${part}-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}${BACKUP_EXTENSION}`
}

// ---- last backup reminder -----------------------------------------------------------------------------------------------

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>
export const lastBackupKey = (kind: string) => `inkpad.lastBackup.${kind}`

export function readLastBackup(store: KeyValueStore | null, kind: string): Date | null {
  try {
    const raw = store?.getItem(lastBackupKey(kind))
    if (!raw) return null
    const date = new Date(raw)
    return Number.isNaN(date.getTime()) ? null : date
  } catch { return null }
}
export function writeLastBackup(store: KeyValueStore | null, kind: string, date: Date): void {
  try { store?.setItem(lastBackupKey(kind), date.toISOString()) } catch { /* the reminder is only a convenience */ }
}
/** "Last backup 12 days ago" / "Never backed up". */
export function lastBackupText(date: Date | null, now: Date = new Date()): string {
  if (!date || Number.isNaN(date.getTime())) return 'Never backed up'
  const days = Math.floor((now.getTime() - date.getTime()) / 86_400_000)
  if (days <= 0) return 'Last backup today'
  if (days === 1) return 'Last backup yesterday'
  return `Last backup ${days} days ago`
}

// ---- backup reminder (round 15, #380) -----------------------------------------------------------------------------------

export const BACKUP_REMINDER_DAYS = 14
export const BACKUP_SNOOZE_DAYS = 7
const DAY_MS = 86_400_000
export const backupSnoozeKey = (kind: string) => `inkpad.backupSnooze.${kind}`

/** The snooze end for this storage on this device (null = not snoozed; anything unreadable is not snoozed). */
export function readBackupSnooze(store: Pick<Storage, 'getItem'> | null, kind: string): Date | null {
  try {
    const raw = store?.getItem(backupSnoozeKey(kind))
    if (!raw) return null
    const date = new Date(raw)
    return Number.isNaN(date.getTime()) ? null : date
  } catch { return null }
}
/** "Later": hides the reminder for 7 days. */
export function snoozeBackupReminder(store: Pick<Storage, 'setItem'> | null, kind: string, now: Date = new Date()): void {
  try { store?.setItem(backupSnoozeKey(kind), new Date(now.getTime() + BACKUP_SNOOZE_DAYS * DAY_MS).toISOString()) } catch { /* only a convenience */ }
}
/**
 * The notice for the hamburger menu, or null. Shown when the storage has diagrams, the last backup is missing or older than 14 days and
 * the reminder is not snoozed. It only offers the existing backup action; nothing here starts a backup.
 */
export function backupReminder(input: { lastBackupAt: Date | null; now: Date; diagramCount: number; snoozedUntil?: Date | null }): { text: string } | null {
  const { lastBackupAt, now, diagramCount, snoozedUntil } = input
  if (!(diagramCount > 0)) return null
  if (snoozedUntil && !Number.isNaN(snoozedUntil.getTime()) && snoozedUntil.getTime() > now.getTime()) return null
  const valid = lastBackupAt && !Number.isNaN(lastBackupAt.getTime()) ? lastBackupAt : null
  if (valid && now.getTime() - valid.getTime() <= BACKUP_REMINDER_DAYS * DAY_MS) return null
  return { text: lastBackupText(valid, now) }
}

// ---- helpers -----------------------------------------------------------------------------------------------------------

/** Folder id -> path of folder names from the top. A parent that is missing or loops ends the path there. */
export function folderPaths(folders: ReadonlyArray<FolderRecord>): Map<string, string[]> {
  const byId = new Map(folders.map((folder) => [folder.id, folder]))
  const result = new Map<string, string[]>()
  for (const folder of folders) {
    const path: string[] = []
    const seen = new Set<string>()
    let current: FolderRecord | undefined = folder
    while (current && !seen.has(current.id)) {
      seen.add(current.id)
      path.unshift(current.name)
      current = current.parentId ? byId.get(current.parentId) : undefined
    }
    result.set(folder.id, path)
  }
  return result
}

const pathKey = (names: ReadonlyArray<string>) => names.join('\u0000')

const MAX_RETRY_WAIT_MS = 30_000
const RATE_LIMIT_REASONS = new Set(['rateLimitExceeded', 'userRateLimitExceeded', 'sharingRateLimitExceeded', 'RESOURCE_EXHAUSTED'])
type ErrorLike = { name?: unknown; status?: unknown; reason?: unknown; retryAfterMs?: unknown }

/** An error that means "stop this whole run": retrying or carrying on with the next diagram cannot help. Returns the sentence for the person. */
export function fatalStopReason(error: unknown): string | null {
  const name = error instanceof Error || (typeof error === 'object' && error !== null) ? String((error as ErrorLike).name ?? '') : ''
  if (name === 'DriveAuthError') return 'Google sign-in has expired. Sign in again, then run this again. Nothing already saved was changed.'
  if (name === 'QuotaExceededError') return 'This device is out of storage space. Free some space, then run this again. Nothing already saved was changed.'
  return null
}

/** Only network errors (no HTTP status), 429, 5xx and 403 rate-limit replies are worth another try; any other 4xx will fail the same way. */
function retryable(error: unknown): boolean {
  if (fatalStopReason(error)) return false
  const status = typeof (error as ErrorLike | null)?.status === 'number' ? ((error as ErrorLike).status as number) : null
  if (status === null) return true
  if (status === 429 || status >= 500) return true
  if (status === 403) return RATE_LIMIT_REASONS.has(String((error as ErrorLike).reason ?? ''))
  return false
}

async function withRetry<T>(work: () => Promise<T>, retries: number, sleep: (ms: number) => Promise<void>, baseDelay = 400, random: () => number = Math.random): Promise<T> {
  let attempt = 0
  for (;;) {
    try {
      return await work()
    } catch (error) {
      if (attempt >= retries || !retryable(error)) throw error
      const asked = (error as ErrorLike).retryAfterMs
      const backoff = Math.min(MAX_RETRY_WAIT_MS, baseDelay * 2 ** attempt) * (0.5 + 0.5 * random())
      await sleep(typeof asked === 'number' && Number.isFinite(asked) ? Math.min(MAX_RETRY_WAIT_MS, Math.max(asked, 0)) : Math.round(backoff))
      attempt += 1
    }
  }
}

/** The stored text of a diagram, as the storage has it. A parsed-then-rewritten copy is only used when the storage cannot give text, and never for a lossy parse. */
async function sourceText(backend: StorageBackend, id: string): Promise<string> {
  if (backend.loadText) {
    const text = await backend.loadText(id)
    if (text === null) throw new Error('The diagram could not be found in the storage.')
    return text
  }
  const document = backend.loadFresh ? await backend.loadFresh(id) : await backend.load(id)
  if (!document) throw new Error('The diagram could not be opened.')
  if (isLossyParse(document)) throw new Error('Some of it could not be read in full, so it was not copied (that would drop data).')
  return stringifyDocument(document)
}

// ---- creating a backup -------------------------------------------------------------------------------------------------

export type BackupOptions = {
  /** Diagram ids starred on this device (browser and device-folder storage keep stars in this browser). Drive stars come from the listing. */
  starredIds?: Iterable<string>
  onProgress?: (done: number, total: number) => void
  /** Give the event loop a turn after this many diagrams (default 1), so pen input and the screen stay responsive. */
  yieldEvery?: number
  yield?: () => Promise<void>
  sleep?: (ms: number) => Promise<void>
  /** 0..1 jitter source for retry waits (tests). */
  random?: () => number
  /** Retries for a diagram that could not be read (default 2). */
  readRetries?: number
  sourceLabel?: string
  now?: Date
  /** Stop early (the dialog's Cancel). Nothing is written. */
  isCancelled?: () => boolean
  /**
   * Back up only this folder and the folders below it (and the diagrams in them). Diagrams and folders keep their FULL path from the
   * top of the library (not a path relative to this folder): restoring then recreates the tree in the same place, and two backups of
   * different folders merge into one library without clashes. The manifest records `scope: { folder: [...] }`.
   */
  folderId?: string
}

type CollectedBackup = {
  manifest: BackupManifest
  files: Array<{ file: string; text: string }>
  report: BackupReport
  /** Bytes of each file's text (kept to compare with what was written). */
}

/**
 * Zip-safe path pieces: sanitised, never empty, repeated names made unique. Shared by the zip and the folder writer.
 * Folder and file names are unique case-insensitively PER FOLDER (a zip, Windows and a Mac treat "Design" and "design" as one name),
 * while the manifest keeps the real folder names in each record's `path`.
 */
function createEntryNamer() {
  const dirByPath = new Map<string, string>()
  const subdirNames = new Map<string, Set<string>>()
  const fileNames = new Map<string, Set<string>>()
  const dirFor = (folders: ReadonlyArray<string>): string => {
    let dir = 'diagrams'
    for (let i = 1; i <= folders.length; i += 1) {
      const key = pathKey(folders.slice(0, i))
      let known = dirByPath.get(key)
      if (!known) {
        const used = subdirNames.get(dir) ?? new Set<string>()
        const name = uniqueName(sanitizeName(folders[i - 1], 'Folder'), used)
        used.add(name)
        subdirNames.set(dir, used)
        known = `${dir}/${name}`
        dirByPath.set(key, known)
      }
      dir = known
    }
    return dir
  }
  return (folders: ReadonlyArray<string>, title: string): string => {
    const dir = dirFor(folders)
    const used = fileNames.get(dir) ?? new Set<string>()
    const name = uniqueName(sanitizeName(title), used, DOCUMENT_FILE_EXTENSION)
    used.add(name)
    fileNames.set(dir, used)
    return `${dir}/${name}`
  }
}

/** Same limits as reading a backup back (cleanPath): never blank, at most MAX_NAME_CHARS, at most MAX_PATH_DEPTH levels. */
const backupFolderName = (name: string) => name.trim().slice(0, MAX_NAME_CHARS).trim() || 'Folder'
const backupTitle = (title: string) => title.trim().slice(0, MAX_NAME_CHARS).trim() || 'Untitled diagram'

export class BackupCancelled extends Error {
  constructor() { super('The backup was cancelled. Nothing was changed.'); this.name = 'BackupCancelled' }
}

export const PENDING_CHANGES_REASON = 'Has changes that have not reached Google Drive yet — open it online and back up again'

async function collect(backend: StorageBackend, options: BackupOptions, forZip: boolean): Promise<CollectedBackup> {
  const listing = await backend.list({ complete: true })
  const rawPaths = folderPaths(listing.folders)
  let scopeIds: Set<string> | null = null
  if (options.folderId !== undefined) {
    const root = listing.folders.find((folder) => folder.id === options.folderId)
    if (!root) throw new Error('That folder is no longer in the library, so there is nothing to back up. No backup file was written.')
    scopeIds = new Set([root.id])
    // grow by parent links until nothing new joins (cycles cannot loop: a folder is added once)
    for (let grew = true; grew;) {
      grew = false
      for (const folder of listing.folders) if (folder.parentId && scopeIds.has(folder.parentId) && !scopeIds.has(folder.id)) { scopeIds.add(folder.id); grew = true }
    }
  }
  const documents = scopeIds ? listing.documents.filter((entry) => entry.folderId !== null && entry.folderId !== undefined && scopeIds.has(entry.folderId)) : listing.documents
  const folders = scopeIds ? listing.folders.filter((folder) => scopeIds.has(folder.id)) : listing.folders
  // Unreadable / newer-format files in a scoped folder belong to that backup; files with no folder known are in the whole-library backup only.
  const unlisted = (listing.unlisted ?? []).filter((file) => !scopeIds || (file.folderId != null && scopeIds.has(file.folderId)))
  const paths = new Map<string, string[]>()
  for (const [id, names] of rawPaths) paths.set(id, names.map(backupFolderName).slice(0, MAX_PATH_DEPTH))
  const namer = createEntryNamer()
  const starred = new Set(options.starredIds ?? [])
  const yieldNow = options.yield ?? defaultYield
  const yieldEvery = Math.max(1, Math.floor(options.yieldEvery ?? 1))
  const sleep = options.sleep ?? defaultSleep
  const everything = documents.length + unlisted.length
  if (everything > MAX_DIAGRAMS) throw new Error('This library has too many diagrams for one backup.')
  // checked before anything is read: a zip holds at most 65,535 entries (the manifest is one)
  if (forZip && everything + 1 > ZIP_MAX_ENTRIES) throw new Error(`This library has ${everything} diagrams, more than one backup file can hold (${ZIP_MAX_ENTRIES - 1}). Back up to a folder instead.`)

  const sorted: Array<DocumentSummary & { unlistedFile?: UnlistedFile }> = [...documents, ...unlisted.map((file) => ({ ...file, unlistedFile: file }))].sort((a, b) => {
    const pa = pathKey(paths.get(a.folderId ?? '') ?? [])
    const pb = pathKey(paths.get(b.folderId ?? '') ?? [])
    return pa === pb ? a.title.toLowerCase().localeCompare(b.title.toLowerCase()) || a.id.localeCompare(b.id) : pa.localeCompare(pb)
  })
  const files: Array<{ file: string; text: string }> = []
  const records: BackupDiagramRecord[] = []
  const failed: BackupIssue[] = []
  const keptAsIs: BackupIssue[] = []
  options.onProgress?.(0, sorted.length)
  for (let index = 0; index < sorted.length; index += 1) {
    if (options.isCancelled?.()) throw new BackupCancelled()
    const entry = sorted[index]
    const title = backupTitle(entry.title)
    try {
      if (entry.unlistedFile?.unreadable) throw new Error(entry.unlistedFile.unreadable)
      // Google Drive: an edit made here that has not reached Drive yet. The backup must not claim to be complete without it.
      if (!entry.unlistedFile && backend.hasPendingChanges && await backend.hasPendingChanges(entry.id)) throw new Error(PENDING_CHANGES_REASON)
      const text = await withRetry(() => sourceText(backend, entry.id), options.readRetries ?? 2, sleep, 400, options.random)
      const folderNames = entry.folderId ? paths.get(entry.folderId) ?? [] : []
      const file = namer(folderNames, title)
      files.push({ file, text })
      const parsed = parseDocument(text)
      if (!parsed.ok) keptAsIs.push({ title, reason: parsed.error })
      else if (isLossyParse(parsed.document)) keptAsIs.push({ title, reason: 'Contains parts this InkPad does not know; kept exactly as stored.' })
      records.push({
        file,
        path: folderNames,
        title,
        updatedAt: entry.updatedAt,
        ...(entry.createdAt ? { createdAt: entry.createdAt } : {}),
        ...(entry.starred || starred.has(entry.id) ? { starred: true } : {}),
        ...(entry.pageCount && entry.pageCount > 1 ? { pageCount: entry.pageCount } : {}),
      })
    } catch (error) {
      const stop = fatalStopReason(error)
      if (stop) throw new Error(`The backup stopped after ${index} of ${sorted.length} diagrams. ${stop} No backup file was written.`)
      failed.push({ title, reason: errorMessage(error, 'Could not be read.') })
    }
    options.onProgress?.(index + 1, sorted.length)
    if ((index + 1) % yieldEvery === 0) await yieldNow()
  }

  const folderSeen = new Set<string>()
  const folderRecords: BackupFolderRecord[] = [...folders]
    .map((folder) => ({ path: paths.get(folder.id) ?? [backupFolderName(folder.name)], createdAt: folder.createdAt ?? '' }))
    .filter((record) => { const key = pathKey(record.path); if (folderSeen.has(key)) return false; folderSeen.add(key); return true })
    .sort((a, b) => a.path.length - b.path.length || pathKey(a.path).localeCompare(pathKey(b.path)))
  const manifest: BackupManifest = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: (options.now ?? new Date()).toISOString(),
    app: 'InkPad',
    source: { kind: backend.kind, label: options.sourceLabel ?? backend.kind },
    counts: { folders: folderRecords.length, diagrams: records.length, failed: failed.length },
    folders: folderRecords,
    diagrams: records,
    failed,
    ...(scopeIds && options.folderId ? { scope: { folder: paths.get(options.folderId) ?? [] } } : {}),
  }
  return { manifest, files, report: { folders: folderRecords.length, diagrams: records.length, failed, keptAsIs, verified: false } }
}

const encoder = new TextEncoder()

/** Reads the finished zip back and checks it against what was meant to be written. Throws a sentence for the person when anything is off. */
export async function verifyBackupBytes(bytes: Uint8Array, expected: { manifest: BackupManifest; files: ReadonlyArray<{ file: string; text: string }> }): Promise<void> {
  let zip
  try { zip = openZip(bytes) } catch (error) { throw new Error(`The backup could not be read back: ${errorMessage(error)}`) }
  let manifest: BackupManifest
  try { manifest = JSON.parse(await zip.readText(MANIFEST_NAME)) as BackupManifest } catch (error) { throw new Error(`The backup's manifest could not be read back: ${errorMessage(error)}`) }
  if (manifest.format !== BACKUP_FORMAT || manifest.counts?.diagrams !== expected.manifest.counts.diagrams || manifest.counts?.folders !== expected.manifest.counts.folders || manifest.diagrams?.length !== expected.files.length) {
    throw new Error('The backup was written with the wrong counts, so it was not saved.')
  }
  for (const entry of expected.files) {
    let text: string
    try { text = await zip.readText(entry.file) } catch (error) { throw new Error(`“${entry.file}” could not be read back: ${errorMessage(error)}`) }
    if (text !== entry.text) throw new Error(`“${entry.file}” does not match what was read from your storage, so the backup was not saved.`)
  }
}

/** Reads the whole library (read-only) and returns the zip bytes plus a report. Throws if the finished file does not verify. */
export async function createBackup(backend: StorageBackend, options: BackupOptions = {}): Promise<{ bytes: Uint8Array; report: BackupReport }> {
  const collected = await collect(backend, options, true)
  const now = options.now ?? new Date()
  const bytes = writeZip([
    { name: MANIFEST_NAME, data: encoder.encode(JSON.stringify(collected.manifest, null, 2)) },
    ...collected.files.map((entry) => ({ name: entry.file, data: encoder.encode(entry.text) })),
  ], now)
  await verifyBackupBytes(bytes, collected)
  return { bytes, report: { ...collected.report, verified: true } }
}

// ---- backing up to a folder ---------------------------------------------------------------------------------------------

/** A folder on the device (or anything like one). Paths use `/` and are relative to the backup's own folder. */
export type BackupFolderWriter = {
  makeDir(path: string): Promise<void>
  writeFile(path: string, text: string): Promise<void>
  /** When present, every file is read back and compared. */
  readText?(path: string): Promise<string | null>
}

/** `InkPad-backup-2026-11-28`, or with " (2)" when that name is taken, so a backup folder is never reused or overwritten. */
export function uniqueBackupFolderName(date: Date, taken: ReadonlySet<string>): string {
  return uniqueName(backupFileName(date).slice(0, -BACKUP_EXTENSION.length), new Set(taken))
}

export const INCOMPLETE_NAME = 'INCOMPLETE.txt'

/**
 * Writes the same tree as the zip. Order: every diagram file, each read back and compared, THEN manifest.json, read back too.
 * Without a verified manifest the folder is not a finished backup: when anything fails (or the job is cancelled part way) an
 * INCOMPLETE.txt is written and there is no manifest, so a half-written folder can never be mistaken for a good one.
 */
export async function backupToFolder(backend: StorageBackend, writer: BackupFolderWriter, options: BackupOptions = {}): Promise<BackupReport> {
  const collected = await collect(backend, options, false)
  const dirs = new Set<string>()
  for (const entry of collected.files) {
    const parts = entry.file.split('/').slice(0, -1)
    for (let i = 1; i <= parts.length; i += 1) dirs.add(parts.slice(0, i).join('/'))
  }
  const yieldNow = options.yield ?? defaultYield
  const manifestText = JSON.stringify(collected.manifest, null, 2)
  let verified = false
  try {
    for (const dir of [...dirs].sort((a, b) => a.length - b.length)) await writer.makeDir(dir)
    for (const entry of collected.files) {
      if (options.isCancelled?.()) throw new BackupCancelled()
      await writer.writeFile(entry.file, entry.text)
      if (writer.readText) {
        const back = await writer.readText(entry.file)
        if (back !== entry.text) throw new Error(`“${entry.file}” could not be read back from the folder, so the backup cannot be trusted.`)
      }
      await yieldNow()
    }
    await writer.writeFile(MANIFEST_NAME, manifestText)
    if (writer.readText) {
      const back = await writer.readText(MANIFEST_NAME)
      if (back !== manifestText) throw new Error('manifest.json could not be read back from the folder, so the backup cannot be trusted.')
      verified = true
    }
  } catch (error) {
    try { await writer.writeFile(INCOMPLETE_NAME, `This backup is NOT complete (${errorMessage(error)}).\nThere is no manifest.json on purpose. Do not restore from this folder; run the backup again.\n`) } catch { /* the missing manifest already says it */ }
    throw error
  }
  return { ...collected.report, verified }
}

// ---- reading a backup ---------------------------------------------------------------------------------------------------

export type BackupEntry = { file: string; path: string[]; title: string; updatedAt: string; createdAt?: string; starred: boolean; pageCount?: number; text: string }
export type BackupModel = {
  version: number
  createdAt: string
  source: { kind: string; label: string }
  folders: BackupFolderRecord[]
  diagrams: BackupEntry[]
  /** Entries the manifest lists but whose file is missing or damaged. The rest of the backup is still usable. */
  damaged: BackupIssue[]
  /** Diagrams the original backup could not read when it was made. */
  failedAtBackup: BackupIssue[]
  /** Set when this is a one-folder backup (its full path); restore works the same either way. */
  scope?: { folder: string[] }
}
export type ReadBackupResult = { ok: true; backup: BackupModel } | { ok: false; error: string }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const cleanPath = (value: unknown): string[] | null => {
  if (!Array.isArray(value) || value.length > MAX_PATH_DEPTH) return null
  const names: string[] = []
  for (const part of value) {
    if (typeof part !== 'string' || !part.trim() || part.length > MAX_NAME_CHARS) return null
    names.push(part)
  }
  return names
}
const safeEntryFile = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length < 2000 && !value.startsWith('/') && !value.includes('\\') && !value.split('/').some((part) => part === '' || part === '.' || part === '..')

async function modelFromManifest(raw: unknown, readEntry: (file: string) => Promise<string>): Promise<ReadBackupResult> {
  if (!isRecord(raw) || raw.format !== BACKUP_FORMAT) return { ok: false, error: 'This is not an InkPad backup (the manifest has the wrong format).' }
  const version = raw.version
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) return { ok: false, error: 'This backup has no valid version.' }
  if (version > BACKUP_VERSION) return { ok: false, error: `This backup was made by a newer InkPad (backup format v${version}). Update InkPad to restore it.` }
  if (!Array.isArray(raw.diagrams)) return { ok: false, error: 'This backup has no list of diagrams.' }
  if (raw.diagrams.length > MAX_DIAGRAMS) return { ok: false, error: 'This backup lists too many diagrams.' }

  const folders: BackupFolderRecord[] = []
  if (Array.isArray(raw.folders)) {
    for (const folder of raw.folders) {
      const path = isRecord(folder) ? cleanPath(folder.path) : null
      if (path && path.length > 0) folders.push({ path, createdAt: typeof (folder as Record<string, unknown>).createdAt === 'string' ? String((folder as Record<string, unknown>).createdAt) : '' })
    }
  }
  const diagrams: BackupEntry[] = []
  const damaged: BackupIssue[] = []
  const seenFiles = new Set<string>()
  for (const record of raw.diagrams) {
    const title = isRecord(record) && typeof record.title === 'string' ? record.title : ''
    const path = isRecord(record) ? cleanPath(record.path ?? []) : null
    if (!isRecord(record) || !safeEntryFile(record.file) || !title.trim() || !path || seenFiles.has(record.file)) {
      damaged.push({ title: title || (isRecord(record) && typeof record.file === 'string' ? record.file : 'Unnamed entry'), reason: 'Its entry in the backup is malformed.' })
      continue
    }
    seenFiles.add(record.file)
    let text: string
    try {
      text = await readEntry(record.file)
    } catch (error) {
      damaged.push({ title, reason: `Its file is missing or damaged in the backup (${errorMessage(error)}).` })
      continue
    }
    diagrams.push({
      file: record.file,
      path,
      title,
      updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : '',
      ...(typeof record.createdAt === 'string' ? { createdAt: record.createdAt } : {}),
      starred: record.starred === true,
      ...(typeof record.pageCount === 'number' ? { pageCount: record.pageCount } : {}),
      text,
    })
  }
  const failedAtBackup: BackupIssue[] = Array.isArray(raw.failed)
    ? raw.failed.filter(isRecord).map((entry) => ({ title: String(entry.title ?? ''), reason: String(entry.reason ?? '') }))
    : []
  const source = isRecord(raw.source) ? { kind: String(raw.source.kind ?? ''), label: String(raw.source.label ?? '') } : { kind: '', label: '' }
  const scopeFolder = isRecord(raw.scope) ? cleanPath(raw.scope.folder) : null
  return { ok: true, backup: { version, createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '', source, folders, diagrams, damaged, failedAtBackup, ...(scopeFolder && scopeFolder.length > 0 ? { scope: { folder: scopeFolder } } : {}) } }
}

/** Validates a `.inkpadbackup` (zip) and returns its content, or a clear error. Unknown manifest keys are ignored. */
export async function readBackup(bytes: Uint8Array): Promise<ReadBackupResult> {
  let zip
  try {
    zip = openZip(bytes)
  } catch (error) {
    return { ok: false, error: error instanceof ZipError ? `This is not an InkPad backup: ${error.message}` : 'This is not an InkPad backup.' }
  }
  if (!zip.has(MANIFEST_NAME)) return { ok: false, error: 'This zip has no manifest.json, so it is not an InkPad backup.' }
  let raw: unknown
  try {
    raw = JSON.parse(await zip.readText(MANIFEST_NAME))
  } catch {
    return { ok: false, error: 'The backup’s manifest.json is damaged and cannot be read.' }
  }
  return modelFromManifest(raw, (file) => zip.readText(file))
}

export type BackupFolderReader = { readText(path: string): Promise<string | null> }

/** Reads a backup folder written by backupToFolder (pick the folder that holds manifest.json). */
export async function readBackupFolder(reader: BackupFolderReader): Promise<ReadBackupResult> {
  let manifestText: string | null
  try { manifestText = await reader.readText(MANIFEST_NAME) } catch { manifestText = null }
  if (manifestText === null) return { ok: false, error: 'This folder has no manifest.json. Pick the backup folder itself (the one named InkPad-backup-…).' }
  let raw: unknown
  try { raw = JSON.parse(manifestText) } catch { return { ok: false, error: 'The backup’s manifest.json is damaged and cannot be read.' } }
  return modelFromManifest(raw, async (file) => {
    const text = await reader.readText(file)
    if (text === null) throw new Error('file not found')
    return text
  })
}

// ---- restoring ---------------------------------------------------------------------------------------------------------

export type ConflictRule = 'skip' | 'keep-both' | 'overwrite-newer'

type RestorableEntry = { entry: BackupEntry; document: InkPadDocument } | { entry: BackupEntry; refusal: string }
function analyse(entry: BackupEntry): RestorableEntry {
  const parsed = parseDocument(entry.text)
  if (!parsed.ok) return { entry, refusal: /newer InkPad/i.test(parsed.error) ? NEWER_INKPAD_MESSAGE : `It could not be read (${parsed.error}); it stays in the backup.` }
  if (isLossyParse(parsed.document)) return { entry, refusal: parsed.droppedItems > 0 ? 'Part of it is damaged, so restoring it would lose data; it stays in the backup.' : NEWER_INKPAD_MESSAGE }
  return { entry, document: parsed.document }
}

const nameKey = (kind: string, name: string) => (kind === 'browser' ? name.trim().toLowerCase() : sanitizeName(name).toLowerCase())
const folderNameKey = (kind: string, name: string) => (kind === 'browser' ? cleanFolderName(name).toLowerCase() : sanitizeName(name, 'New folder').toLowerCase())

type TargetIndex = {
  kind: string
  folderIds: Map<string, string>
  docs: Map<string, DocumentSummary[]>
  knownIds: Set<string>
  /** Device folders only: files named "<title> (n)" by key of the title without the suffix. */
  suffixed: Map<string, DocumentSummary[]>
}
const docKey = (kind: string, folderId: string | null, title: string) => `${folderId ?? ''}\u0001${nameKey(kind, title)}`

async function indexTarget(target: StorageBackend): Promise<TargetIndex> {
  const { documents, folders } = await target.list()
  const paths = folderPaths(folders)
  const folderIds = new Map<string, string>()
  for (const folder of folders) {
    const key = pathKey((paths.get(folder.id) ?? [folder.name]).map((name) => folderNameKey(target.kind, name)))
    if (!folderIds.has(key)) folderIds.set(key, folder.id)
  }
  const docs = new Map<string, DocumentSummary[]>()
  const knownIds = new Set<string>()
  const suffixed = new Map<string, DocumentSummary[]>()
  for (const doc of [...documents].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt) || a.id.localeCompare(b.id))) {
    const key = docKey(target.kind, doc.folderId ?? null, doc.title)
    docs.set(key, [...(docs.get(key) ?? []), doc])
    knownIds.add(doc.id)
    if (target.kind === 'device' && stripCopySuffix(doc.title) !== doc.title) {
      const base = docKey(target.kind, doc.folderId ?? null, stripCopySuffix(doc.title))
      suffixed.set(base, [...(suffixed.get(base) ?? []), doc])
    }
  }
  return { kind: target.kind, folderIds, docs, knownIds, suffixed }
}

/** Every folder path the backup needs, parents before children (diagram paths imply their parents). */
function neededFolderPaths(backup: BackupModel): string[][] {
  const seen = new Map<string, string[]>()
  const add = (path: string[]) => {
    for (let i = 1; i <= path.length; i += 1) {
      const part = path.slice(0, i)
      const key = pathKey(part.map((name) => name.toLowerCase()))
      if (!seen.has(key)) seen.set(key, part)
    }
  }
  for (const folder of backup.folders) add(folder.path)
  for (const entry of backup.diagrams) add(entry.path)
  return [...seen.values()].sort((a, b) => a.length - b.length)
}

export type RestorePlan = {
  folders: number
  foldersToCreate: number
  /** Diagrams in the backup that can be restored (not refused). */
  diagrams: number
  /** Of those, how many already exist in the target (same folder path and title). */
  existing: number
  /** Of those, how many would be added. */
  toAdd: number
  refused: BackupIssue[]
  damaged: BackupIssue[]
  /** Diagrams left out by the selection (0 when everything is selected). */
  notSelected: number
  /** What would happen to each selected diagram, by entry file key (the preview shows it per row). */
  entries: Record<string, 'new' | 'existing' | 'refused'>
}

/** The preview shown before anything changes. Reads the target (list only) and never writes. */
export async function planRestore(fullBackup: BackupModel, target: StorageBackend, options: { yield?: () => Promise<void>; yieldEvery?: number; selected?: ReadonlySet<string> } = {}): Promise<RestorePlan> {
  const { backup, notSelected } = scopeBackup(fullBackup, options.selected)
  const entries: RestorePlan['entries'] = {}
  const yieldNow = options.yield ?? defaultYield
  const yieldEvery = Math.max(1, Math.floor(options.yieldEvery ?? 25))
  const idx = await indexTarget(target)
  const paths = neededFolderPaths(backup)
  let foldersToCreate = 0
  for (const path of paths) if (!idx.folderIds.get(pathKey(path.map((name) => folderNameKey(target.kind, name))))) foldersToCreate += 1
  // pairing runs over the FULL backup (as restoreBackup does); only the selected entries are counted and labelled
  const folderIdFor = new Map<string, string | null>()
  for (const path of neededFolderPaths(fullBackup)) folderIdFor.set(pathKey(path.map((name) => name.toLowerCase())), idx.folderIds.get(pathKey(path.map((name) => folderNameKey(target.kind, name)))) ?? null)
  const selectedFiles = new Set(backup.diagrams.map((entry) => entry.file))
  const used = new Map<string, number>()
  const refused: BackupIssue[] = []
  let existing = 0
  let toAdd = 0
  for (let index = 0; index < fullBackup.diagrams.length; index += 1) {
    if (index > 0 && index % yieldEvery === 0) await yieldNow()
    const entry = fullBackup.diagrams[index]
    const chosen = selectedFiles.has(entry.file)
    const analysed = analyse(entry)
    if ('refusal' in analysed) { if (chosen) { refused.push({ title: entry.title, reason: analysed.refusal }); entries[entry.file] = 'refused' } continue }
    const folderId = entry.path.length === 0 ? null : folderIdFor.get(pathKey(entry.path.map((name) => name.toLowerCase()))) ?? undefined
    if (folderId === undefined) { if (chosen) { toAdd += 1; entries[entry.file] = 'new' } continue }
    const key = docKey(target.kind, folderId, entry.title)
    const taken = used.get(key) ?? 0
    const slots = idx.docs.get(key)?.length ?? 0
    let label: 'new' | 'existing' = 'new'
    if (taken < slots) { used.set(key, taken + 1); label = 'existing' }
    else if (taken - slots < (idx.suffixed.get(key)?.length ?? 0)) { used.set(key, taken + 1); label = 'existing' } // "Plan (2)" on a device folder; the restore itself confirms by content
    if (!chosen) continue
    if (label === 'existing') existing += 1
    else toAdd += 1
    entries[entry.file] = label
  }
  return { folders: paths.length, foldersToCreate, diagrams: backup.diagrams.length - refused.length, existing, toAdd, refused, damaged: backup.damaged, notSelected, entries }
}

export const OPEN_NOW_REASON = 'Open now — close it and restore again'

export type RestoreOptions = {
  conflict?: ConflictRule
  onProgress?: (done: number, total: number) => void
  yield?: () => Promise<void>
  sleep?: (ms: number) => Promise<void>
  /** Retries per save after the first try (default 3, waiting 400, 800, 1600 ms with jitter). */
  retries?: number
  random?: () => number
  isCancelled?: () => boolean
  /** Ids in the target that must never be overwritten (the diagram open right now). */
  protectedIds?: Iterable<string>
  /** Entry file keys to restore (and ticked empty-folder keys, see restoreSelection.ts). Undefined = everything. Unselected diagrams are never read or written. */
  selected?: ReadonlySet<string>
}
export type RestoreReport = {
  created: number
  overwritten: number
  skipped: number
  refused: BackupIssue[]
  failed: BackupIssue[]
  damaged: BackupIssue[]
  folders: number
  foldersCreated: number
  /** Ids (in the target) of restored diagrams that were starred, when the target cannot keep stars itself: the app adds them to its local star list. */
  starredIds: string[]
  /** Stars the target refused (they can be starred again by hand). */
  starsFailed: number
  cancelled: boolean
  /** Why an existing diagram was left alone under "Overwrite if newer" (and other notes the person should see). */
  notes: BackupIssue[]
  /** Copies saved as "<title> (before restore)" before an overwrite. */
  safetyCopies: number
  /** Diagrams left out because they were not selected (they stay in the backup). */
  notSelected: number
  /** Set when the run stopped early on an error that would hit every remaining diagram (sign-in expired, device full). */
  stopped?: string
}

const sameDocument = (a: InkPadDocument, b: InkPadDocument) => stringifyDocument({ ...a, title: '' }) === stringifyDocument({ ...b, title: '' })

/** True when the target's diagram holds exactly what the backup holds (the title is not compared: a device file's title is its file name). Any doubt means false. */
async function sameContent(target: StorageBackend, match: DocumentSummary, document: InkPadDocument): Promise<boolean> {
  try {
    let theirs: InkPadDocument | null = null
    if (target.loadText) {
      const text = await target.loadText(match.id)
      const parsed = text === null ? null : parseDocument(text)
      theirs = parsed && parsed.ok ? parsed.document : null
    } else theirs = await target.load(match.id)
    if (!theirs) return false
    return sameDocument(theirs, document)
  } catch { return false }
}

const timeOf = (value: string) => { const t = Date.parse(value); return Number.isNaN(t) ? null : t }

/**
 * Puts a backup's folders and diagrams into the target storage. Never removes or moves anything. Existing diagrams are
 * kept unless the rule says otherwise: 'skip' (default) leaves them, 'keep-both' adds "<title> (restored)" once,
 * 'overwrite-newer' replaces one only when the backup document's OWN updatedAt is strictly newer than the target document's
 * (listing times mean different things per storage, so they are never compared), the content differs, the match is unambiguous,
 * the diagram is not open or waiting to upload, and a copy of the current version could first be saved as "<title> (before restore)".
 * A failure is listed and never stops the rest, except one that would hit every diagram (sign-in expired, device full).
 */
export async function restoreBackup(fullBackup: BackupModel, target: StorageBackend, options: RestoreOptions = {}): Promise<RestoreReport> {
  const { backup, notSelected } = scopeBackup(fullBackup, options.selected)
  const conflict = options.conflict ?? 'skip'
  const yieldNow = options.yield ?? defaultYield
  const sleep = options.sleep ?? defaultSleep
  const retries = options.retries ?? 3
  const random = options.random
  const protectedIds = new Set(options.protectedIds ?? [])
  const kind = target.kind
  const idx = await indexTarget(target)
  const report: RestoreReport = { created: 0, overwritten: 0, skipped: 0, refused: [], failed: [], damaged: backup.damaged, folders: 0, foldersCreated: 0, starredIds: [], starsFailed: 0, cancelled: false, notes: [], safetyCopies: 0, notSelected }
  const retry = <T,>(work: () => Promise<T>) => withRetry(work, retries, sleep, 400, random)

  // 1. folders, parents first
  const folderIdFor = new Map<string, string | null>()
  const folderFailure = new Map<string, string>()
  for (const path of neededFolderPaths(backup)) {
    const lowerKey = pathKey(path.map((name) => name.toLowerCase()))
    const key = pathKey(path.map((name) => folderNameKey(kind, name)))
    report.folders += 1
    const parentKey = pathKey(path.slice(0, -1).map((name) => name.toLowerCase()))
    if (path.length > 1 && folderFailure.has(parentKey)) { folderFailure.set(lowerKey, folderFailure.get(parentKey)!); continue }
    const known = idx.folderIds.get(key)
    if (known) { folderIdFor.set(lowerKey, known); continue }
    try {
      const parentId = path.length > 1 ? folderIdFor.get(parentKey) ?? null : null
      const id = await retry(() => target.createFolder(path[path.length - 1], parentId, true))
      idx.folderIds.set(key, id)
      folderIdFor.set(lowerKey, id)
      report.foldersCreated += 1
    } catch (error) {
      const stop = fatalStopReason(error)
      if (stop) { report.stopped = `Stopped before any diagram was restored. ${stop}`; return report }
      folderFailure.set(lowerKey, `Its folder “${path.join(' / ')}” could not be created (${errorMessage(error)}).`)
    }
  }

  // 2. diagrams (each one is parsed when its turn comes, so a big backup never blocks the screen for one long parse)
  // Pairing with existing diagrams is decided on the FULL backup, so a selection never changes which existing diagram a backup entry is matched with.
  const pairingFolder = (entry: BackupEntry): string | null => {
    if (entry.path.length === 0) return null
    return idx.folderIds.get(pathKey(entry.path.map((name) => folderNameKey(kind, name)))) ?? `\u0000new:${pathKey(entry.path.map((name) => name.toLowerCase()))}`
  }
  const folderOf = (entry: BackupEntry): string | null => (entry.path.length === 0 ? null : folderIdFor.get(pathKey(entry.path.map((name) => name.toLowerCase()))) ?? null)
  const isSelected = (entry: BackupEntry) => !options.selected || options.selected.has(entry.file)
  const backupCount = new Map<string, number>()
  for (const entry of fullBackup.diagrams) {
    const key = docKey(kind, pairingFolder(entry), entry.title)
    backupCount.set(key, (backupCount.get(key) ?? 0) + 1)
  }
  const used = new Map<string, number>()
  const claimed = new Set<string>()
  const take = async (folderId: string | null, title: string, document?: InkPadDocument) => {
    const key = docKey(kind, folderId, title)
    const list = idx.docs.get(key) ?? []
    const taken = used.get(key) ?? 0
    if (taken < list.length) { used.set(key, taken + 1); return { key, match: list[taken] as DocumentSummary | null, ambiguous: list.length > 1 } }
    // A device folder names a second same-title diagram "Plan (2)": that file is this diagram when its content is the same.
    if (document && kind === 'device') {
      for (const candidate of idx.suffixed.get(key) ?? []) {
        if (claimed.has(candidate.id)) continue
        if (await sameContent(target, candidate, document)) { claimed.add(candidate.id); return { key, match: candidate as DocumentSummary | null, ambiguous: false } }
      }
    }
    return { key, match: null as DocumentSummary | null, ambiguous: false }
  }
  const register = (key: string, summary: DocumentSummary) => {
    idx.docs.set(key, [...(idx.docs.get(key) ?? []), summary])
    used.set(key, (used.get(key) ?? 0) + 1)
    idx.knownIds.add(summary.id)
  }
  /** A create that failed part way may still have landed (a lost reply): look for a new diagram under that name before trying again. */
  const findLanded = async (folderId: string | null, title: string): Promise<string | null> => {
    try {
      const after = await target.list()
      const key = docKey(kind, folderId, title)
      const landed = after.documents.find((doc) => !idx.knownIds.has(doc.id) && docKey(kind, doc.folderId ?? null, doc.title) === key)
      for (const doc of after.documents) idx.knownIds.add(doc.id)
      return landed ? landed.id : null
    } catch { return null }
  }
  const saveNew = async (document: InkPadDocument, folderId: string | null): Promise<string> => {
    let first = true
    return retry(async () => {
      if (!first) {
        const landed = await findLanded(folderId, document.title)
        if (landed) return landed
      }
      first = false
      return target.save(null, document, folderId)
    })
  }
  /** The browser backend ignores a failed folder assignment on a new diagram; a restore checks afterwards and reports it. */
  const checkFolder = async (id: string, folderId: string | null, title: string) => {
    if (!folderId || !target.folderOf) return
    try {
      if ((await target.folderOf(id)) === folderId) return
    } catch { /* reported below */ }
    report.failed.push({ title, reason: 'It was restored, but could not be put into its folder: it is at the top level of the Library.' })
  }
  const star = async (id: string, entry: BackupEntry) => {
    if (!entry.starred) return
    if (target.setStarred) {
      try { await retry(() => target.setStarred!(id, true)) } catch { report.starsFailed += 1 }
    } else report.starredIds.push(id)
  }
  const keep = (entry: BackupEntry, reason: string | null) => {
    report.skipped += 1
    if (reason) report.notes.push({ title: entry.title, reason })
  }

  /** 'overwrite-newer' for one matched diagram. Never writes unless every check passes and the copy of the current version is saved. */
  const overwriteIfNewer = async (entry: BackupEntry, document: InkPadDocument, match: DocumentSummary, key: string, ambiguous: boolean, folderId: string | null) => {
    if (protectedIds.has(match.id)) return keep(entry, OPEN_NOW_REASON)
    if (ambiguous || (backupCount.get(key) ?? 0) !== 1) return keep(entry, 'Several diagrams share this name, so none was overwritten.')
    if (!target.loadText) return keep(entry, 'This storage cannot show the current version first, so it was not overwritten.')
    if (await target.hasPendingChanges?.(match.id)) return keep(entry, 'It has changes that have not reached Google Drive yet. Wait for them to upload, then restore again.')
    const text = await retry(() => target.loadText!(match.id))
    if (text === null) return keep(entry, 'It could not be found any more, so it was not overwritten.')
    const parsed = parseDocument(text)
    if (!parsed.ok || isLossyParse(parsed.document)) return keep(entry, 'Its current version cannot be fully read by this InkPad, so it was not overwritten.')
    const theirs = parsed.document
    if (sameDocument(theirs, document)) return keep(entry, null)
    // each document's own updatedAt: a listing time is a file time on a device folder and a Drive time on Drive
    const backupTime = timeOf(document.updatedAt)
    const targetTime = timeOf(theirs.updatedAt)
    if (backupTime === null || targetTime === null || backupTime <= targetTime) return keep(entry, null)
    // the copy goes first: an interruption leaves a duplicate, never a loss, and a failed copy means no overwrite
    const copyTitle = `${match.title || entry.title} (before restore)`
    try {
      const copyId = await saveNew({ ...theirs, title: copyTitle }, folderId)
      register(docKey(kind, folderId, copyTitle), { id: copyId, title: copyTitle, updatedAt: theirs.updatedAt, itemCount: 0, folderId })
      claimed.add(copyId)
      report.safetyCopies += 1
    } catch (error) {
      return keep(entry, `A copy of the current version could not be saved first (${errorMessage(error)}), so it was not overwritten.`)
    }
    if (await target.hasPendingChanges?.(match.id)) return keep(entry, 'It changed while this was running. Restore again once it has saved.')
    const id = await retry(() => target.save(match.id, { ...document, title: match.title || entry.title }, folderId))
    report.overwritten += 1
    await star(id, entry)
  }

  const total = backup.diagrams.length
  options.onProgress?.(0, total)
  let index = -1
  for (const entry of fullBackup.diagrams) {
    if (!isSelected(entry)) {
      // not selected: only its place in the pairing order is used up (no read, no write)
      if (!('refusal' in analyse(entry))) {
        const key = docKey(kind, pairingFolder(entry), entry.title)
        const taken = used.get(key) ?? 0
        if (taken < (idx.docs.get(key)?.length ?? 0)) used.set(key, taken + 1)
      }
      continue
    }
    index += 1
    if (options.isCancelled?.()) { report.cancelled = true; break }
    const item = analyse(entry)
    try {
      if ('refusal' in item) {
        report.refused.push({ title: entry.title, reason: item.refusal })
      } else {
        const lowerKey = pathKey(entry.path.map((name) => name.toLowerCase()))
        const folderProblem = entry.path.length > 0 ? folderFailure.get(lowerKey) : undefined
        if (folderProblem) throw new Error(folderProblem)
        const folderId = folderOf(entry)
        const document: InkPadDocument = { ...item.document, title: entry.title }
        const { key, match, ambiguous } = await take(folderId, entry.title, document)
        if (!match) {
          const id = await saveNew(document, folderId)
          register(key, { id, title: entry.title, updatedAt: entry.updatedAt, itemCount: 0, folderId })
          report.created += 1
          await checkFolder(id, folderId, entry.title)
          await star(id, entry)
        } else if (conflict === 'overwrite-newer') {
          await overwriteIfNewer(entry, document, match, key, ambiguous, folderId)
        } else if (conflict === 'keep-both') {
          const copyTitle = `${entry.title} (restored)`
          // the very same diagram (from an earlier restore, or the one the backup was made from) is not copied again
          if (await sameContent(target, match, document)) { report.skipped += 1; await yieldNow(); options.onProgress?.(index + 1, total); continue }
          const copy = await take(folderId, copyTitle)
          if (copy.match) report.skipped += 1
          else {
            const id = await saveNew({ ...document, title: copyTitle }, folderId)
            register(copy.key, { id, title: copyTitle, updatedAt: entry.updatedAt, itemCount: 0, folderId })
            report.created += 1
            await checkFolder(id, folderId, copyTitle)
            await star(id, entry)
          }
        } else {
          report.skipped += 1
        }
      }
    } catch (error) {
      report.failed.push({ title: entry.title, reason: errorMessage(error, 'Could not be saved.') })
      const stop = fatalStopReason(error)
      if (stop) { report.stopped = `Stopped after ${index} of ${total} diagrams; the rest were not tried. ${stop}`; break }
    }
    options.onProgress?.(index + 1, total)
    await yieldNow()
  }
  return report
}
