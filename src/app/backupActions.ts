import { downloadBlob } from '../documentStore'
import type { DirHandle, FileHandleLike } from '../deviceStore'
import { BACKUP_EXTENSION, backupFileName, backupToFolder, createBackup, planRestore, readBackup, readBackupFolder, restoreBackup, uniqueBackupFolderName, writeLastBackup, type BackupFolderReader, type BackupFolderWriter, type BackupModel, type BackupReport, type ConflictRule, type ReadBackupResult, type RestorePlan, type RestoreReport } from '../libraryBackup'
import { createBrowserBackend, type StorageBackend } from '../storageBackend'

/** Where a restore writes: the storage in use, or this browser's own storage. */
export type RestoreTarget = 'current' | 'browser'
/** The folder a one-folder backup is limited to. */
export type BackupFolderScope = { id: string; name: string }
export type BackupJobResult = BackupReport & { fileName: string; savedTo: 'download' | 'folder'; folderName?: string }

/** What the Backup dialog needs. Built in useDocuments so the dialog never touches storage directly. */
export type BackupApi = {
  storageKind: 'browser' | 'device' | 'drive'
  storageLabel: string
  /** True while a backup or restore is running (a second one is refused). */
  isBusy(): boolean
  /** The device folder or Google sign-in needs a tap before it can be used; restoring into it waits. */
  locked: boolean
  folderSupported: boolean
  /** `folder` limits the backup to that folder and its subfolders (round 14); omitted = the whole library. */
  runBackup(mode: 'download' | 'folder', onProgress: (done: number, total: number) => void, isCancelled: () => boolean, folder?: BackupFolderScope): Promise<BackupJobResult | null>
  readFile(file: File): Promise<ReadBackupResult>
  /** null when the person closed the folder picker. */
  readFolder(): Promise<ReadBackupResult | null>
  plan(backup: BackupModel, target: RestoreTarget, selected?: ReadonlySet<string>): Promise<RestorePlan>
  /** `selected` = the ticked entry keys (round 16); undefined restores everything. */
  restore(backup: BackupModel, target: RestoreTarget, conflict: ConflictRule, onProgress: (done: number, total: number) => void, isCancelled: () => boolean, selected?: ReadonlySet<string>): Promise<RestoreReport>
}

type Deps = {
  storageKind: 'browser' | 'device' | 'drive'
  storageLabel: string
  locked: boolean
  folderSupported: boolean
  getBackend: () => StorageBackend
  getStarredIds: () => string[]
  addLocalStars: (ids: string[]) => void
  refreshLibrary: () => Promise<void>
  onBackedUp: () => void
  /** One job at a time: a ref that lives as long as the screen (this object is rebuilt on every render). */
  jobLock?: { current: boolean }
  /** Saves the open diagram (and its safety copy) now, so a restore never races its autosave. */
  flushOpenDiagram?: () => Promise<void>
  /** The diagram open on the canvas (null when none), in the storage in use. */
  getOpenDocumentId?: () => string | null
}

export const JOB_RUNNING_MESSAGE = 'A backup or restore is already running. Wait for it to finish.'

type PickerWindow = { showDirectoryPicker?: (options: { mode: 'read' | 'readwrite' }) => Promise<DirHandle> }

async function pickDirectory(mode: 'read' | 'readwrite'): Promise<DirHandle | null> {
  const picker = (window as unknown as PickerWindow).showDirectoryPicker
  if (!picker) throw new Error('This browser cannot pick a folder.')
  try {
    return await picker.call(window, { mode })
  } catch (error) {
    if ((error as { name?: string })?.name === 'AbortError') return null
    throw error
  }
}

async function dirAt(root: DirHandle, path: string, create: boolean): Promise<DirHandle> {
  let dir = root
  for (const part of path.split('/').filter(Boolean)) dir = await dir.getDirectoryHandle(part, { create })
  return dir
}

/** A folder writer over a File System Access directory. Nothing outside it is touched; files are only created inside the new backup folder. */
export function directoryWriter(root: DirHandle): BackupFolderWriter {
  const split = (path: string) => { const at = path.lastIndexOf('/'); return { dir: at < 0 ? '' : path.slice(0, at), name: path.slice(at + 1) } }
  return {
    async makeDir(path) { await dirAt(root, path, true) },
    async writeFile(path, text) {
      const { dir, name } = split(path)
      const handle = await (await dirAt(root, dir, true)).getFileHandle(name, { create: true })
      const writable = await handle.createWritable()
      await writable.write(text)
      await writable.close()
    },
    async readText(path) {
      const { dir, name } = split(path)
      try { return await (await (await dirAt(root, dir, false)).getFileHandle(name)).getFile().then((file) => file.text()) } catch { return null }
    },
  }
}

