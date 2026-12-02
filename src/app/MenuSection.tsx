import type { ReactNode } from 'react'
import { menuSectionPanelId, type MenuSectionId } from './menuSections'

/**
 * A foldable menu section: a header button (chevron, title, a short summary while folded) over a body that stays in the DOM
 * (`hidden` when folded, so the menu search and tests still see its rows). Shared by the Desktop sheet (`ms`) and the Tablet menu (`menu`).
 * Only the chevron animates (transform), and not under prefers-reduced-motion.
 */
export function MenuSection(props: { id: MenuSectionId; variant: 'ms' | 'menu'; title: string; summary?: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  const { id, variant, title, summary, open } = props
  const panel = menuSectionPanelId(id, variant)
  const header = (
    <button className={`${variant}-fold${open ? ' open' : ''}`} type="button" aria-expanded={open} aria-controls={panel} onClick={props.onToggle}>
      <svg className="fold-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
      <span className="fold-title">{title}</span>
      {!open && summary && <span className="fold-summary">{summary}</span>}
    </button>
  )
  return variant === 'ms'
    ? (
      <section className="ms-section" aria-label={title} data-section={id}>
        <h2 className="ms-title ms-fold-title">{header}</h2>
        <div id={panel} hidden={!open}>{props.children}</div>
      </section>
    )
    : (
      <div className="menu-fold-section" data-section={id}>
        {header}
        <div id={panel} hidden={!open}>{props.children}</div>
      </div>
    )
}
