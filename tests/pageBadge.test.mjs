import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { loadModule } from './helpers/loadModule.mjs'

const b = await loadModule('pageBadge.ts')
const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8')

test('badge info is only kept for fixed sizes and the scroll layout', () => {
  assert.equal(b.pageBadgeInfoOf(undefined), undefined)
  assert.equal(b.pageBadgeInfoOf({}), undefined)
  assert.equal(b.pageBadgeInfoOf({ size: 'weird' }), undefined)
  assert.deepEqual(b.pageBadgeInfoOf({ size: 'a4', orient: 'landscape' }), { size: 'a4' })
  assert.deepEqual(b.pageBadgeInfoOf({ size: 'custom', width: 1500, height: 1000 }), { size: 'custom', width: 1500, height: 1000 })
  assert.deepEqual(b.pageBadgeInfoOf({ layout: 'scroll' }), { layout: 'scroll' })
  assert.deepEqual(b.pageBadgeInfoOf({ size: 'slide', layout: 'scroll' }), { size: 'slide', layout: 'scroll' })
})

test('badge labels: size name, then Scroll; none for the standard page', () => {
  assert.deepEqual(b.pageBadgeLabels(undefined), [])
  assert.deepEqual(b.pageBadgeLabels({}), [])
  assert.deepEqual(b.pageBadgeLabels({ size: 'a4' }), ['A4'])
  assert.deepEqual(b.pageBadgeLabels({ size: 'slide' }), ['Slide 16:9'])
  assert.deepEqual(b.pageBadgeLabels({ size: 'custom', width: 1500, height: 1000 }), ['Custom 1500 × 1000'])
  assert.deepEqual(b.pageBadgeLabels({ size: 'a5', layout: 'scroll' }), ['A5', 'Scroll'])
  assert.deepEqual(b.pageBadgeLabels({ layout: 'scroll' }), ['Scroll'])
})

test('Drive property round trip, and bad text gives no badge', () => {
  const info = { size: 'custom', width: 1500, height: 1000, layout: 'scroll' }
  const text = b.stringifyPageBadgeInfo(info)
  assert.ok(text.length < 100)
  assert.deepEqual(b.parsePageBadgeInfo(text), info)
  assert.equal(b.stringifyPageBadgeInfo(undefined), undefined)
  assert.equal(b.parsePageBadgeInfo('not json'), undefined)
  assert.equal(b.parsePageBadgeInfo(undefined), undefined)
  assert.equal(b.parsePageBadgeInfo('{"size":"nope"}'), undefined)
})

test('summaries carry the optional page field and the Library shows it', () => {
  assert.match(read('documentStore.ts'), /page\?: PageBadgeInfo/)
  assert.match(read('documentStore.ts'), /\.\.\.badgeField\(document\)/)
  assert.match(read('deviceStore.ts'), /pageBadgeInfoOf\(parsed\.document\.page\)/)
  assert.match(read('googleDrive.ts'), /pageBadge/)
  assert.match(read('app/HomeScreen.tsx'), /pageBadgeLabels\(entry\.page\)/)
})
