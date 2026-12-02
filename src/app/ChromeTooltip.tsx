import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { parseChromeTip, type ChromeTip } from '../chromeTip'

/**
 * Desktop only: one shared tooltip pill (same look as the dock tooltips) for every chrome button that still carries a native `title`.
 * Hover with a mouse shows it after a short delay; a second tooltip within 600 ms shows at once. The title moves to `data-tip` on first hover
 * so the browser's own tooltip does not double it; aria-labels are untouched. Never listens inside the drawing surface.
 */
const SHOW_DELAY = 450
const WARM_WINDOW = 600
const SKIP = 'canvas, input, textarea, select, [contenteditable="true"], .canvas-stage, .tool-dock.desktop-dock'

type Shown = { tip: ChromeTip; x: number; y: number; below: boolean }

export function ChromeTooltip() {
  const [shown, setShown] = useState<Shown | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const current = useRef<Element | null>(null)
  const lastHidden = useRef(0)
  const pill = useRef<HTMLSpanElement | null>(null)
  // Centre on the button, then nudge the measured pill back inside the window (8 px gutter) without re-rendering.
  useLayoutEffect(() => {
    const el = pill.current
    if (!el || !shown) return
    const half = el.offsetWidth / 2
    el.style.left = `${Math.min(Math.max(shown.x, half + 8), window.innerWidth - half - 8)}px`
  }, [shown])

  useEffect(() => {
    const hide = () => {
      window.clearTimeout(timer.current)
      if (current.current) lastHidden.current = performance.now()
      current.current = null
      setShown(null)
    }
    const targetFor = (node: EventTarget | null): HTMLElement | null => {
      if (!(node instanceof Element)) return null
      if (node.closest(SKIP)) return null
      const el = node.closest<HTMLElement>('[title], [data-tip]')
      if (!el || !el.closest('.app-shell')) return null
      const title = el.getAttribute('title')
      if (title) { el.setAttribute('data-tip', title); el.removeAttribute('title') }
      return el.getAttribute('data-tip') ? el : null
    }
    const place = (el: HTMLElement) => {
      const rect = el.getBoundingClientRect()
      const below = rect.top < 64
      setShown({ tip: parseChromeTip(el.getAttribute('data-tip') ?? ''), x: rect.left + rect.width / 2, y: below ? rect.bottom + 8 : rect.top - 8, below })
    }
    const over = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const el = targetFor(event.target)
      if (el === current.current) return
      hide()
      if (!el) return
      current.current = el
      const warm = performance.now() - lastHidden.current < WARM_WINDOW
      timer.current = window.setTimeout(() => { if (current.current === el && el.isConnected) place(el) }, warm ? 0 : SHOW_DELAY)
    }
    const out = (event: PointerEvent) => {
      if (!current.current) return
      const next = event.relatedTarget
      if (next instanceof Node && current.current.contains(next)) return
      hide()
    }
    document.addEventListener('pointerover', over, true)
    document.addEventListener('pointerout', out, true)
    document.addEventListener('pointerdown', hide, true)
    document.addEventListener('keydown', hide, true)
    window.addEventListener('scroll', hide, true)
    window.addEventListener('blur', hide)
    return () => {
      window.clearTimeout(timer.current)
      document.removeEventListener('pointerover', over, true)
      document.removeEventListener('pointerout', out, true)
      document.removeEventListener('pointerdown', hide, true)
      document.removeEventListener('keydown', hide, true)
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('blur', hide)
    }
  }, [])

  if (!shown) return null
  return (
    <span ref={pill} className={`chrome-tip${shown.below ? ' below' : ''}`} aria-hidden="true" style={{ left: shown.x, top: shown.y }}>
      {shown.tip.name}
      {shown.tip.keys.map((key) => <kbd key={key}>{key}</kbd>)}
    </span>
  )
}
