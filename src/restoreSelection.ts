import type { BackupModel } from './libraryBackup'

/**
 * Selective restore (round 16, #404): pure helpers, no DOM and no storage.
 *
 * A selection is a set of strings: a diagram's entry `file` key, or (for a folder with no diagram anywhere below it)
 * that folder's own key from `emptyFolderKey`. Folders that hold diagrams are never keys: they come along with their
 * ticked diagrams. `undefined` selection always means "everything" (the behaviour before this feature).
 * Decision: an explicitly ticked empty folder is recreated; a folder whose diagrams are all unticked is not created.
 */

export type RestoreSelection = ReadonlySet<string>
export type TreeDiagram = { kind: 'diagram'; id: string; file: string; title: string; path: string[] }
export type TreeFolder = {
  kind: 'folder'
  id: string
  name: string
  path: string[]
  children: TreeNode[]
  /** Every selection key at or below this folder: diagram files, plus the keys of empty folders. */
  keys: string[]
  /** How many diagrams are at or below this folder. */
  diagrams: number
}
export type TreeNode = TreeFolder | TreeDiagram
export type RestoreTree = { roots: TreeNode[]; keys: string[]; diagramFiles: string[] }
export type TriState = 'all' | 'some' | 'none'

const SEP = '\u0000'
const lowerKey = (path: ReadonlyArray<string>) => path.map((name) => name.toLowerCase()).join(SEP)
export const emptyFolderKey = (path: ReadonlyArray<string>) => `\u0001folder${SEP}${lowerKey(path)}`

type Source = Pick<BackupModel, 'folders' | 'diagrams'>

const nodeName = (node: TreeNode) => (node.kind === 'folder' ? node.name : node.title)

/** Folders (from folder records and from diagram paths) and diagrams as a tree; siblings sorted folders first, then by name. */
export function buildRestoreTree(backup: Source): RestoreTree {
  const folderAt = new Map<string, TreeFolder>()
  const roots: TreeNode[] = []
  const ensure = (path: string[]): TreeFolder => {
    const key = lowerKey(path)
    const known = folderAt.get(key)
    if (known) return known
    const folder: TreeFolder = { kind: 'folder', id: `f${SEP}${key}`, name: path[path.length - 1], path: [...path], children: [], keys: [], diagrams: 0 }
    folderAt.set(key, folder)
    if (path.length > 1) ensure(path.slice(0, -1)).children.push(folder)
    else roots.push(folder)
    return folder
  }
  for (const record of backup.folders) if (record.path.length > 0) ensure(record.path)
  for (const entry of backup.diagrams) {
    const diagram: TreeDiagram = { kind: 'diagram', id: `d${SEP}${entry.file}`, file: entry.file, title: entry.title, path: [...entry.path] }
    if (entry.path.length === 0) roots.push(diagram)
    else ensure(entry.path).children.push(diagram)
  }
  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'folder' ? -1 : 1) || nodeName(a).localeCompare(nodeName(b), undefined, { sensitivity: 'base' }))
    for (const node of nodes) if (node.kind === 'folder') sortNodes(node.children)
  }
  sortNodes(roots)
  const fill = (folder: TreeFolder) => {
    for (const child of folder.children) {
      if (child.kind === 'folder') { fill(child); folder.keys.push(...child.keys); folder.diagrams += child.diagrams }
      else { folder.keys.push(child.file); folder.diagrams += 1 }
    }
    if (folder.diagrams === 0) folder.keys.push(emptyFolderKey(folder.path))
  }
  const keys: string[] = []
  for (const node of roots) {
    if (node.kind === 'folder') { fill(node); keys.push(...node.keys) } else keys.push(node.file)
  }
  return { roots, keys, diagramFiles: backup.diagrams.map((entry) => entry.file) }
}

export const selectAll = (tree: RestoreTree): Set<string> => new Set(tree.keys)
export const selectNone = (): Set<string> => new Set()

export function folderState(folder: TreeFolder, selection: RestoreSelection): TriState {
  let on = 0
  for (const key of folder.keys) if (selection.has(key)) on += 1
  return on === 0 ? 'none' : on === folder.keys.length ? 'all' : 'some'
}

/** Ticks the folder's whole subtree (rows hidden by the filter included); a fully ticked folder unticks its whole subtree instead. */
export function toggleFolder(folder: TreeFolder, selection: RestoreSelection): Set<string> {
  const next = new Set(selection)
  if (folderState(folder, selection) === 'all') for (const key of folder.keys) next.delete(key)
  else for (const key of folder.keys) next.add(key)
  return next
}

export function toggleDiagram(file: string, selection: RestoreSelection): Set<string> {
  const next = new Set(selection)
  if (next.has(file)) next.delete(file)
  else next.add(file)
  return next
}

export function selectionCounts(tree: RestoreTree, selection: RestoreSelection): { selected: number; total: number } {
  let selected = 0
  for (const file of tree.diagramFiles) if (selection.has(file)) selected += 1
  return { selected, total: tree.diagramFiles.length }
}

export type TreeRow = { node: TreeNode; depth: number }

/**
 * The rows to show, depth first. A blank query shows everything. Otherwise a diagram shows when its title contains the text
 * (case-insensitive), and a folder shows when its own name does (then all of its contents show) or any descendant matches.
 * Filtering only hides rows; it never changes a tick.
 */
export function visibleRows(tree: RestoreTree, query: string): TreeRow[] {
  const needle = query.trim().toLowerCase()
  const rows: TreeRow[] = []
  const matches = (node: TreeNode): boolean => (node.kind === 'diagram' ? node.title.toLowerCase().includes(needle) : node.name.toLowerCase().includes(needle) || node.children.some(matches))
  const walk = (nodes: TreeNode[], depth: number, all: boolean) => {
    for (const node of nodes) {
      if (!all && !matches(node)) continue
      rows.push({ node, depth })
      if (node.kind === 'folder') walk(node.children, depth + 1, all || node.name.toLowerCase().includes(needle))
    }
  }
  walk(tree.roots, 0, !needle)
  return rows
}

/**
 * The backup narrowed to a selection, and how many diagrams were left out. Undefined selection = the backup itself.
 * Folder records survive only when the folder is ticked and has no diagram in the backup; folders for ticked diagrams
 * come from the diagram paths.
 */
export function scopeBackup<T extends Source>(backup: T, selected?: RestoreSelection): { backup: T; notSelected: number } {
  if (!selected) return { backup, notSelected: 0 }
  const diagrams = backup.diagrams.filter((entry) => selected.has(entry.file))
  const withDiagrams = new Set<string>()
  for (const entry of backup.diagrams) for (let i = 1; i <= entry.path.length; i += 1) withDiagrams.add(lowerKey(entry.path.slice(0, i)))
  const folders = backup.folders.filter((record) => !withDiagrams.has(lowerKey(record.path)) && selected.has(emptyFolderKey(record.path)))
  return { backup: { ...backup, diagrams, folders }, notSelected: backup.diagrams.length - diagrams.length }
}
