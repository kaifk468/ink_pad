import { useEffect, useMemo, useRef, useState } from 'react'
import type { BackupModel, ConflictRule, ReadBackupResult, RestorePlan, RestoreReport } from '../libraryBackup'
import { BACKUP_EXTENSION } from '../libraryBackup'
import { buildRestoreTree, folderState, selectAll, selectNone, selectionCounts, toggleDiagram, toggleFolder, visibleRows } from '../restoreSelection'
import type { RestoreTree, TreeFolder } from '../restoreSelection'
import type { BackupApi, BackupFolderScope, BackupJobResult, RestoreTarget } from './backupActions'

export type BackupDialogMode = 'backup-download' | 'backup-folder' | 'restore-file' | 'restore-folder'

type Props = { mode: BackupDialogMode; api: BackupApi; onClose: () => void; /** Back up only this folder and its subfolders (round 14). */ folder?: BackupFolderScope }

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const message = (error: unknown) => (error instanceof Error && error.message ? error.message : 'Something went wrong.')

function IssueList({ title, items }: { title: string; items: Array<{ title: string; reason: string }> }) {
  if (items.length === 0) return null
  return (
    <div className="backup-issues">
      <strong>{title}</strong>
      <ul>{items.slice(0, 50).map((item, index) => <li key={`${item.title}:${index}`}><span>{item.title || 'Untitled'}</span> — {item.reason}</li>)}</ul>
      {items.length > 50 && <p className="file-panel-hint">and {items.length - 50} more</p>}
    </div>
  )
}

function FolderBox({ folder, state, label, onToggle }: { folder: TreeFolder; state: 'all' | 'some' | 'none'; label: string; onToggle: () => void }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { if (ref.current) ref.current.indeterminate = state === 'some' }, [state])
  return <label className="backup-tree-row"><input ref={ref} type="checkbox" checked={state === 'all'} onChange={onToggle} aria-label={`${folder.name} folder, ${label}`} /> <span className="backup-tree-name">{folder.name}</span><span className="backup-tree-note">{folder.diagrams === 1 ? '1 diagram' : `${folder.diagrams} diagrams`}</span></label>
}

/** The preview's tree: ticks, a name filter, All / None. Filtering only hides rows; ticks are kept. */
function RestoreTreeList({ tree, selected, setSelected, entries, disabled }: { tree: RestoreTree; selected: ReadonlySet<string>; setSelected: (next: Set<string>) => void; entries?: Record<string, 'new' | 'existing' | 'refused'>; disabled: boolean }) {
  const [filter, setFilter] = useState('')
  const rows = useMemo(() => visibleRows(tree, filter), [tree, filter])
  const counts = selectionCounts(tree, selected)
  return (
    <div className="backup-tree" role="group" aria-label="Choose what to restore">
      <div className="backup-tree-tools">
        <input type="search" className="backup-tree-filter" placeholder="Filter by name" aria-label="Filter diagrams and folders by name" value={filter} disabled={disabled} onChange={(event) => setFilter(event.target.value)} />
        <button type="button" disabled={disabled} onClick={() => setSelected(selectAll(tree))}>All</button>
        <button type="button" disabled={disabled} onClick={() => setSelected(selectNone())}>None</button>
      </div>
      <p className="backup-tree-summary" role="status">{counts.selected} of {counts.total} diagrams selected</p>
      <ul className="backup-tree-list">
        {rows.map(({ node, depth }) => (
          <li key={node.id} style={{ paddingLeft: `${depth * 18}px` }}>
            {node.kind === 'folder'
              ? <FolderBox folder={node} state={folderState(node, selected)} label={folderState(node, selected)} onToggle={() => setSelected(toggleFolder(node, selected))} />
              : <label className="backup-tree-row"><input type="checkbox" checked={selected.has(node.file)} disabled={disabled} onChange={() => setSelected(toggleDiagram(node.file, selected))} /> <span className="backup-tree-name">{node.title || 'Untitled'}</span>{entries?.[node.file] && <span className="backup-tree-note">{entries[node.file] === 'new' ? 'new' : entries[node.file] === 'existing' ? 'already there' : 'will not be restored'}</span>}</label>}
          </li>
        ))}
        {rows.length === 0 && <li className="file-panel-hint">Nothing matches “{filter}”.</li>}
      </ul>
    </div>
  )
}

/**
 * One dialog for the four Backup jobs. A job starts only from a button inside it (a fresh tap, which file and folder pickers need),
 * its buttons are disabled while it runs, and a job that is running cannot be started a second time.
 */
