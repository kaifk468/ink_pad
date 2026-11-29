import { lockedRedrawsAfterEraserRun, connectorDashPattern, connectorPoints, dashPattern, getConnectorRenderSpec, getConnectorSecondSymbolGeometry, getConnectorSymbolGeometry, strokeHeadGeometry, itemAngle, itemCenter, rotatedItemBounds } from './canvasModel'
import { routeConnectors } from './connectorRoute'
import { hldOutlinePath } from './hldShapes'
import { logoFillColor, logoPlaceholderGeometry, logoPlacement, logoSvgTransform } from './logoLayout'
import { findTechLogo } from './techLogos'
import { isSketchyRectangle, plainFillPath, rectangleFill, sketchyConnectorShape, sketchyRectangleShape, sketchyStrokeParts } from './sketchy'
import type { CanvasType } from './canvasTypes'
import type { CanvasItem, ConnectorObject, Point, RectangleObject, Stroke, TextObject } from './canvasModel'
import { getClassBoxGeometry, type ClassBoxCompartment } from './classBoxLayout'
import { CODE_FONT_FAMILY, codeColors, codeGeometry } from './codeBlock'
import { getCodeLines } from './codeHighlight'
import type { CodeObject, OpaqueObject } from './canvasModel'
import { getTextBaselines, labelLines, textLineX, TEXT_FONT_FAMILY, textFontFamily, getCachedTextMeasure, DEFAULT_TEXT_FONT } from './textLayout'
import { connectorLabelFontSize, connectorLabelLayout } from './connectorLabel'
import { isPlainRectangle, roundedCornerRadius } from './roundedCorners'
import { connectorEndLabelFontSize, connectorEndLabelLayouts } from './connectorEndLabels'
import { boardPalette } from './boardStyle'
import { LANE_BORDER_WIDTH, laneDir, laneLabel, laneRects, laneTint, type LaneSettings } from './canvasLanes'
import { CORNELL_HEADER_Y, DEFAULT_SHEET_FRAME, NOTEBOOK_HEADER_Y, PAGE_MARGIN_COLOR, cornellCueX, cornellSummaryY, notebookMarginX, adjustMarks, colorWithAlpha, laneTintColor, markStrength } from './pageTemplates'
import { resolveItemForBoard } from './boardColors'

/** What the sheet is ruled with: blank, lined, dotted (the template) or grid, isometric, cornell (the canvas types). */
export type ExportTemplate = CanvasType
export type SheetExportOptions = {
  width: number
  height: number
  template: ExportTemplate
  /** Distance between lines or dots: narrow (20% tighter), standard (default) or wide (20% looser). */
  spacing?: 'narrow' | 'standard' | 'wide'
  backgroundColor: string
  /** Transparent background (no sheet fill, no template) for pasting into other documents. */
  transparent?: boolean
  /** Hand-drawn style (the diagram's own setting). */
  sketchy?: boolean
  /**
   * The diagram's saved board ('dark' | 'chalk'; missing or unknown = light). Dark boards draw the default ink and the default white fill
   * as the board does, on the board's sheet colour (backgroundColor is ignored). Ignored when `transparent` is set: transparent exports
   * keep the STORED colours because they are pasted onto light documents.
   */
  board?: string
  /** Mark strength ('faint' | 'bold'; missing or unknown = normal): dots, lines and lane borders blended toward the sheet or the ink. */
  marks?: string
  /** Lane settings of the Lanes canvas (bands, borders and header names are drawn only when `template` is 'lanes'). */
  lanes?: LaneSettings
  /** The base height marks are laid out on: 1500 (the default) on the standard page, the page height on a fixed page size. Lanes split it, Cornell's summary line sits 300 above it. */
  baseHeight?: number
  /** The width the marks (Cornell cue column, notebook margin, lane columns) are laid out on: the chosen page width, when the sheet is wider because content keeps it enlarged. Default: the sheet width. */
  frameWidth?: number
  /** CSS (an @font-face with the font as a data URL) put into the SVG so labels look the same outside the app. Omitted: output is unchanged. */
  embeddedFontCss?: string
}

/** Set by buildSheetSvg for the duration of one build. */
let sketchyExport = false
let labelBackground = '#ffffff'
/** Fill of hollow shapes (class box body, hollow arrowheads) for the board being exported. */
let hollowFill = '#ffffff'
let exportBoardInk: string | null = null

const SPACING = 32
const LINE_COLOR = '#aebfd8'
const DOT_COLOR = '#788392'
const LINE_STRONG_COLOR = '#8197bb'
/** Template mark colours of the board being exported (light defaults outside buildSheetSvg). */
let marks: { dot: string; line: string; lineStrong: string; margin: string } = { dot: DOT_COLOR, line: LINE_COLOR, lineStrong: LINE_STRONG_COLOR, margin: PAGE_MARGIN_COLOR }
const SPACING_FACTOR = { narrow: 0.8, standard: 1, wide: 1.2 }

