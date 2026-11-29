import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'

const backup = await loadModule('libraryBackup.ts')
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')
const DAY = 86_400_000
const now = new Date('2026-11-29T12:00:00Z')
const ago = (days) => new Date(now.getTime() - days * DAY)

test('reminder: shown for no backup or one older than 14 days, with the text', () => {
  assert.deepEqual(backup.backupReminder({ lastBackupAt: null, now, diagramCount: 3 }), { text: 'Never backed up' })
  assert.deepEqual(backup.backupReminder({ lastBackupAt: ago(15), now, diagramCount: 1 }), { text: 'Last backup 15 days ago' })
})

test('reminder: hidden for a recent backup, no diagrams, or a snooze that has not ended', () => {
  assert.equal(backup.backupReminder({ lastBackupAt: ago(14), now, diagramCount: 3 }), null)
  assert.equal(backup.backupReminder({ lastBackupAt: ago(2), now, diagramCount: 3 }), null)
  assert.equal(backup.backupReminder({ lastBackupAt: null, now, diagramCount: 0 }), null)
  assert.equal(backup.backupReminder({ lastBackupAt: null, now, diagramCount: 2, snoozedUntil: new Date(now.getTime() + DAY) }), null)
  assert.notEqual(backup.backupReminder({ lastBackupAt: null, now, diagramCount: 2, snoozedUntil: new Date(now.getTime() - 1) }), null)
  assert.notEqual(backup.backupReminder({ lastBackupAt: null, now, diagramCount: 2, snoozedUntil: new Date('nope') }), null)
})

test('snooze: 7 days, per storage kind, defensive against broken storage', () => {
  const values = new Map()
  const store = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }
  backup.snoozeBackupReminder(store, 'drive', now)
  assert.equal(backup.readBackupSnooze(store, 'drive').getTime(), now.getTime() + 7 * DAY)
  assert.equal(backup.readBackupSnooze(store, 'browser'), null)
  assert.ok(values.has('inkpad.backupSnooze.drive'))
  values.set('inkpad.backupSnooze.browser', 'garbage')
  assert.equal(backup.readBackupSnooze(store, 'browser'), null)
  const broken = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
  assert.equal(backup.readBackupSnooze(broken, 'drive'), null)
  assert.doesNotThrow(() => backup.snoozeBackupReminder(broken, 'drive', now))
  assert.equal(backup.readBackupSnooze(null, 'drive'), null)
})

test('wiring: menu row in both menus, dot, existing backup action, recompute after a backup', async () => {
  const bar = await read('app/TopLeftBar.tsx')
  assert.match(bar, /menu-reminder-dot/)
  assert.match(bar, /Back up now/)
  assert.match(bar, />Later</)
  assert.match(bar, /<BackupReminderRow reminder=\{props\.backupReminder\}/)
  const sheet = await read('app/DesktopMenuSheet.tsx')
  assert.match(sheet, /<BackupReminderRow reminder=\{props\.backupReminder\}/)
  const docs = await read('app/useDocuments.ts')
  assert.match(docs, /diagramCount: Math\.max\(library\.length, currentDocId \|\| hasAnyItems\(\) \? 1 : 0\)/)
  assert.match(docs, /backupTick >= 0/)
  const app = await read('App.tsx')
  assert.match(app, /backupReminder=\{backupReminderNotice \? \{ text: backupReminderNotice\.text, onBackUp: \(\) => \{ if \(!backupApi\.isBusy\(\)\) \{ setBackupFolder\(null\); setBackupDialog\('backup-download'\)/)
})
