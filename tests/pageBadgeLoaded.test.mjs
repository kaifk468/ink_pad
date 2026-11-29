import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { loadModule } from './helpers/loadModule.mjs'

const b = await loadModule('pageBadge.ts')
const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8')

const entries = () => [
  { id: 'a', title: 'Old A4', updatedAt: '2026-01-01T00:00:00.000Z' },
  { id: 'b', title: 'Has badge', updatedAt: '2026-02-01T00:00:00.000Z', page: { size: 'slide' } },
  { id: 'c', title: 'Plain', updatedAt: '2026-03-01T00:00:00.000Z' },
]

test('withLoadedBadges fills a missing badge from the opened document and changes nothing else', () => {
  const loaded = new Map([['a', b.pageBadgeInfoOf({ size: 'a4', layout: 'scroll' })], ['c', b.pageBadgeInfoOf({})]])
  const input = entries()
  const out = b.withLoadedBadges(input, loaded)
  assert.deepEqual(out[0], { id: 'a', title: 'Old A4', updatedAt: '2026-01-01T00:00:00.000Z', page: { size: 'a4', layout: 'scroll' } })
  assert.equal(out[0].updatedAt, input[0].updatedAt, 'updatedAt untouched')
  assert.equal(out[1], input[1], 'an entry that already has a badge is kept as it is')
  assert.equal(out[2], input[2], 'a standard page stays without a badge')
  assert.equal(input[0].page, undefined, 'the input list is not mutated')
  assert.deepEqual(b.pageBadgeLabels(out[0].page), ['A4', 'Scroll'])
})

test('withLoadedBadges returns the same array when nothing changes', () => {
  const input = entries()
  assert.equal(b.withLoadedBadges(input, new Map()), input)
  assert.equal(b.withLoadedBadges(input, new Map([['b', { size: 'a4' }], ['zzz', { size: 'a4' }], ['c', undefined]])), input)
})

test('wiring: opened diagram badge is cached in memory, applied to every library list, dropped on save', () => {
  const documents = read('app/useDocuments.ts')
  assert.match(documents, /loadedBadgesRef\.current\.set\(id, pageBadgeInfoOf\(loaded\.page\)\)/)
  assert.match(documents, /setLibrary\(withLoadedBadges\(listed\.documents, loadedBadgesRef\.current\)\)/)
  assert.match(documents, /setLibrary\(withLoadedBadges\(cached\.documents, loadedBadgesRef\.current\)\)/)
  assert.match(documents, /loadedBadgesRef\.current\.delete\(newId\)/)
})