const n = (value: number) => String(Math.round(value * 100) / 100)
const esc = (value: string) => value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)
const pressureScale = (pressure: number) => (pressure > 0 ? 0.35 + pressure * 0.9 : 1)

/** The stroke-dasharray attribute (with its leading space) for a dash pattern; empty for solid. */
const dashAttr = (pattern: number[]) => (pattern.length ? ` stroke-dasharray="${pattern.map(n).join(' ')}"` : '')

function strokeElement(stroke: Stroke): string {
  const color = esc(stroke.color)
  const common = `stroke="${color}" stroke-linecap="round" stroke-linejoin="round" fill="none"`
  const { points } = stroke
  if (!points.length) return ''
  if ((stroke.shape === 'line' || stroke.shape === 'arrow') && points.length >= 2) {
    const [start, end] = points
    const path = stroke.shape === 'arrow' ? points : [start, end]
    const rough = sketchyExport ? sketchyStrokeParts(stroke) : null
    const dash = dashAttr(dashPattern(stroke.dash, stroke.width))
    const heads = strokeHeadGeometry(stroke)
    // Heads are always solid; the dash belongs to the shaft only.
    const headPath = rough ? rough.heads : heads.map((head) => `M${n(head.tip.x)} ${n(head.tip.y)}L${n(head.wingA.x)} ${n(head.wingA.y)}M${n(head.tip.x)} ${n(head.tip.y)}L${n(head.wingB.x)} ${n(head.wingB.y)}`).join('')
    const shaft = rough ? rough.line : path.map((p, i) => `${i === 0 ? 'M' : 'L'}${n(p.x)} ${n(p.y)}`).join('')
    if (!dash) return `<path d="${shaft}${headPath}" ${common} stroke-width="${n(stroke.width)}"/>`
    return `<path d="${shaft}" ${common} stroke-width="${n(stroke.width)}"${dash}/>` + (headPath ? `<path d="${headPath}" ${common} stroke-width="${n(stroke.width)}"/>` : '')
  }
  if (points.length === 1) {
    return `<circle cx="${n(points[0].x)}" cy="${n(points[0].y)}" r="${n((stroke.width * pressureScale(points[0].pressure)) / 2)}" fill="${color}"/>`
  }
  const segments: string[] = []
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]
    const b = points[i]
    const width = stroke.width * pressureScale((a.pressure + b.pressure) / 2)
    segments.push(`<path d="M${n(a.x)} ${n(a.y)}L${n(b.x)} ${n(b.y)}" stroke-width="${n(width)}"/>`)
  }
  return `<g ${common}>${segments.join('')}</g>`
}

function classBoxElement(rectangle: RectangleObject): string {
  const content = rectangle.classBox
  if (!content) return ''
  const geometry = getClassBoxGeometry(rectangle, content)
  const family = esc(TEXT_FONT_FAMILY)
  const color = esc(rectangle.strokeColor)
  const texts = (compartment: ClassBoxCompartment) => compartment.lines
    .map((line, index) => (line.length === 0
      ? ''
      : `<text x="${n(compartment.anchorX)}" y="${n(compartment.baselines[index])}" font-family="${family}" font-size="${compartment.fontSize}" font-weight="${compartment.bold ? 700 : 400}" text-anchor="${compartment.align === 'center' ? 'middle' : 'start'}" fill="${color}" xml:space="preserve">${esc(line)}</text>`))
    .join('')
  const dividers = geometry.dividerY
    .filter((y) => y > rectangle.y && y < rectangle.y + rectangle.height)
    .map((y) => `M${n(rectangle.x)} ${n(y)}H${n(rectangle.x + rectangle.width)}`)
    .join('')
  const box = `${n(rectangle.x)} ${n(rectangle.y)} ${n(rectangle.width)} ${n(rectangle.height)}`
  return `<rect x="${n(rectangle.x)}" y="${n(rectangle.y)}" width="${n(rectangle.width)}" height="${n(rectangle.height)}" fill="${hollowFill}"/>`
    + `<svg x="${n(rectangle.x)}" y="${n(rectangle.y)}" width="${n(rectangle.width)}" height="${n(rectangle.height)}" viewBox="${box}" overflow="hidden">${texts(geometry.name)}${texts(geometry.attributes)}${texts(geometry.methods)}</svg>`
    + (dividers ? `<path d="${dividers}" fill="none" stroke="${color}" stroke-width="${n(Math.max(1, rectangle.strokeWidth / 2))}"/>` : '')
}

let inkBoxCount = 0

