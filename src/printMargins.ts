import { knownPageSize } from './pageSize'

/** Per-device switch for the print margin guide (a faint dashed rectangle inside the page edge). Screen only. */
export const PRINT_MARGINS_KEY = 'inkpad.printMargins'
/** 0.5 in at the paper sizes' 150 units per inch. */
export const PRINT_MARGIN_UNITS = 75

type StorageLike = { getItem(key: string): string | null; setItem(key: string, value: string): void }

/** Paper sizes that can show the guide: A4, A5 and Letter, either orientation. */
export function printMarginsApply(size: unknown): boolean {
  const word = knownPageSize(size)
  return word === 'a4' || word === 'a5' || word === 'letter'
}

export function readPrintMargins(storage: StorageLike | null | undefined): boolean {
  try { return storage?.getItem(PRINT_MARGINS_KEY) === '1' } catch { return false }
}

export function writePrintMargins(storage: StorageLike | null | undefined, value: boolean): void {
  try { storage?.setItem(PRINT_MARGINS_KEY, value ? '1' : '0') } catch { /* the choice just is not remembered */ }
}

/** Whether the guide is drawn: the switch is on and the page is a paper size. */
export function printMarginsVisible(on: boolean, size: unknown): boolean {
  return on && printMarginsApply(size)
}

/** The guide's box (sheet units, from the sheet's top-left corner): inset from the chosen page size, not from a sheet that grew taller or wider. */
export function printMarginsBox(frame: { width: number; baseHeight: number }): { left: number; top: number; width: number; height: number } {
  return { left: PRINT_MARGIN_UNITS, top: PRINT_MARGIN_UNITS, width: Math.max(0, frame.width - PRINT_MARGIN_UNITS * 2), height: Math.max(0, frame.baseHeight - PRINT_MARGIN_UNITS * 2) }
}
