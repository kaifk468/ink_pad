import assert from 'node:assert/strict'
import test from 'node:test'

import { loadModule } from './helpers/loadModule.mjs'

const { parseChromeTip, looksLikeKeys } = await loadModule('chromeTip.ts')

test('a trailing key combination becomes shortcut chips', () => {
  assert.deepEqual({ ...parseChromeTip('Undo (Ctrl+Z)') }, { name: 'Undo', keys: ['Ctrl+Z'] })
  assert.deepEqual({ ...parseChromeTip('Redo (Ctrl+Shift+Z)') }, { name: 'Redo', keys: ['Ctrl+Shift+Z'] })
  assert.deepEqual({ ...parseChromeTip('Zoom in (+)') }, { name: 'Zoom in', keys: ['+'] })
  assert.deepEqual({ ...parseChromeTip('Redo (Ctrl+Y or Ctrl+Shift+Z)') }, { name: 'Redo', keys: ['Ctrl+Y', 'Ctrl+Shift+Z'] })
})

test('a shared title\'s "on a computer" qualifier is dropped; prose in brackets stays part of the name', () => {
  assert.deepEqual({ ...parseChromeTip('Restore UML connector tools (drag to move)') }, { name: 'Restore UML connector tools (drag to move)', keys: [] })
  assert.deepEqual({ ...parseChromeTip('Library: all diagrams and folders (Ctrl+O on a computer)') }, { name: 'Library: all diagrams and folders', keys: ['Ctrl+O'] })
  assert.deepEqual({ ...parseChromeTip('  File, page   and canvas options ') }, { name: 'File, page and canvas options', keys: [] })
})

test('key detection', () => {
  assert.equal(looksLikeKeys('Ctrl+S'), true)
  assert.equal(looksLikeKeys('Esc'), true)
  assert.equal(looksLikeKeys('on a computer'), false)
})