/** Pen strokes written inside an ink class box, cut by the box's own eraser strokes and clipped to the box. */
function inkBoxInkElement(rectangle: RectangleObject): string {
  const box = rectangle.inkBox
  if (!box || !box.ink.length) return ''
  inkBoxCount += 1
  const id = `ink-box-${inkBoxCount}`
  const area = `x="${n(rectangle.x)}" y="${n(rectangle.y)}" width="${n(rectangle.width)}" height="${n(rectangle.height)}"`
  const erasers = box.ink.filter((stroke) => stroke.erase)
  const strokes = box.ink.filter((stroke) => !stroke.erase).map(strokeElement).join('')
  const mask = erasers.length
    ? `<mask id="${id}-mask" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="#fff"/>${erasers.map((eraser) => strokeElement({ ...eraser, color: '#000000' })).join('')}</mask>`
    : ''
  return `<clipPath id="${id}"><rect ${area}/></clipPath>${mask}<g clip-path="url(#${id})"${erasers.length ? ` mask="url(#${id}-mask)"` : ''}>${strokes}</g>`
}

function inkBoxLinesElement(rectangle: RectangleObject): string {
  const box = rectangle.inkBox
  if (!box || rectangle.hldShape) return ''
  const d = [box.top, box.mid].map((y) => `M${n(rectangle.x)} ${n(y)}H${n(rectangle.x + rectangle.width)}`).join('')
  return `<path d="${d}" fill="none" stroke="${esc(rectangle.strokeColor)}" stroke-width="${n(Math.max(1, rectangle.strokeWidth / 2))}"/>`
}

function rectangleElement(rectangle: RectangleObject): string {
  const color = rectangleFill(rectangle)
  const sketchy = sketchyExport && isSketchyRectangle(rectangle)
  const fill = color ? `<path d="${sketchy ? sketchyRectangleShape(rectangle).fill : plainFillPath(rectangle)}" fill="${esc(color)}" stroke="none"/>` : ''
  if (sketchy) {
    const outline = `<path d="${sketchyRectangleShape(rectangle).outline}" fill="none" stroke="${esc(rectangle.strokeColor)}" stroke-width="${n(rectangle.strokeWidth)}" stroke-linejoin="round" stroke-linecap="round"${dashAttr(dashPattern(rectangle.dash, rectangle.strokeWidth))}/>`
    return fill + (rectangle.inkBox ? inkBoxInkElement(rectangle) : '') + outline + logoElement(rectangle)
  }
  return fill + plainRectangleElement(rectangle) + logoElement(rectangle)
}

/** A logo box's logo as one filled path (the same placement and colour as the canvas); a stand-in rounded square with "?" for an unknown slug. Empty for other boxes. */
function logoElement(rectangle: RectangleObject): string {
  if (rectangle.logo === undefined) return ''
  const placement = logoPlacement(rectangle)
  if (placement.size <= 0) return ''
  const logo = findTechLogo(rectangle.logo)
  if (logo) return `<path d="${logo.path}" transform="${logoSvgTransform(placement)}" fill="${esc(logoFillColor(rectangle, logo, exportBoardInk))}"/>`
  const stand = logoPlaceholderGeometry(placement)
  const color = esc(rectangle.strokeColor)
  return `<rect x="${n(stand.x)}" y="${n(stand.y)}" width="${n(stand.size)}" height="${n(stand.size)}" rx="${n(stand.radius)}" fill="none" stroke="${color}" stroke-width="${n(Math.max(1.5, stand.size * 0.04))}" opacity="0.55"/>`
    + `<text x="${n(stand.x + stand.size / 2)}" y="${n(stand.y + stand.size / 2 + stand.fontSize * 0.04)}" font-family="sans-serif" font-size="${n(stand.fontSize)}" font-weight="600" text-anchor="middle" dominant-baseline="central" fill="${color}" opacity="0.55">?</text>`
}

function plainRectangleElement(rectangle: RectangleObject): string {
  if (rectangle.hldShape) {
    return inkBoxInkElement(rectangle) + `<path d="${hldOutlinePath(rectangle, rectangle.hldShape)}" fill="none" stroke="${esc(rectangle.strokeColor)}" stroke-width="${n(rectangle.strokeWidth)}" stroke-linejoin="round" stroke-linecap="round"${dashAttr(dashPattern(rectangle.dash, rectangle.strokeWidth))}/>`
  }
  if (rectangle.diamond) {
    const cx = rectangle.x + rectangle.width / 2
    const cy = rectangle.y + rectangle.height / 2
    return `<polygon points="${n(cx)},${n(rectangle.y)} ${n(rectangle.x + rectangle.width)},${n(cy)} ${n(cx)},${n(rectangle.y + rectangle.height)} ${n(rectangle.x)},${n(cy)}" fill="none" stroke="${esc(rectangle.strokeColor)}" stroke-width="${n(rectangle.strokeWidth)}" stroke-linejoin="round"${dashAttr(dashPattern(rectangle.dash, rectangle.strokeWidth))}/>`
  }
  if (rectangle.ellipse) {
    return `<ellipse cx="${n(rectangle.x + rectangle.width / 2)}" cy="${n(rectangle.y + rectangle.height / 2)}" rx="${n(rectangle.width / 2)}" ry="${n(rectangle.height / 2)}" fill="none" stroke="${esc(rectangle.strokeColor)}" stroke-width="${n(rectangle.strokeWidth)}"${dashAttr(dashPattern(rectangle.dash, rectangle.strokeWidth))}/>`
  }
  const radius = rectangle.inkBox ? 14 : rectangle.rounded && isPlainRectangle(rectangle) ? roundedCornerRadius(rectangle.width, rectangle.height) : 0
  const rounded = radius > 0 ? ` rx="${n(radius)}" ry="${n(radius)}"` : ''
  return classBoxElement(rectangle) + inkBoxInkElement(rectangle) + inkBoxLinesElement(rectangle) + `<rect x="${n(rectangle.x)}" y="${n(rectangle.y)}" width="${n(rectangle.width)}" height="${n(rectangle.height)}"${rounded} fill="none" stroke="${esc(rectangle.strokeColor)}" stroke-width="${n(rectangle.strokeWidth)}" stroke-linejoin="round"${dashAttr(dashPattern(rectangle.dash, rectangle.strokeWidth))}/>`
}

