import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
const read = (p) => readFile(new URL(`../src/${p}`, import.meta.url), 'utf8')

test('UI round 11: chrome tooltip keeps its natural width so the clamp keeps it on screen', async () => {
  const css = await read('app/desktop-dock.css')
  assert.match(css, /\.chrome-tip \{[^}]*width: max-content; max-width: 280px/)
})

test('UI round 11: desktop page pill sits under the top bars, respects reduced motion; tablet rule untouched', async () => {
  const css = await read('styles.css')
  assert.match(css, /\.page-pill \{ position: absolute; left: 50%; top: 16px;/)
  assert.match(css, /\[data-input-mode="desktop"\] \.page-pill \{ top: 72px;/)
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \[data-input-mode="desktop"\] \.page-pill/)
})

test('UI round 11: Export explains disabled image tiles and uses a drawn chevron for the fold', async () => {
  const panel = await read('FilePanel.tsx')
  const css = await read('styles.css')
  assert.match(panel, /Nothing on the board yet/)
  assert.match(css, /\[data-input-mode=\"desktop\"\] \.export-more > summary::-webkit-details-marker \{ display: none; \}/)
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.app-shell\[data-input-mode=\"desktop\"\] \.export-more > summary::before \{ transition: none; \}/)
})
