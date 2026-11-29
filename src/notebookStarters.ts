/**
 * Notebook starters in the new-diagram chooser (round 15, #383 / #384). A starter is an ordinary document: named pages and ordinary text
 * items, built with the existing fields only (page names, size / orient, canvas, layout). No new saved field and no new item kind.
 * Pure (no DOM); the chooser is in app/HomeScreen.tsx and the document is made through blankDocument in app/useDocuments.ts.
 */
import type { CanvasItem } from './canvasModel'
import { DEFAULT_INK } from './boardStyle'
import { canvasFieldsFor } from './canvasTypes'
import { createDocument, type DocumentPageBackground, type DocumentPageSpacing, type InkPadDocument } from './documentFormat'
import type { NewDiagramOptions } from './newDiagramChoice'
import { pageSpecFor } from './pageSize'
import { createTextObject } from './textLayout'

export type NotebookStarterId = 'interview' | 'study' | 'deck'

export const NOTEBOOK_STARTERS: Array<{ id: NotebookStarterId; label: string; description: string }> = [
  { id: 'interview', label: 'Interview (4 pages)', description: 'Requirements, API and data, High-level design, Deep dive: a heading on each page' },
  { id: 'study', label: 'Study notes (A4, scroll)', description: 'A4 portrait, lined, pages stacked in one column; page 1 is "Contents"' },
  { id: 'deck', label: 'Slide deck (16:9, 5 pages)', description: 'Slide 16:9 pages, separate: Title, Problem, Architecture, Trade-offs, Questions, a heading on each' },
]

const HEADING_SIZE = 44
const PROMPT_SIZE = 28
const LEFT = 80
const TOP = 70
const PROMPT_TOP = TOP + 90

export const INTERVIEW_PAGES: Array<{ name: string; prompts: string[] }> = [
  { name: 'Requirements', prompts: ['Functional', 'Non-functional', 'Scale estimates'] },
  { name: 'API and data', prompts: ['Endpoints', 'Entities', 'Storage choice'] },
  { name: 'High-level design', prompts: ['Components', 'Data flow'] },
  { name: 'Deep dive', prompts: ['Bottlenecks', 'Trade-offs', 'Failure cases'] },
]

export const DECK_PAGES: Array<{ name: string; prompts: string[] }> = [
  { name: 'Title', prompts: ['Subtitle', 'Presenter and date'] },
  { name: 'Problem', prompts: ['Context', 'Goals'] },
  { name: 'Architecture', prompts: ['Components', 'Data flow'] },
  { name: 'Trade-offs', prompts: ['Options considered', 'Decision'] },
  { name: 'Questions', prompts: ['Open questions', 'Next steps'] },
]

type Context = { background: DocumentPageBackground; spacing?: DocumentPageSpacing }

/** The heading (and a few short prompt lines) of one page. `nextId` hands out text ids that are unique across the whole diagram. */
function pageItems(heading: string, prompts: string[], nextId: () => number): CanvasItem[] {
  const items: CanvasItem[] = [createTextObject(nextId(), LEFT, TOP, heading, DEFAULT_INK, HEADING_SIZE)]
  if (prompts.length > 0) items.push(createTextObject(nextId(), LEFT, PROMPT_TOP, prompts.join('\n'), DEFAULT_INK, PROMPT_SIZE))
  return items
}

/**
 * The document for a starter. `options` is what the chooser would create for the picked board (template, canvas, board, sketchy, page size, layout);
 * Interview keeps all of it, Slide deck keeps the board and canvas but forces Slide 16:9 with separate pages, Study notes forces A4 portrait, Lined and the scroll layout and keeps the picked board and theme.
 */
export function notebookStarterDocument(id: NotebookStarterId, options: NewDiagramOptions, context: Context, now?: string): InkPadDocument {
  let counter = 0
  const nextId = () => ++counter
  const base = { background: context.background, ...(context.spacing ? { spacing: context.spacing } : {}), board: options.board, sketchy: options.sketchy }
  if (id === 'study') {
    const lined = canvasFieldsFor('lined')
    return createDocument({ ...base, template: lined.template, canvas: lined.canvas, layout: 'scroll', ...pageSpecFor('a4', 'portrait'), items: pageItems('Contents', [], nextId), pageNames: ['Contents'] }, now)
  }
  if (id === 'deck') {
    const [title, ...others] = DECK_PAGES
    return createDocument({
      ...base, template: options.template, canvas: options.canvas, ...pageSpecFor('slide'),
      items: pageItems(title.name, title.prompts, nextId),
      extraPages: others.map((page) => pageItems(page.name, page.prompts, nextId)),
      pageNames: DECK_PAGES.map((page) => page.name),
    }, now)
  }
  const [first, ...rest] = INTERVIEW_PAGES
  return createDocument({
    ...base, template: options.template, canvas: options.canvas, layout: options.layout, size: options.size, orient: options.orient, width: options.width, height: options.height,
    items: pageItems(first.name, first.prompts, nextId),
    extraPages: rest.map((page) => pageItems(page.name, page.prompts, nextId)),
    pageNames: INTERVIEW_PAGES.map((page) => page.name),
  }, now)
}