export function BackupDialog({ mode, api, onClose, folder }: Props) {
  const isBackup = mode === 'backup-download' || mode === 'backup-folder'
  const [step, setStep] = useState<'start' | 'running' | 'preview' | 'done' | 'error'>('start')
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [backupResult, setBackupResult] = useState<BackupJobResult | null>(null)
  const [backup, setBackup] = useState<BackupModel | null>(null)
  const [target, setTarget] = useState<RestoreTarget>('current')
  const [conflict, setConflict] = useState<ConflictRule>('skip')
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [plan, setPlan] = useState<RestorePlan | null>(null)
  const [planError, setPlanError] = useState<string | null>(null)
  const [restoreResult, setRestoreResult] = useState<RestoreReport | null>(null)
  const runningRef = useRef(false)
  const cancelRef = useRef(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const latest = useRef({ onClose, step })
  latest.current = { onClose, step }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && latest.current.step !== 'running') latest.current.onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // The preview is recomputed when the target changes; it only reads the target.
  useEffect(() => {
    if (step !== 'preview' || !backup) return
    let stale = false
    setPlan(null)
    setPlanError(null)
    api.plan(backup, target).then((result) => { if (!stale) setPlan(result) }, (reason) => { if (!stale) setPlanError(`The ${target === 'browser' ? 'browser storage' : api.storageLabel} could not be read: ${message(reason)}`) })
    return () => { stale = true }
  }, [step, backup, target]) // eslint-disable-line react-hooks/exhaustive-deps

  const begin = async (work: () => Promise<void>) => {
    if (runningRef.current) return
    runningRef.current = true
    cancelRef.current = false
    setError(null)
    try { await work() } catch (failure) { setError(message(failure)); setStep('error') } finally { runningRef.current = false }
  }
  const onProgress = (done: number, total: number) => setProgress({ done, total })

  const startBackup = () => void begin(async () => {
    setStep('running')
    setProgress(null)
    const result = await api.runBackup(mode === 'backup-folder' ? 'folder' : 'download', onProgress, () => cancelRef.current, folder).catch((failure: unknown) => {
      if (failure instanceof Error && failure.name === 'BackupCancelled') return null
      throw failure
    })
    if (!result) { setStep('start'); return }
    setBackupResult(result)
    setStep('done')
  })

  const accept = (result: ReadBackupResult | null) => {
    if (!result) { setStep('start'); return }
    if (!result.ok) { setError(result.error); setStep('error'); return }
    setBackup(result.backup)
    setSelected(selectAll(buildRestoreTree(result.backup)))
    setStep('preview')
  }
  const readPicked = (file: File | undefined) => {
    if (!file) return
    void begin(async () => {
      setStep('running')
      setProgress(null)
      accept(await api.readFile(file))
    })
  }
  const startRestore = () => {
    if (!backup) return
    void begin(async () => {
      setStep('running')
      setProgress({ done: 0, total: selectedCount })
      setRestoreResult(await api.restore(backup, target, conflict, onProgress, () => cancelRef.current, selected))
      setStep('done')
    })
  }

  const tree = useMemo(() => (backup ? buildRestoreTree(backup) : null), [backup])
  const selectedCount = tree ? selectionCounts(tree, selected).selected : 0
  const running = step === 'running'
  const targetLabel = target === 'browser' ? 'This browser' : api.storageLabel
  const targetBlocked = target === 'current' && api.locked
  const title = isBackup ? (folder ? 'Back up this folder' : mode === 'backup-folder' ? 'Back up to a folder' : 'Back up library') : 'Restore from backup'

  return (
    <div className="file-panel-backdrop export-dialog-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget && !running) onClose() }}>
      <section className="file-panel export-dialog backup-dialog" role="dialog" aria-modal="true" aria-label={title} aria-busy={running}>
        <header className="file-panel-header">
          <strong className="export-dialog-title">{title}</strong>
          <button type="button" className="file-panel-close" aria-label="Close" title="Close (Esc)" disabled={running} onClick={onClose}>×</button>
        </header>
        <div className="export-dialog-body backup-dialog-body">

        {step === 'start' && isBackup && (
          <>
            <p className="storage-current">{folder ? <>Saving the folder <strong>{folder.name}</strong>, its subfolders and their diagrams from <strong>{api.storageLabel}</strong>.</> : <>Saving every folder and diagram from <strong>{api.storageLabel}</strong>.</>}</p>
            <p className="file-panel-hint">{mode === 'backup-folder'
              ? 'You pick a folder; InkPad adds a new InkPad-backup folder inside it with every diagram as a .inkpad file. Nothing already there is changed.'
              : `One ${BACKUP_EXTENSION} file is downloaded (a plain zip you can open by renaming it to .zip). Your diagrams are only read, never changed.`}</p>
            <div className="file-panel-actions">
              <button type="button" className="file-panel-primary" onClick={startBackup}>{mode === 'backup-folder' ? 'Choose folder and back up…' : 'Back up now'}</button>
              <button type="button" onClick={onClose}>Cancel</button>
            </div>
          </>
        )}

        {step === 'start' && !isBackup && (
          <>
            <p className="file-panel-hint">Pick a backup made by InkPad. You will see what it holds and where it will go before anything is changed. Nothing is ever deleted.</p>
            <div className="file-panel-actions">
              {mode === 'restore-file' && (
                <>
                  <button type="button" className="file-panel-primary" onClick={() => fileInput.current?.click()}>Choose backup file…</button>
                  <input ref={fileInput} type="file" accept=".inkpadbackup,.zip,application/zip" hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; readPicked(file) }} />
                </>
              )}
              {mode === 'restore-folder' && <button type="button" className="file-panel-primary" onClick={() => void begin(async () => { setStep('running'); setProgress(null); accept(await api.readFolder()) })}>Choose backup folder…</button>}
              <button type="button" onClick={onClose}>Cancel</button>
            </div>
          </>
        )}

        {running && (
          <div role="status" aria-live="polite">
            <p className="storage-current">{progress ? (isBackup ? `${progress.done} of ${plural(progress.total, 'diagram')}` : `${progress.done} of ${plural(progress.total, 'diagram')} restored`) : 'Working…'}</p>
            {progress && progress.total > 0 && <progress className="backup-progress" max={progress.total} value={progress.done} />}
            {(backup || isBackup) && <div className="file-panel-actions"><button type="button" onClick={() => { cancelRef.current = true }}>Stop</button></div>}
            <p className="file-panel-hint">{isBackup ? 'You can keep drawing; the backup only reads.' : 'Stopping keeps what is already restored; nothing is removed.'}</p>
          </div>
        )}

        {step === 'preview' && backup && (
          <>
            <p className="storage-current">
              Backup from <strong>{backup.createdAt ? new Date(backup.createdAt).toLocaleDateString() : 'an unknown date'}</strong>{backup.source.label ? <> of <strong>{backup.source.label}</strong></> : null}: {plural(backup.diagrams.length, 'diagram')}, {plural(backup.folders.length, 'folder')}.
            </p>
            {backup.scope && <p className="file-panel-hint">Folder backup: {backup.scope.folder.join(' / ')}</p>}
            <fieldset className="backup-choice" disabled={running}>
              <legend>Restore into</legend>
              <label><input type="radio" name="backup-target" checked={target === 'current'} onChange={() => setTarget('current')} /> <span>{api.storageLabel} (current)</span></label>
              {api.storageKind !== 'browser' && <label><input type="radio" name="backup-target" checked={target === 'browser'} onChange={() => setTarget('browser')} /> <span>This browser</span></label>}
            </fieldset>
            {targetBlocked && <p className="file-panel-notice" role="alert">{api.storageLabel} needs you to reconnect first (Storage panel).</p>}
            {planError && <p className="file-panel-notice" role="alert">{planError}</p>}
            {!plan && !planError && <p className="file-panel-status" role="status">Checking {targetLabel}…</p>}
            {tree && <RestoreTreeList tree={tree} selected={selected} setSelected={setSelected} entries={plan?.entries} disabled={running} />}
            {plan && (
              <div className="backup-plan" role="status">
                <p><strong>{plural(plan.diagrams, 'diagram')}</strong> in the backup can be restored into {targetLabel}: <strong>{plan.toAdd}</strong> new, <strong>{plan.existing}</strong> already there. Only the ticked ones are restored.{plan.foldersToCreate > 0 ? ` Folders that are not there yet are created as needed.` : ''}</p>
                <IssueList title={`${plural(plan.refused.length, 'diagram')} will not be restored`} items={plan.refused} />
                <IssueList title="Damaged in the backup (skipped)" items={plan.damaged} />
              </div>
            )}
            <fieldset className="backup-choice">
              <legend>If a diagram already exists</legend>
              <label><input type="radio" name="backup-conflict" checked={conflict === 'skip'} onChange={() => setConflict('skip')} /> <span>Skip existing (safest)</span></label>
              <label><input type="radio" name="backup-conflict" checked={conflict === 'keep-both'} onChange={() => setConflict('keep-both')} /> <span>Keep both (adds “… (restored)”)</span></label>
              <label><input type="radio" name="backup-conflict" checked={conflict === 'overwrite-newer'} onChange={() => setConflict('overwrite-newer')} /> <span>Overwrite if the backup is newer</span></label>
            </fieldset>
            <div className="file-panel-actions">
              <button type="button" className="file-panel-primary" disabled={!plan || targetBlocked || selectedCount === 0} onClick={startRestore}>Restore {plan ? plural(selectedCount, 'diagram') : ''}</button>
              <button type="button" onClick={onClose}>Cancel</button>
            </div>
          </>
        )}

        {step === 'done' && backupResult && (
          <>
            <p className="storage-current" role="status">
              Backed up <strong>{plural(backupResult.diagrams, 'diagram')}</strong> and <strong>{plural(backupResult.folders, 'folder')}</strong>
              {backupResult.savedTo === 'folder' ? <> to <strong>{backupResult.folderName}</strong></> : <> as <strong>{backupResult.fileName}</strong></>}.
            </p>
            <p className="file-panel-hint">{backupResult.verified ? 'The saved copy was read back and checked.' : 'The folder could not be read back for a check, so open it once to be sure.'}{backupResult.savedTo === 'download' ? ' Keep the file somewhere safe, away from this device if you can.' : ''}</p>
            {backupResult.failed.length > 0 && <p className="file-panel-notice" role="alert">{folder ? 'This backup is missing diagrams. Fix the problem and back up again.' : 'This backup is missing diagrams, so “Last backup” was not updated. Fix the problem and back up again.'}</p>}
            {folder && <p className="file-panel-hint">A folder backup does not change “Last backup” (that is for the whole library). Restoring it puts the folder back at the same place.</p>}
            <IssueList title={`${plural(backupResult.failed.length, 'diagram')} could not be read and are not in the backup`} items={backupResult.failed} />
            <IssueList title="Kept as they are (this InkPad cannot fully read them)" items={backupResult.keptAsIs} />
            <div className="file-panel-actions"><button type="button" className="file-panel-primary" onClick={onClose}>Done</button></div>
          </>
        )}

        {step === 'done' && restoreResult && (
          <>
            <p className="storage-current" role="status">
              {restoreResult.cancelled ? 'Stopped. ' : ''}Restored into {targetLabel}: <strong>{restoreResult.created}</strong> added{restoreResult.overwritten > 0 ? <>, <strong>{restoreResult.overwritten}</strong> replaced by the newer backup</> : null}, <strong>{restoreResult.skipped}</strong> left as they were{restoreResult.foldersCreated > 0 ? `, ${plural(restoreResult.foldersCreated, 'folder')} created` : ''}.
            </p>
            {restoreResult.notSelected > 0 && <p className="file-panel-hint">{plural(restoreResult.notSelected, 'diagram')} not selected (they stay in the backup).</p>}
            {restoreResult.stopped && <p className="file-panel-notice" role="alert">{restoreResult.stopped}</p>}
            {restoreResult.safetyCopies > 0 && <p className="file-panel-hint">{plural(restoreResult.safetyCopies, 'copy')} of the replaced versions were kept as “… (before restore)”.</p>}
            {restoreResult.starsFailed > 0 && <p className="file-panel-hint">{plural(restoreResult.starsFailed, 'star')} could not be set; star them again by hand.</p>}
            <IssueList title={`${plural(restoreResult.failed.length, 'diagram')} could not be saved`} items={restoreResult.failed} />
            <IssueList title="Left as they were, on purpose" items={restoreResult.notes} />
            <IssueList title="Not restored (they stay in the backup)" items={restoreResult.refused} />
            <IssueList title="Damaged in the backup" items={restoreResult.damaged} />
            <div className="file-panel-actions"><button type="button" className="file-panel-primary" onClick={onClose}>Done</button></div>
          </>
        )}

        {step === 'error' && (
          <>
            <p className="file-panel-notice" role="alert">{error}</p>
            <p className="file-panel-hint">Nothing was changed in your storage.</p>
            <div className="file-panel-actions">
              <button type="button" onClick={() => { setError(null); setStep('start') }}>Try again</button>
              <button type="button" onClick={onClose}>Close</button>
            </div>
          </>
        )}
        </div>
      </section>
    </div>
  )
}
