import { DOCUMENT_FILE_EXTENSION, isLossyParse, parseDocument, stringifyDocument, type InkPadDocument } from './documentFormat'
import type { DocumentSummary, FolderRecord } from './documentStore'
import { sanitizeName, uniqueName } from './deviceStore'
import { cleanFolderName } from './folderTree'
import type { StorageBackend } from './storageBackend'
import { ZipError, openZip, writeZip } from './zipStore'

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

/** `InkPad-backup-2026-11-28.inkpadbackup` (local date). */
export function backupFileName(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `InkPad-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}${BACKUP_EXTENSION}`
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

function retryable(error: unknown): boolean {
  return !(error instanceof Error && error.name === 'DriveAuthError')
}

async function withRetry<T>(work: () => Promise<T>, retries: number, sleep: (ms: number) => Promise<void>, baseDelay = 400): Promise<T> {
  let attempt = 0
  for (;;) {
    try {
      return await work()
    } catch (error) {
      if (attempt >= retries || !retryable(error)) throw error
      await sleep(baseDelay * 2 ** attempt)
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
  /** Retries for a diagram that could not be read (default 2). */
  readRetries?: number
  sourceLabel?: string
  now?: Date
  /** Stop early (the dialog's Cancel). Nothing is written. */
  isCancelled?: () => boolean
}

type CollectedBackup = {
  manifest: BackupManifest
  files: Array<{ file: string; text: string }>
  report: BackupReport
  /** Bytes of each file's text (kept to compare with what was written). */
}

/** Zip-safe path pieces: sanitised, never empty, repeated names made unique. Shared by the zip and the folder writer. */
function entryFileName(folders: string[], title: string, taken: Set<string>): string {
  const dirs = folders.map((name) => sanitizeName(name, 'Folder'))
  const base = sanitizeName(title)
  const prefix = ['diagrams', ...dirs].join('/')
  const name = uniqueName(base, new Set([...taken].filter((entry) => entry.startsWith(`${prefix}/`)).map((entry) => entry.slice(prefix.length + 1))), DOCUMENT_FILE_EXTENSION)
  return `${prefix}/${name}`
}

export class BackupCancelled extends Error {
  constructor() { super('The backup was cancelled. Nothing was changed.'); this.name = 'BackupCancelled' }
}

async function collect(backend: StorageBackend, options: BackupOptions): Promise<CollectedBackup> {
  const { documents, folders } = await backend.list()
  const paths = folderPaths(folders)
  const starred = new Set(options.starredIds ?? [])
  const yieldNow = options.yield ?? defaultYield
  const yieldEvery = Math.max(1, Math.floor(options.yieldEvery ?? 1))
  const sleep = options.sleep ?? defaultSleep
  if (documents.length > MAX_DIAGRAMS) throw new Error('This library has too many diagrams for one backup.')

  const sorted = [...documents].sort((a, b) => {
    const pa = pathKey(paths.get(a.folderId ?? '') ?? [])
    const pb = pathKey(paths.get(b.folderId ?? '') ?? [])
    return pa === pb ? a.title.toLowerCase().localeCompare(b.title.toLowerCase()) || a.id.localeCompare(b.id) : pa.localeCompare(pb)
  })
  const files: Array<{ file: string; text: string }> = []
  const records: BackupDiagramRecord[] = []
  const failed: BackupIssue[] = []
  const keptAsIs: BackupIssue[] = []
  const taken = new Set<string>()
  options.onProgress?.(0, sorted.length)
  for (let index = 0; index < sorted.length; index += 1) {
    if (options.isCancelled?.()) throw new BackupCancelled()
    const entry = sorted[index]
    const title = entry.title || 'Untitled diagram'
    try {
      const text = await withRetry(() => sourceText(backend, entry.id), options.readRetries ?? 2, sleep)
      const folderNames = entry.folderId ? paths.get(entry.folderId) ?? [] : []
      const file = entryFileName(folderNames, title, taken)
      taken.add(file)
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
      failed.push({ title, reason: errorMessage(error, 'Could not be read.') })
    }
    options.onProgress?.(index + 1, sorted.length)
    if ((index + 1) % yieldEvery === 0) await yieldNow()
  }

  const folderRecords: BackupFolderRecord[] = [...folders]
    .map((folder) => ({ path: paths.get(folder.id) ?? [folder.name], createdAt: folder.createdAt ?? '' }))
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
  const collected = await collect(backend, options)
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

/** Writes the same tree as the zip (manifest.json last, so an interrupted backup is never mistaken for a finished one). */
export async function backupToFolder(backend: StorageBackend, writer: BackupFolderWriter, options: BackupOptions = {}): Promise<BackupReport> {
  const collected = await collect(backend, options)
  const dirs = new Set<string>()
  for (const entry of collected.files) {
    const parts = entry.file.split('/').slice(0, -1)
    for (let i = 1; i <= parts.length; i += 1) dirs.add(parts.slice(0, i).join('/'))
  }
  for (const dir of [...dirs].sort((a, b) => a.length - b.length)) await writer.makeDir(dir)
  const yieldNow = options.yield ?? defaultYield
  for (const entry of collected.files) {
    if (options.isCancelled?.()) throw new BackupCancelled()
    await writer.writeFile(entry.file, entry.text)
    await yieldNow()
  }
  const manifestText = JSON.stringify(collected.manifest, null, 2)
  await writer.writeFile(MANIFEST_NAME, manifestText)
  let verified = false
  if (writer.readText) {
    for (const entry of [{ file: MANIFEST_NAME, text: manifestText }, ...collected.files]) {
      const back = await writer.readText(entry.file)
      if (back !== entry.text) throw new Error(`“${entry.file}” could not be read back from the folder, so the backup cannot be trusted.`)
    }
    verified = true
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
  return { ok: true, backup: { version, createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '', source, folders, diagrams, damaged, failedAtBackup } }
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
  for (const doc of [...documents].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt) || a.id.localeCompare(b.id))) {
    const key = docKey(target.kind, doc.folderId ?? null, doc.title)
    docs.set(key, [...(docs.get(key) ?? []), doc])
    knownIds.add(doc.id)
  }
  return { kind: target.kind, folderIds, docs, knownIds }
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
}

/** The preview shown before anything changes. Reads the target (list only) and never writes. */
export async function planRestore(backup: BackupModel, target: StorageBackend): Promise<RestorePlan> {
  const idx = await indexTarget(target)
  const paths = neededFolderPaths(backup)
  let foldersToCreate = 0
  const folderIdFor = new Map<string, string | null>()
  for (const path of paths) {
    const key = pathKey(path.map((name) => folderNameKey(target.kind, name)))
    const existing = idx.folderIds.get(key)
    if (!existing) foldersToCreate += 1
    folderIdFor.set(pathKey(path.map((name) => name.toLowerCase())), existing ?? null)
  }
  const used = new Map<string, number>()
  const refused: BackupIssue[] = []
  let existing = 0
  let toAdd = 0
  for (const entry of backup.diagrams) {
    const analysed = analyse(entry)
    if ('refusal' in analysed) { refused.push({ title: entry.title, reason: analysed.refusal }); continue }
    const folderId = entry.path.length === 0 ? null : folderIdFor.get(pathKey(entry.path.map((name) => name.toLowerCase()))) ?? undefined
    if (folderId === undefined) { toAdd += 1; continue }
    const key = docKey(target.kind, folderId, entry.title)
    const taken = used.get(key) ?? 0
    if (taken < (idx.docs.get(key)?.length ?? 0)) { used.set(key, taken + 1); existing += 1 } else toAdd += 1
  }
  return { folders: paths.length, foldersToCreate, diagrams: backup.diagrams.length - refused.length, existing, toAdd, refused, damaged: backup.damaged }
}

export type RestoreOptions = {
  conflict?: ConflictRule
  onProgress?: (done: number, total: number) => void
  yield?: () => Promise<void>
  sleep?: (ms: number) => Promise<void>
  /** Retries per save after the first try (default 3, waiting 400, 800, 1600 ms). */
  retries?: number
  isCancelled?: () => boolean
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
}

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
    return stringifyDocument({ ...theirs, title: '' }) === stringifyDocument({ ...document, title: '' })
  } catch { return false }
}

const timeOf = (value: string) => { const t = Date.parse(value); return Number.isNaN(t) ? null : t }

/**
 * Puts a backup's folders and diagrams into the target storage. Never removes or moves anything. Existing diagrams are
 * kept unless the rule says otherwise: 'skip' (default) leaves them, 'keep-both' adds "<title> (restored)" once,
 * 'overwrite-newer' replaces one only when the backup's updatedAt is strictly newer and the match is unambiguous.
 * A failure is listed and never stops the rest.
 */
export async function restoreBackup(backup: BackupModel, target: StorageBackend, options: RestoreOptions = {}): Promise<RestoreReport> {
  const conflict = options.conflict ?? 'skip'
  const yieldNow = options.yield ?? defaultYield
  const sleep = options.sleep ?? defaultSleep
  const retries = options.retries ?? 3
  const kind = target.kind
  const idx = await indexTarget(target)
  const report: RestoreReport = { created: 0, overwritten: 0, skipped: 0, refused: [], failed: [], damaged: backup.damaged, folders: 0, foldersCreated: 0, starredIds: [], starsFailed: 0, cancelled: false }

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
      const id = await withRetry(() => target.createFolder(path[path.length - 1], parentId, true), retries, sleep)
      idx.folderIds.set(key, id)
      folderIdFor.set(lowerKey, id)
      report.foldersCreated += 1
    } catch (error) {
      folderFailure.set(lowerKey, `Its folder “${path.join(' / ')}” could not be created (${errorMessage(error)}).`)
    }
  }

  // 2. diagrams
  const analysed = backup.diagrams.map(analyse)
  const folderOf = (entry: BackupEntry): string | null => (entry.path.length === 0 ? null : folderIdFor.get(pathKey(entry.path.map((name) => name.toLowerCase()))) ?? null)
  const backupCount = new Map<string, number>()
  for (const item of analysed) {
    if ('refusal' in item) continue
    const key = docKey(kind, folderOf(item.entry), item.entry.title)
    backupCount.set(key, (backupCount.get(key) ?? 0) + 1)
  }
  const used = new Map<string, number>()
  const take = (folderId: string | null, title: string) => {
    const key = docKey(kind, folderId, title)
    const list = idx.docs.get(key) ?? []
    const taken = used.get(key) ?? 0
    if (taken < list.length) { used.set(key, taken + 1); return { key, match: list[taken], ambiguous: list.length > 1 } }
    return { key, match: null, ambiguous: false }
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
    return withRetry(async () => {
      if (!first) {
        const landed = await findLanded(folderId, document.title)
        if (landed) return landed
      }
      first = false
      return target.save(null, document, folderId)
    }, retries, sleep)
  }
  const star = async (id: string, entry: BackupEntry) => {
    if (!entry.starred) return
    if (target.setStarred) {
      try { await withRetry(() => target.setStarred!(id, true), retries, sleep) } catch { report.starsFailed += 1 }
    } else report.starredIds.push(id)
  }

  const total = analysed.length
  options.onProgress?.(0, total)
  for (let index = 0; index < total; index += 1) {
    if (options.isCancelled?.()) { report.cancelled = true; break }
    const item = analysed[index]
    const entry = item.entry
    try {
      if ('refusal' in item) {
        report.refused.push({ title: entry.title, reason: item.refusal })
      } else {
        const lowerKey = pathKey(entry.path.map((name) => name.toLowerCase()))
        const folderProblem = entry.path.length > 0 ? folderFailure.get(lowerKey) : undefined
        if (folderProblem) throw new Error(folderProblem)
        const folderId = folderOf(entry)
        const { key, match, ambiguous } = take(folderId, entry.title)
        const document: InkPadDocument = { ...item.document, title: entry.title }
        if (!match) {
          const id = await saveNew(document, folderId)
          register(key, { id, title: entry.title, updatedAt: entry.updatedAt, itemCount: 0, folderId })
          report.created += 1
          await star(id, entry)
        } else if (conflict === 'overwrite-newer') {
          const backupTime = timeOf(entry.updatedAt)
          const targetTime = timeOf(match.updatedAt)
          const newer = backupTime !== null && (targetTime === null ? false : backupTime > targetTime)
          if (newer && !ambiguous && (backupCount.get(key) ?? 0) === 1) {
            // a Drive file is read fresh first so the backend knows its current version and keeps another device's edit as a copy
            if (target.loadFresh) await target.loadFresh(match.id)
            const id = await withRetry(() => target.save(match.id, { ...document, title: match.title || entry.title }, folderId), retries, sleep)
            report.overwritten += 1
            await star(id, entry)
          } else report.skipped += 1
        } else if (conflict === 'keep-both') {
          const copyTitle = `${entry.title} (restored)`
          // the very same diagram (from an earlier restore, or the one the backup was made from) is not copied again
          if (await sameContent(target, match, document)) { report.skipped += 1; await yieldNow(); options.onProgress?.(index + 1, total); continue }
          const copy = take(folderId, copyTitle)
          if (copy.match) report.skipped += 1
          else {
            const id = await saveNew({ ...document, title: copyTitle }, folderId)
            register(copy.key, { id, title: copyTitle, updatedAt: entry.updatedAt, itemCount: 0, folderId })
            report.created += 1
            await star(id, entry)
          }
        } else {
          report.skipped += 1
        }
      }
    } catch (error) {
      report.failed.push({ title: entry.title, reason: errorMessage(error, 'Could not be saved.') })
    }
    options.onProgress?.(index + 1, total)
    await yieldNow()
  }
  return report
}