const pt = (p: Point) => `${n(p.x)} ${n(p.y)}`

/** SVG path through the connector's points; with `replaceTip` the end that carries the symbol stops at that point instead. */
function connectorPathData(connector: ConnectorObject, atStart: boolean, replaceTip?: Point): string {
  const path = connectorPoints(connector)
  const points = !replaceTip ? path : atStart ? [replaceTip, ...path.slice(1)] : [...path.slice(0, -1), replaceTip]
  return points.map((p, index) => `${index === 0 ? 'M' : 'L'}${pt(p)}`).join('')
}

function sketchyConnectorElement(connector: ConnectorObject): string {
  const shape = sketchyConnectorShape(connector)
  const color = esc(connector.strokeColor)
  const dash = dashAttr(connectorDashPattern(connector))
  const base = `stroke="${color}" stroke-width="${n(connector.strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"`
  const head = shape.head ? `<path d="${shape.head}" fill="${shape.headClosed && shape.headFill ? (shape.headFill === 'color' ? color : hollowFill) : 'none'}" ${base}/>` : ''
  return `<path d="${shape.line}" fill="none" ${base}${dash}/>${head}`
}

function connectorLabelElement(connector: ConnectorObject): string {
  const layout = connectorLabelLayout(connector, getCachedTextMeasure(connectorLabelFontSize(connector), DEFAULT_TEXT_FONT))
  if (!layout) return ''
  const family = esc(textFontFamily(DEFAULT_TEXT_FONT))
  const pad = `<rect x="${n(layout.box.x)}" y="${n(layout.box.y)}" width="${n(layout.box.width)}" height="${n(layout.box.height)}" fill="${esc(labelBackground)}"/>`
  const text = layout.lines
    .map((line, index) => (line.length === 0 ? '' : `<text x="${n(layout.lineX[index])}" y="${n(layout.baselines[index])}" font-family="${family}" font-size="${n(layout.fontSize)}" fill="${esc(connector.strokeColor)}" xml:space="preserve">${esc(line)}</text>`))
    .join('')
  return pad + text
}

function connectorEndLabelElements(connector: ConnectorObject): string {
  if (!connector.startLabel && !connector.endLabel) return ''
  const family = esc(textFontFamily(DEFAULT_TEXT_FONT))
  return connectorEndLabelLayouts(connector, getCachedTextMeasure(connectorEndLabelFontSize(connector), DEFAULT_TEXT_FONT))
    .map((layout) => `<text x="${n(layout.x)}" y="${n(layout.baseline)}" font-family="${family}" font-size="${n(layout.fontSize)}" fill="${esc(connector.strokeColor)}" xml:space="preserve">${esc(layout.text)}</text>`)
    .join('')
}

function connectorElement(connector: ConnectorObject): string {
  return connectorLineElement(connector) + connectorLabelElement(connector) + connectorEndLabelElements(connector)
}

