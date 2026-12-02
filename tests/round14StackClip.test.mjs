import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')

test('scroll layout: the page canvas clip held while the ink layer is copied spans the whole stack (neighbour ink is not clipped away)', () => {
  assert.match(app, /if \(stackActive\) \{\s*const stride = stackStrideNow\(\)\s*const ws = workspaceBoundsRef\.current\s*ctx\.rect\(ws\.x, ws\.y - pageIndexRef\.current \* stride, ws\.width, ws\.height \+ \(pagesRef\.current\.length - 1\) \* stride\)\s*\} else ctx\.rect\(workspaceBoundsRef\.current\.x, workspaceBoundsRef\.current\.y, workspaceBoundsRef\.current\.width, workspaceBoundsRef\.current\.height\)/)
})

test('tablet menu switch descriptions wrap instead of being clipped', () => {
  assert.match(css, /\.menu-row-sub \{[^}]*white-space: normal/)
  assert.match(css, /\.menu-row-stack \{[^}]*min-width: 0/)
})
