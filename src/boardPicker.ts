/**
 * Pure helpers for the Board style and canvas type pickers (menus, command palette, previews).
 * Rendering lives in app/BoardPreviews.tsx; nothing here touches the document or the canvas.
 */
import { boardStyleOf, chalkShadeOf, isChalkBoard, boardTheme, isDarkBoard, type BoardStyleId, type ChalkShade } from './boardStyle'
import { CANVAS_TYPES, effectiveCanvasType, type CanvasType } from './canvasTypes'
import type { PageTemplate } from './pageTemplates'

export type BoardPickerState = {
  /** Selected style tile: Sketch only when sketchy is on and the board is not chalk. */
  style: BoardStyleId
  /** True on the dark theme of Clean / Sketch. */
  dark: boolean
  /** Chalkboard is always dark, so the Light / Dark choice is replaced by a note. */
  chalk: boolean
  /** The Chalkboard shade (green unless the board is 'chalkblack'); only shown while chalk is true. */
  shade: ChalkShade
  /** Selected canvas tile. */
  canvas: CanvasType
  /** Line and dot spacing only applies to a ruled canvas. */
  showSpacing: boolean
  /** The lane settings (rows or columns, count, names) show on the Lanes canvas only. */
  showLanes: boolean
  /** Sheet colour is set by the board while it is dark or chalk. */
  sheetFromBoard: boolean
}

export function boardPickerState(board: string | undefined, sketchy: boolean, template: PageTemplate, canvas: string | undefined): BoardPickerState {
  const effective = effectiveCanvasType(template, canvas)
  return {
    style: boardStyleOf(board, sketchy),
    dark: isDarkBoard(board),
    chalk: isChalkBoard(board),
    shade: chalkShadeOf(board),
    canvas: effective,
    showSpacing: effective !== 'blank' && effective !== 'lanes',
    showLanes: effective === 'lanes',
    sheetFromBoard: boardTheme(board) !== 'light',
  }
}

/** Words that find the Board rows in the menu search (and the palette entries). */
export const BOARD_STYLE_KEYWORDS = 'board style theme clean sketch sketchy hand-drawn chalkboard chalk dark light paper'
export const BOARD_THEME_KEYWORDS = 'board theme dark light night mode chalk'
/** Mark strength row (Faint / Normal / Bold) in the Board section. */
export const BOARD_MARKS_KEYWORDS = 'board marks dots lines strength faint normal bold projector contrast'
/** Lane settings row (Rows / Columns, count, names), shown on the Lanes canvas. */
export const BOARD_LANES_KEYWORDS = 'board lanes swimlane rows columns count names header'
export const BOARD_CANVAS_KEYWORDS = 'board canvas type paper page template blank dots dotted lined ruled grid graph isometric cornell notes lanes swimlane swimlanes notebook margin'

/** SVG path data for a canvas type drawn in a w x h preview. Dots are zero-length segments (draw with a round cap). */
export function canvasPreviewMarks(type: CanvasType, w = 72, h = 48): { dots: string; lines: string; strong: string; margin?: string } {
  const out: { dots: string; lines: string; strong: string; margin?: string } = { dots: '', lines: '', strong: '' }
  if (type === 'dotted') {
    for (let y = 6; y <= h - 4; y += 8) for (let x = 6; x <= w - 4; x += 8) out.dots += `M${x} ${y}h0`
  } else if (type === 'isometric') {
    for (let row = 0, y = 6; y <= h - 4; row += 1, y += 7) for (let x = 6 + (row % 2 ? 4 : 0); x <= w - 4; x += 8) out.dots += `M${x} ${y}h0`
  } else if (type === 'lined') {
    for (let y = 10; y <= h - 4; y += 8) out.lines += `M0 ${y}H${w}`
  } else if (type === 'grid') {
    for (let y = 8; y < h; y += 8) out.lines += `M0 ${y}H${w}`
    for (let x = 8; x < w; x += 8) out.lines += `M${x} 0V${h}`
  } else if (type === 'cornell') {
    for (let y = 10; y <= h - 16; y += 8) out.lines += `M0 ${y}H${w}`
    out.strong = `M20 0V${h - 12}M0 ${h - 12}H${w}`
  } else if (type === 'notebook') {
    for (let y = 10; y <= h - 4; y += 8) out.lines += `M0 ${y}H${w}`
    out.margin = `M14 0V${h}`
    out.strong = `M0 6H${w}`
  } else if (type === 'lanes') {
    // Four rows lanes: borders between them and the header column's edge.
    for (let y = 12; y < h; y += 12) out.lines += `M0 ${y}H${w}`
    out.strong = `M14 0V${h}`
  }
  return out
}

export type BoardCommand =
  | { id: string; label: string; keywords: string; kind: 'style'; style: BoardStyleId; dark: boolean; shade?: ChalkShade }
  | { id: string; label: string; keywords: string; kind: 'canvas'; canvas: CanvasType }

/** Command palette entries for the board and canvas pickers, given the diagram's current style and theme. */
export function boardCommands(style: BoardStyleId, dark: boolean, _shade: ChalkShade = 'green'): BoardCommand[] {
  const commands: BoardCommand[] = [
    { id: 'board:clean', label: 'Board: Clean', keywords: 'board style clean crisp paper', kind: 'style', style: 'clean', dark },
    { id: 'board:sketch', label: 'Board: Sketch', keywords: 'board style sketch sketchy hand-drawn rough', kind: 'style', style: 'sketch', dark },
    { id: 'board:chalk', label: 'Board: Chalkboard green', keywords: 'board style chalkboard chalk blackboard dark green', kind: 'style', style: 'chalk', dark: false, shade: 'green' },
    { id: 'board:chalkblack', label: 'Board: Chalkboard black', keywords: 'board style chalkboard chalk blackboard black charcoal dark', kind: 'style', style: 'chalk', dark: false, shade: 'black' },
  ]
  // Light / Dark applies to Clean and Sketch; the chalkboard is always dark.
  if (style !== 'chalk') {
    commands.push(dark
      ? { id: 'board:light', label: 'Board: Light theme', keywords: 'board theme light day white', kind: 'style', style, dark: false }
      : { id: 'board:dark', label: 'Board: Dark theme', keywords: 'board theme dark night mode', kind: 'style', style, dark: true })
  }
  for (const type of CANVAS_TYPES) {
    commands.push({ id: `canvas:${type.id}`, label: `Canvas: ${type.label}`, keywords: `canvas page paper ${type.id} ${type.label.toLowerCase()} ${type.description.toLowerCase()}${type.id === 'grid' ? ' graph squares' : ''}`, kind: 'canvas', canvas: type.id })
  }
  return commands
}
