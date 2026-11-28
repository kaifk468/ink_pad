/**
 * The "+ New diagram" chooser (round 12): which board style, theme and canvas type a new diagram starts with.
 * The last choice is kept on this device (localStorage, like the page template) and preselected next time.
 * Pure helpers only; the menu is in app/HomeScreen.tsx and the document is made in app/useDocuments.ts.
 */
import { BOARD_STYLES, boardFieldsFor, isChalkBoard, type BoardStyleId, type ChalkShade } from './boardStyle'
import { CANVAS_TYPES, canvasFieldsFor, type CanvasType } from './canvasTypes'
import type { PageTemplate } from './pageTemplates'
import { pageChoiceOf, setPageSizeArgs, type PageChoice } from './pagePicker'
import { pageSpecFor, type PageSpec } from './pageSize'

/**
 * `shade` is the Chalkboard shade (additive: a stored choice without it is green). `page` is the page size (round 13); it is left out
 * for Current (the standard growing page), so a choice stored before page sizes existed reads as Current.
 */
export type NewDiagramChoice = { style: BoardStyleId; dark: boolean; canvas: CanvasType; shade: ChalkShade; page?: PageChoice; layout?: 'scroll' }

/** The fields a new diagram is created with (the additive options of onNewDiagram / newDiagramIn / newDiagram). */
export type NewDiagramOptions = { template: PageTemplate; canvas?: string; board?: string; sketchy?: boolean; layout?: string } & PageSpec

export const DEFAULT_NEW_DIAGRAM_CHOICE: NewDiagramChoice = { style: 'clean', dark: false, canvas: 'dotted', shade: 'green' }

const STORAGE_KEY = 'inkpad.newDiagram'

/** Reads a stored value; anything unknown (or a canvas type this build no longer lists) falls back to the default for that part. */
export function parseNewDiagramChoice(value: string | null | undefined): NewDiagramChoice {
  let raw: unknown
  try {
    raw = value ? JSON.parse(value) : null
  } catch {
    raw = null
  }
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const style = BOARD_STYLES.find((entry) => entry.id === data.style)?.id ?? DEFAULT_NEW_DIAGRAM_CHOICE.style
  const canvas = CANVAS_TYPES.find((entry) => entry.id === data.canvas)?.id ?? DEFAULT_NEW_DIAGRAM_CHOICE.canvas
  const page = data.page && typeof data.page === 'object' ? pageChoiceOf(data.page as PageSpec) : {}
  return { style, dark: style !== 'chalk' && data.dark === true, canvas, shade: style === 'chalk' && data.shade === 'black' ? 'black' : 'green', ...(page.size ? { page } : {}), ...(data.layout === 'scroll' ? { layout: 'scroll' as const } : {}) }
}

export function loadNewDiagramChoice(storage?: Pick<Storage, 'getItem'>): NewDiagramChoice {
  try {
    return parseNewDiagramChoice((storage ?? window.localStorage).getItem(STORAGE_KEY))
  } catch {
    return { ...DEFAULT_NEW_DIAGRAM_CHOICE }
  }
}

export function saveNewDiagramChoice(choice: NewDiagramChoice, storage?: Pick<Storage, 'setItem'>): void {
  try {
    const clean = parseNewDiagramChoice(JSON.stringify({ ...choice, page: choice.page?.size ? pageSpecFor(...setPageSizeArgs(choice.page)) : undefined }))
    const { page, ...rest } = clean // rest keeps `layout` ('scroll' only)
    ;(storage ?? window.localStorage).setItem(STORAGE_KEY, JSON.stringify({ ...rest, ...(page?.size ? { page: pageSpecFor(...setPageSizeArgs(page)) } : {}) }))
  } catch {
    // Storage can be unavailable in private browsing or restricted contexts.
  }
}

/** The choice with another page size (Current removes the field, so it is never stored). */
export function choiceWithPage(choice: NewDiagramChoice, page: PageChoice): NewDiagramChoice {
  const { page: _old, ...rest } = choice
  return page.size ? { ...rest, page } : rest
}

/** The choice with the page layout (Separate pages removes the field, so it is never stored). */
export function choiceWithLayout(choice: NewDiagramChoice, layout: 'scroll' | undefined): NewDiagramChoice {
  const { layout: _old, ...rest } = choice
  return layout === 'scroll' ? { ...rest, layout } : rest
}

/** The saved fields for a choice: template + canvas from the canvas type, board + sketchy from the style. */
export function newDiagramOptionsFor(choice: NewDiagramChoice): NewDiagramOptions {
  const canvas = canvasFieldsFor(choice.canvas)
  const board = boardFieldsFor(choice.style, choice.dark, choice.shade)
  return { template: canvas.template, canvas: canvas.canvas, board: board.board, sketchy: board.sketchy, ...(choice.layout === 'scroll' ? { layout: 'scroll' } : {}), ...(choice.page?.size ? pageSpecFor(...setPageSizeArgs(choice.page)) : {}) }
}

/** Sketch and Chalkboard write new text in the hand-drawn font, as picking them on an open diagram does. */
export function newDiagramUsesHandFont(options: Pick<NewDiagramOptions, 'board' | 'sketchy'> | undefined): boolean {
  return Boolean(options && (options.sketchy === true || isChalkBoard(options.board)))
}

/**
 * What Ctrl+N and the File panel "New" create (round 14): the remembered chooser choice, or `undefined` when none was ever made
 * (or storage is unreadable), which keeps the older default (a blank page like the open one). Nothing is copied from the open diagram.
 */
export function rememberedNewDiagramOptions(storage?: Pick<Storage, 'getItem'>): NewDiagramOptions | undefined {
  try {
    const stored = (storage ?? window.localStorage).getItem(STORAGE_KEY)
    if (!stored) return undefined
    return newDiagramOptionsFor(parseNewDiagramChoice(stored))
  } catch {
    return undefined
  }
}
