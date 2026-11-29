import { useEffect, useRef, useState } from 'react'
import {
  CUSTOM_LIMITS, choiceForTile, choiceWithCustomAxis, choiceWithOrient, hasOrientation, pagePreviewRect, pageTiles, type CustomAxis, type PageChoice, type PageTile,
} from '../pagePicker'
import { CUSTOM_STEP, normalizeCustom, type PageOrient, type SheetSize } from '../pageSize'
import { printMarginsApply } from '../printMargins'
import { PickerTile } from './BoardPreviews'
import { enlargedNotice, pageChoiceOf, setPageSizeArgs } from '../pagePicker'
import { chosenSheetSize, type PageSizeWord, type PageSpec } from '../pageSize'

/** The picker's choice, shown sheet, notice and change handler for a menu, from the page size props of the bar. */
export function pagePickerProps(props: { pageSpec?: PageSpec; sheetEnlarged?: boolean; onPageSize?: (size: PageSizeWord | undefined, orient?: PageOrient, custom?: { width?: number; height?: number }) => unknown }) {
  const spec = props.pageSpec ?? {}
  const choice = pageChoiceOf(spec)
  return {
    choice,
    shown: chosenSheetSize(spec),
    notice: props.sheetEnlarged && choice.size ? enlargedNotice(spec) : undefined,
    onChange: (next: PageChoice) => { const [size, orient, custom] = setPageSizeArgs(next); props.onPageSize?.(size, orient, custom) },
  }
}

/** "Print margins" switch row (A4, A5 and Letter only): a per-device guide 0.5 in inside the page edge, screen only. */
export function PrintMarginsRow(props: { variant: 'ms' | 'menu'; pageSpec?: PageSpec; on?: boolean; onChange?: (value: boolean) => void }) {
  if (!props.onChange || !printMarginsApply(props.pageSpec?.size)) return null
  const on = props.on === true
  const toggle = () => props.onChange?.(!on)
  const icon = <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="1.5" /><rect x="7" y="6" width="10" height="12" strokeDasharray="2 2" /></svg>
  if (props.variant === 'ms') {
    return (
      <button className="ms-row" type="button" role="switch" aria-checked={on} title="Print margins: a dashed guide 0.5 in inside the page edge (screen only)" onClick={toggle}>
        {icon}
        <span className="ms-text"><span className="ms-label">Print margins</span><span className="ms-desc">Dashed guide 0.5 in inside the page edge</span></span>
        <span className={`ms-switch${on ? ' on' : ''}`} aria-hidden="true"><span /></span>
      </button>
    )
  }
  return (
    <button className="menu-row menu-switch-row" type="button" role="switch" aria-checked={on} onClick={toggle}>
      {icon}
      <span className="menu-row-label menu-row-stack"><span>Print margins</span><span className="menu-row-sub">Dashed guide 0.5 in inside the page edge. Screen only</span></span>
      <span className={`menu-switch${on ? ' on' : ''}`} aria-hidden="true"><span /></span>
    </button>
  )
}

/** 72x48 preview of a page size: a sheet-coloured rectangle in the real proportions of the page. */
export function PagePreview({ tile }: { tile: PageTile }) {
  const rect = pagePreviewRect(tile.dims)
  return (
    <svg className="bp-preview pp-preview" viewBox="0 0 72 48" aria-hidden="true" focusable="false">
      <rect className="pp-sheet" x={rect.x} y={rect.y} width={rect.width} height={rect.height} rx="1.5" />
      {tile.id === 'current' && <path className="pp-grow" d={`M${rect.x + rect.width / 2} ${rect.y + rect.height - 8}v6m-2.5 -2.5l2.5 2.5l2.5 -2.5`} />}
    </svg>
  )
}

type Variant = 'ms' | 'menu' | 'home'
const CLASSES: Record<Variant, { setting: string; label: string; segments: string; segment: string; note: string }> = {
  ms: { setting: 'ms-setting', label: 'ms-setting-label', segments: 'ms-segments two', segment: 'ms-segment', note: 'ms-note' },
  menu: { setting: 'menu-setting', label: 'menu-setting-label', segments: 'menu-segments two', segment: 'menu-segment', note: 'menu-note' },
  home: { setting: 'pp-setting', label: 'pp-setting-label', segments: 'home-new-theme', segment: '', note: 'home-new-note' },
}

/**
 * Page layout switch (round 14, #356): Separate pages / Vertical scroll. `layout` is the saved word (undefined or an unknown word = separate pages).
 * The menu variant uses 44 px segments (tablet touch targets).
 */