function connectorLineElement(connector: ConnectorObject): string {
  if (sketchyExport) return sketchyConnectorElement(connector)
  const spec = getConnectorRenderSpec(connector)
  const geometry = getConnectorSymbolGeometry(connector)
  const color = esc(connector.strokeColor)
  const width = n(connector.strokeWidth)
  const dash = dashAttr(connectorDashPattern(connector))
  const base = `stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`
  const parts: string[] = []
  const tip = geometry?.tip
  const atStart = spec.endpoint === 'start'
  if (spec.symbol === 'hollow-triangle' && geometry && tip) {
    parts.push(`<path d="${connectorPathData(connector, atStart, geometry.base)}" fill="none" ${base}${dash}/>`)
    parts.push(`<path d="M${pt(tip)}L${pt(geometry.sideA)}L${pt(geometry.sideB)}Z" fill="${hollowFill}" ${base}/>`)
  } else if (spec.symbol === 'open-arrow' && geometry && tip) {
    parts.push(`<path d="${connectorPathData(connector, atStart)}" fill="none" ${base}${dash}/>`)
    parts.push(`<path d="M${pt(geometry.sideA)}L${pt(tip)}L${pt(geometry.sideB)}" fill="none" ${base}/>`)
    const second = getConnectorSecondSymbolGeometry(connector)
    if (second) parts.push(`<path d="M${pt(second.sideA)}L${pt(second.tip)}L${pt(second.sideB)}" fill="none" ${base}/>`)
  } else if ((spec.symbol === 'hollow-diamond' || spec.symbol === 'filled-diamond') && geometry && tip) {
    parts.push(`<path d="${connectorPathData(connector, atStart, geometry.far)}" fill="none" ${base}${dash}/>`)
    parts.push(`<path d="M${pt(tip)}L${pt(geometry.sideA)}L${pt(geometry.far)}L${pt(geometry.sideB)}Z" fill="${spec.symbol === 'filled-diamond' ? color : hollowFill}" ${base}/>`)
  } else {
    parts.push(`<path d="${connectorPathData(connector, false)}" fill="none" ${base}${dash}/>`)
  }
  return parts.join('')
}

function textElement(text: TextObject): string {
  const lines = labelLines(text)
  const baselines = getTextBaselines(lines.join('\n'), text.fontSize)
  const family = esc(textFontFamily(text.fontFamily))
  // Aligned lines are placed with the same clamped left edge the canvas uses (a line wider than the box stays at the left edge); with no text measure (no DOM) the SVG anchors them instead.
  const measure = text.align ? getCachedTextMeasure(text.fontSize, text.fontFamily) : undefined
  return lines
    .map((line, index) => {
      if (line.length === 0) return ''
      const anchored = text.align && !measure
      const x = measure ? textLineX(text, measure(line)) : text.align === 'center' ? text.x + text.width / 2 : text.align === 'right' ? text.x + text.width : text.x
      return `<text x="${n(x)}" y="${n(text.y + baselines[index])}"${anchored ? (text.align === 'center' ? ' text-anchor="middle"' : ' text-anchor="end"') : ''} font-family="${family}" font-size="${n(text.fontSize)}" fill="${esc(text.color)}" xml:space="preserve">${esc(line)}</text>`
    })
    .join('')
}

/** Wraps a rotated text or plain shape in a group turned (clockwise, degrees) about its box centre; unrotated items are untouched. */
function rotated(item: CanvasItem, markup: string): string {
  const angle = itemAngle(item)
  if (angle === 0) return markup
  const c = itemCenter(item)
  return `<g transform="rotate(${n((angle * 180) / Math.PI)} ${n(c.x)} ${n(c.y)})">${markup}</g>`
}

let codeCount = 0

/** A code block as plain SVG, transparent like on the canvas: line numbers and the coloured text (coloured only if the highlighter had loaded). */
function codeElement(item: CodeObject): string {
  const colors = codeColors(item)
  const lines = getCodeLines(item)
  const fontSize = codeGeometry(item, lines.length, 1).fontSize
  const geometry = codeGeometry(item, lines.length, fontSize * 0.6)
  const clipId = `code-clip-${(codeCount += 1)}`
  const width = Math.max(0, item.width)
  const height = Math.max(0, item.height)
  const family = esc(CODE_FONT_FAMILY)
  const body = lines.slice(0, geometry.visibleLines).map((tokens, index) => {
    const y = n(item.y + geometry.firstBaseline + index * geometry.lineHeight)
    const number = `<text x="${n(item.x + geometry.gutterRight)}" y="${y}" text-anchor="end" fill="${colors.gutter}">${index + 1}</text>`
    const code = tokens.length === 0 ? '' : `<text x="${n(item.x + geometry.textX)}" y="${y}" fill="${colors.plain}" xml:space="preserve">${tokens.map((token) => (token.kind === 'plain' ? esc(token.text) : `<tspan fill="${colors[token.kind]}">${esc(token.text)}</tspan>`)).join('')}</text>`
    return number + code
  }).join('')
  return `<g><clipPath id="${clipId}"><rect x="${n(item.x)}" y="${n(item.y)}" width="${n(width)}" height="${n(height)}"/></clipPath>`
    + `<g clip-path="url(#${clipId})" font-family="${family}" font-size="${fontSize}">${body}</g></g>`
}

/** A kind this InkPad does not know: a plain grey box with a short label (nothing at all when it had no usable box). */
function opaqueElement(item: OpaqueObject): string {
  if (!item.box) return ''
  const { x, y, width, height } = item.box
  const kind = typeof item.raw.kind === 'string' ? item.raw.kind.slice(0, 24) : 'item'
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(width)}" height="${n(height)}" fill="#9ca3af" fill-opacity="0.18" stroke="#9ca3af" stroke-width="1"/>`
    + `<text x="${n(x + 8)}" y="${n(y + 18)}" font-family="${esc(TEXT_FONT_FAMILY)}" font-size="12" fill="#6b7280">${esc(`Unsupported: ${kind}`)}</text>`
}