export function directoryReader(root: DirHandle): BackupFolderReader {
  return {
    async readText(path) {
      const at = path.lastIndexOf('/')
      try {
        const dir = await dirAt(root, at < 0 ? '' : path.slice(0, at), false)
        const handle: FileHandleLike = await dir.getFileHandle(path.slice(at + 1))
        return await (await handle.getFile()).text()
      } catch { return null }
    },
  }
}

export function createBackupApi(deps: Deps): BackupApi {
  const lock = deps.jobLock ?? { current: false }
  /** Runs one backup or restore at a time; a second one throws instead of starting. */
  const exclusive = async <T,>(work: () => Promise<T>): Promise<T> => {
    if (lock.current) throw new Error(JOB_RUNNING_MESSAGE)
    lock.current = true
    try { return await work() } finally { lock.current = false }
  }
  const backendFor = (target: RestoreTarget): StorageBackend => (target === 'browser' && deps.storageKind !== 'browser' ? createBrowserBackend() : deps.getBackend())
  const sourceLabel = deps.storageLabel
  /** "Last backup" is only recorded for a backup that has every diagram; a partial one must not say the library is safe. */
  const noteBackup = (report: BackupReport, kind: string, store: Storage | null) => {
    if (report.failed.length > 0) return
    writeLastBackup(store, kind, new Date())
    deps.onBackedUp()
  }
  return {
    storageKind: deps.storageKind,
    storageLabel: deps.storageLabel,
    isBusy: () => lock.current,
    locked: deps.locked,
    folderSupported: deps.folderSupported,

    runBackup: (mode, onProgress, isCancelled, folder) => exclusive(async () => {
      // the storage in use when the job starts is the one that is backed up, even if it is switched meanwhile
      const backend = deps.getBackend()
      // the open diagram is saved first, so edits not yet autosaved are in the backup
      await deps.flushOpenDiagram?.()
      const options = { starredIds: deps.getStarredIds(), onProgress, isCancelled, sourceLabel, ...(folder ? { folderId: folder.id } : {}) }
      const store = (() => { try { return window.localStorage } catch { return null } })()
      if (mode === 'folder') {
        const parent = await pickDirectory('readwrite')
        if (!parent) return null
        const taken = new Set<string>()
        for await (const [name] of parent.entries()) taken.add(name)
        const folderName = uniqueBackupFolderName(new Date(), taken)
        const root = await parent.getDirectoryHandle(folderName, { create: true })
        const report = await backupToFolder(backend, directoryWriter(root), options)
        if (!folder) noteBackup(report, backend.kind, store) // a one-folder backup never counts as "Last backup" of the library
        return { ...report, fileName: folderName, savedTo: 'folder', folderName: `${parent.name}/${folderName}` }
      }
      const { bytes, report } = await createBackup(backend, options)
      const fileName = backupFileName(new Date(), folder?.name)
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/zip' }), fileName)
      if (!folder) noteBackup(report, backend.kind, store)
      return { ...report, fileName, savedTo: 'download' }
    }),

    async readFile(file) {
      if (!file.name.toLowerCase().endsWith(BACKUP_EXTENSION) && !file.name.toLowerCase().endsWith('.zip')) {
        return { ok: false, error: 'Pick a file ending in .inkpadbackup (or .zip).' }
      }
      return readBackup(new Uint8Array(await file.arrayBuffer()))
    },

    async readFolder() {
      const dir = await pickDirectory('read')
      return dir ? readBackupFolder(directoryReader(dir)) : null
    },

    plan: (backup, target, selected) => planRestore(backup, backendFor(target), { selected }),

    restore: (backup, target, conflict, onProgress, isCancelled, selected) => exclusive(async () => {
      const backend = backendFor(target)
      // the open diagram is saved first, and is never overwritten (it autosaves; a restore would race it)
      const inUse = backend === deps.getBackend()
      if (inUse) await deps.flushOpenDiagram?.()
      const openId = inUse ? deps.getOpenDocumentId?.() ?? null : null
      const report = await restoreBackup(backup, backend, { conflict, onProgress, isCancelled, selected, protectedIds: openId ? [openId] : [] })
      if (report.starredIds.length > 0) deps.addLocalStars(report.starredIds)
      await deps.refreshLibrary()
      return report
    }),
  }
}