export function LayoutSwitch(props: { variant: Variant; layout: string | undefined; onLayout?: (layout: 'scroll' | undefined) => void }) {
  const c = CLASSES[props.variant]
  const scroll = props.layout === 'scroll'
  return (
    <div className={c.setting}>
      <span className={c.label}>Layout</span>
      <div className={`${c.segments}${props.variant === 'menu' ? ' lane-touch' : ''}`} role="group" aria-label="Page layout">
        {([[undefined, 'Separate pages'], ['scroll', 'Vertical scroll']] as const).map(([value, label]) => (
          <button key={label} type="button" className={`${c.segment}${scroll === (value === 'scroll') ? ' selected' : ''}`} aria-pressed={scroll === (value === 'scroll')} onClick={() => props.onLayout?.(value)}>{label}</button>
        ))}
      </div>
    </div>
  )
}

function CustomField(props: { axis: CustomAxis; value: number; variant: Variant; touch: boolean; choice: PageChoice; onChange: (choice: PageChoice) => void }) {
  const { axis, value } = props
  const [draft, setDraft] = useState(String(value))
  useEffect(() => { setDraft(String(value)) }, [value])
  const limits = CUSTOM_LIMITS[axis]
  /** Set by Escape so the blur that follows it does not apply the text that was being typed. */
  const cancelRef = useRef(false)
  // Applied on blur and Enter; text that is not a number is never applied (the field goes back to the current value).
  const commit = () => {
    if (cancelRef.current) { cancelRef.current = false; setDraft(String(value)); return }
    const next = choiceWithCustomAxis(props.choice, axis, draft)
    if (next) props.onChange(next)
    else setDraft(String(value))
  }
  const label = axis === 'width' ? 'Width' : 'Height'
  return (
    <label className={`pp-field${props.touch ? ' touch' : ''}`}>
      <span>{label}</span>
      <input type="number" inputMode="numeric" min={limits.min} max={limits.max} step={CUSTOM_STEP} value={draft} aria-label={`Custom page ${axis}, ${limits.min} to ${limits.max}`}
        onChange={(event) => setDraft(event.target.value)} onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') { event.preventDefault(); commit() }
          // Escape drops the typed text and leaves the field, so the next Escape closes the menu.
          else if (event.key === 'Escape') { event.preventDefault(); cancelRef.current = true; setDraft(String(value)); event.currentTarget.blur() }
          event.stopPropagation()
        }} />
    </label>
  )
}

/**
 * The page size picker shared by the Desktop sheet, the Tablet menu and the new-diagram chooser: tiles (Current, Wide, A4, A5,
 * Letter, Slide 16:9, Slide 4:3, Tall, Custom), a Portrait / Landscape switch for sizes that have one, Custom width / height,
 * and an optional notice. Controlled: it reports the next choice and the caller applies it.
 */
export function PageSizePicker(props: { choice: PageChoice; shown?: SheetSize; variant: Variant; touch: boolean; notice?: string; onChange: (choice: PageChoice) => void }) {
  const { choice, variant } = props
  const c = CLASSES[variant]
  const tiles = pageTiles(choice)
  const orient = choice.orient
  const custom = normalizeCustom(choice.custom)
  return (
    <>
      <div className={c.setting}>
        <div className="bp-tiles pp-tiles" role="group" aria-label="Page size">
          {tiles.map((tile) => (
            <PickerTile key={tile.id} label={tile.label} sub={props.touch ? tile.sub : tile.hint} title={tile.caption} selected={tile.selected} onClick={() => props.onChange(choiceForTile(tile.id, choice, props.shown))}>
              <PagePreview tile={tile} />
            </PickerTile>
          ))}
        </div>
      </div>
      {hasOrientation(choice.size) && (
        <div className={c.setting}>
          <span className={c.label}>Orientation</span>
          <div className={c.segments} role="group" aria-label="Page orientation">
            {(['portrait', 'landscape'] as PageOrient[]).map((value) => (
              <button key={value} type="button" className={`${c.segment}${orient === value ? ' selected' : ''}`} aria-pressed={orient === value} onClick={() => props.onChange(choiceWithOrient(choice, value))}>{value === 'portrait' ? 'Portrait' : 'Landscape'}</button>
            ))}
          </div>
        </div>
      )}
      {choice.size === 'custom' && (
        <div className={c.setting}>
          <span className={c.label}>Custom size</span>
          <div className="pp-fields">
            <CustomField axis="width" value={custom.width} variant={variant} touch={props.touch} choice={choice} onChange={props.onChange} />
            <span className="pp-times" aria-hidden="true">×</span>
            <CustomField axis="height" value={custom.height} variant={variant} touch={props.touch} choice={choice} onChange={props.onChange} />
          </div>
        </div>
      )}
      {props.notice && <p className={`${c.note} pp-notice`} role="status">{props.notice}</p>}
    </>
  )
}
