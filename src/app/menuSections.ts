/**
 * Collapsible menu sections (round 13, #333): which of Board, Page and Preferences are open, remembered on this device.
 * Pure helpers (state, parse, serialise, summaries); the header button is app/MenuSection.tsx.
 */
import { BOARD_STYLES } from '../boardStyle'
import { CANVAS_TYPES } from '../canvasTypes'
import type { BoardPickerState } from '../boardPicker'

export type MenuSectionId = 'board' | 'page' | 'preferences'
export const MENU_SECTION_IDS: MenuSectionId[] = ['board', 'page', 'preferences']
export type MenuSectionState = Record<MenuSectionId, boolean>
/** Everything is open the first time, so nothing is hidden before the person chooses to fold it. */
export const DEFAULT_MENU_SECTIONS: MenuSectionState = { board: true, page: true, preferences: true }
export const MENU_SECTIONS_KEY = 'inkpad.menuSections'

/** The folded state of the sections and how to change it (owned by TopLeftBar, shared by the Desktop sheet and the Tablet menu). */
export type MenuSections = { state: MenuSectionState; toggle: (id: MenuSectionId) => void; open: (id: MenuSectionId) => void }

/** Reads stored text; damaged text, unknown keys and non-boolean values are ignored (that section keeps its default). */
export function parseMenuSections(text: string | null | undefined): MenuSectionState {
  let raw: unknown
  try {
    raw = text ? JSON.parse(text) : null
  } catch {
    raw = null
  }
  const data = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const state = { ...DEFAULT_MENU_SECTIONS }
  for (const id of MENU_SECTION_IDS) if (typeof data[id] === 'boolean') state[id] = data[id] as boolean
  return state
}

export function serializeMenuSections(state: MenuSectionState): string {
  const clean: Partial<MenuSectionState> = {}
  for (const id of MENU_SECTION_IDS) clean[id] = state[id] === true
  return JSON.stringify(clean)
}

export function loadMenuSections(storage?: Pick<Storage, 'getItem'>): MenuSectionState {
  try {
    return parseMenuSections((storage ?? window.localStorage).getItem(MENU_SECTIONS_KEY))
  } catch {
    return { ...DEFAULT_MENU_SECTIONS }
  }
}

export function saveMenuSections(state: MenuSectionState, storage?: Pick<Storage, 'setItem'>): void {
  try {
    ;(storage ?? window.localStorage).setItem(MENU_SECTIONS_KEY, serializeMenuSections(state))
  } catch {
    // Storage can be unavailable (private browsing, blocked site data); the menu still works for this session.
  }
}

export function toggleMenuSection(state: MenuSectionState, id: MenuSectionId): MenuSectionState {
  return { ...state, [id]: !state[id] }
}

/** The state with `id` opened (the same object when it already is). */
export function openMenuSection(state: MenuSectionState, id: MenuSectionId): MenuSectionState {
  return state[id] ? state : { ...state, [id]: true }
}

/** A section shows its rows when it is open, and always while the menu search is looking for something (matches are never hidden). */
export function isMenuSectionOpen(state: MenuSectionState, id: MenuSectionId, searching = false): boolean {
  return searching || state[id]
}

/** Maps a row's section name to a collapsible section id (the other sections of the menu cannot be folded). */
export function collapsibleSectionOf(name: string): MenuSectionId | null {
  const id = name.toLowerCase()
  return (MENU_SECTION_IDS as string[]).includes(id) ? (id as MenuSectionId) : null
}

/** "Chalkboard black · Grid", "Clean light · Dotted", "Sketch dark · Cornell". */
export function boardSummary(picker: Pick<BoardPickerState, 'style' | 'dark' | 'chalk' | 'shade' | 'canvas'>): string {
  const style = BOARD_STYLES.find((entry) => entry.id === picker.style)?.label ?? 'Clean'
  const look = picker.chalk ? `${style} ${picker.shade}` : `${style} ${picker.dark ? 'dark' : 'light'}`
  const canvas = CANVAS_TYPES.find((entry) => entry.id === picker.canvas)?.label ?? ''
  return canvas ? `${look} · ${canvas}` : look
}

/** DOM id shared by the header button (aria-controls) and the body. */
export function menuSectionPanelId(id: MenuSectionId, variant: string): string {
  return `${variant}-section-${id}`
}