function itemElement(item: CanvasItem): string {
  if (item.kind === 'text') return rotated(item, textElement(item))
  if (item.kind === 'rectangle') return rotated(item, rectangleElement(item))
  if (item.kind === 'connector') return connectorElement(item)
  if (item.kind === 'code') return codeElement(item)
  if (item.kind === 'opaque') return opaqueElement(item)
  return strokeElement(item)
}

/**
 * Builds a standalone SVG of the sheet. Eraser strokes cut through everything drawn before them
 * (SVG mask per eraser group), matching the canvas "destination-out" behavior.
 */
export function buildSheetSvg(rawItems: CanvasItem[], options: SheetExportOptions): string {
  sketchyExport = options.sketchy === true
  const palette = options.transparent ? boardPalette(undefined) : boardPalette(options.board)
  // Dark boards: the sheet is the board's colour (the saved tint stays in the file, unused) and the default ink / white fill resolve to the board's.
  const exportOptions = palette.theme === 'light' ? options : { ...options, backgroundColor: palette.sheet }
  labelBackground = options.transparent ? '#ffffff' : exportOptions.backgroundColor
  hollowFill = palette.fill
  exportBoardInk = palette.theme === 'light' ? null : palette.ink
  if (palette.theme !== 'light') marks = { dot: palette.dot, line: palette.line, lineStrong: palette.lineStrong, margin: palette.margin }
  if (markStrength(options.marks) !== 'normal') {
    const adjusted = adjustMarks(marks, options.marks, exportOptions.backgroundColor, palette.ink)
    marks = { dot: adjusted.dot, line: adjusted.line, lineStrong: adjusted.lineStrong, margin: adjusted.margin ?? marks.margin }
  }
  try {
    return buildSheetSvgInner(palette.theme === 'light' ? rawItems : rawItems.map((item) => resolveItemForBoard(item, palette, rawItems)), exportOptions)
  } finally {
    sketchyExport = false
    hollowFill = '#ffffff'
    exportBoardInk = null
    marks = { dot: DOT_COLOR, line: LINE_COLOR, lineStrong: LINE_STRONG_COLOR, margin: PAGE_MARGIN_COLOR }
  }
}

/** Lane header tints, borders and names as SVG, in sheet units (the same geometry as the sheet layer and canvasLanes). */
function laneMarkup(lanes: LaneSettings | undefined, width: number, height: number, baseHeight?: number, frameWidth?: number): string {
  const dir = laneDir(lanes)
  const rects = laneRects(lanes, width, height, baseHeight, frameWidth)
  const tint = colorWithAlpha(marks.line, 0.22)
  const b = LANE_BORDER_WIDTH
  let out = ''
  if (laneTint(lanes)) {
    const band = laneTintColor(exportBoardInk ?? undefined)
    for (const { slot, lane } of rects) if (slot % 2 === 1) out += `<rect x="${n(lane.x)}" y="${n(lane.y)}" width="${n(lane.width)}" height="${n(lane.height)}" fill="${band}"/>`
  }
  for (const { header } of rects) out += `<rect x="${n(header.x)}" y="${n(header.y)}" width="${n(header.width)}" height="${n(header.height)}" fill="${tint}"/>`
  for (const { lane, header } of rects) {
    if (dir === 'columns') out += `<rect x="${n(lane.x + lane.width - b)}" y="0" width="${b}" height="${n(height)}" fill="${marks.lineStrong}"/><rect x="${n(lane.x)}" y="${n(header.height)}" width="${n(lane.width)}" height="${b}" fill="${marks.lineStrong}"/>`
    else out += `<rect x="0" y="${n(lane.y + lane.height - b)}" width="${n(width)}" height="${b}" fill="${marks.lineStrong}"/><rect x="${n(header.width)}" y="${n(lane.y)}" width="${b}" height="${n(lane.height)}" fill="${marks.lineStrong}"/>`
  }
  const ink = exportBoardInk ?? '#202124'
  for (const rect of rects) {
    const label = laneLabel(rect, dir)
    if (!label) continue
    const rotate = label.rotate === 0 ? '' : ` transform="rotate(${label.rotate} ${n(label.x)} ${n(label.y)})"`
    out += `<text x="${n(label.x)}" y="${n(label.y)}" text-anchor="middle" dominant-baseline="central" font-family="${esc(TEXT_FONT_FAMILY)}" font-size="${label.fontSize}" font-weight="600" fill="${ink}" fill-opacity="0.75"${rotate}>${esc(label.text)}</text>`
  }
  return out
}

