import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { readAppSource } from './helpers/appSource.mjs'

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')

test('Storage panel has a Backup block with the four actions and the last-backup line', async () => {
  const panel = await read('StoragePanel.tsx')
  assert.match(panel, /aria-label="Backup"/)
  assert.match(panel, /Back up library/)
  assert.match(panel, /Back up to a folder on this device…/)
  assert.match(panel, /Restore from backup…/)
  assert.match(panel, /Restore from a folder…/)
  assert.match(panel, /props\.lastBackupLine/)
  // folder actions only where the folder picker exists
  assert.match(panel, /storage\.supported && <button[\s\S]{0,160}?>Back up to a folder/)
  assert.match(panel, /storage\.supported && <button[\s\S]{0,120}?>Restore from a folder/)
})

test('the app renders the dialog and the palette lists both commands', async () => {
  const app = await readAppSource()
  assert.match(app, /<BackupDialog key=\{`\$\{backupDialog\}:/)
  assert.match(app, /onOpenBackup=\{\(mode, folder\) => \{ if \(!backupApi\.isBusy\(\)\) \{ setBackupFolder\(folder \?\? null\); setBackupDialog\(mode\) \} \}\}/)
  assert.match(app, /id: 'storage:backup', label: 'Back up library'/)
  assert.match(app, /id: 'storage:restore', label: 'Restore from backup'/)
  assert.match(app, /backupApi, lastBackupLine/)
  assert.match(app, /createBackupApi\(/)
  assert.match(app, /lastBackupText\(readLastBackup\(/)
})

test('the dialog previews before restoring, offers the three rules, and cannot start a job twice', async () => {
  const dialog = await read('app/BackupDialog.tsx')
  assert.match(dialog, /if \(runningRef\.current\) return/)
  assert.match(dialog, /step === 'preview'/)
  assert.match(dialog, /Skip existing/)
  assert.match(dialog, /Keep both/)
  assert.match(dialog, /Overwrite if the backup is newer/)
  assert.match(dialog, /This browser/)
  assert.match(dialog, /of \$\{plural\(progress\.total, 'diagram'\)\}/)
  assert.match(dialog, /useState<ConflictRule>\('skip'\)/)
  // the preview only plans; restore starts from its own button
  assert.match(dialog, /api\.plan\(backup, target\)/)
  assert.match(dialog, /onClick=\{startRestore\}/)
  const actions = await read('app/backupActions.ts')
  assert.match(actions, /downloadBlob\(new Blob/)
  assert.match(actions, /refreshLibrary\(\)/)
  assert.doesNotMatch(actions + dialog, /\.remove\(|deleteFolder\(/)
})

test('the library backup module never removes, moves or deletes', async () => {
  const code = await read('libraryBackup.ts')
  assert.doesNotMatch(code, /\.(remove|move|deleteFolder|renameFolder)\(/)
  assert.match(code, /loadText/)
})

test('every backend can hand back stored text for backups', async () => {
  const [browser, device, drive] = await Promise.all([read('storageBackend.ts'), read('deviceStore.ts'), read('googleDrive.ts')])
  assert.match(browser, /loadText\?\(id: string\): Promise<string \| null>/)
  assert.match(browser, /loadText: loadStoredText/)
  assert.match(device, /async loadText\(id\)/)
  assert.match(drive, /async loadText\(id\)/)
  assert.match(drive, /alt=media/)
})
