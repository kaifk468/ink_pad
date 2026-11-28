import { downloadBlob } from '../documentStore'
import type { DirHandle, FileHandleLike } from '../deviceStore'
import { BACKUP_EXTENSION, backupFileName, backupToFolder, createBackup, planRestore, readBackup, readBackupFolder, restoreBackup, uniqueBackupFolderName, writeLastBackup, type BackupFolderReader, type BackupFolderWriter, type BackupModel, type BackupReport, type ConflictRule, type ReadBackupResult, type RestorePlan, type RestoreReport } from '../libraryBackup'
import { createBrowserBackend, type StorageBackend } from '../storageBackend'

/** Where a restore writes: the storage in use, or this browser's own storage. */
export type RestoreTarget = 'current' | 'browser'
export type BackupJobResult = BackupReport & { fileName: string; savedTo: 'download' | 'folder'; folderName?: string }

/** What the Backup dialog needs. Built in useDocuments so the dialog never touches storage directly. */
export type BackupApi = {
  storageKind: 'browser' | 'device' | 'drive'
  storageLabel: string
  /** The device folder or Google sign-in needs a tap before it can be used; restoring into it waits. */
  locked: boolean
  folderSupported: boolean
  runBackup(mode: 'download' | 'folder', onProgress: (done: number, total: number) => void, isCancelled: () => boolean): Promise<BackupJobResult | null>
  readFile(file: File): Promise<ReadBackupResult>
  /** null when the person closed the folder picker. */
  readFolder(): Promise<ReadBackupResult | null>
  plan(backup: BackupModel, target: RestoreTarget): Promise<RestorePlan>
  restore(backup: BackupModel, target: RestoreTarget, conflict: ConflictRule, onProgress: (done: number, total: number) => void, isCancelled: () => boolean): Promise<RestoreReport>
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
}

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
  const backendFor = (target: RestoreTarget): StorageBackend => (target === 'browser' && deps.storageKind !== 'browser' ? createBrowserBackend() : deps.getBackend())
  const sourceLabel = deps.storageLabel
  return {
    storageKind: deps.storageKind,
    storageLabel: deps.storageLabel,
    locked: deps.locked,
    folderSupported: deps.folderSupported,

    async runBackup(mode, onProgress, isCancelled) {
      // the storage in use when the job starts is the one that is backed up, even if it is switched meanwhile
      const backend = deps.getBackend()
      const options = { starredIds: deps.getStarredIds(), onProgress, isCancelled, sourceLabel }
      const store = (() => { try { return window.localStorage } catch { return null } })()
      if (mode === 'folder') {
        const parent = await pickDirectory('readwrite')
        if (!parent) return null
        const taken = new Set<string>()
        for await (const [name] of parent.entries()) taken.add(name)
        const folderName = uniqueBackupFolderName(new Date(), taken)
        const root = await parent.getDirectoryHandle(folderName, { create: true })
        const report = await backupToFolder(backend, directoryWriter(root), options)
        writeLastBackup(store, backend.kind, new Date())
        deps.onBackedUp()
        return { ...report, fileName: folderName, savedTo: 'folder', folderName: `${parent.name}/${folderName}` }
      }
      const { bytes, report } = await createBackup(backend, options)
      const fileName = backupFileName()
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/zip' }), fileName)
      writeLastBackup(store, backend.kind, new Date())
      deps.onBackedUp()
      return { ...report, fileName, savedTo: 'download' }
    },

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

    plan: (backup, target) => planRestore(backup, backendFor(target)),

    async restore(backup, target, conflict, onProgress, isCancelled) {
      const backend = backendFor(target)
      const report = await restoreBackup(backup, backend, { conflict, onProgress, isCancelled })
      if (report.starredIds.length > 0) deps.addLocalStars(report.starredIds)
      await deps.refreshLibrary()
      return report
    },
  }
}