function buildSheetSvgInner(rawItems: CanvasItem[], options: SheetExportOptions): string {
  const items = routeConnectors(rawItems)
  inkBoxCount = 0
  codeCount = 0
  const { width, height } = options
  const defs: string[] = []
  let body = ''
  let maskCount = 0
  let pending = ''
  // The stroke eraser only cuts ink, never connectors: they are put on top of each eraser mask again.
  const connectorElements: string[] = []

  const flushWithEraser = (erasers: Stroke[], runStart: number, runEnd: number) => {
    maskCount += 1
    const id = `erase-${maskCount}`
    const cuts = erasers.map((eraser) => strokeElement({ ...eraser, color: '#000000' })).join('')
    defs.push(`<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#fff"/>${cuts}</mask>`)
    body = `<g mask="url(#${id})">${body}${pending}</g>${connectorElements.join('')}${lockedRedrawsAfterEraserRun(items, runStart, runEnd).map(itemElement).join('')}`
    pending = ''
  }

  let eraserRun: Stroke[] = []
  for (const [index, item] of items.entries()) {
    if (item.kind === 'stroke' && item.erase) {
      eraserRun.push(item)
      continue
    }
    if (eraserRun.length) {
      flushWithEraser(eraserRun, index - eraserRun.length, index - 1)
      eraserRun = []
    }
    const element = itemElement(item)
    if (item.kind === 'connector') connectorElements.push(element)
    pending += element
  }
  if (eraserRun.length) flushWithEraser(eraserRun, items.length - eraserRun.length, items.length - 1)
  body += pending

  const template = options.transparent ? 'blank' : options.template
  const frame = { width: options.frameWidth ?? width, baseHeight: options.baseHeight ?? DEFAULT_SHEET_FRAME.baseHeight }
  let templateMarks = ''
  if (template === 'lanes') templateMarks = laneMarkup(options.lanes, width, height, options.baseHeight, options.frameWidth)
  if (template !== 'blank' && template !== 'lanes') {
    const spacing = Math.round(SPACING * SPACING_FACTOR[options.spacing ?? 'standard'] * 100) / 100
    const lined = `<path d="M0 ${spacing - 0.5}H${spacing}" stroke="${marks.line}" stroke-width="1.25" fill="none"/>`
    if (template === 'grid') {
      // Same look as the sheet's CSS: thin lines every spacing, a stronger line every 5th (tile = 5 spacings).
      const big = Math.round(spacing * 5 * 100) / 100
      let thin = ''
      for (let i = 1; i < 5; i++) thin += `M${Math.round((i * spacing + 0.5) * 100) / 100} 0V${big}M0 ${Math.round((i * spacing + 0.5) * 100) / 100}H${big}`
      const mark = `<path d="${thin}" stroke="${marks.line}" stroke-width="1" fill="none"/><path d="M0.75 0V${big}M0 0.75H${big}" stroke="${marks.lineStrong}" stroke-width="1.5" fill="none"/>`
      defs.unshift(`<pattern id="template" width="${big}" height="${big}" patternUnits="userSpaceOnUse">${mark}</pattern>`)
    } else if (template === 'isometric') {
      // Dots on a triangular lattice: a point at every (k * spacing, row * rowHeight), odd rows shifted by half a spacing.
      // The tile is spacing wide and two rows tall and starts 2 units up-left so the dot centres are the lattice points.
      const rowHeight = Math.round(spacing * Math.sqrt(3) / 2 * 1000) / 1000
      const half = Math.round((spacing / 2 + 2) * 1000) / 1000
      const mark = `<circle cx="2" cy="2" r="1.65" fill="${marks.dot}"/><circle cx="${half}" cy="${Math.round((rowHeight + 2) * 1000) / 1000}" r="1.65" fill="${marks.dot}"/>`
      defs.unshift(`<pattern id="template" x="-2" y="-2" width="${spacing}" height="${Math.round(rowHeight * 2 * 1000) / 1000}" patternUnits="userSpaceOnUse">${mark}</pattern>`)
    } else {
      const mark = template === 'dotted' ? `<circle cx="2" cy="2" r="1.65" fill="${marks.dot}"/>` : lined
      defs.unshift(`<pattern id="template" width="${spacing}" height="${spacing}" patternUnits="userSpaceOnUse">${mark}</pattern>`)
    }
    if (template === 'notebook') {
      // Margin line and header line in sheet units from the top-left (they do not move when the sheet grows); the ruled lines are the pattern.
      templateMarks = `<rect x="${notebookMarginX(frame)}" y="0" width="2" height="${height}" fill="${marks.margin}"/><rect x="0" y="${NOTEBOOK_HEADER_Y}" width="${width}" height="2" fill="${marks.lineStrong}"/>`
    }
    if (template === 'cornell') {
      // Cue column, header band and summary line in sheet units from the top-left (they do not move when the sheet grows).
      templateMarks = `<rect x="${cornellCueX(frame)}" y="0" width="2" height="${height}" fill="${marks.lineStrong}"/><rect x="0" y="${CORNELL_HEADER_Y}" width="${width}" height="2" fill="${marks.lineStrong}"/><rect x="0" y="${cornellSummaryY(frame)}" width="${width}" height="2" fill="${marks.lineStrong}"/>`
    }
  }
  const sheet = options.transparent ? '' : `<rect width="${width}" height="${height}" fill="${esc(options.backgroundColor)}"/>`
  const templateRect = template === 'lanes' ? templateMarks : template !== 'blank' ? `<rect width="${width}" height="${height}" fill="url(#template)"/>${templateMarks}` : ''
  if (options.embeddedFontCss) defs.unshift(`<style>${options.embeddedFontCss}</style>`)
  const defsBlock = defs.length ? `<defs>${defs.join('')}</defs>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${defsBlock}${sheet}${templateRect}${body}</svg>`
}

/** Bounding box (sheet coordinates) of all content, with padding, clamped to the sheet. Null when empty. */
export function getContentBounds(rawItems: CanvasItem[], sheet: { width: number; height: number }, padding = 40): { x: number; y: number; width: number; height: number } | null {
  const items = routeConnectors(rawItems)
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  const include = (x: number, y: number, r: number) => {
    minX = Math.min(minX, x - r); minY = Math.min(minY, y - r)
    maxX = Math.max(maxX, x + r); maxY = Math.max(maxY, y + r)
  }
  for (const item of items) {
    if (item.kind === 'stroke') {
      if (item.erase) continue
      for (const p of item.points) include(p.x, p.y, item.width)
    } else if (item.kind === 'text') {
      const box = rotatedItemBounds(item)
      include(box.x, box.y, 0)
      include(box.x + box.width, box.y + box.height, 0)
    } else if (item.kind === 'code' || item.kind === 'opaque') {
      const box = item.kind === 'code' ? item : item.box
      if (box) { include(box.x, box.y, 1); include(box.x + box.width, box.y + box.height, 1) }
    } else if (item.kind === 'rectangle') {
      const box = rotatedItemBounds(item)
      include(box.x, box.y, item.strokeWidth)
      include(box.x + box.width, box.y + box.height, item.strokeWidth)
    } else {
      for (const p of connectorPoints(item)) include(p.x, p.y, item.strokeWidth + 16)
      const labelLayout = connectorLabelLayout(item, getCachedTextMeasure(connectorLabelFontSize(item), DEFAULT_TEXT_FONT))
      for (const end of connectorEndLabelLayouts(item, getCachedTextMeasure(connectorEndLabelFontSize(item), DEFAULT_TEXT_FONT))) { include(end.x, end.y, 0); include(end.x + end.width, end.y + end.height, 0) }
      if (labelLayout) { include(labelLayout.box.x, labelLayout.box.y, 0); include(labelLayout.box.x + labelLayout.box.width, labelLayout.box.y + labelLayout.box.height, 0) }
    }
  }
  if (!Number.isFinite(minX)) return null
  const x = Math.max(0, Math.floor(minX - padding))
  const y = Math.max(0, Math.floor(minY - padding))
  return { x, y, width: Math.min(sheet.width, Math.ceil(maxX + padding)) - x, height: Math.min(sheet.height, Math.ceil(maxY + padding)) - y }
}

/** Crops an SVG produced by buildSheetSvg to a region (viewBox only; output size is the region size). */
export function cropSvg(svg: string, region: { x: number; y: number; width: number; height: number }): string {
  return svg.replace(/^<svg ([^>]*?)width="[^"]*" height="[^"]*" viewBox="[^"]*">/, `<svg $1width="${region.width}" height="${region.height}" viewBox="${region.x} ${region.y} ${region.width} ${region.height}">`)
}

/** Browser only: rasterizes SVG text to a PNG blob at the given pixel ratio. */
export function svgToPngBlob(svg: string, width: number, height: number, pixelRatio = 1): Promise<Blob> {
  return svgToImageBlob(svg, width, height, pixelRatio, 'image/png')
}

/** Browser only: draws SVG text straight into a rectangle of an existing canvas (the tall all-pages PNG), one picture decoded at a time. */
export async function drawSvgOnto(ctx: CanvasRenderingContext2D, svg: string, x: number, y: number, width: number, height: number): Promise<void> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const image = new Image()
    image.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('Could not render the diagram to an image.'))
      image.src = url
    })
    ctx.drawImage(image, x, y, width, height)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Browser only: rasterizes SVG text to a PNG or JPEG blob (JPEG is painted on white first, since it has no transparency). */
export async function svgToImageBlob(svg: string, width: number, height: number, pixelRatio: number, type: 'image/png' | 'image/jpeg', quality?: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const image = new Image()
    image.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('Could not render the diagram to an image.'))
      image.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * pixelRatio)
    canvas.height = Math.round(height * pixelRatio)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas is not available.')
    if (type === 'image/jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(type === 'image/jpeg' ? 'JPEG encoding failed.' : 'PNG encoding failed.'))), type, quality))
  } finally {
    URL.revokeObjectURL(url)
  }
}
