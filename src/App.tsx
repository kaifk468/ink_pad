import { printMarginsBox, printMarginsApply, printMarginsVisible, readPrintMargins, writePrintMargins } from './printMargins'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { compactAfterErase } from './app/eraserCompaction'
import { createEraserStroke, eraserCursorDiameter, getEraserSweepPoints } from './eraserInput'
import { edgePanArmedByDistance, edgePanPointerAllowed, edgePanStep, edgePanStopAtBounds, type EdgePanState } from './edgePan'
import { alignMoves, applyMoves, canAlign, canCenterOnPage, centerOnPageMoves, type CenterOp, canDistribute, distributeMoves, type AlignOp, type DistributeOp } from './arrange'
import { CONNECTOR_SNAP_TOLERANCE, arrowEndsChoice, setSelectedArrowsTwoWay, restrokeItems, selectionStrokeWidth, selectionHasOutlineWidth, selectionDash, setLineDash, hasLineDash, selectionArrowheads, selectionHasArrowheads, setArrowheads, reorderItems, type LayerMove, type LineDash, type Arrowheads, CanvasSnapshotHistory, itemCenter, angleFromCenter, hitRotateHandle, isRotatable, itemAngle, nearestConnectorAngle, rotateHandle, setItemAngle, snapAngle, createShapeBox, recolorItems, selectionColor, type ShapeKind, allCanvasItemKeys, isItemLocked, setItemsLocked, canvasItemKey, appendedItemsForRendering, canvasItemsForRendering, cloneCanvasItems, createConnector, deleteCanvasItemsByKey, detachConnectorsFromRectangles, getCanvasSelectionBounds, rotatedItemBounds, getRectangleResizeHandles, getResizedRectangleBounds, hitTestRectangleResizeHandle, resizeRectangleItems, resizeSelectedItems, resizeTextItem, reverseConnectorDirection, snapConnectorEndpoint, type SnappedConnectorEndpoint, translateSelectedItems, updateConnectorRelationship, updateConnectorRouting, type ConnectorRouting } from './canvasModel'
import { QUICK_CONNECT_DOUBLE_CLICK_MS, TABLET_QUICK_CONNECT_TAP_SLOP_PX, hitQuickConnect, quickConnectButtons, quickConnectFits, quickConnectHeadEnds, quickConnectHint, type QuickConnectDirection } from './quickConnect'
import { CONNECTOR_CLICK_SLOP_PX, connectorHandlePositions, bendForDrag, hitConnectorHandle, hitConnectorLabel, moveConnectorEndpoint, setConnectorBend, snapEndpointTarget, soleSelectedConnector, toggleConnectorRouting, type ConnectorHandleKind } from './connectorHandles'
import { reattachConnectorSides, routeConnectors } from './connectorRoute'
import { duplicateForDrag, isDuplicateDragPress, type DragDuplicate } from './dragDuplicate'
import { similarItemKeys } from './selectSimilar'
import { canSameSize, sameSizeItems, type SameSizeMode } from './sameSize'
import { canSwapPositions, swapPositionsItems } from './swapPositions'
import { canInsertBoxIntoConnector, connectorDropPaths, connectorUnderBox, insertBoxIntoConnector, insertExistingBoxIntoConnector } from './insertIntoConnector'
import { canFlipSelection, flipSelectionItems, type FlipAxis } from './flipSelection'
import { linkedNeighbour, revealViewport, walkCurrentKey, walkItemBounds, walkStep } from './keyboardWalk'
import { addBoundary } from './boundary'
import { canSelectConnected, connectedKeys, linkedKeys } from './selectConnected'
import { fadedKeysOf, focusSet, pruneFocus } from './focusMode'
import { SLIDE_MAX_ZOOM, SLIDE_PADDING, showSlideControl, slideKeyTarget, slideLabel, slideStepEnabled } from './slideNav'
import { changeSelectedShapes, changeShapeChoices, shapeChoiceLabel, type ShapeChoice } from './changeShape'
import { groupStyleSource, canGroup, canUngroup, expandToGroups, groupItems, toggleGroupKeys, ungroupItems } from './grouping'
import { PASTE_OFFSET, copyItems, pasteItems, pasteTranslation, type PasteResult } from './clipboard'
import { axisLock, isCornerHandle, keepAspect, keepLockedAxis, lockedAxis, sizeReadoutText } from './resizeModifiers'
import { gridDots, gridSnapApplies, gridSpacingFor, isLatticeCanvas, loadGridSnap, saveGridSnap, gridNudgeDelta, snapAngle as snapPointAngle, snapMoveDelta, snapPoint, snapResizeBounds, unpaddedSelectionBounds } from './gridSnap'
import { cullTargets, loadSnapping, saveSnapping, selectionCanSnap, snapForDrag, snapTargetsFor, type Bounds, type GapMarker, type Guide } from './snapping'
import { tidyItems, tidyScope } from './tidyLayout'
import { shapeKeywords } from './shapeSearch'
import { HLD_DEFAULT_SIZE, HLD_SHAPES, HLD_SHAPE_LABELS, createHldShape, isHldTapCreate, type HldShape } from './hldShapes'
import { describePenEvent, isPenButtonHeld, loadEraserPrefs, saveEraserPrefs } from './penButton'
import { INK_BOX_DEFAULT_HEIGHT, newInkBoxContent, INK_BOX_DEFAULT_WIDTH, INK_BOX_MIN_HEIGHT, INK_BOX_MIN_WIDTH, addStrokeToInkBox, createInkClassBox, findInkBoxAt, hitInkBoxDivider, hitInkBoxMoveGrip, inkBoxMoveGrip, moveInkBoxDivider, type InkBoxDivider } from './inkClassBox'
import type { CanvasItem, ClassBoxContent, CodeObject, ConnectorObject, ConnectorRelationshipType, Point, RectangleBounds, RectangleObject, RectangleResizeHandle, Stroke, TextObject } from './canvasModel'
import { itemHitTest, selectItemsByLasso } from './lassoSelection'
import { loadStrokeDisplayMode, saveStrokeDisplayMode, type StrokeDisplayMode } from './strokeDisplayMode'
import { MAX_PREDICTION_DISTANCE_SCREEN_PX, getPointerSamples, getPredictedPoints } from './pointerSamples'
import { shouldAppendStrokeSample } from './strokeSampling'
import { getLargestMeasuredLatencyStage, PerformanceDiagnostics, type BrowserStallSummary, type StrokeDiagnosticRow } from './performanceDiagnostics'
import { BENCHMARK_MEASURED_FRAMES, BENCHMARK_SCENE_SIZES, BENCHMARK_SEED, BENCHMARK_WARMUP_FRAMES, CONTROLLED_BENCHMARK_VIEWPORT, createBenchmarkScene, getBenchmarkEnvironment, summarizeBenchmarkSamples, type BenchmarkMode } from './performanceBenchmark'
import { applySheetLayer, drawPageTemplateOverview, getPageTemplateCss, createMarksMemo, effectiveMarks, getSheetLayerState, type MarkStrength, loadPageSpacing, loadPageTemplate, pageSpacingUnits, savePageSpacing, savePageTemplate, type PageSpacing, type PageTemplate, type SheetLayerState } from './pageTemplates'
import { loadPageBackground, PAGE_BACKGROUND_COLORS, savePageBackground, type PageBackground } from './pageBackground'
import { chalkGrainCssUrl, chalkTextureApplies } from './chalkTexture'
import { boardFieldsFor, boardPalette, boardStyleOf, isDarkBoard, type BoardStyleId, type BoardTheme, type ChalkShade } from './boardStyle'
import { boardCommands } from './boardPicker'
import { resolveInk, resolveItemForBoard, setBoardFill, setBoardInk, sheetBorderColor, sheetColorForBoard } from './boardColors'
import { canvasFieldsFor, effectiveCanvasType, type CanvasType } from './canvasTypes'
import { LANE_NAME_MAX_LENGTH, laneDir, laneFit, laneLabel, laneNames, lanesForSave, laneRects, type LaneSettings } from './canvasLanes'
import { laneHeaderAt, laneNamesWith, pageLabelAt, pageLabelBox } from './inlineRename'
import { InlineRenameInput } from './app/InlineRenameInput'
import { laneFitDelta } from './laneFit'
import { ruledBaselineY } from './ruledText'
import { MAX_PAGE_NAME_LENGTH, cleanPageName, getNextIds, normalizePageNames } from './documentFormat'
import { FilePanel } from './FilePanel'
import { COLORS, ERASER_SIZES, PERFORMANCE_DIAGNOSTICS_ENABLED, SHAPE_HOLD_JITTER_PX, UML_CONNECTOR_TOOLS, WIDTHS } from './app/appConfig'
import { thinItems, thinStroke } from './strokeThinning'
import { createTestInk, isTestInk } from './testInk'
import { createFrameRecorder, createRedrawTracker, formatDrawFlags, formatFrameSummary, formatRedrawSummary } from './app/frameRecorder'
import { createLiveStrokeState, drawLiveStrokeFrame, type LiveStrokeState } from './app/liveStroke'
import { chooseDrawMode, countVisiblePoints, DEFAULT_DIRECT_MAX_VISIBLE_POINTS, isItemVisible, viewRectOf, type DrawMode } from './app/visibleInk'
import { setConnectorLabelBackground, createFontMeasure, createTextMeasure, drawConnector, drawConnectorHalo, drawSideMidpointDots, drawItem as drawItemToCanvas, drawMinimapItems as drawMinimapItemsToCanvas, drawStroke as drawStrokeToCanvas, getReusableCanvasLayer, layerCanvasOptions, rawDrawingOptions } from './app/canvasRenderer'
import { formatBrowserStall, formatFocusedP95, formatMetricSummary, getDiagnosticDeviceInfo, getSceneComplexity } from './app/performanceFormat'
import { UmlConnectorIcon } from './app/UmlConnectorIcon'
import { TextEditorOverlay, type TextEditorState } from './TextEditorOverlay'
import { CodeEditorOverlay } from './CodeEditorOverlay'
import { codeEditorIsLive } from './codeEditing'
import { MAX_CODE_FONT_SIZE, MIN_CODE_FONT_SIZE, codeFontSize, createCodeObject, newCodeBlockOrigin, setCodeFontSize, setCodeLanguage, setCodeText, setCodeTheme, stepCodeFontSize } from './codeBlock'
import { onCodeHighlighterReady } from './codeHighlight'
import { ClassBoxDialog } from './ClassBoxDialog'
import { AccountButton } from './app/AccountButton'
import { optionsContextName } from './app/optionsPanelModel'
import { ContextPanel } from './app/ContextPanel'
import { applyStyle, captureStyle, type StyleSnapshot } from './styleClipboard'
import { applyNewShapeStyle, loadNewShapeStyle, newShapeStyleFrom, saveNewShapeStyle, withNewShapeDash, type NewShapeStyle } from './newShapeStyle'
import { clearSteps, numberSteps, stepTargets } from './flowSteps'
import { buildMermaid } from './mermaidExport'
import { buildExcalidrawClipboard, buildExcalidrawFile, excalidrawExportMessage, excalidrawFileName } from './excalidrawExport'
import { selectionFillColor, selectionHasFillable, setFillColor, matchingOutline } from './shapeFill'
import { withSketchSeed, withSketchSeeds } from './sketchy'
import { addLaserPoint, laserOnTouchDown, laserSegments, laserVisible, PEN_TOOL_FLAGS, pruneLaser, toolToRestoreAfterLaser, type LaserPoint, type ToolFlags } from './laserPointer'
import { createStickyNote, STICKY_HEIGHT, STICKY_WIDTH } from './stickyNote'
import { HistoryBar } from './app/HistoryBar'
import { accountLeading } from './app/accountLeading'
import { DockTip } from './app/DockTip'
import { DesktopStatusCluster } from './app/DesktopStatusCluster'
import { desktopStatusText, hideEmptyToast, UML_RESTORE_TIP } from './app/desktopChrome'
import { ToolDock } from './app/ToolDock'
import { TopLeftBar } from './app/TopLeftBar'
import { HomeScreen } from './app/HomeScreen'
import { storageLabel } from './StoragePanel'
import { ZoomControls } from './app/ZoomControls'
import type { ZoomMenuChoice } from './zoomMenu'
import { EmptyCanvasHint } from './app/EmptyCanvasHint'
import { ShortcutHelp } from './app/ShortcutHelp'
import { CommandPalette } from './app/CommandPalette'
import { FindBar } from './app/FindBar'
import { replaceAcrossPages, replaceToast } from './canvasReplace'
import { moveMenuChips, movedToast, movePaletteEntries, moveRecordUndoable, moveSelectionToPage, parseMoveAction, type MoveRecord, type MoveTarget } from './moveToPage'
import { sameSearchFingerprint, searchCanvas, searchFingerprint, type SearchMatch } from './canvasSearch'
import { buildDiagramOutline, outlineFileName } from './diagramOutline'
import { downloadBlob } from './documentStore'
import { diagramIdFromEntry, diagramPaletteEntries, logoSlugFromEntry, shortcutEntryId, shortcutPaletteEntries, textSizeShortcutKeys, withoutDuplicateTextSizeEntries, type PaletteEntry } from './commandPalette'
import { DESKTOP_SHORTCUTS, shortcutKeyInput } from './desktopShortcuts'
import { TemplateChooser } from './app/TemplateChooser'
import { MermaidDialog } from './app/MermaidDialog'
import { LogoDialog } from './app/LogoDialog'
import { buildLogoItems, logoColorChoice, findLogoNameLabels, selectedLogoBox, setLogoColor, setLogoNameShown } from './logoLayout'
import { findTechLogo, subscribeTechLogos } from './techLogos'
import type { TechLogo } from './techLogoSearch'
import { buildExcalidrawItems, excalidrawInsertMessage, isExcalidrawText } from './excalidrawImport'
import type { ExcalidrawResult } from './excalidrawImport'
import { isOwnClipboardText } from './systemPaste'
import { freeInsertOffset } from './insertPlacement'
import { pageListText } from './pageList'
import { buildMermaidDiagram, isMermaidText, MAX_MERMAID_TEXT, mermaidInsertMessage } from './mermaidImport'
import { DIAGRAM_TEMPLATES, buildTemplate } from './diagramTemplates'
import { addUserTemplate, loadUserTemplates, newTemplateId, removeUserTemplate, saveUserTemplates, userTemplatesBlockedMessage, type UserTemplate } from './userTemplates'
import { statusLabel } from './FilePanel'
import { StoragePanel } from './StoragePanel'
import { BackupDialog, type BackupDialogMode } from './app/BackupDialog'
import { VersionsDialog } from './app/VersionsDialog'
import { ChromeTooltip } from './app/ChromeTooltip'
import { CLASS_BOX_DEFAULT_STROKE_WIDTH, EMPTY_CLASS_BOX, createClassBox, fitClassBoxBounds, isEmptyClassBox, normalizeClassBoxContent, sameClassBoxContent } from './classBoxLayout'
import { buildEditedLabel, prepareEditorFit } from './textFit'
import { facingSideSnap, penConnectorFor } from './penConnector'
/** Desktop: a mouse end must be this far (screen px) inside a box outline before it jumps to the facing side's middle. */
const FACING_SIDE_INSET_PX = 8
import { arrowToolConnector, centreLabelOn, followResizeLabels, isFlowBox, labelsInside, quickCreateConnected, shapeDoubleClick, shapeLabelForSelection, type FlowDirection } from './diagramFlow'
import { selectionBoundsWithEndLabels, setConnectorEndLabel } from './connectorEndLabels'
import { cornersChoice, setRoundedCorners } from './roundedCorners'
import { connectorLabelCentre, connectorLabelFontSize, connectorLabelPosition, labelPositionForDrag, pointOnConnectorLabel, setConnectorLabel, setConnectorLabelFontSize, setConnectorLabelPosition } from './connectorLabel'
import { TEXT_FONT_SIZES, TEXT_FONT_SIZES_DESKTOP, setTextAlign, keepAlignAnchor, stepTextSize, DEFAULT_TEXT_FONT, DEFAULT_TEXT_FONT_SIZE, LEGACY_TEXT_FONT, changeTextFont, createTextObject, isBlankText, normalizeText, updateTextObject } from './textLayout'
import { loadTextFont } from './textFonts'
import type { TextAlign, TextFontId } from './canvasModel'
import { useDocuments } from './app/useDocuments'
import { newDiagramUsesHandFont, rememberedNewDiagramOptions } from './newDiagramChoice'
import { SHAPE_RECOGNITION_HOLD_MS, recognizeClosedShapeOnHold, recognizeClosedShapeStroke } from './shapeRecognition'
import { DEFAULT_ZOOM, INITIAL_ZOOM, MAX_ZOOM, MIN_ZOOM, SHEET_HEIGHT, SHEET_MIN_HEIGHT, SHEET_WIDTH, centerViewportOnPoint, nextSheetHeight, normalizeSheetHeight, sheetBoundsFor, workspaceBoundsFor, clampPointToBounds, clampTranslationToBounds, clampViewportToSheet, clampViewportToStack, rubberBandViewportStack, panViewport, rubberBandViewport, DESK_MARGIN_PX, getCoverScale, getInitialViewport, clipSegmentToBounds, fitViewportToBounds, fitViewportToBoundsInset, fitWidthViewport, DESKTOP_FIT_INSETS, getMinimapGeometry, isPointWithinBounds, minimapToCanvasPoint, type MinimapGeometry, type ViewBounds, type StackSpan, type Viewport, screenToCanvasPoint } from './viewport'
import { tallPngToastText } from './pagesTallPng'
import { activeSwitchShift, pageBreakLabel, pageBreakLabelColor, pageIndexAtY, pageOffsetY, pagePillText, sameStackKey, stackBounds, stackSheetPages, stackStride, visibleStackPages, type StackKey } from './pageStack'
import { itemBottom, sheetHeightForItems } from './sheetGrowth'
import { PAGE_RANGE_ALL, parsePageRange, type PageRangeResult } from './pageRange'
import { chosenSheetSize, effectiveSheetSize, EMPTY_PAGE_SPEC, isFixedPageSize, knownPageSize, pageSizeLabel, pageSpecFor, PAGE_SIZES, samePageSpec, stablePageSpec, standardSheetSize, type PageOrient, type PageSizeWord, type PageSpec } from './pageSize'
import { MAX_PAGES, canAddPage, clampPageIndex, duplicatePageItems, duplicatedPageName, goToPageRows, insertPageAfter, insertPageAt, movePage, indexAfterMove, removePageAt, writeLastPage } from './pages'
import { MoveUndoBar, PageControls, PageUndoBar } from './app/PageControls'
import { PageOverview } from './app/PageOverview'
import { PenColors } from './app/PenColors'
import { createTouchNavigator, type NavigationSettings } from './touchNavigator'
import { loadNavigationSettings, loadTapUndo, saveNavigationSettings, saveTapUndo } from './navigationSettings'
import { menuBottomClearance, labelEscapeAction, canStartCanvasGesture, canvasCursor, clampMenuPosition, contextMenuSplitHeight, splitContextMenuEntries, contextMenuMaxHeight, CONTEXT_MENU_TOP_CLEARANCE, contextMenuRows, CONTEXT_MENU_WIDTH, loadLineDashDefault, saveLineDashDefault, clickPairOnDown, clickPairOnEnd, clickPairOnMove, clickPairOnUp, labelDoubleClickDecision, clickItemsUnchanged, type ClickPair, clickSelectTarget, contextMenuEntries, doubleClickTarget, editTargetForSelection, type ContextMenuAction, type ContextMenuEntry, edgeHoldDecision, edgeBandBox, EDGE_HOLD_MS, escapeAction, alwaysPreventsDefault, snappingSuspended, saveToastText, shouldShowKeepToolTip, KEEP_TOOL_TIP, hitTarget, hoverTarget, rectanglePicked, nudgeStartsNewStep, normalizeSelection, isTypingTarget, exportToastText, keyCommand, loadInputMode, initialSelectionMode, loadToolLock, saveToolLock, marqueeSelection, pointerPressure, rectFromPoints, saveInputMode, shiftClickTarget, spaceIsPanKey, startsMousePan, wheelViewport, type SelectionState, type ClickTool, type HitTarget, type InputMode, type KeyCommand } from './desktopInput'


/** How long a toast stays on screen. */
const NO_STACK_PAGES: number[] = []
const TOAST_MS = 1800
/** How long the "Page 3 of 7" pill of the vertical scroll layout stays (the fade is CSS). */
const PAGE_PILL_MS = 1200
const DOUBLE_TAP_MS = 400
/** The eraser circle hides this long after the last pen event (lifting the pen away sends none). */
const ERASER_CURSOR_QUIET_MS = 350
// While a stroke is being written the minimap is not touched (it updates after pen-up). Otherwise the viewport box and the saved ink
// picture are redrawn at once on every frame (cheap), while the ink itself is redrawn only after a quiet moment (heavy).
// After a stroke ends (or any other change) the minimap waits this long without a new stroke before it redraws all the ink,
// so a big redraw never lands on the start of the next stroke.
const MINIMAP_IDLE_DELAY_MS = 600
const GESTURE_SETTLE_MS = 140
/** How long the view takes to spring back after being stretched past its limit. */
const SPRING_BACK_MS = 260
const ZOOM_STEP = 1.25
const DELETED_PAGE_UNDO_MS = 8000

/** True when the saved page picture was drawn from exactly these items (same objects in the same order). */
function sameItems(snapshot: CanvasItem[], items: CanvasItem[], count: number): boolean {
  if (snapshot.length !== count || items.length < count) return false
  for (let index = 0; index < count; index += 1) if (snapshot[index] !== items[index]) return false
  return true
}

type DeviceRect = { x: number; y: number; width: number; height: number }

// Diagnostic switches for comparing drawing paths on a device without a second build (add them to the address).
const DRAW_SWITCHES = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search)
// ?cache=off: no saved page picture, the page is redrawn every frame (like the original build).
const PAGE_CACHE_ENABLED = DRAW_SWITCHES.get('cache') !== 'off'
// The live stroke is redrawn whole (clipped to its area) every frame. ?live=incremental draws only its newest part
// instead; on the tablet that felt worse than redrawing the whole stroke.
const LIVE_INCREMENTAL_ENABLED = DRAW_SWITCHES.get('live') === 'incremental'
// ?predict=on draws the browser's predicted pen positions ahead of the ink; it made no difference on the tablet, so it is off.
const PEN_PREDICTION_ENABLED = DRAW_SWITCHES.get('predict') === 'on'
// ?desync=on asks the browser for its low-latency canvas path (skips waiting for the compositor) for the page canvas.
// ?canvas=cpu asks for software-drawn canvases (willReadFrequently) to test whether the tablet's GPU canvas path is what delays frames.
const CANVAS_ON_CPU = DRAW_SWITCHES.get('canvas') === 'cpu'
const LAYER_CANVAS_OPTIONS: CanvasRenderingContext2DSettings | undefined = CANVAS_ON_CPU ? { willReadFrequently: true } : undefined
const MAIN_CANVAS_OPTIONS: CanvasRenderingContext2DSettings | undefined = DRAW_SWITCHES.get('desync') === 'on' || CANVAS_ON_CPU
  ? { ...(DRAW_SWITCHES.get('desync') === 'on' ? { desynchronized: true } : {}), ...LAYER_CANVAS_OPTIONS }
  : undefined
// ?layers=one draws straight onto the page canvas, without the extra full-screen layer that is copied over every frame.
const ONE_LAYER_ENABLED = DRAW_SWITCHES.get('layers') === 'one'
// ?group=off draws every Raw segment in its own call again (by default neighbouring segments of the same width share one).
const GROUP_SEGMENTS_ENABLED = DRAW_SWITCHES.get('group') !== 'off'
rawDrawingOptions.groupWidths = GROUP_SEGMENTS_ENABLED
// Pen strokes over the saved page picture (cached path) repaint the whole page canvas every frame. Tablet test: repainting only
// the box around the stroke made frames late (22/33/44 ms gaps, 97% slow); a full repaint gave 11/11/11, 0% slow.
// ?dirty=box brings the box repaint back.
const DIRTY_RECT_ENABLED = DRAW_SWITCHES.get('dirty') === 'box'
// ?layerdom=on puts the off-screen layer canvases on the page, invisible (tests whether detached canvases are drawn slowly).
const LAYERS_ON_PAGE = DRAW_SWITCHES.get('layerdom') === 'on'
layerCanvasOptions.attachToPage = LAYERS_ON_PAGE
// ?dpr=N draws the page canvas with at most N pixels per CSS pixel (the tablet uses 2.125), to test whether canvas size is the cost.
const DPR_CAP = Number(DRAW_SWITCHES.get('dpr'))
const canvasPixelRatio = () => Math.max(1, Math.min(window.devicePixelRatio || 1, DPR_CAP > 0 ? DPR_CAP : Infinity))
// ?debug=on shows a small readout of the drawing path and the amount of ink (also on the deployed site, for tablet checks).
const STROKE_THINNING_ENABLED = DRAW_SWITCHES.get('thin') !== 'off'
const PEN_BUTTON_DEBUG = DRAW_SWITCHES.get('penbutton') === 'show'
const DRAW_READOUT_ENABLED = DRAW_SWITCHES.get('debug') === 'on'
// Direct redraw while at most N ink points are visible, the saved page picture above that. ?direct=N overrides (0 = always the picture).
const DIRECT_MAX_VISIBLE_POINTS = Number.isFinite(Number(DRAW_SWITCHES.get('direct'))) && DRAW_SWITCHES.get('direct') !== null ? Number(DRAW_SWITCHES.get('direct')) : DEFAULT_DIRECT_MAX_VISIBLE_POINTS
const DRAW_FLAGS_TEXT = formatDrawFlags({
  directMax: DIRECT_MAX_VISIBLE_POINTS,
  live: LIVE_INCREMENTAL_ENABLED ? 'incremental' : 'whole',
  predict: PEN_PREDICTION_ENABLED,
  thin: STROKE_THINNING_ENABLED,
  cache: PAGE_CACHE_ENABLED,
  desync: DRAW_SWITCHES.get('desync') === 'on',
  cpu: CANVAS_ON_CPU,
  dprCap: DPR_CAP > 0 ? DPR_CAP : null,
  oneLayer: ONE_LAYER_ENABLED,
  group: GROUP_SEGMENTS_ENABLED,
  dirty: DIRTY_RECT_ENABLED,
  layerDom: LAYERS_ON_PAGE,
})

/** The canvas area (device pixels) a growing stroke can touch: its bounding box plus line width and curve overshoot. */
function getDirtyRect(points: Point[], strokeWidth: number, viewport: Viewport, dpr: number, canvasWidth: number, canvasHeight: number): DeviceRect | null {
  if (!points.length) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  let longestSegment = 0
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index]
    if (point.x < minX) minX = point.x
    if (point.y < minY) minY = point.y
    if (point.x > maxX) maxX = point.x
    if (point.y > maxY) maxY = point.y
    if (index > 0) longestSegment = Math.max(longestSegment, Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y))
  }
  const pad = ((strokeWidth * 0.7 + longestSegment * 0.5) * viewport.scale + 4) * dpr + 4
  const x0 = Math.max(0, Math.floor((minX * viewport.scale + viewport.offsetX) * dpr - pad))
  const y0 = Math.max(0, Math.floor((minY * viewport.scale + viewport.offsetY) * dpr - pad))
  const x1 = Math.min(canvasWidth, Math.ceil((maxX * viewport.scale + viewport.offsetX) * dpr + pad))
  const y1 = Math.min(canvasHeight, Math.ceil((maxY * viewport.scale + viewport.offsetY) * dpr + pad))
  if (x1 <= x0 || y1 <= y0) return null
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }
}

type DragDup = DragDuplicate & { before: SelectionState; selected?: boolean }

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inkLayerRef = useRef<HTMLCanvasElement | null>(null)
  const sheetLayerRef = useRef<HTMLDivElement | null>(null)
  const sheetLayerAppliedRef = useRef<Partial<SheetLayerState>>({})
  /** The wrapper of the neighbour sheets (vertical scroll layout) and the transform last written to it. */
  const stackLayerRef = useRef<HTMLDivElement | null>(null)
  const stackTransformRef = useRef('')
  const stackMemoRef = useRef<{ pages: unknown; page: number; scale: number; offsetX: number; offsetY: number; width: number; height: number; sheetHeight: number; bounds: unknown; key: StackKey; indexes: number[]; transform: string } | null>(null)
  const sheetMarksMemoRef = useRef(createMarksMemo())
  const minimapInkLayerRef = useRef<HTMLCanvasElement | null>(null)
  // While one pen stroke is being drawn, everything already on the page is painted once into this layer and
  // reused each frame, so a frame costs the same however much is written. Dropped as soon as the stroke ends.
  const historyLayerRef = useRef<HTMLCanvasElement | null>(null)
  const drawReadoutRef = useRef<HTMLDivElement>(null)
  // The stroke being written (Raw pen): the page as it was when the stroke started, and the stroke's final spans.
  const liveBaseRef = useRef<HTMLCanvasElement | null>(null)
  const liveLayerRef = useRef<HTMLCanvasElement | null>(null)
  const liveStateRef = useRef<LiveStrokeState | null>(null)
  // Where the browser predicts the pen will be in the next few milliseconds (drawn ahead of the ink, never saved).
  const predictedPointsRef = useRef<Point[]>([])
  const drawModeRef = useRef<DrawMode>(DIRECT_MAX_VISIBLE_POINTS <= 0 ? 'cached' : 'direct')
  const historyCacheRef = useRef<{ snapshot: CanvasItem[]; mode: StrokeDisplayMode; theme: BoardTheme; scale: number; offsetX: number; offsetY: number; dpr: number; width: number; height: number; focus: ReadonlySet<string> | null; stack: StackKey | null } | null>(null)
  const minimapRenderedAtRef = useRef(0)
  // What the saved minimap ink picture was drawn for (canvas size and map geometry); the ink is redrawn when this changes.
  const minimapInkKeyRef = useRef('')
  const minimapIdleTimerRef = useRef<number | null>(null)
  // True while a pinch or three-finger pan is moving: the page is shown as a moved copy of a saved picture, then redrawn sharply once it settles.
  const viewportGestureRef = useRef(false)
  const gestureSettleTimerRef = useRef<number | null>(null)
  const springFrameRef = useRef<number | null>(null)
  const toolbarRef = useRef<HTMLElement>(null)
  const umlToolboxRef = useRef<HTMLDivElement>(null)
  const eraserControlRef = useRef<HTMLDivElement>(null)
  const minimapRef = useRef<HTMLCanvasElement>(null)
  const strokesRef = useRef<CanvasItem[]>([])
  const historyRef = useRef(new CanvasSnapshotHistory())
  const performanceDiagnosticsRef = useRef<PerformanceDiagnostics | null>(null)
  if (PERFORMANCE_DIAGNOSTICS_ENABLED && performanceDiagnosticsRef.current === null) performanceDiagnosticsRef.current = new PerformanceDiagnostics()
  const activeStrokeRef = useRef<Stroke | null>(null)
  const eraserCursorRef = useRef<HTMLDivElement>(null)
  const eraserCursorTimerRef = useRef<number | null>(null)
  const activeObjectEraserRef = useRef<{ pointerId: number; lastPoint: Point; changed: boolean } | null>(null)
  const activeConnectorRef = useRef<{
    pointerId: number
    start: Point
    end: Point
    relationshipType: ConnectorRelationshipType
    startAttachment?: ConnectorObject['startAttachment']
    endAttachment?: ConnectorObject['endAttachment']
    /** Where the press began and what it snapped to, before the side rule (Desktop Arrow / Line). */
    rawStart?: Point
    snappedStart?: SnappedConnectorEndpoint | null
  } | null>(null)
  const shapePreviewRef = useRef<CanvasItem | null>(null)
  const selectedRectangleIdRef = useRef<number | null>(null)
  const activeDragRef = useRef<{ pointerId: number; itemKey: string; start: Point; originalItems: CanvasItem[]; moved: boolean; editTextId?: number | null; editClassBoxId?: number | null; duplicate?: boolean; dup?: DragDup } | null>(null)
  const textTapRef = useRef<{ pointerId: number; point: Point } | null>(null)
  // Desktop double-click on empty canvas: the two clicks so far, and the items and history from before the first one.
  const clickPairRef = useRef<ClickPair | null>(null)
  const clickBeforeRef = useRef<{ items: CanvasItem[]; history: ReturnType<CanvasSnapshotHistory['capture']>; owner: CanvasSnapshotHistory } | null>(null)
  const classTapRef = useRef<{ pointerId: number; point: Point } | null>(null)
  /** The ink class box the current pen/eraser stroke started inside: the stroke is stored in the box. */
  const activeStrokeBoxRef = useRef<number | null>(null)
  const activeDividerRef = useRef<{ pointerId: number; rectangleId: number; which: InkBoxDivider; originalItems: CanvasItem[]; moved: boolean } | null>(null)
  const activeResizeRef = useRef<{ pointerId: number; rectangleId: number | null; selectedKeys: Set<string> | null; handle: RectangleResizeHandle; start: Point; originalBounds: RectangleBounds; originalItems: CanvasItem[]; moved: boolean; created?: boolean; labelKeys?: string[] } | null>(null)
  /** Edge auto-pan (mouse / pen edit drags only): the last pointer position of the drag and the rAF loop that pans the view while it rests at the canvas edge. */
  const edgePanRef = useRef<{ pointerId: number; init: PointerEventInit; state: EdgePanState; rafId?: number } | null>(null)
  /** A rotate-handle drag on the single selected label or plain shape. */
  const activeRotateRef = useRef<{ pointerId: number; key: string; originalItems: CanvasItem[]; moved: boolean } | null>(null)
  /** A drag or click on a handle of the single selected connector: `which` is an end, or the middle dot (a click toggles straight/elbow). `saved` = its one history step was recorded. `target` = box highlighted as the snap target. */
  const activeEndpointRef = useRef<{ pointerId: number; pointerType: string; id: number; which: ConnectorHandleKind | 'label'; startScreen: Point; startPoint: Point; startBend: number; startLabelPosition: number; routedConnector: ConnectorObject | null; originalItems: CanvasItem[]; dragged: boolean; saved: boolean; target: number | null } | null>(null)
  const activeLassoRef = useRef<{ pointerId: number; points: Point[] } | null>(null)
  const lassoDragRef = useRef<{ pointerId: number; start: Point; keys: Set<string>; originalItems: CanvasItem[]; moved: boolean; duplicate?: boolean; dup?: DragDup } | null>(null)
  const selectedKeysRef = useRef<Set<string>>(new Set())
  const nextRectangleIdRef = useRef(1)
  const nextStrokeIdRef = useRef(1)
  const nextConnectorIdRef = useRef(1)
  const nextTextIdRef = useRef(1)
  const textEditorRef = useRef<TextEditorState | null>(null)
  const textEditorValueRef = useRef('')
  const holdTimerRef = useRef<number | null>(null)
  const activePointerRef = useRef<number | null>(null)
  const holdAnchorRef = useRef<Point | null>(null)
  const lastSignificantMoveAtRef = useRef(0)
  const frameRef = useRef<number | null>(null)
  const frameRecorderRef = useRef(createFrameRecorder())
  const frameReadoutRef = useRef<HTMLDivElement>(null)
  const redrawReadoutRef = useRef<HTMLDivElement>(null)
  const redrawTrackerRef = useRef(createRedrawTracker())
  const initialViewDoneRef = useRef(false)
  const viewportRef = useRef<Viewport>({ scale: INITIAL_ZOOM, offsetX: 0, offsetY: 0 })
  const [navigationSettings, setNavigationSettings] = useState<NavigationSettings>(() => loadNavigationSettings())
  const navigationSettingsRef = useRef(navigationSettings)
  // Per-device input mode (menu switch). Tablet, the default, leaves the canvas exactly as it always was; Desktop lets a mouse draw and edit.
  const [inputMode, setInputMode] = useState<InputMode>(() => loadInputMode())
  const [toolLock, setToolLock] = useState<boolean>(() => loadToolLock())
  const toolLockRef = useRef(toolLock)
  toolLockRef.current = toolLock
  const inputModeRef = useRef(inputMode)
  // The zoom lock is a tablet-only control: in Desktop mode a lock saved earlier is ignored (and its switch is hidden), so it can never trap the menu.
  const zoomLockActive = navigationSettings.zoomLocked && inputMode !== 'desktop'
  navigationSettingsRef.current = zoomLockActive === navigationSettings.zoomLocked ? navigationSettings : { ...navigationSettings, zoomLocked: zoomLockActive }
  inputModeRef.current = inputMode
  const updateInputMode = (mode: InputMode) => {
    inputModeRef.current = mode
    setInputMode(mode)
    saveInputMode(mode)
  }
  // True while the current canvas gesture was started by a mouse (hold-to-snap is off for it, unless the Shapes tool is on).
  const mouseGestureRef = useRef(false)
  // Set every render: selects the arrow connector the Arrow tool just made (finishStroke is memoised and must not close over render state).
  const selectNewConnectorRef = useRef<(key: string) => void>(() => {})
  // Desktop pan: a middle-button or Space + left drag moves the view (Desktop mode only).
  const mousePanRef = useRef<{ pointerId: number; start: Point; startViewport: Viewport } | null>(null)
  const spaceHeldRef = useRef(false)
  // Step 7: the item the mouse is over (Desktop mode; only a change redraws), and the pen's edge hold (select a box by holding on its edge).
  const hoverKeyRef = useRef<string | null>(null)
  // Desktop quick-connect buttons: the hovered one, and the press in progress (a click, not a drag, makes the connected shape).
  const quickHoverRef = useRef<QuickConnectDirection | null>(null)
  const quickClickAtRef = useRef(-Infinity)
  const activeQuickRef = useRef<{ pointerId: number; direction: QuickConnectDirection; pointerType: string; startScreen: Point; dragged: boolean } | null>(null)
  const hoverPointRef = useRef<Point | null>(null)
  // Desktop paste target: the last mouse position over the canvas (screen coordinates, converted at paste time so a pan or zoom keeps it right); null while the mouse is off the canvas.
  const cursorPointRef = useRef<Point | null>(null)
  const contextMenuPointRef = useRef<Point | null>(null)
  const hoverFrameRef = useRef<number | null>(null)
  // Step 8: the marquee being dragged with the select tool (Desktop mouse). `base` is what Shift keeps.
  const activeMarqueeRef = useRef<{ pointerId: number; start: Point; current: Point; shift: boolean; base: Set<string>; before: Set<string> } | null>(null)
  // Step 9: when the last arrow-key nudge happened (a burst is one undo step).
  const lastNudgeAtRef = useRef<number | null>(null)
  // Step 10: the in-app clipboard (a deep copy of the copied items; never the system clipboard, never saved). It outlives page changes,
  // so a paste works on any page, and in another diagram opened later; every paste takes fresh ids from the shared counters.
  const clipboardRef = useRef<CanvasItem[]>([])
  // The last text InkPad itself wrote to the system clipboard (Copy Mermaid, Copy outline); a paste of exactly that text does not override in-app items.
  const lastWrittenTextRef = useRef<string | null>(null)
  const pasteCountRef = useRef(0)
  const [clipboardCount, setClipboardCount] = useState(0)
  // Step 11: the right-click menu (Desktop only), at the pointer in screen coordinates.
  // The pointer type of the latest canvas press: a double-tap by a finger or pen is not a mouse double-click.
  const lastPointerTypeRef = useRef('')
  /** #382 Desktop inline rename: an input over a page label (scroll layout) or a lane header; screen position in canvas-stage pixels. */
  const [inlineRename, setInlineRename] = useState<{ kind: 'page' | 'lane'; index: number; x: number; y: number; width: number; value: string } | null>(null)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; lockedKey: string | null; shapesExpanded?: boolean; moreExpanded?: boolean } | null>(null)
  const contextMenuRef = useRef(contextMenu)
  contextMenuRef.current = contextMenu
  const contextMenuElementRef = useRef<HTMLDivElement>(null)
  // A small message at the bottom centre (Desktop mode only; the tablet UI stays quiet). It is always position: fixed, so it never shifts the layout.
  const [toast, setToast] = useState<{ id: number; text: string; action?: { label: string; run: () => void } } | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const showToast = (text: string) => {
    if (inputModeRef.current !== 'desktop') return
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    setToast((current) => ({ id: (current?.id ?? 0) + 1, text }))
    toastTimerRef.current = window.setTimeout(() => { toastTimerRef.current = null; setToast(null) }, TOAST_MS)
  }
  // One hint per page session (memory only, nothing stored): a drawing tool just handed over to Select on its own.
  const keepToolTipShownRef = useRef(false)
  const maybeShowKeepToolTip = () => {
    if (!shouldShowKeepToolTip(keepToolTipShownRef.current, toolLockRef.current, inputModeRef.current)) return
    keepToolTipShownRef.current = true
    showToast(KEEP_TOOL_TIP)
  }
  // Ctrl+S: save now, say so in a toast, and flash the status pill once.
  const [statusFlash, setStatusFlash] = useState(0)
  const saveNowWithToast = () => {
    setStatusFlash((n) => n + 1)
    void saveNow().then((status) => {
      showToast(status === 'saved' ? 'Saved' : saveToastText(status, statusLabel(status, storage.kind)))
    }, () => showToast(statusLabel('error', storage.kind)))
  }
  // A toast with one action button (shown in every mode; stays a little longer so it can be tapped).
  const showActionToast = (text: string, action?: { label: string; run: () => void }) => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    setToast((current) => ({ id: (current?.id ?? 0) + 1, text, ...(action ? { action } : {}) }))
    toastTimerRef.current = window.setTimeout(() => { toastTimerRef.current = null; setToast(null) }, action ? TOAST_MS * 2.5 : TOAST_MS)
  }
  // The tap-undo confirmation shows in every mode (the tablet UI has no other sign that the tap did something).
  const showTapToast = (text: string) => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    setToast((current) => ({ id: (current?.id ?? 0) + 1, text }))
    toastTimerRef.current = window.setTimeout(() => { toastTimerRef.current = null; setToast(null) }, TOAST_MS)
  }
  const edgeHoldRef = useRef<{ pointerId: number; boxId: number; start: Point; startedAt: number; timer: number } | null>(null)
  // Step 12: snap and alignment guides while dragging boxes and labels. The setting is per device (default on) and works in both input modes.
  const [snapping, setSnapping] = useState(() => loadSnapping())
  const snappingRef = useRef(snapping)
  snappingRef.current = snapping
  const updateSnapping = (on: boolean) => {
    snappingRef.current = on
    setSnapping(on)
    saveSnapping(on)
  }
  // What a drag snaps to (read once when it starts) and the guide lines to draw. Guides live only here: never items, history or saved data.
  const snapStateRef = useRef<{ pointerId: number; moving: Bounds | null; targets: Bounds[] } | null>(null)
  const guidesRef = useRef<Guide[]>([])
  // Round 10: the connector highlighted while one free box is dragged over it with the mouse (released there, the box is inserted); null otherwise.
  const dropConnectorRef = useRef<number | null>(null)
  // Connector paths routed once per drag without the dragged box (elbow routes would detour around it); see connectorDropPaths.
  const dropPathsRef = useRef<Map<number, Point[]> | null>(null)
  // The size pill ("W x H") shown near the pointer while a desktop resize or new-box drag is active; drawn only while that gesture is active, never saved or exported.
  const sizeReadoutRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null)
  const gapMarkersRef = useRef<GapMarker[]>([])
  // Snap to grid (Desktop mode, mouse only; off by default, per device). `gridOverlayRef` holds the grid size while a snapped drag or resize is active, so the dot grid is drawn only then.
  const [gridSnap, setGridSnap] = useState(() => loadGridSnap())
  const gridSnapRef = useRef(gridSnap)
  gridSnapRef.current = gridSnap
  const gridOverlayRef = useRef<number | null>(null)
  const updateGridSnap = (on: boolean) => {
    gridSnapRef.current = on
    setGridSnap(on)
    saveGridSnap(on)
    showToast(on ? 'Snap to grid on' : 'Snap to grid off')
  }
  // Alt held with a mouse (Desktop) places freely: no grid, smart guides or equal gaps for that pointer move.
  const gridActive = (event: { pointerType: string; altKey?: boolean }): number | null =>
    !snappingSuspended(event, inputModeRef.current) && gridSnapApplies(gridSnapRef.current, inputModeRef.current, event.pointerType) ? gridSpacingFor(effectiveCanvasType(pageTemplateRef.current, pageCanvasRef.current), pageSpacingRef.current) : null
  /** True on the isometric canvas: snapping goes to its triangular lattice, not a square grid. */
  const gridLattice = (): boolean => isLatticeCanvas(effectiveCanvasType(pageTemplateRef.current, pageCanvasRef.current))
  const [tapUndo, setTapUndo] = useState(() => loadTapUndo())
  const tapUndoRef = useRef(tapUndo)
  tapUndoRef.current = tapUndo
  const touchNavRef = useRef<ReturnType<typeof createTouchNavigator> | null>(null)
  // Laser pointer (transient presenting tool): the trail lives only in these refs and on its own overlay canvas, never in items, history or the saved diagram.
  // Present mode: one class on the app root hides the dock, panels, top bar, minimap, page and zoom controls. Plain state, never saved.
  const [presentMode, setPresentMode] = useState(false)
  // Focus mode (view only, never saved): focusRef holds the keys drawn faded (null = off, the normal path); the kept keys decide when it ends.
  const [focusActive, setFocusActive] = useState(false)
  const focusRef = useRef<ReadonlySet<string> | null>(null)
  const focusKeptRef = useRef<ReadonlySet<string> | null>(null)
  const focusDrawnRef = useRef(new Set<CanvasItem>())
  const focusCheckedItemsRef = useRef<CanvasItem[] | null>(null)
  const presentModeRef = useRef(false)
  presentModeRef.current = presentMode
  const [laserMode, setLaserMode] = useState(false)
  const laserModeRef = useRef(false)
  laserModeRef.current = laserMode
  const laserCanvasRef = useRef<HTMLCanvasElement>(null)
  const laserTrailRef = useRef<LaserPoint[]>([])
  const laserPointerRef = useRef<number | null>(null)
  const laserPointerTypeRef = useRef<string | null>(null)
  const laserFrameRef = useRef<number | null>(null)
  // While the laser is on a single finger draws the trail, so one-finger pan is off; the second finger still goes to navigation (pinch, three-finger pan).
  if (touchNavRef.current === null) touchNavRef.current = createTouchNavigator(() => laserModeRef.current ? { ...navigationSettingsRef.current, oneFingerPan: false } : navigationSettingsRef.current)
  const touchNav = touchNavRef.current
  const updateNavigationSettings = (patch: Partial<NavigationSettings>) => {
    const next = { ...navigationSettingsRef.current, ...patch }
    navigationSettingsRef.current = next
    setNavigationSettings(next)
    saveNavigationSettings(next)
  }
  const minimapDragPointerRef = useRef<{ pointerId: number; bounds: ViewBounds; geometry: MinimapGeometry } | null>(null)
  const umlToolboxDragRef = useRef<{ pointerId: number; startX: number; startY: number; left: number; top: number; moved: boolean } | null>(null)
  const suppressMinimizedToolboxClickRef = useRef(false)
  const [color, setColor] = useState(COLORS[0].value)
  const [width, setWidth] = useState(WIDTHS[0])
  const [strokeDisplayMode, setStrokeDisplayMode] = useState<StrokeDisplayMode>(() => loadStrokeDisplayMode())
  const [pageTemplate, setPageTemplate] = useState<PageTemplate>(() => loadPageTemplate())
  const [pageBackground, setPageBackground] = useState<PageBackground>(() => loadPageBackground())
  const [pageSpacing, setPageSpacing] = useState<PageSpacing>(() => loadPageSpacing())
  const pageSpacingRef = useRef(pageSpacing)
  /** Hand-drawn style of the open diagram (saved in the file; off by default). */
  const [sketchy, setSketchy] = useState(false)
  /** Board style theme of this diagram ('dark' | 'chalk' | unknown from a newer InkPad; undefined = light). Saved per diagram. */
  const [board, setBoard] = useState<string | undefined>(undefined)
  const boardRef = useRef<string | undefined>(undefined)
  boardRef.current = board
  /** Canvas type beyond the template ('grid' | 'isometric' | 'cornell' | unknown; undefined = the template). Saved per diagram. */
  const [pageCanvas, setPageCanvas] = useState<string | undefined>(undefined)
  const pageCanvasRef = useRef<string | undefined>(undefined)
  pageCanvasRef.current = pageCanvas
  /** Mark strength ('faint' | 'bold' | unknown from a newer InkPad; undefined = normal) and swimlane settings (round 12). Saved per diagram; not undo steps. */
  const [pageMarks, setPageMarks] = useState<string | undefined>(undefined)
  const pageMarksRef = useRef<string | undefined>(undefined)
  pageMarksRef.current = pageMarks
  /** Page layout word ('scroll' = pages stacked in one column; undefined or an unknown word = separate pages, one at a time). Saved per diagram; not an undo step (round 14). */
  const [pageLayout, setPageLayout] = useState<string | undefined>(undefined)
  const pageLayoutRef = useRef<string | undefined>(undefined)
  pageLayoutRef.current = pageLayout
  const [pageLanes, setPageLanes] = useState<LaneSettings | undefined>(undefined)
  const pageLanesRef = useRef<LaneSettings | undefined>(undefined)
  pageLanesRef.current = pageLanes
  /** What the sheet layer, minimap and export draw: a known `canvas` field wins, otherwise the template. */
  const canvasType = effectiveCanvasType(pageTemplate, pageCanvas)
  const sketchyRef = useRef(false)
  sketchyRef.current = sketchy
  pageSpacingRef.current = pageSpacing
  const pageTemplateRef = useRef(pageTemplate)
  const pageBackgroundRef = useRef(pageBackground)
  pageTemplateRef.current = pageTemplate
  pageBackgroundRef.current = pageBackground
  // The page starts at SHEET_MIN_HEIGHT and grows downward when ink is lifted near its bottom (see growSheetFor).
  const [sheetHeight, setSheetHeight] = useState(SHEET_MIN_HEIGHT)
  const sheetHeightRef = useRef(sheetHeight)
  // Page size (round 13): the stored choice (size word, orientation, custom size), kept per diagram and loaded with it. No size = the standard
  // growing page above. A fixed size is a sheet of that shape, enlarged per axis only when content on any page reaches outside it (never moved).
  const [pageSpec, setPageSpec] = useState<PageSpec>(EMPTY_PAGE_SPEC)
  const pageSpecRef = useRef<PageSpec>(EMPTY_PAGE_SPEC)
  pageSpecRef.current = pageSpec
  const [sheetWidth, setSheetWidth] = useState(SHEET_WIDTH)
  const sheetWidthRef = useRef(sheetWidth)
  /** True while content outside the chosen page keeps the sheet larger than chosen (the picker says so). */
  const [sheetEnlarged, setSheetEnlarged] = useState(false)
  // Print margin guide (round 14): a per-device screen-only switch, remembered in localStorage.
  const [printMargins, setPrintMargins] = useState(() => { try { return readPrintMargins(window.localStorage) } catch { return false } })
  const choosePrintMargins = (value: boolean) => { setPrintMargins(value); try { writePrintMargins(window.localStorage, value) } catch { /* not remembered */ } }
  const sheetEnlargedRef = useRef(false)
  /** The height the standard page had grown to; kept while a fixed size is chosen so switching back restores it. */
  const defaultSheetHeightRef = useRef(SHEET_MIN_HEIGHT)
  /** The base height the marks are laid out on (1500 on the standard page, the chosen page height on a fixed size). */
  const sheetBaseHeight = isFixedPageSize(pageSpec.size) ? chosenSheetSize(pageSpec).height : SHEET_HEIGHT
  /** The width the marks are laid out on: the chosen page width (2500 on the standard page), not the enlarged sheet, so Cornell / notebook / lane marks stay where the page puts them. */
  const sheetFrameWidth = chosenSheetSize(pageSpec).width
  const sheetFrame = useMemo(() => ({ width: sheetFrameWidth, baseHeight: sheetBaseHeight }), [sheetFrameWidth, sheetBaseHeight])
  const sheetBaseHeightRef = useRef(sheetBaseHeight)
  sheetBaseHeightRef.current = sheetBaseHeight
  const sheetFrameWidthRef = useRef(sheetFrameWidth)
  sheetFrameWidthRef.current = sheetFrameWidth
  /** How far content reaches left of / above the sheet beyond the 5% margin (the workspace reaches out to it); none by default. */
  const sheetReachRef = useRef<{ left: number; top: number } | undefined>(undefined)
  const sheetFrameRef = useRef(sheetFrame)
  sheetFrameRef.current = sheetFrame
  const sheetBoundsRef = useRef(sheetBoundsFor(sheetHeight, sheetWidth))
  const workspaceBoundsRef = useRef(workspaceBoundsFor(sheetHeight, sheetWidth))
  // Pages of the open diagram. Only the page on screen is live: its items are strokesRef and its undo history is historyRef.
  // The slot of the page on screen is stale on purpose; it is filled in when the page is left. Other pages are plain data.
  const pagesRef = useRef<Array<{ items: CanvasItem[]; history: CanvasSnapshotHistory | null; name?: string }>>([{ items: [], history: null }])
  const pageIndexRef = useRef(0)
  const [pageIndex, setPageIndex] = useState(0)
  // The export dialog's "Pages" field (#406): remembered for the session only; one page means no field and every export is that page.
  const [exportPagesText, setExportPagesText] = useState(PAGE_RANGE_ALL)
  const [pageCount, setPageCount] = useState(1)
  const exportPagesRange = pageCount >= 2 ? parsePageRange(exportPagesText, pageCount, pageIndex) : ({ ok: true, indices: [0] } as PageRangeResult)
  /** undefined = every page (one page); null = the typed range is invalid, so the export must not run. */
  const exportPagesIndices = (): readonly number[] | undefined | null => (pageCount < 2 ? undefined : exportPagesRange.ok ? exportPagesRange.indices : null)
  // Page names live in the page slots (name?: string); this only makes the screen redraw when one changes.
  const [, setPageNamesTick] = useState(0)

  const {
    filePanelOpen, setFilePanelOpen, refreshLibrary, refreshLibraryIfStale, thumbnails, captureThumbnail, renderPageThumbnail, starredIds, toggleStar, docTitle, saveStatus, autosavePending, fileNotice, setFileNotice, library, folders, currentDocId,
    storage, driveProfile, storagePanelOpen, setStoragePanelOpen, chooseDeviceFolder, reconnectDeviceFolder, connectDrive, useBrowserStorage, copyBrowserToDevice, backupApi, versionsApi, lastBackupLine, backupReminderNotice, snoozeBackupNotice,
    newDiagramIn, createFolder, renameFolder, deleteFolder, releaseFolderTarget, moveDiagram, moveFolder,
    loadForSearch, scheduleAutosave: scheduleAutosaveBase, saveNow, newDiagram, openStoredDiagram, deleteStoredDiagram, renameDiagram, renameStoredDiagram, copyStoredDiagram, copyPageToNewDiagram,
    exportDocumentFile, importDocumentFile, exportSvgFile, exportPngFile, exportPagesPdf, exportPagesPng, exportAllPagesPng, pagesPngBusy, copyPngToClipboard, transparentExport, setTransparentExport, pdfPageNumbers, setPdfPageNumbers, exportToNotebookLm, exportBusy,
  } = useDocuments({
    getItems: () => strokesRef.current,
    getPageItems: () => pagesRef.current.map((slot, index) => (index === pageIndexRef.current ? strokesRef.current : slot.items)),
    getPageNames: () => pagesRef.current.map((slot) => slot.name ?? ''),
    getPage: () => ({ template: pageTemplateRef.current, background: pageBackgroundRef.current, spacing: pageSpacingRef.current, sheetHeight: defaultSheetHeightRef.current, sketchy: sketchyRef.current, board: boardRef.current, canvas: pageCanvasRef.current, marks: pageMarksRef.current, layout: pageLayoutRef.current, lanes: lanesForSave(pageTemplateRef.current, pageCanvasRef.current, pageLanesRef.current), ...pageSpecRef.current }),
    getSheetSize: () => ({ width: sheetWidthRef.current, height: sheetHeightRef.current, baseHeight: sheetBaseHeightRef.current, frameWidth: sheetFrameWidthRef.current }),
    getInputMode: () => inputModeRef.current,
    isInputActive: () => activeStrokeRef.current !== null || activePointerRef.current !== null || liveCodeEditor(),
    loadDocument: (loaded, startPage, atPageTop) => {
      resetInteractionState()
      setInlineRename(null)
      setExportPagesText(PAGE_RANGE_ALL) // a page range typed for another diagram means nothing here
      dismissDeletedPage()
      // Every page is cloned as plain data; the page to open on (the one you left, remembered on this device) becomes the live one.
      const loadedNames = normalizePageNames(loaded.pageNames, 1 + (loaded.pages?.length ?? 0))
      pagesRef.current = [{ items: cloneCanvasItems(loaded.items), history: null }, ...(loaded.pages ?? []).map((page) => ({ items: cloneCanvasItems(page.items), history: null }))].map((slot, index) => (loadedNames[index] ? { ...slot, name: loadedNames[index] } : slot))
      const openIndex = clampPageIndex(startPage, pagesRef.current.length)
      strokesRef.current = pagesRef.current[openIndex].items
      pageIndexRef.current = openIndex
      setPageIndex(openIndex)
      setPageCount(pagesRef.current.length)
      setPageNamesTick((tick) => tick + 1)
      const nextIds = getNextIds(pagesRef.current.flatMap((slot) => slot.items))
      nextStrokeIdRef.current = nextIds.stroke
      nextRectangleIdRef.current = nextIds.rectangle
      nextConnectorIdRef.current = nextIds.connector
      nextTextIdRef.current = nextIds.text
      historyRef.current = new CanvasSnapshotHistory()
      setCanUndo(false)
      setCanRedo(false)
      setHasInk(strokesRef.current.length > 0)
      pageTemplateRef.current = loaded.page.template
      pageBackgroundRef.current = loaded.page.background
      pageSpacingRef.current = loaded.page.spacing ?? 'standard'
      setPageSpacing(loaded.page.spacing ?? 'standard')
      sketchyRef.current = loaded.page.sketchy === true
      setSketchy(loaded.page.sketchy === true)
      boardRef.current = loaded.page.board
      setBoard(loaded.page.board)
      pageCanvasRef.current = loaded.page.canvas
      setPageCanvas(loaded.page.canvas)
      pageMarksRef.current = loaded.page.marks
      setPageMarks(loaded.page.marks)
      pageLayoutRef.current = loaded.page.layout
      setPageLayout(loaded.page.layout)
      pageLanesRef.current = loaded.page.lanes
      setPageLanes(loaded.page.lanes)
      setPageTemplate(loaded.page.template)
      setPageBackground(loaded.page.background)
      // A saved height, grown if the content reaches past it (never shrunk). A fixed page size is the chosen sheet, enlarged only to hold the content of every page.
      // The previous object is kept when the size is the same, so opening a default diagram changes no state and schedules no save.
      const loadedSpec = stablePageSpec(pageSpecRef.current, loaded.page)
      pageSpecRef.current = loadedSpec
      setPageSpec(loadedSpec)
      defaultSheetHeightRef.current = pagesRef.current.reduce((height, slot) => Math.max(height, sheetHeightForItems(slot.items, normalizeSheetHeight(loaded.page.sheetHeight))), SHEET_MIN_HEIGHT)
      applyPageSheetSize(true)
      renderAll()
      if (atPageTop) openAtPageTop()
      else openAtDefaultView()
    },
  })
  /** Drops everything in progress on the canvas (strokes, drags, selection, text editing) before another diagram or page is shown. */
  const resetInteractionState = () => {
    clearShapeHoldTimer()
    activeStrokeRef.current = null
    activeConnectorRef.current = null
    activeResizeRef.current = null
    activeRotateRef.current = null
    activeEndpointRef.current = null
    activeQuickRef.current = null
    quickHoverRef.current = null
    activeDividerRef.current = null
    activeStrokeBoxRef.current = null
    shapePreviewRef.current = null
    activeLassoRef.current = null
    lassoDragRef.current = null
    activeMarqueeRef.current = null
    guidesRef.current = []
    gapMarkersRef.current = []
    snapStateRef.current = null
    gridOverlayRef.current = null
    pasteCountRef.current = 0
    activePointerRef.current = null
    activeObjectEraserRef.current = null
    holdAnchorRef.current = null
    updateSelectedItems([])
    setSelectedRectangle(null)
    textEditorRef.current = null
    textTapRef.current = null
    classTapRef.current = null
    setTextEditor(null)
    setClassBoxEditor(null)
    codeEditorRef.current = null
    setCodeEditor(null)
  }

  /** Shows the page at `index` of pagesRef: its items and its own undo history become the live ones. */
  const showPageSlot = (index: number) => {
    const slot = pagesRef.current[index]
    strokesRef.current = slot.items
    historyRef.current = slot.history ?? new CanvasSnapshotHistory()
    slot.history = null
    pageIndexRef.current = index
    setPageIndex(index)
    setPageCount(pagesRef.current.length)
    setPageNamesTick((tick) => tick + 1)
    setCanUndo(historyRef.current.canUndo)
    setCanRedo(historyRef.current.canRedo)
    setHasInk(strokesRef.current.length > 0)
    renderAll()
  }

  /** Remembers the page on screen (its items and undo history) in its slot. Call before showing another page. */
  const stashCurrentPage = () => {
    const name = pagesRef.current[pageIndexRef.current]?.name
    pagesRef.current[pageIndexRef.current] = { items: strokesRef.current, history: historyRef.current, ...(name ? { name } : {}) }
  }

  // Reopening a saved diagram lands on the page you left (kept on this device, not in the diagram).
  useEffect(() => {
    if (currentDocId) writeLastPage(currentDocId, pageIndex)
  }, [currentDocId, pageIndex])

  const penBusy = () => activePointerRef.current !== null || activeStrokeRef.current !== null

  /** `keepDeletedUndo`: a scroll-layout switch while the "Page deleted · Undo" bar is up keeps the bar (the delete is only settled by drawing, adding or moving pages). */
  const goToPage = (target: number, keepDeletedUndo = false) => {
    const next = clampPageIndex(target, pagesRef.current.length)
    if (next === pageIndexRef.current || penBusy()) return
    if (textEditorRef.current) commitTextEditor()
    if (codeEditorRef.current) commitCodeEditor()
    if (!keepDeletedUndo) dismissDeletedPage()
    stashCurrentPage()
    resetInteractionState()
    showPageSlot(next)
  }

  // ---- Vertical scroll layout (round 14, #337): neighbour pages around the active one; geometry in src/pageStack.ts ----
  /** True while pages are shown stacked: scroll layout, and not in present mode (which shows one page at a time in both layouts). */
  const scrollLayoutOn = () => pageLayoutRef.current === 'scroll' && !presentModeRef.current
  const stackStrideNow = () => stackStride(sheetHeightRef.current, workspaceBoundsRef.current)
  /** The stack's vertical extent in the active page's coordinates, or null when the view is limited to the active sheet (separate pages, present mode). */
  const stackSpanNow = (): StackSpan | null => {
    if (!scrollLayoutOn()) return null
    const bounds = stackBounds(pageIndexRef.current, pagesRef.current.length, sheetWidthRef.current, sheetHeightRef.current, stackStrideNow())
    return { top: bounds.y, height: bounds.height }
  }
  /** The one place every view clamp goes through: the active sheet (separate pages, exactly as before) or the whole stack (scroll layout). `rubber` stretches past the limit while a finger drags. */
  /** Scale of the last Fit width, kept as the zoom-out floor while the view is below the cover scale (standard page), so clamps and the spring-back do not undo it. */
  const fitWidthFloorRef = useRef<number | null>(null)
  const clampView = (viewport: Viewport, width: number, height: number, rubber = false): Viewport => {
    const stack = stackSpanNow()
    if (stack) {
      return rubber
        ? rubberBandViewportStack(viewport, width, height, stack, sheetHeightRef.current, DESK_MARGIN_PX, sheetWidthRef.current, fitsWholeSheet(), fitWidthFloorRef.current ?? undefined)
        : clampViewportToStack(viewport, width, height, stack, sheetHeightRef.current, DESK_MARGIN_PX, sheetWidthRef.current, fitsWholeSheet(), fitWidthFloorRef.current ?? undefined)
    }
    return rubber
      ? rubberBandViewport(viewport, width, height, sheetHeightRef.current, DESK_MARGIN_PX, sheetWidthRef.current, fitsWholeSheet(), fitWidthFloorRef.current ?? undefined)
      : clampViewportToSheet(viewport, width, height, sheetHeightRef.current, DESK_MARGIN_PX, sheetWidthRef.current, fitsWholeSheet(), fitWidthFloorRef.current ?? undefined)
  }
  const [pagePill, setPagePill] = useState<{ text: string; visible: boolean }>({ text: '', visible: false })
  const pagePillTimerRef = useRef<number | null>(null)
  /** "Page 3 of 7" for about a second (all input modes; the fade is switched off under reduced motion in CSS). */
  const showPagePill = (text: string) => {
    if (pagePillTimerRef.current !== null) window.clearTimeout(pagePillTimerRef.current)
    setPagePill({ text, visible: true })
    pagePillTimerRef.current = window.setTimeout(() => { pagePillTimerRef.current = null; setPagePill((current) => ({ ...current, visible: false })) }, PAGE_PILL_MS)
  }
  /**
   * Makes page `target` the active one without anything moving on screen: the view is shifted by the page's offset FIRST (so the same
   * place is in view), then the page is shown the way goToPage does. Refused while the pen is down. Synchronous (refs), so a pointer
   * event can switch and carry on in the same handler.
   */
  const switchStackPage = (target: number, announce: boolean): boolean => {
    const count = pagesRef.current.length
    const next = clampPageIndex(target, count)
    const active = pageIndexRef.current
    if (next === active || penBusy()) return false
    if (textEditorRef.current) commitTextEditor()
    if (codeEditorRef.current) commitCodeEditor()
    const viewport = viewportRef.current
    viewportRef.current = { ...viewport, offsetY: viewport.offsetY + activeSwitchShift(next, active, stackStrideNow(), viewport.scale) }
    goToPage(next, true)
    if (announce) showPagePill(pagePillText(next, count))
    return true
  }
  const stackRetryRef = useRef<number | null>(null)
  /** The page a pen / mouse press landed on in scroll layout: scrolling-settle activation leaves it active until the next real viewport input (applyViewport). */
  const pinnedStackPageRef = useRef<number | null>(null)
  /** The stack key, visible neighbour list and layer transform for this frame. Reused only on pen-stroke frames while the view, the pages array and the active page are unchanged (the pen is down, so nothing else can move); every other frame rebuilds it. */
  const stackMemoFor = (viewport: Viewport, view: ReturnType<typeof viewRectOf>, reuse: boolean) => {
    const memo = stackMemoRef.current
    const pages = pagesRef.current
    if (reuse && memo && memo.pages === pages && memo.page === pageIndexRef.current && memo.scale === viewport.scale && memo.offsetX === viewport.offsetX && memo.offsetY === viewport.offsetY
      && memo.width === view.width && memo.height === view.height && memo.sheetHeight === sheetHeightRef.current && memo.bounds === workspaceBoundsRef.current) return memo
    const stride = stackStrideNow()
    const indexes = visibleStackPages(view, pageIndexRef.current, pages.length, sheetHeightRef.current, stride, workspaceBoundsRef.current)
    const next = {
      pages, page: pageIndexRef.current, scale: viewport.scale, offsetX: viewport.offsetX, offsetY: viewport.offsetY, width: view.width, height: view.height, sheetHeight: sheetHeightRef.current, bounds: workspaceBoundsRef.current as unknown,
      key: { pages, page: pageIndexRef.current, indexes, items: indexes.map((index) => pages[index]?.items) } as StackKey,
      indexes,
      transform: `translate3d(${viewport.offsetX}px, ${viewport.offsetY - pageIndexRef.current * stride * viewport.scale}px, 0) scale(${viewport.scale})`,
    }
    stackMemoRef.current = next
    return next
  }
  /** True while a gesture owns the view or the page (drag, resize, marquee, lasso, connector, text editing, a finger down): the page must not change under it. */
  const stackSwitchBlocked = () => penBusy() || edgePanRef.current !== null || textEditorRef.current !== null || codeEditorRef.current !== null || touchNav.touchCount() > 0
    || activeQuickRef.current !== null || activeMarqueeRef.current !== null || activeConnectorRef.current !== null || activeDragRef.current !== null || activeResizeRef.current !== null
    || activeRotateRef.current !== null || activeEndpointRef.current !== null || activeDividerRef.current !== null || activeLassoRef.current !== null || lassoDragRef.current !== null || mousePanRef.current !== null
  /**
   * Scrolling settled (gesture end, spring-back end, any other view change): the page under the centre of the view becomes active. Returns true when it
   * switched (the page was drawn then, so the caller need not render). Blocked by a running gesture; tried again shortly, so a pan that ends later still lands.
   */
  const activateByView = (): boolean => {
    if (!scrollLayoutOn() || pagesRef.current.length < 2) return false
    if (pinnedStackPageRef.current !== null) {
      if (pinnedStackPageRef.current === pageIndexRef.current) return false
      pinnedStackPageRef.current = null
    }
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect || rect.height <= 0) return false
    const viewport = viewportRef.current
    const centreY = (rect.height / 2 - viewport.offsetY) / viewport.scale
    const target = pageIndexAtY(centreY, pageIndexRef.current, pagesRef.current.length, sheetHeightRef.current, stackStrideNow())
    if (target === pageIndexRef.current) return false
    if (stackSwitchBlocked()) {
      if (stackRetryRef.current === null) stackRetryRef.current = window.setTimeout(() => { stackRetryRef.current = null; activateByView() }, 300)
      return false
    }
    return switchStackPage(target, true)
  }

  const addPage = () => {
    if (penBusy()) return
    // A new page needs something on this one first, so empty pages are not stacked by accident.
    if (strokesRef.current.length === 0) return
    if (!canAddPage(pagesRef.current.length)) {
      setFileNotice(`A diagram can have up to ${MAX_PAGES} pages.`)
      return
    }
    if (textEditorRef.current) commitTextEditor()
    if (codeEditorRef.current) commitCodeEditor()
    dismissDeletedPage()
    dismissMoveUndo()
    stashCurrentPage()
    resetInteractionState()
    pagesRef.current = insertPageAfter(pagesRef.current, pageIndexRef.current, { items: [], history: null })
    showPageSlot(pageIndexRef.current + 1)
    scheduleAutosave()
  }

  /** #375 Insert page before: a blank page goes in front of the page on screen and is shown; the old page is now one number higher (names and undo histories stay with their pages). Same blank-current-page rule as addPage. */
  const insertPageBefore = () => {
    if (penBusy()) return
    if (strokesRef.current.length === 0) return
    if (!canAddPage(pagesRef.current.length)) {
      setFileNotice(`A diagram can have up to ${MAX_PAGES} pages.`)
      return
    }
    if (textEditorRef.current) commitTextEditor()
    if (codeEditorRef.current) commitCodeEditor()
    dismissDeletedPage()
    dismissMoveUndo()
    stashCurrentPage()
    resetInteractionState()
    const at = pageIndexRef.current
    pagesRef.current = insertPageAt(pagesRef.current, at, { items: [], history: null })
    showPageSlot(at)
    scheduleAutosave()
  }

  /** Duplicate page: a copy of the page on screen goes right after it (fresh ids, connectors on the copied boxes, an empty undo history like an added page) and is shown. */
  const duplicatePage = () => {
    if (penBusy()) return
    if (!canAddPage(pagesRef.current.length)) {
      setFileNotice(`A diagram can have up to ${MAX_PAGES} pages.`)
      return
    }
    if (textEditorRef.current) commitTextEditor()
    if (codeEditorRef.current) commitCodeEditor()
    dismissDeletedPage()
    dismissMoveUndo()
    stashCurrentPage()
    resetInteractionState()
    const copy = duplicatePageItems(strokesRef.current, { stroke: nextStrokeIdRef.current, rectangle: nextRectangleIdRef.current, connector: nextConnectorIdRef.current, text: nextTextIdRef.current })
    nextStrokeIdRef.current = copy.counters.stroke
    nextRectangleIdRef.current = copy.counters.rectangle
    nextConnectorIdRef.current = copy.counters.connector
    nextTextIdRef.current = copy.counters.text
    pagesRef.current = insertPageAfter(pagesRef.current, pageIndexRef.current, { items: copy.items, history: null, ...(duplicatedPageName(pagesRef.current[pageIndexRef.current]?.name) ? { name: duplicatedPageName(pagesRef.current[pageIndexRef.current]?.name) } : {}) })
    showPageSlot(pageIndexRef.current + 1)
    scheduleAutosave()
    showToast(`Page duplicated (now page ${pageIndexRef.current + 1})${copy.skipped > 0 ? `; ${copy.skipped} ${copy.skipped === 1 ? 'item' : 'items'} this version can't copy ${copy.skipped === 1 ? 'was' : 'were'} left out` : ''}`)
  }

  // The page deleted last, kept (items and its undo history) for a few seconds so the Undo bar can put it back.
  const deletedPageRef = useRef<{ index: number; slot: { items: CanvasItem[]; history: CanvasSnapshotHistory; name?: string } } | null>(null)
  const deletedPageTimerRef = useRef<number | null>(null)
  const [deletedPageNumber, setDeletedPageNumber] = useState<number | null>(null)
  function dismissDeletedPage() {
    if (deletedPageTimerRef.current !== null) window.clearTimeout(deletedPageTimerRef.current)
    deletedPageTimerRef.current = null
    deletedPageRef.current = null
    setDeletedPageNumber(null)
  }

  const deletePage = () => {
    if (penBusy() || pagesRef.current.length <= 1) return
    if (textEditorRef.current) cancelTextEditor()
    resetInteractionState()
    const removedIndex = pageIndexRef.current
    const removedName = pagesRef.current[removedIndex]?.name
    const removedSlot = { items: strokesRef.current, history: historyRef.current, ...(removedName ? { name: removedName } : {}) }
    const removed = removePageAt(pagesRef.current, removedIndex)
    pagesRef.current = removed.pages
    showPageSlot(removed.index)
    scheduleAutosave()
    dismissDeletedPage()
    deletedPageRef.current = { index: removedIndex, slot: removedSlot }
    setDeletedPageNumber(removedIndex + 1)
    deletedPageTimerRef.current = window.setTimeout(dismissDeletedPage, DELETED_PAGE_UNDO_MS)
  }

  const [pageOverviewOpen, setPageOverviewOpen] = useState(false)
  const [backupDialog, setBackupDialog] = useState<BackupDialogMode | null>(null)
  const [versionsOpen, setVersionsOpen] = useState(false) // #405
  const [backupFolder, setBackupFolder] = useState<{ id: string; name: string } | null>(null) // #349: a one-folder backup
  const libraryFolderRef = useRef<string | null>(null)
  const [storageFolderId, setStorageFolderId] = useState<string | null>(null)
  /** Names a page (empty text clears it). Document metadata, not canvas undo history: it is just saved. */
  const renamePage = (index: number, raw: string) => {
    const slot = pagesRef.current[index]
    if (!slot) return
    const name = cleanPageName(raw)
    if (name === (slot.name ?? '')) return
    if (name) slot.name = name
    else delete slot.name
    setPageNamesTick((tick) => tick + 1)
    scheduleAutosave()
  }
  /**
   * Moves page `from` to position `to`: its items and its undo/redo history travel together (they are one slot), the page on screen stays on
   * screen (pageIndex follows it), and the new order is saved. Not part of canvas undo, like add/delete page; move it back with the buttons.
   * A pending "Page deleted" undo bar is dismissed first (its remembered position would be stale after a reorder); the deleted page is then gone for good.
   */
  const movePageTo = (from: number, to: number) => {
    const count = pagesRef.current.length
    const target = clampPageIndex(to, count)
    if (penBusy() || from < 0 || from >= count || target === from) return
    if (textEditorRef.current) commitTextEditor()
    dismissDeletedPage()
    stashCurrentPage()
    resetInteractionState()
    const current = pageIndexRef.current
    pagesRef.current = movePage(pagesRef.current, from, target)
    const shown = indexAfterMove(current, from, target)
    showPageSlot(shown)
    if (currentDocId) writeLastPage(currentDocId, shown)
    scheduleAutosave()
  }

  const undoDeletePage = () => {
    const deleted = deletedPageRef.current
    if (!deleted || penBusy()) return
    if (!canAddPage(pagesRef.current.length)) {
      setFileNotice(`A diagram can have up to ${MAX_PAGES} pages.`)
      return
    }
    if (textEditorRef.current) commitTextEditor()
    stashCurrentPage()
    resetInteractionState()
    const at = Math.min(deleted.index, pagesRef.current.length)
    pagesRef.current = insertPageAt(pagesRef.current, at, { items: deleted.slot.items, history: deleted.slot.history, ...(deleted.slot.name ? { name: deleted.slot.name } : {}) })
    dismissDeletedPage()
    showPageSlot(at)
    scheduleAutosave()
  }

  // Move selection to another page: the record (both pages' items and undo histories) behind the Undo bar, valid only while neither page changed.
  const moveUndoRef = useRef<MoveRecord | null>(null)
  const moveUndoTimerRef = useRef<number | null>(null)
  const [moveUndoBar, setMoveUndoBar] = useState<{ message: string } | null>(null)
  const dismissMoveUndo = () => {
    if (moveUndoTimerRef.current !== null) window.clearTimeout(moveUndoTimerRef.current)
    moveUndoTimerRef.current = null
    moveUndoRef.current = null
    setMoveUndoBar(null)
  }

  /** Moves the selected items to another page (or a new page right after this one) at the same coordinates: one undo step on each page, then that page is shown with them selected. */
  const moveSelectionToPageNow = (target: MoveTarget): boolean => {
    if (penBusy()) return false
    if (textEditorRef.current) commitTextEditor()
    const keys = currentSelectionKeys()
    for (const key of labelsInside(strokesRef.current, keys)) keys.add(key) // labels inside a moved box go with it
    const from = pageIndexRef.current
    const count = pagesRef.current.length
    const newPage = target === 'new'
    if (keys.size === 0) { showToast('Select something to move first'); return false }
    if (newPage && !canAddPage(count)) { setFileNotice(`A diagram can have up to ${MAX_PAGES} pages.`); return false }
    const to = newPage ? from + 1 : target
    if (!newPage && (to === from || to < 0 || to >= count)) return false
    const sourceBefore = strokesRef.current
    const targetBefore = newPage ? [] : pagesRef.current[to].items
    const result = moveSelectionToPage(sourceBefore, targetBefore, keys, { stroke: nextStrokeIdRef.current, rectangle: nextRectangleIdRef.current, connector: nextConnectorIdRef.current, text: nextTextIdRef.current })
    if (!result) { showToast('Nothing to move: locked items stay on their page'); return false }
    dismissDeletedPage()
    dismissMoveUndo()
    nextStrokeIdRef.current = result.counters.stroke
    nextRectangleIdRef.current = result.counters.rectangle
    nextConnectorIdRef.current = result.counters.connector
    nextTextIdRef.current = result.counters.text
    const selection = [...keys]
    const sourceHistory = historyRef.current.capture()
    const targetHistory = (newPage ? null : pagesRef.current[to].history) ?? new CanvasSnapshotHistory()
    const targetHistoryState = targetHistory.capture()
    // One undo step on each page: the old items go on that page's own history, then both pages get the new items.
    historyRef.current.record(sourceBefore)
    targetHistory.record(targetBefore)
    strokesRef.current = result.source
    historyCacheRef.current = null
    stashCurrentPage()
    resetInteractionState()
    if (newPage) pagesRef.current = insertPageAfter(pagesRef.current, from, { items: result.target, history: targetHistory })
    else pagesRef.current[to] = { ...pagesRef.current[to], items: result.target, history: targetHistory }
    showPageSlot(to)
    if (!selectionMode && !lassoMode) toggleSelectTool()
    updateSelectedItems(result.movedKeys)
    renderAll()
    scheduleAutosave()
    moveUndoRef.current = { sourceIndex: from, targetIndex: to, newPage, pageCount: pagesRef.current.length, beforeSource: sourceBefore, beforeTarget: targetBefore, afterSource: result.source, afterTarget: result.target, afterSourceLength: result.source.length, afterTargetLength: result.target.length, sourceHistory, targetHistory: targetHistoryState, selection }
    // One message only: the Undo bar carries the toast text (page name, locked items left behind).
    setMoveUndoBar({ message: movedToast(result.moved, to, pagesRef.current[to]?.name, result.lockedSkipped) })
    moveUndoTimerRef.current = window.setTimeout(dismissMoveUndo, DELETED_PAGE_UNDO_MS)
    return true
  }

  /** The Undo of the move bar: both pages back exactly as they were (items and undo histories), only while neither changed since. */
  const undoMoveToPage = () => {
    if (!moveUndoRef.current || penBusy()) return
    if (textEditorRef.current) commitTextEditor()
    const record = moveUndoRef.current // read after the commit: it can push a label into the same array
    if (!record) return
    const live = pagesRef.current.map((slot, index) => (index === pageIndexRef.current ? strokesRef.current : slot.items))
    if (!moveRecordUndoable(record, live)) {
      dismissMoveUndo()
      showTapToast('A page changed since the move: use Ctrl+Z on each page instead')
      return
    }
    stashCurrentPage()
    resetInteractionState()
    const restore = (index: number, items: CanvasItem[], state: MoveRecord['sourceHistory']) => {
      const history = new CanvasSnapshotHistory()
      history.restore(state)
      pagesRef.current[index] = { ...pagesRef.current[index], items, history }
    }
    restore(record.sourceIndex, record.beforeSource, record.sourceHistory)
    if (record.newPage) pagesRef.current = removePageAt(pagesRef.current, record.targetIndex).pages
    else restore(record.targetIndex, record.beforeTarget, record.targetHistory)
    dismissMoveUndo()
    showPageSlot(record.sourceIndex)
    updateSelectedItems(record.selection.filter((key) => strokesRef.current.some((item) => canvasItemKey(item) === key)))
    renderAll()
    scheduleAutosave()
  }

  /** Saves soon, and once the change is in place checks whether the page needs to grow (callers often schedule the save just before adding the item). */
  const scheduleAutosave = () => {
    scheduleAutosaveBase()
    queueMicrotask(growSheetForNewestItem)
  }
  const [eraser, setEraser] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [hasInk, setHasInk] = useState(false)
  const [shapeMode, setShapeMode] = useState(false)
  /** Desktop direct shape tools: drag a rectangle, diamond or ellipse, or a straight line or arrow. Null when none is active. */
  const [shapeTool, setShapeTool] = useState<ShapeKind | 'arrow' | 'line' | null>(null)
  const shapeToolRef = useRef<ShapeKind | 'arrow' | 'line' | null>(null)
  shapeToolRef.current = shapeTool
  const recolorSessionRef = useRef(false)
  const widthSessionRef = useRef(false)
  /** Desktop shape tools: the line style new shapes, lines and arrows get ('solid' = none stored). */
  const [lineDashDefault, setLineDashDefaultState] = useState<'solid' | LineDash>(() => loadLineDashDefault())
  const lineDashDefaultRef = useRef(lineDashDefault)
  lineDashDefaultRef.current = lineDashDefault
  // "Use as default for new shapes": fill, line style, width and corners new boxes start with (per device; the outline colour keeps following the pen).
  const [newShapeStyle, setNewShapeStyleState] = useState<NewShapeStyle | null>(() => loadNewShapeStyle())
  const newShapeStyleRef = useRef(newShapeStyle)
  newShapeStyleRef.current = newShapeStyle
  const styleNewShape = <T extends CanvasItem>(item: T): T => applyNewShapeStyle(item, newShapeStyleRef.current)
  const [, bumpSelectionColor] = useState(0)
  // A new Desktop session starts on Select (a first click-drag scribbling with Pen surprised first-time users); the tool is not persisted, so Tablet keeps Pen.
  const [selectionMode, setSelectionMode] = useState(() => initialSelectionMode(loadInputMode()))
  const [textMode, setTextMode] = useState(false)
  const [classMode, setClassMode] = useState(false)
  /** With classMode on: true = the hand-written (ink) class box tool, false = the typed class box tool. */
  const [inkClassTool, setInkClassTool] = useState(false)
  // Which HLD shape the Insert tray picked (only meaningful while the ink class tool is on); null = the class box.
  const [hldShapeTool, setHldShapeTool] = useState<HldShape | null>(null)
  const [classBoxEditor, setClassBoxEditor] = useState<{ rectangleId: number | null; x: number; y: number; content: ClassBoxContent } | null>(null)
  const [textSize, setTextSize] = useState(DEFAULT_TEXT_FONT_SIZE)
  // The font for new labels (Excalifont to start with) and the single label that is selected, if any (its font is shown and can be changed).
  const [textFontId, setTextFontId] = useState<TextFontId>(DEFAULT_TEXT_FONT)
  const [selectedTextId, setSelectedTextId] = useState<number | null>(null)
  const [textEditor, setTextEditor] = useState<TextEditorState | null>(null)
  const [codeEditor, setCodeEditor] = useState<{ id: number } | null>(null)
  const codeEditorRef = useRef<{ id: number } | null>(null)
  const codeEditorValueRef = useRef('')
  const [lassoMode, setLassoMode] = useState(false)
  const [connectorMode, setConnectorMode] = useState(false)
  const [umlConnectorType, setUmlConnectorType] = useState<ConnectorRelationshipType | null>(null)
  const [umlToolboxPosition, setUmlToolboxPosition] = useState<{ left: number; top: number } | null>(null)
  const [umlToolboxMinimized, setUmlToolboxMinimized] = useState(true)
  const [selectedItemCount, setSelectedItemCount] = useState(0)
  const [selectedConnectorId, setSelectedConnectorId] = useState<number | null>(null)
  const [selectedConnectorType, setSelectedConnectorType] = useState<ConnectorRelationshipType | null>(null)
  const [selectedConnectorReversed, setSelectedConnectorReversed] = useState(false)
  const [selectedConnectorRouting, setSelectedConnectorRouting] = useState<ConnectorRouting>('straight')
  const [selectedConnectorTwoWay, setSelectedConnectorTwoWay] = useState(false)
  const [selectedConnectorLabel, setSelectedConnectorLabel] = useState(false)
  // The eraser mode and size used last are remembered (saved), so holding the S Pen button erases the way the person last chose.
  const [savedEraser] = useState(() => loadEraserPrefs())
  const [eraserSize, setEraserSize] = useState(savedEraser.size)
  const [objectEraser, setObjectEraser] = useState(savedEraser.whole)
  useEffect(() => { saveEraserPrefs({ whole: objectEraser, size: eraserSize }) }, [objectEraser, eraserSize])
  const penButtonEraseRef = useRef(false)
  const penButtonReadoutRef = useRef<HTMLDivElement>(null)
  const [optionsFor, setOptionsFor] = useState<'pen' | 'eraser' | 'text' | null>(null)
  const lastToolTapRef = useRef<{ tool: string; time: number } | null>(null)
  const eraserMenuOpen = optionsFor === 'eraser'
  const setEraserMenuOpen = (open: boolean) => setOptionsFor(open ? 'eraser' : null)
  const [eraserPopoverPosition, setEraserPopoverPosition] = useState<{ left: number; top: number; width: number } | null>(null)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)
  const [zoomPercent, setZoomPercent] = useState(Math.round(INITIAL_ZOOM * 100))
  const [performanceDiagnosticsOpen, setPerformanceDiagnosticsOpen] = useState(false)
  const [performanceCaptureActive, setPerformanceCaptureActive] = useState(false)
  const [performanceRows, setPerformanceRows] = useState<StrokeDiagnosticRow[]>([])
  const [browserStallSummary, setBrowserStallSummary] = useState<BrowserStallSummary | null>(null)
  const [benchmarkRunning, setBenchmarkRunning] = useState(false)
  const [benchmarkResult, setBenchmarkResult] = useState<Record<string, unknown> | null>(null)
  const [navigatorMinimized, setNavigatorMinimized] = useState(true)
  const penModeActive = !laserMode && !eraser && !shapeMode && shapeTool === null && !selectionMode && !lassoMode && !connectorMode && !textMode && !classMode && umlConnectorType === null

  const getCurrentMinimapBounds = useCallback((): ViewBounds => {
    return { ...sheetBoundsRef.current }
  }, [])

  const updateSelectedItems = (keys: string[]) => {
    selectedKeysRef.current = new Set(keys)
    setSelectedItemCount(keys.length)
    const connectorId = keys.length === 1 && keys[0].startsWith('connector:') ? Number(keys[0].slice('connector:'.length)) : null
    const connector = connectorId === null ? null : strokesRef.current.find((item): item is ConnectorObject => item.kind === 'connector' && item.id === connectorId)
    setSelectedConnectorId(connector?.id ?? null)
    setSelectedTextId(keys.length === 1 && keys[0].startsWith('text:') ? Number(keys[0].slice('text:'.length)) : null)
    setSelectedConnectorType(connector?.relationshipType ?? null)
    setSelectedConnectorReversed(connector?.reversed ?? false)
    setSelectedConnectorRouting(connector?.routing ?? 'straight')
    setSelectedConnectorTwoWay(connector?.twoWay === true)
    setSelectedConnectorLabel(!!connector?.label)
  }

  const reconcileSelectedItems = () => {
    const available = new Set(strokesRef.current.map(canvasItemKey))
    updateSelectedItems([...selectedKeysRef.current].filter((key) => available.has(key)))
    // A single selected box lives in its own ref: it must go too when undo or delete removed the box.
    if (selectedRectangleIdRef.current !== null && !available.has(`rectangle:${selectedRectangleIdRef.current}`)) setSelectedRectangle(null)
  }

  const saveHistory = () => {
    if (deletedPageRef.current) dismissDeletedPage() // drawing again settles the delete
    if (moveUndoRef.current) dismissMoveUndo() // and the move
    historyRef.current.record(strokesRef.current)
    setCanUndo(historyRef.current.canUndo)
    setCanRedo(historyRef.current.canRedo)
    scheduleAutosave()
  }

  const changeSelectedConnectorType = (relationshipType: ConnectorRelationshipType) => {
    if (selectedConnectorId === null || selectedConnectorType === relationshipType) return
    saveHistory()
    strokesRef.current = updateConnectorRelationship(strokesRef.current, selectedConnectorId, relationshipType)
    setSelectedConnectorType(relationshipType)
    if (relationshipType !== 'directed-association') setSelectedConnectorTwoWay(false)
    if (relationshipType === 'association') setSelectedConnectorReversed(false)
    renderAll()
  }

  useEffect(() => {
    if (connectorMode || eraser || shapeMode || selectionMode || lassoMode || textMode || classMode) setUmlConnectorType(null)
  }, [connectorMode, eraser, shapeMode, selectionMode, lassoMode, textMode, classMode])
  useEffect(() => {
    if (connectorMode || eraser || shapeMode || selectionMode || lassoMode || textMode || classMode) setShapeTool(null)
  }, [connectorMode, eraser, shapeMode, selectionMode, lassoMode, textMode, classMode])

  useEffect(() => {
    setUmlConnectorType(null)
  }, [color])

  const changeSelectedConnectorRouting = (routing: ConnectorRouting) => {
    if (selectedConnectorId === null || selectedConnectorRouting === routing) return
    saveHistory()
    strokesRef.current = updateConnectorRouting(strokesRef.current, selectedConnectorId, routing)
    setSelectedConnectorRouting(routing)
    scheduleAutosave()
    renderAll()
  }

  /**
   * Keep boxes inside lanes (#297): when a move or a new box ends on a Lanes canvas, the boxes among `keys` (the group by its
   * union bounds) slide into the lane body holding their centre if they fit. Runs once at the end of the gesture, before the
   * connector side switch, and rides in the same history step (the gesture already saved its snapshot). Desktop Alt, the
   * "Keep boxes inside lanes" switch and other canvases skip it. Labels and connectors follow like in a normal move.
   */
  const fitIntoLanes = (event: { pointerType: string; altKey?: boolean } | null, keys: ReadonlySet<string>): boolean => {
    if (effectiveCanvasType(pageTemplateRef.current, pageCanvasRef.current) !== 'lanes' || !laneFit(pageLanesRef.current)) return false
    if (event && snappingSuspended(event, inputModeRef.current)) return false
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    const boxKeys = new Set<string>()
    for (const item of strokesRef.current) {
      if (item.kind !== 'rectangle' || !keys.has(canvasItemKey(item))) continue
      const box = rotatedItemBounds(item)
      minX = Math.min(minX, box.x)
      minY = Math.min(minY, box.y)
      maxX = Math.max(maxX, box.x + box.width)
      maxY = Math.max(maxY, box.y + box.height)
      boxKeys.add(canvasItemKey(item))
    }
    if (boxKeys.size === 0) return false
    const { dx, dy } = laneFitDelta({ x: minX, y: minY, width: maxX - minX, height: maxY - minY }, pageLanesRef.current, sheetHeightRef.current, sheetWidthRef.current, sheetFrameRef.current.baseHeight, sheetFrameRef.current.width)
    if (dx === 0 && dy === 0) return false
    strokesRef.current = translateWithinWorkspace(strokesRef.current, new Set(keys), dx, dy)
    scheduleAutosave()
    renderAll()
    return true
  }

  // Desktop Alt held (tracked here because a paste or a key press has no pointer event): skips the lane fit like Alt skips snapping on a drag.
  const altHeldRef = useRef(false)
  useEffect(() => {
    const track = (event: KeyboardEvent) => { altHeldRef.current = event.altKey }
    const clear = () => { altHeldRef.current = false }
    window.addEventListener('keydown', track)
    window.addEventListener('keyup', track)
    window.addEventListener('blur', clear)
    return () => { window.removeEventListener('keydown', track); window.removeEventListener('keyup', track); window.removeEventListener('blur', clear) }
  }, [])
  const laneFitSkipEvent = () => (altHeldRef.current ? { pointerType: 'mouse', altKey: true } : null)

  /** After a drag: connectors attached to the boxes that moved may switch to facing sides when that makes them clearly shorter (same undo step as the drag). */
  const switchConnectorSides = (keys: ReadonlySet<string>) => {
    const movedIds = new Set<number>()
    for (const key of keys) if (key.startsWith('rectangle:')) movedIds.add(Number(key.slice('rectangle:'.length)))
    const next = reattachConnectorSides(strokesRef.current, movedIds)
    if (next === strokesRef.current) return
    strokesRef.current = next
    scheduleAutosave()
    renderAll()
  }

  /** Tidy button: arranges the selected class boxes (two or more selected) or all of them. One undo step; nothing happens when they are already tidy. */
  const tidyDiagram = () => {
    const scope = tidyScope(strokesRef.current, selectedKeysRef.current)
    const next = tidyItems(strokesRef.current, scope.ids, workspaceBoundsRef.current)
    if (next === strokesRef.current) return
    saveHistory()
    strokesRef.current = next
    renderAll()
  }

  /** Arrow ends: sets or clears the arrowhead at both ends of every selected unlocked arrow connector. One undo step; nothing happens when none would change. */
  const setSelectedArrowEnds = (twoWay: boolean) => {
    const next = setSelectedArrowsTwoWay(strokesRef.current, selectedKeysRef.current, twoWay)
    if (next === strokesRef.current) return
    saveHistory()
    strokesRef.current = next
    setSelectedConnectorTwoWay(twoWay)
    renderAll()
  }

  /** Corners: rounds or squares every selected unlocked plain rectangle. One undo step; nothing happens when none would change. */
  const setSelectedCorners = (rounded: boolean) => {
    const next = setRoundedCorners(strokesRef.current, currentSelectionKeys(), rounded)
    if (next === strokesRef.current) return
    saveHistory()
    strokesRef.current = next
    historyCacheRef.current = null
    renderAll()
    bumpSelectionColor((n) => n + 1)
    scheduleAutosave()
  }

  const setSelectedLogoColor = (brand: boolean) => {
    const next = setLogoColor(strokesRef.current, currentSelectionKeys(), brand)
    if (next === strokesRef.current) return
    saveHistory()
    strokesRef.current = next
    historyCacheRef.current = null
    renderAll()
    bumpSelectionColor((n) => n + 1)
    scheduleAutosave()
  }

  // Name: Show / Hide for the one selected logo box: adds or removes its brand name label, one undo step each.
  const setSelectedLogoName = (show: boolean) => {
    const target = selectedLogoBox(strokesRef.current, currentSelectionKeys(), findTechLogo)
    if (!target) return
    const next = setLogoNameShown(strokesRef.current, target.box, target.logo, show, nextTextIdRef.current)
    if (next === strokesRef.current) return
    saveHistory()
    if (show) nextTextIdRef.current += 1
    strokesRef.current = next
    historyCacheRef.current = null
    reconcileSelectedItems() // Hiding deletes the label, which may have been selected with the box (group)
    renderAll()
    bumpSelectionColor((n) => n + 1)
    scheduleAutosave()
  }

  const reverseSelectedConnector = () => {
    if (selectedConnectorId === null || selectedConnectorType === null || selectedConnectorType === 'association') return
    saveHistory()
    strokesRef.current = reverseConnectorDirection(strokesRef.current, selectedConnectorId)
    setSelectedConnectorReversed((reversed) => !reversed)
    renderAll()
  }

  const clearLassoSelection = () => {
    updateSelectedItems([])
    setSelectedRectangle(null)
    renderAll()
  }

  const selectPenMode = () => {
    setLaserMode(false)
    setTextMode(false); setClassMode(false)
    setEraser(false)
    setEraserMenuOpen(false)
    setShapeMode(false); setShapeTool(null)
    setSelectionMode(false)
    setLassoMode(false)
    setConnectorMode(false)
    setUmlConnectorType(null)
    clearLassoSelection()
  }

  // The laser trail: points are screen coordinates; one rAF loop runs only while points remain visible.
  const drawLaser = () => {
    laserFrameRef.current = null
    const now = performance.now()
    laserTrailRef.current = pruneLaser(laserTrailRef.current, now)
    const canvas = laserCanvasRef.current
    if (canvas) {
      const dpr = window.devicePixelRatio || 1
      const width = Math.round(window.innerWidth * dpr)
      const height = Math.round(window.innerHeight * dpr)
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
        const segments = laserSegments(laserTrailRef.current, now)
        // Glow: one continuous path (no overlapping caps, so no darker dots at the joints).
        if (segments.length > 0) {
          ctx.lineCap = 'round'; ctx.lineJoin = 'round'
          ctx.beginPath(); ctx.moveTo(segments[0].x1, segments[0].y1)
          for (const segment of segments) ctx.lineTo(segment.x2, segment.y2)
          ctx.strokeStyle = `rgba(255, 40, 40, ${segments[segments.length - 1].alpha * 0.25})`; ctx.lineWidth = 14; ctx.stroke()
        }
        // Core: per segment so the tail fades; butt caps so segments do not overlap.
        ctx.lineCap = 'butt'
        for (const segment of segments) {
          ctx.beginPath(); ctx.moveTo(segment.x1, segment.y1); ctx.lineTo(segment.x2, segment.y2)
          ctx.strokeStyle = `rgba(255, 30, 30, ${segment.alpha})`; ctx.lineWidth = 5; ctx.stroke()
          ctx.strokeStyle = `rgba(255, 190, 190, ${segment.alpha})`; ctx.lineWidth = 1.8; ctx.stroke()
        }
      }
    }
    if (laserVisible(laserTrailRef.current, now)) laserFrameRef.current = requestAnimationFrame(drawLaser)
    else laserTrailRef.current = []
  }
  const pushLaserPoints = (points: ReadonlyArray<{ clientX: number; clientY: number }>) => {
    const now = performance.now()
    for (const point of points) laserTrailRef.current = addLaserPoint(laserTrailRef.current, point.clientX, point.clientY, now)
    if (laserFrameRef.current === null) laserFrameRef.current = requestAnimationFrame(drawLaser)
  }
  const exitFocus = () => {
    if (focusRef.current === null) return
    focusRef.current = null
    focusKeptRef.current = null
    focusCheckedItemsRef.current = null
    focusDrawnRef.current.clear()
    setFocusActive(false)
    historyCacheRef.current = null
    renderAll()
    renderNavigator(true)
  }
  // Another page or another diagram: the focus belongs to the page it was started on.
  useEffect(() => { exitFocus() }, [pageIndex, currentDocId]) // eslint-disable-line react-hooks/exhaustive-deps
  const startFocus = (): boolean => {
    const kept = focusSet(strokesRef.current, currentSelectionKeys())
    if (kept.size === 0) { showToast('Select something to focus on'); return false }
    focusKeptRef.current = kept
    focusRef.current = fadedKeysOf(strokesRef.current, kept)
    focusCheckedItemsRef.current = strokesRef.current
    setFocusActive(true)
    historyCacheRef.current = null
    renderAll()
    renderNavigator(true)
    return true
  }
  /** Slides: zoom the page on screen to fit its content (the whole sheet when it is empty). The UI is hidden, so the full canvas is used. Respects a locked zoom. */
  const fitSlideView = () => {
    if (navigationSettingsRef.current.zoomLocked) return
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || rect.height <= 0) return
    // A Slide page (16:9 or 4:3) is shown whole, like a slide; any other page is fitted to its content.
    const bounds = pageSpecRef.current.size === 'slide' || pageSpecRef.current.size === 'slide43' ? { ...sheetBoundsRef.current } : selectionBoundsWithEndLabels(routeConnectors(strokesRef.current), new Set(strokesRef.current.map(canvasItemKey)))
    if (!bounds) { fitCanvasView(); return }
    applyViewport(fitViewportToBounds(bounds, rect.width, rect.height, SLIDE_PADDING, MIN_ZOOM, SLIDE_MAX_ZOOM))
  }
  /** Slides: show page `target` through the normal page switch (stash, history per page, autosave path), then fit it. */
  const showSlide = (target: number) => {
    if (target !== pageIndexRef.current) goToPage(target)
    if (target === pageIndexRef.current) fitSlideView()
  }
  /** Palette "Present pages": hide the toolbars (if shown) and fit the page on screen. */
  const presentPages = () => {
    if (!presentModeRef.current) togglePresentMode()
    fitSlideView()
  }
  const togglePresentMode = () => {
    setOptionsFor(null); setEraserMenuOpen(false)
    setPresentMode((value) => !value)
  }
  const laserPreviousToolRef = useRef<ToolFlags>(PEN_TOOL_FLAGS)
  const leaveLaser = () => {
    // Back to the tool that was active before the laser (Pen when it was Pen).
    const previous = toolToRestoreAfterLaser(laserPreviousToolRef.current)
    laserPreviousToolRef.current = PEN_TOOL_FLAGS
    setLaserMode(false)
    setEraser(previous.eraser); setShapeMode(previous.shapeMode); setShapeTool(previous.shapeTool as ShapeKind | 'arrow' | 'line' | null)
    setSelectionMode(previous.selectionMode); setLassoMode(previous.lassoMode); setConnectorMode(previous.connectorMode)
    setTextMode(previous.textMode); setClassMode(previous.classMode); setUmlConnectorType(previous.umlConnectorType as ConnectorRelationshipType | null)
  }
  const toggleLaserTool = () => {
    setOptionsFor(null)
    if (laserModeRef.current) { leaveLaser(); return }
    laserPreviousToolRef.current = { eraser, shapeMode, shapeTool, selectionMode, lassoMode, connectorMode, textMode, classMode, umlConnectorType }
    selectPenMode() // clears every other tool ...
    setLaserMode(true) // ... then the laser is set; the last state update wins
  }
  // Leaving the laser (another tool, Esc, the menu) clears the trail and stops the animation loop.
  useEffect(() => {
    if (laserMode) return
    laserPointerRef.current = null
    laserTrailRef.current = []
    if (laserFrameRef.current !== null) { cancelAnimationFrame(laserFrameRef.current); laserFrameRef.current = null }
  }, [laserMode])
  // Picking any other tool (dock, keys, palette, tray) leaves the laser.
  const anotherToolActive = eraser || selectionMode || textMode || classMode || lassoMode || connectorMode || umlConnectorType !== null || shapeMode || shapeTool !== null
  useEffect(() => { if (anotherToolActive) setLaserMode(false) }, [anotherToolActive])

  const undo = () => {
    const previous = historyRef.current.undo(strokesRef.current)
    if (!previous) return
    strokesRef.current = previous
    setCanUndo(historyRef.current.canUndo)
    setCanRedo(historyRef.current.canRedo)
    scheduleAutosave()
    setHasInk(strokesRef.current.length > 0)
    reconcileSelectedItems()
    renderAll()
  }

  const redo = () => {
    const next = historyRef.current.redo(strokesRef.current)
    if (!next) return
    strokesRef.current = next
    setCanUndo(historyRef.current.canUndo)
    setCanRedo(historyRef.current.canRedo)
    scheduleAutosave()
    setHasInk(strokesRef.current.length > 0)
    reconcileSelectedItems()
    renderAll()
  }

  const clearShapeHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
  }

  const scheduleShapePreview = (point?: Point) => {
    if (eraser || penButtonEraseRef.current) return
    if ((mouseGestureRef.current && !shapeMode) || shapeToolRef.current !== null) return
    const anchor = holdAnchorRef.current
    if (holdTimerRef.current !== null && point && anchor && Math.hypot(point.x - anchor.x, point.y - anchor.y) < SHAPE_HOLD_JITTER_PX / viewportRef.current.scale) return
    clearShapeHoldTimer()
    if (point) holdAnchorRef.current = point
    holdTimerRef.current = window.setTimeout(() => {
      const stroke = activeStrokeRef.current
      if (!stroke) return
      let recognized: CanvasItem
      if (shapeMode) {
        const recognizedShape = recognizeShape(stroke)
        recognized = recognizedShape.kind === 'rectangle' || (recognizedShape.kind === 'stroke' && recognizedShape.shape)
          ? recognizedShape
          : recognizeLine(stroke)
      } else {
        const closedShape = recognizeClosedShapeOnHold(stroke, SHAPE_RECOGNITION_HOLD_MS, nextRectangleIdRef.current)
        if (closedShape) {
          nextRectangleIdRef.current += 1
          recognized = closedShape
        } else recognized = recognizeLine(stroke)
      }
      if (recognized.kind === 'rectangle' || (recognized.kind === 'stroke' && recognized.shape)) {
        shapePreviewRef.current = styleNewShape(recognized) // the finish path uses the preview as is, so it carries the default shape style
        renderAll()
      }
      holdTimerRef.current = null
    }, SHAPE_RECOGNITION_HOLD_MS)
  }

  const hitTestObject = (point: Point) => {
    const routedItems = routeConnectors(strokesRef.current)
    for (let index = strokesRef.current.length - 1; index >= 0; index -= 1) {
      const item = routedItems[index]
      if (isItemLocked(item)) continue // the whole-object eraser never removes a locked item
      if (item.kind === 'text' || item.kind === 'code') {
        if (itemHitTest(item, point, 8 / viewportRef.current.scale)) return index
        continue
      }
      if (item.kind === 'opaque') continue
      if (item.kind === 'rectangle') {
        const pad = Math.max(8 / viewportRef.current.scale, item.strokeWidth * 2)
        if (point.x >= item.x - pad && point.x <= item.x + item.width + pad && point.y >= item.y - pad && point.y <= item.y + item.height + pad) return index
        continue
      }
      if (item.kind === 'connector') {
        if (itemHitTest(item, point, Math.max(18 / viewportRef.current.scale, item.strokeWidth * 3))) return index
        continue
      }
      const stroke = item
      // Eraser marks are operations on earlier ink, not independently selectable objects.
      if (stroke.erase || !stroke.points.length) continue
      // Freehand paths and arrows are removed as one action when any segment is touched.
      const hitRadius = Math.max(18 / viewportRef.current.scale, stroke.width * 3)
      if (stroke.points.length === 1 && Math.hypot(point.x - stroke.points[0].x, point.y - stroke.points[0].y) <= hitRadius) return index
      for (let segment = 1; segment < stroke.points.length; segment += 1) {
        const start = stroke.points[segment - 1]
        const end = stroke.points[segment]
        const dx = end.x - start.x
        const dy = end.y - start.y
        const lengthSquared = dx * dx + dy * dy || 1
        const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared))
        const distance = Math.hypot(point.x - (start.x + t * dx), point.y - (start.y + t * dy))
        if (distance <= hitRadius) return index
      }
    }
    return -1
  }

  const deleteWholeObjectAtPoint = (point: Point): boolean => {
    const objectIndex = hitTestObject(point)
    if (objectIndex === -1) return false
    const gesture = activeObjectEraserRef.current
    if (!gesture?.changed) saveHistory()
    const [removedItem] = strokesRef.current.splice(objectIndex, 1)
    if (removedItem?.kind === 'rectangle') {
      strokesRef.current = detachConnectorsFromRectangles(strokesRef.current, new Set([removedItem.id]))
    }
    if (gesture) gesture.changed = true
    setHasInk(strokesRef.current.length > 0)
    reconcileSelectedItems()
    return true
  }

  const hitTestRectangle = (point: Point) => {
    for (let index = strokesRef.current.length - 1; index >= 0; index -= 1) {
      const item = strokesRef.current[index]
      if (item.kind !== 'rectangle' || item.locked) continue
      if (rectanglePicked(strokesRef.current, item, point, viewportRef.current.scale)) return item
    }
    return null
  }

  const hitTestConnector = (point: Point) => {
    const routedItems = routeConnectors(strokesRef.current)
    for (let index = strokesRef.current.length - 1; index >= 0; index -= 1) {
      const item = routedItems[index]
      if (item.kind === 'connector' && !item.locked && (itemHitTest(item, point, Math.max(12 / viewportRef.current.scale, item.strokeWidth * 2)) || pointOnConnectorLabel(item, point, createTextMeasure(connectorLabelFontSize(item), DEFAULT_TEXT_FONT)))) return strokesRef.current[index] as ConnectorObject
    }
    return null
  }

  const hitTestCode = (point: Point): CodeObject | null => {
    const pad = 8 / viewportRef.current.scale
    for (let index = strokesRef.current.length - 1; index >= 0; index -= 1) {
      const item = strokesRef.current[index]
      if (item.kind === 'code' && !item.locked && itemHitTest(item, point, pad)) return item
    }
    return null
  }

  const hitTestText = (point: Point): TextObject | null => {
    const pad = 8 / viewportRef.current.scale
    for (let index = strokesRef.current.length - 1; index >= 0; index -= 1) {
      const item = strokesRef.current[index]
      if (item.kind === 'text' && !item.locked && itemHitTest(item, point, pad)) return item
    }
    return null
  }

  const openTextEditor = (rawEditor: TextEditorState) => {
    if (textEditorRef.current) commitTextEditor()
    // Desktop auto-fit: find the shape the label sits in (none on the tablet or on plain canvas).
    const editor = rawEditor.connectorId !== undefined ? rawEditor : prepareEditorFit(rawEditor, strokesRef.current, inputModeRef.current === 'desktop')
    textEditorRef.current = editor
    textEditorValueRef.current = editor.initialText
    setTextEditor(editor)
    updateSelectedItems([])
    setSelectedRectangle(null)
    renderAll()
  }

  const commitTextEditor = () => {
    const editor = textEditorRef.current
    if (!editor) return
    textEditorRef.current = null
    setTextEditor(null)
    const value = normalizeText(textEditorValueRef.current)
    if (editor.connectorId !== undefined) {
      const next = setConnectorLabel(strokesRef.current, editor.connectorId, value)
      if (next !== strokesRef.current) {
        saveHistory()
        strokesRef.current = next
        setSelectedConnectorLabel(strokesRef.current.some((item) => item.kind === 'connector' && item.id === editor.connectorId && !!item.label))
        setHasInk(true)
      }
      renderAll()
      return
    }
    if (editor.itemId === null) {
      if (!isBlankText(value)) {
        if (!editor.mergeHistory) saveHistory()
        const created = createTextObject(nextTextIdRef.current++, editor.x, editor.y, value, editor.color, editor.fontSize, createTextMeasure(editor.fontSize, editor.fontFamily), editor.fontFamily)
        const label = editor.fitArea || editor.fitOff ? buildEditedLabel(created, value, editor, createTextMeasure) : created
        strokesRef.current.push(editor.centerOn ? { ...centreLabelOn(label, editor.centerOn), align: 'center' as const } : label)
        setHasInk(true)
      }
    } else {
      const index = strokesRef.current.findIndex((item) => item.kind === 'text' && item.id === editor.itemId)
      const existing = index === -1 ? null : strokesRef.current[index]
      if (existing && existing.kind === 'text') {
        if (isBlankText(value)) {
          saveHistory()
          strokesRef.current = strokesRef.current.filter((_, itemIndex) => itemIndex !== index)
          setHasInk(strokesRef.current.length > 0)
          reconcileSelectedItems()
        } else {
          const autoFit = editor.fitArea !== undefined || editor.fitOff === true
          const updated = autoFit ? buildEditedLabel(existing, value, editor, createTextMeasure) : value !== existing.text ? updateTextObject(existing, value, existing.fontSize, createTextMeasure(existing.fontSize, existing.fontFamily)) : existing
          if (updated.text !== existing.text || updated.fontSize !== existing.fontSize || updated.fit !== existing.fit) {
            saveHistory()
            const anchored = keepAlignAnchor(existing, updated)
            strokesRef.current = strokesRef.current.map((item, itemIndex) => (itemIndex === index ? anchored : item))
          }
        }
      }
    }
    renderAll()
  }

  const cancelTextEditor = () => {
    if (!textEditorRef.current) return
    textEditorRef.current = null
    setTextEditor(null)
    renderAll()
  }

  // A new empty label at the point (the Text tool's tap and the Desktop double-click on empty canvas): nothing is made until text is typed.
  // With event (the Text tool's tap) on Lined / Notebook / Cornell the first baseline snaps to the nearest ruled line (#299); Alt on a desktop mouse skips it.
  const openNewTextEditorAt = (point: Point, event?: { pointerType: string; altKey?: boolean }) => openTextEditor({ itemId: null, x: point.x, y: event && !snappingSuspended(event, inputModeRef.current) ? ruledBaselineY(point.y - textSize * 0.65, textSize, pageSpacingUnits(pageSpacingRef.current), effectiveCanvasType(pageTemplateRef.current, pageCanvasRef.current), sheetFrameRef.current) : point.y - textSize * 0.65, fontSize: textSize, fontFamily: textFontId, color, initialText: '' })

  const editTextItem = (item: TextObject, selectAll = false) => openTextEditor({ ...(selectAll ? { selectAll: true } : {}), itemId: item.id, x: item.x, y: item.y, fontSize: item.fontSize, fontFamily: item.fontFamily, color: item.color, initialText: item.text, ...(item.align ? { align: item.align } : {}), ...(item.align === 'center' ? { centerOn: { x: item.x + item.width / 2, y: item.y + item.height / 2 } } : {}), ...(item.align === 'right' ? { anchorRight: item.x + item.width } : {}) })

  // Edits the label of a connector in the text overlay, centred on the middle of its drawn path; committing writes connector.label (one undo step).
  const editConnectorLabel = (connectorId: number): boolean => {
    const connector = routeConnectors(strokesRef.current).find((item): item is ConnectorObject => item.kind === 'connector' && item.id === connectorId)
    if (!connector || connector.locked) return false
    const centre = connectorLabelCentre(connector)
    openTextEditor({ itemId: null, connectorId, x: centre.x, y: centre.y, fontSize: connectorLabelFontSize(connector), fontFamily: DEFAULT_TEXT_FONT, color: connector.strokeColor, initialText: connector.label ?? '', centerOn: { x: centre.x, y: centre.y } })
    return true
  }

  const openClassBoxEditor = (editor: { rectangleId: number | null; x: number; y: number; content: ClassBoxContent }) => {
    if (textEditorRef.current) commitTextEditor()
    setClassBoxEditor(editor)
  }

  const commitClassBox = (content: ClassBoxContent) => {
    const editor = classBoxEditor
    setClassBoxEditor(null)
    if (!editor) return
    const clean = normalizeClassBoxContent(content)
    const measure = createFontMeasure()
    if (editor.rectangleId === null) {
      if (isEmptyClassBox(clean)) return
      saveHistory()
      const classBoxId = nextRectangleIdRef.current++
      strokesRef.current.push(createClassBox(classBoxId, editor.x, editor.y, clean, color, CLASS_BOX_DEFAULT_STROKE_WIDTH, measure))
      fitIntoLanes(null, new Set([`rectangle:${classBoxId}`]))
      setHasInk(true)
      renderAll()
      return
    }
    const existing = strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === editor.rectangleId)
    if (!existing) return
    if (!existing.classBox && isEmptyClassBox(clean)) return
    if (sameClassBoxContent(existing.classBox, clean)) return
    saveHistory()
    const withContent = strokesRef.current.map((item) => (item.kind === 'rectangle' && item.id === existing.id ? (({ rounded: _rounded, ...rest }) => ({ ...rest, classBox: clean }))(item) : item))
    const bounds = fitClassBoxBounds(existing, clean, measure)
    const grown = bounds.width !== existing.width || bounds.height !== existing.height
    strokesRef.current = grown ? resizeRectangleItems(withContent, existing.id, bounds) : withContent
    renderAll()
  }

  const recognizeShape = (stroke: Stroke): CanvasItem => {
    const points = stroke.points
    // A round closed stroke becomes an oval or circle, a box-like one a rectangle (both are rectangle objects).
    const closedShape = recognizeClosedShapeStroke(stroke, nextRectangleIdRef.current)
    if (closedShape) {
      nextRectangleIdRef.current += 1
      return closedShape
    }
    if (points.length < 6 || stroke.erase) return stroke
    const first = points[0]

    // Recognize a one-stroke arrow: tail → tip → first wing → tip → second wing.
    let tipIndex = 1
    let maxDistance = 0
    for (let i = 1; i < points.length; i += 1) {
      const distance = Math.hypot(points[i].x - first.x, points[i].y - first.y)
      if (distance > maxDistance) { maxDistance = distance; tipIndex = i }
    }
    if (maxDistance < 55 || tipIndex > points.length - 4) return stroke
    const tip = points[tipIndex]
    const shaftAngle = Math.atan2(tip.y - first.y, tip.x - first.x)
    const wings = points.slice(tipIndex + 1).filter((point) => {
      const distance = Math.hypot(point.x - tip.x, point.y - tip.y)
      return distance > 8 && distance < maxDistance * 0.38
    })
    if (wings.length < 2) return stroke
    const firstWing = wings[0]
    const lastWing = wings[wings.length - 1]
    const angleA = Math.atan2(firstWing.y - tip.y, firstWing.x - tip.x)
    const angleB = Math.atan2(lastWing.y - tip.y, lastWing.x - tip.x)
    const difference = Math.abs(Math.atan2(Math.sin(angleA - angleB), Math.cos(angleA - angleB)))
    const angleFromShaftA = Math.abs(Math.atan2(Math.sin(angleA - shaftAngle), Math.cos(angleA - shaftAngle)))
    const angleFromShaftB = Math.abs(Math.atan2(Math.sin(angleB - shaftAngle), Math.cos(angleB - shaftAngle)))
    if (difference < 0.35 || difference > 2.7 || Math.min(angleFromShaftA, Math.PI - angleFromShaftA) < 0.3 || Math.min(angleFromShaftB, Math.PI - angleFromShaftB) < 0.3) return stroke
    return { ...stroke, shape: 'arrow', points: [first, tip] }
  }

  const recognizeLine = (stroke: Stroke): Stroke => {
    const points = stroke.points
    if (points.length < 2 || stroke.erase) return stroke
    const start = points[0]
    const end = points[points.length - 1]
    const dx = end.x - start.x
    const dy = end.y - start.y
    const length = Math.hypot(dx, dy)
    if (length < 45) return stroke

    let pathLength = 0
    let maximumDeviation = 0
    for (let i = 1; i < points.length; i += 1) {
      pathLength += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
      const deviation = Math.abs(dy * points[i].x - dx * points[i].y + end.x * start.y - end.y * start.x) / length
      maximumDeviation = Math.max(maximumDeviation, deviation)
    }
    if (pathLength / length > 1.2 || maximumDeviation > Math.max(9, length * 0.055)) return stroke
    return { ...stroke, shape: 'line', points: [start, end] }
  }

  const drawStroke = useCallback((ctx: CanvasRenderingContext2D, stroke: Stroke) => drawStrokeToCanvas(ctx, stroke, strokeDisplayMode), [strokeDisplayMode])

  // Board (round 11): the palette the default ink / white fill resolve to at draw time (light = identity, nothing changes).
  const palette = boardPalette(board)
  const theme = palette.theme
  const chalkGrain = chalkTextureApplies(board) ? chalkGrainCssUrl() : null
  setConnectorLabelBackground(sheetColorForBoard(board, PAGE_BACKGROUND_COLORS[pageBackground]))
  setBoardFill(palette.fill)
  setBoardInk(theme === 'light' ? null : palette.ink)
  const drawItem = useCallback((ctx: CanvasRenderingContext2D, item: CanvasItem) => {
    const faded = focusRef.current
    // Focus on: a faded box that several connectors redraw is drawn once (a second faded pass would darken it). Off: nothing extra.
    if (faded !== null) {
      // An erase stroke starts a new pass: the connectors, locked items and boxes redrawn after it must really draw (they repair what it cut).
      if (item.kind === 'stroke' && item.erase) focusDrawnRef.current.clear()
      else if (faded.has(canvasItemKey(item))) { if (focusDrawnRef.current.has(item)) return; focusDrawnRef.current.add(item) }
    }
    drawItemToCanvas(ctx, resolveItemForBoard(item, palette, strokesRef.current), strokeDisplayMode, sketchy, faded)
  }, [strokeDisplayMode, sketchy, palette])

  const drawMinimapItems = useCallback((ctx: CanvasRenderingContext2D, geometry: MinimapGeometry) => {
    drawMinimapItemsToCanvas(ctx, canvasItemsForRendering(routeConnectors(strokesRef.current)), geometry, focusRef.current, palette)
  }, [palette])






  /** redrawInk=false repaints only the background, the saved ink picture and the viewport box (cheap); true also redraws every item into the picture. */
  const renderNavigator = useCallback((redrawInk = true) => {
    const minimap = minimapRef.current
    const mainCanvas = canvasRef.current
    const ctx = minimap?.getContext('2d')
    if (!minimap || !mainCanvas || !ctx) return
    const rect = minimap.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const dpr = Math.max(1, window.devicePixelRatio || 1)
    const pixelWidth = Math.round(rect.width * dpr)
    const pixelHeight = Math.round(rect.height * dpr)
    if (minimap.width !== pixelWidth || minimap.height !== pixelHeight) {
      minimap.width = pixelWidth
      minimap.height = pixelHeight
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    ctx.clearRect(0, 0, rect.width, rect.height)
    ctx.fillStyle = '#f1f3f7'
    ctx.fillRect(0, 0, rect.width, rect.height)
    const activeDrag = minimapDragPointerRef.current
    const bounds = activeDrag?.bounds ?? getCurrentMinimapBounds()
    const geometry = activeDrag?.geometry ?? getMinimapGeometry(rect.width, rect.height, bounds)
    const workspaceX = workspaceBoundsRef.current.x * geometry.scale + geometry.offsetX
    const workspaceY = workspaceBoundsRef.current.y * geometry.scale + geometry.offsetY
    const workspaceWidth = workspaceBoundsRef.current.width * geometry.scale
    const workspaceHeight = workspaceBoundsRef.current.height * geometry.scale
    const pageX = sheetBoundsRef.current.x * geometry.scale + geometry.offsetX
    const pageY = sheetBoundsRef.current.y * geometry.scale + geometry.offsetY
    const pageWidth = sheetWidthRef.current * geometry.scale
    const pageHeight = sheetHeightRef.current * geometry.scale
    ctx.fillStyle = theme === 'light' ? '#e9ebf0' : palette.desk
    ctx.fillRect(workspaceX, workspaceY, workspaceWidth, workspaceHeight)
    ctx.strokeStyle = '#c5cad4'
    ctx.lineWidth = 1
    ctx.strokeRect(workspaceX + 0.5, workspaceY + 0.5, workspaceWidth - 1, workspaceHeight - 1)
    ctx.fillStyle = sheetColorForBoard(board, PAGE_BACKGROUND_COLORS[pageBackground])
    ctx.fillRect(pageX, pageY, pageWidth, pageHeight)
    drawPageTemplateOverview(ctx, canvasType, { x: pageX, y: pageY, width: pageWidth, height: pageHeight }, effectiveMarks(theme === 'light' ? undefined : palette, pageMarks, sheetColorForBoard(board, PAGE_BACKGROUND_COLORS[pageBackground]), palette.ink), pageLanes, sheetFrameRef.current, sheetWidthRef.current)
    ctx.strokeStyle = '#cfd4df'
    ctx.lineWidth = 1
    ctx.strokeRect(pageX + 0.5, pageY + 0.5, pageWidth - 1, pageHeight - 1)

    const inkKey = `${pixelWidth}x${pixelHeight}|${geometry.scale}|${geometry.offsetX}|${geometry.offsetY}`
    const inkLayer = getReusableCanvasLayer(minimapInkLayerRef, pixelWidth, pixelHeight)
    if (redrawInk || minimapInkKeyRef.current !== inkKey) {
      const inkContext = inkLayer.getContext('2d')
      if (!inkContext) return
      inkContext.setTransform(1, 0, 0, 1, 0, 0)
      inkContext.clearRect(0, 0, pixelWidth, pixelHeight)
      inkContext.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawMinimapItems(inkContext, geometry)
      minimapInkKeyRef.current = inkKey
    }

    ctx.save()
    ctx.beginPath()
    ctx.rect(workspaceX, workspaceY, workspaceWidth, workspaceHeight)
    ctx.clip()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(inkLayer, 0, 0)
    ctx.restore()
    const mainRect = mainCanvas.getBoundingClientRect()
    const viewport = viewportRef.current
    const viewX = -viewport.offsetX / viewport.scale
    const viewY = -viewport.offsetY / viewport.scale
    const viewWidth = mainRect.width / viewport.scale
    const viewHeight = mainRect.height / viewport.scale
    ctx.save()
    ctx.fillStyle = 'rgba(65, 91, 204, .12)'
    ctx.strokeStyle = '#415bca'
    ctx.lineWidth = 1.5
    ctx.fillRect(viewX * geometry.scale + geometry.offsetX, viewY * geometry.scale + geometry.offsetY, viewWidth * geometry.scale, viewHeight * geometry.scale)
    ctx.strokeRect(viewX * geometry.scale + geometry.offsetX, viewY * geometry.scale + geometry.offsetY, viewWidth * geometry.scale, viewHeight * geometry.scale)
    ctx.restore()
  }, [board, drawMinimapItems, getCurrentMinimapBounds, canvasType, pageBackground, pageLanes, pageMarks, palette, theme])

  // The single selected box (select tool) is kept in a ref for the gesture code; the state copy only lets the toolbar show Delete for it.
  const [hasSelectedRectangle, setHasSelectedRectangle] = useState(false)
  const setSelectedRectangle = (id: number | null) => {
    selectedRectangleIdRef.current = id
    setHasSelectedRectangle(id !== null)
  }

  // Delete the selected items (lasso or group selection, a selected connector, or the single selected box) as one undo step.
  const deleteSelection = (): boolean => {
    const keys = new Set(selectedKeysRef.current)
    if (selectedRectangleIdRef.current !== null) keys.add(`rectangle:${selectedRectangleIdRef.current}`)
    if (keys.size === 0) return false
    const remaining = deleteCanvasItemsByKey(strokesRef.current, keys)
    if (remaining === strokesRef.current) return false
    saveHistory()
    strokesRef.current = remaining
    setHasInk(strokesRef.current.length > 0)
    updateSelectedItems([])
    setSelectedRectangle(null)
    renderAll()
    return true
  }

  // Desktop lock (Ctrl+Shift+L, right-click menu): locked items are drawn but never selected, edited or erased. One undo step each.
  const lockSelection = (): boolean => {
    const keys = currentSelectionKeys()
    if (keys.size === 0) return false
    const next = setItemsLocked(strokesRef.current, keys, true)
    if (next === strokesRef.current) return false
    saveHistory()
    strokesRef.current = next
    historyCacheRef.current = null
    updateSelectedItems([])
    setSelectedRectangle(null)
    renderAll()
    showToast('Locked')
    return true
  }
  // Group / Ungroup (Ctrl+G / Ctrl+Shift+G, menu, panel): one undo step each; the selection stays and now covers the whole group.
  const groupSelection = (): boolean => {
    const keys = currentSelectionKeys()
    const next = groupItems(strokesRef.current, keys)
    if (next === strokesRef.current) return false
    saveHistory()
    strokesRef.current = next
    historyCacheRef.current = null
    applySelectionState(normalizeSelection(expandToGroups(next, keys)))
    showToast('Grouped')
    return true
  }
  // Change shape (right-click menu, panel): the selected boxes become another shape of their family; one undo step.
  const changeShapeSelection = (target: string): boolean => {
    const next = changeSelectedShapes(strokesRef.current, currentSelectionKeys(), target as ShapeChoice)
    if (next === strokesRef.current) return false
    saveHistory()
    strokesRef.current = next
    historyCacheRef.current = null
    renderAll()
    scheduleAutosave()
    bumpSelectionColor((n) => n + 1)
    showToast(`Changed to ${shapeChoiceLabel(target as ShapeChoice)}`)
    return true
  }
  // Number steps / Clear step numbers (right-click menu, palette, tablet panel): connector labels; one undo step each.
  const numberFlowSteps = (): boolean => {
    const keys = currentSelectionKeys()
    const count = stepTargets(strokesRef.current, keys).length
    const next = numberSteps(strokesRef.current, keys)
    if (count === 0) { showToast('Select connectors to number'); return false }
    if (!next) { showToast(`Numbered ${count} step${count === 1 ? '' : 's'}`); return true }
    saveHistory()
    strokesRef.current = next
    historyCacheRef.current = null
    renderAll()
    scheduleAutosave()
    showToast(`Numbered ${count} step${count === 1 ? '' : 's'}`)
    return true
  }
  const clearFlowSteps = (): boolean => {
    const next = clearSteps(strokesRef.current, currentSelectionKeys())
    if (!next) { showToast('No step numbers to clear'); return false }
    saveHistory()
    strokesRef.current = next
    historyCacheRef.current = null
    renderAll()
    scheduleAutosave()
    showToast('Cleared step numbers')
    return true
  }
  const ungroupSelection = (): boolean => {
    const next = ungroupItems(strokesRef.current, currentSelectionKeys())
    if (next === strokesRef.current) return false
    saveHistory()
    strokesRef.current = next
    historyCacheRef.current = null
    renderAll()
    showToast('Ungrouped')
    return true
  }
  // A selection state widened to every member of the groups it touches (a no-op when nothing on the page is grouped).
  const expandSelectionState = (state: SelectionState): SelectionState => {
    if (!strokesRef.current.some((item) => item.kind !== 'opaque' && item.group !== undefined)) return state
    const keys = new Set(state.keys)
    if (state.rectangleId !== null) keys.add(`rectangle:${state.rectangleId}`)
    return normalizeSelection(expandToGroups(strokesRef.current, keys))
  }
  const unlockItems = (keys: ReadonlySet<string> | null): boolean => {
    const next = setItemsLocked(strokesRef.current, keys, false)
    if (next === strokesRef.current) return false
    saveHistory()
    strokesRef.current = next
    historyCacheRef.current = null
    renderAll()
    showToast('Unlocked')
    return true
  }

  // Select every item on the page, switching to the select tool first when no selecting tool is active so the selection can be moved.
  // Select similar (right-click): the unlocked items of the same kind / shape as the one selected, through the normal selection path. No history entry.
  const soleSelectedKey = (): string | null => {
    const keys = currentSelectionKeys()
    return keys.size === 1 ? [...keys][0] : null
  }
  const selectSimilarItems = (): boolean => {
    const key = soleSelectedKey()
    const keys = key ? similarItemKeys(strokesRef.current, key) : []
    if (keys.length === 0) return false
    if (!selectionMode && !lassoMode) toggleSelectTool()
    setSelectedRectangle(null)
    updateSelectedItems(keys)
    renderAll()
    showToast(`Selected ${keys.length} similar item${keys.length === 1 ? '' : 's'}`)
    return true
  }
  // Swap positions (right-click chip, palette): two selected boxes trade centres; labels inside and attached connectors follow; one undo step.
  const swapPositionsSelection = (): boolean => {
    const result = swapPositionsItems(strokesRef.current, currentSelectionKeys(), workspaceBoundsRef.current)
    if (!result) { showToast(canSwapPositions(strokesRef.current, currentSelectionKeys()) ? 'Already in each other\'s place' : 'Select exactly two boxes (not locked or grouped)'); return false }
    saveHistory()
    strokesRef.current = result
    historyCacheRef.current = null
    renderAll()
    scheduleAutosave()
    bumpSelectionColor((n) => n + 1)
    showToast('Swapped the two boxes')
    return true
  }
  // Insert box into connector (right-click row, panel button, palette): a plain rectangle on the middle of the one selected connector; the connector now ends on it and a new one runs on to the old end. One undo step; desktop opens the box for typing, the tablet leaves it selected.
  const soleConnectorId = (): number | null => {
    const key = soleSelectedKey()
    const match = key ? /^connector:(\d+)$/.exec(key) : null
    return match ? Number(match[1]) : null
  }
  const canInsertBoxNow = (): boolean => { const id = soleConnectorId(); return id !== null && canInsertBoxIntoConnector(strokesRef.current, id) }
  const insertBoxIntoSelectedConnector = (): boolean => {
    const id = soleConnectorId()
    if (id === null) return false
    if (textEditorRef.current) commitTextEditor()
    const result = insertBoxIntoConnector(strokesRef.current, id, { rectangle: nextRectangleIdRef.current, connector: nextConnectorIdRef.current }, { style: newShapeStyleRef.current, workspace: workspaceBoundsRef.current })
    if (!result) { showToast('Select one unlocked connector'); return false }
    nextRectangleIdRef.current += 1
    nextConnectorIdRef.current += 1
    saveHistory()
    const box = sketchyRef.current ? withSketchSeed(result.box) : result.box
    strokesRef.current = box === result.box ? result.items : result.items.map((item) => (item === result.box ? box : item))
    historyCacheRef.current = null
    setHasInk(true)
    scheduleAutosave()
    setSelectedRectangle(box.id)
    updateSelectedItems([])
    if (inputModeRef.current === 'desktop') {
      const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      openTextEditor({ itemId: null, x: middle.x, y: middle.y - textSize * 0.65, fontSize: textSize, fontFamily: textFontId, color, initialText: '', centerOn: middle, mergeHistory: true })
      setSelectedRectangle(box.id)
    }
    renderAll()
    return true
  }
  // Round 10, drop onto a connector (Desktop mouse): while one free box is dragged, the connector under its centre is remembered (and highlighted);
  // releasing there inserts the box (insertExistingBoxIntoConnector). The drag already recorded the history step, so move + insert is one undo step.
  const updateConnectorDropTarget = (event: React.PointerEvent<HTMLCanvasElement>, drag: { itemKey: string; duplicate?: boolean }, items: CanvasItem[]) => {
    let target: number | null = null
    const match = /^rectangle:(\d+)$/.exec(drag.itemKey)
    if (match && !drag.duplicate && inputModeRef.current === 'desktop' && event.pointerType === 'mouse') {
      const box = items.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === Number(match[1]))
      if (box) {
        if (!dropPathsRef.current) dropPathsRef.current = connectorDropPaths(items, box.id)
        target = connectorUnderBox(items, box.id, { x: box.x + box.width / 2, y: box.y + box.height / 2, pressure: 1 }, viewportRef.current.scale, undefined, dropPathsRef.current)
      }
    }
    dropConnectorRef.current = target
  }
  const dropBoxOnConnector = (boxKey: string, connectorId: number): boolean => {
    const match = /^rectangle:(\d+)$/.exec(boxKey)
    const box = match ? strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === Number(match[1])) : undefined
    if (!box) return false
    const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2, pressure: 1 }
    const path = dropPathsRef.current?.get(connectorId)
    const result = insertExistingBoxIntoConnector(strokesRef.current, connectorId, box.id, centre, { connector: nextConnectorIdRef.current }, { workspace: workspaceBoundsRef.current, ...(path ? { path } : {}) })
    if (!result) return false
    nextConnectorIdRef.current += 1
    // The labels that travelled with the box during the drag follow it to the line (same update, same undo step).
    const labelKeys = new Set(labelsInside(strokesRef.current, new Set([boxKey])))
    const shiftX = result.box.x - box.x
    const shiftY = result.box.y - box.y
    strokesRef.current = labelKeys.size > 0 && (shiftX !== 0 || shiftY !== 0) ? translateWithinWorkspace(result.items, labelKeys, shiftX, shiftY) : result.items
    historyCacheRef.current = null
    scheduleAutosave()
    showActionToast('Inserted into the arrow', { label: 'Undo', run: () => undo() })
    renderAll()
    return true
  }
  // Flip selection (Shift+H / Shift+V, right-click chips, palette, context panel): mirrors the selection about its bounding-box centre; one undo step.
  const flipKeysWithLabels = (): Set<string> => {
    const keys = new Set(currentSelectionKeys())
    for (const key of labelsInside(strokesRef.current, keys)) keys.add(key) // labels inside a flipped box go with it
    return keys
  }
  const flipSelection = (axis: FlipAxis): boolean => {
    const flipKeys = flipKeysWithLabels()
    const result = flipSelectionItems(strokesRef.current, flipKeys, axis)
    if (!result) { showToast(canFlipSelection(strokesRef.current, flipKeys) ? 'Nothing to flip' : 'Select two or more items (or a stroke or connector) to flip'); return false }
    saveHistory()
    strokesRef.current = result
    historyCacheRef.current = null
    renderAll()
    scheduleAutosave()
    bumpSelectionColor((n) => n + 1)
    showToast(axis === 'horizontal' ? 'Flipped horizontally' : 'Flipped vertically')
    return true
  }
  // Keyboard walk (Tab / Shift+Tab, Alt+Arrow; Select tool only): selects `key` through the normal selection path (a group member selects its group)
  // and pans the view when the item is off screen. Selection and view only: no history entry.
  const walkSelect = (key: string | null): boolean => {
    if (!selectionMode || key === null) return false
    applySelectionState(expandSelectionState(normalizeSelection([key])))
    const bounds = walkItemBounds(strokesRef.current, key)
    const rect = canvasRef.current?.getBoundingClientRect()
    if (bounds && rect) {
      const next = revealViewport(viewportRef.current, bounds, rect)
      if (next !== viewportRef.current) applyViewport(next)
    }
    return true
  }
  const walkedKeyRef = useRef<string | null>(null)
  const walkSelectTracked = (key: string | null): boolean => { const ok = walkSelect(key); if (ok) walkedKeyRef.current = key; return ok }
  /** Tab / Shift+Tab. Past the last (first) stop the selection is cleared and false is returned so the browser moves focus. */
  const walkTo = (step: 1 | -1): boolean => {
    if (!selectionMode) return false
    const result = walkStep(strokesRef.current, walkCurrentKey(strokesRef.current, currentSelectionKeys(), walkedKeyRef.current), step)
    if (result === null) return false
    if ('leave' in result) { walkedKeyRef.current = null; applySelectionState({ keys: [], rectangleId: null }); return false }
    return walkSelectTracked(result.key)
  }
  const walkLinked = (direction: 'right' | 'left' | 'up' | 'down'): boolean => {
    const from = soleSelectedKey()
    return from !== null && walkSelectTracked(linkedNeighbour(strokesRef.current, from, direction))
  }
  // Select connected / Select all linked (right-click chip, palette, panel): the box, its connectors and the boxes at their other ends (all the way through, for linked). No history entry.
  const selectConnectedItems = (transitive: boolean): boolean => {
    const keys = (transitive ? linkedKeys : connectedKeys)(strokesRef.current, currentSelectionKeys())
    if (keys.length === 0 || !canSelectConnected(strokesRef.current, currentSelectionKeys())) { showToast('No connected items'); return false }
    if (!selectionMode && !lassoMode) toggleSelectTool()
    setSelectedRectangle(null)
    updateSelectedItems(keys)
    renderAll()
    showToast(`Selected ${keys.length} connected item${keys.length === 1 ? '' : 's'}`)
    return true
  }
  // Same size (right-click chips, palette, panel): the selected boxes take the largest width and / or height around their centres. Connectors and inside labels follow; one undo step.
  const sameSizeSelection = (mode: SameSizeMode): boolean => {
    const result = sameSizeItems(strokesRef.current, currentSelectionKeys(), mode, workspaceBoundsRef.current, createTextMeasure)
    if (!result) { showToast(canSameSize(strokesRef.current, currentSelectionKeys()) ? 'Already the same size' : 'Select two or more boxes'); return false }
    saveHistory()
    strokesRef.current = result.items
    historyCacheRef.current = null
    renderAll()
    scheduleAutosave()
    bumpSelectionColor((n) => n + 1)
    showToast(`Made ${result.count} boxes the same ${mode === 'both' ? 'size' : mode}`)
    return true
  }
  // Add boundary (right-click chip, palette, panel): a dashed grey rectangle behind everything around the selection plus a "Boundary" label; one undo step. Desktop opens the editor on the label.
  const addBoundaryAroundSelection = (): boolean => {
    const keys = currentSelectionKeys()
    if (keys.size === 0) return false
    if (textEditorRef.current) commitTextEditor()
    const result = addBoundary(strokesRef.current, keys, { rectangle: nextRectangleIdRef.current, text: nextTextIdRef.current }, workspaceBoundsRef.current, { strokeWidth: width, fontFamily: DEFAULT_TEXT_FONT, measure: createTextMeasure(16, DEFAULT_TEXT_FONT) })
    if (!result) return false
    nextRectangleIdRef.current += 1
    nextTextIdRef.current += 1
    saveHistory()
    const rectangle = sketchyRef.current ? withSketchSeed(result.rectangle) : result.rectangle
    strokesRef.current = rectangle === result.rectangle ? result.items : result.items.map((item) => (item === result.rectangle ? rectangle : item))
    historyCacheRef.current = null
    setHasInk(true)
    scheduleAutosave()
    if (!selectionMode && !lassoMode) toggleSelectTool()
    setSelectedRectangle(null)
    updateSelectedItems([canvasItemKey(result.label)])
    if (inputModeRef.current === 'desktop') editTextItem(result.label, true)
    renderAll()
    return true
  }
  const selectAllItems = (): boolean => {
    const keys = allCanvasItemKeys(strokesRef.current)
    if (keys.length === 0) return false
    if (!selectionMode && !lassoMode) toggleSelectTool()
    setSelectedRectangle(null)
    updateSelectedItems(keys)
    renderAll()
    return true
  }

  // Step 7. The tool the mouse is using, as the click-to-select rule names it.
  const clickToolName = (): ClickTool => laserMode ? 'laser' : eraser ? 'eraser'
    : selectionMode ? 'select' : lassoMode ? 'lasso' : textMode ? 'text' : classMode ? 'classBox'
    : (connectorMode || umlConnectorType !== null) ? 'connector' : shapeTool !== null ? 'shapeDraw' : shapeMode ? 'shape' : 'pen'

  // Selects the hit box, connector or text exactly as the select tool does, and returns the item. A plain box needs the select
  // tool for its handles to work, so from the pen, shapes, text, connector and class tools that tool is switched on; ink boxes
  // keep the pen (their handles already work there) and the lasso keeps its own key-based selection.
  const selectHitTarget = (target: HitTarget): CanvasItem | null => {
    const item = strokesRef.current.find((candidate) => canvasItemKey(candidate) === target.key)
    if (!item) return null
    hoverKeyRef.current = null
    // A member of a group selects the whole group (and the select tool, whose handles move it).
    const groupState = expandSelectionState({ keys: [target.key], rectangleId: null })
    if (groupState.keys.length > 1) {
      if (!selectionMode && !lassoMode) toggleSelectTool()
      applySelectionState(groupState)
      return item
    }
    if (item.kind === 'rectangle' && !lassoMode) {
      if (!item.inkBox && !selectionMode) toggleSelectTool()
      setSelectedRectangle(item.id)
      updateSelectedItems([])
    } else {
      // A text label has resize handles, which work in the select and lasso tools.
      if (item.kind === 'text' && !selectionMode && !lassoMode) toggleSelectTool()
      if (item.kind === 'code' && !selectionMode && !lassoMode) toggleSelectTool()
      setSelectedRectangle(null)
      updateSelectedItems([target.key])
    }
    renderAll()
    return item
  }

  // Applies a multi-select result: one box is the single-box selection (so its handles work); anything else is the key set.
  const applySelectionState = (state: SelectionState) => {
    hoverKeyRef.current = null
    if (lassoMode && state.rectangleId !== null) {
      setSelectedRectangle(null)
      updateSelectedItems([`rectangle:${state.rectangleId}`])
    } else {
      setSelectedRectangle(state.rectangleId)
      updateSelectedItems(state.keys)
    }
    renderAll()
  }
  // The selection as keys, with a single selected box included.
  const selectionKeysWithBox = (): Set<string> => {
    const keys = new Set(selectedKeysRef.current)
    if (selectedRectangleIdRef.current !== null) keys.add(`rectangle:${selectedRectangleIdRef.current}`)
    return keys
  }
  // Starts dragging the whole group selection (the lasso's move, reused).
  const startGroupDrag = (event: React.PointerEvent<HTMLCanvasElement>, point: Point) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    lassoDragRef.current = { pointerId: event.pointerId, start: point, keys: new Set(selectedKeysRef.current), originalItems: strokesRef.current.slice(), moved: false, ...(duplicatePress(event) ? { duplicate: true } : {}) }
  }
  // Ctrl (Cmd) + mouse press with the Select tool in Desktop mode: if it turns into a drag, a copy moves instead of the originals.
  const duplicatePress = (event: React.PointerEvent<HTMLCanvasElement>): boolean => selectionMode && !lassoMode && isDuplicateDragPress(inputModeRef.current, event.pointerType, event.button, event.ctrlKey, event.metaKey)
  // The copy for a duplicating drag, made at the first move past the threshold: originals stay, the copies get the moving keys.
  const beginDuplicate = (holder: { dup?: DragDup }, originalItems: CanvasItem[], dragged: Set<string>, event: React.PointerEvent<HTMLCanvasElement>): DragDup | null => {
    if (holder.dup) return holder.dup
    const carried = withCarriedLabels(event, originalItems, dragged)
    const result = duplicateForDrag(originalItems, dragged, [...carried].filter((key) => !dragged.has(key)), { stroke: nextStrokeIdRef.current, rectangle: nextRectangleIdRef.current, connector: nextConnectorIdRef.current, text: nextTextIdRef.current }, workspaceBoundsRef.current)
    if (!result) return null
    nextStrokeIdRef.current = result.counters.stroke
    nextRectangleIdRef.current = result.counters.rectangle
    nextConnectorIdRef.current = result.counters.connector
    nextTextIdRef.current = result.counters.text
    holder.dup = { ...result, before: normalizeSelection(selectionKeysWithBox()) }
    return holder.dup
  }

  // Desktop mouse drag of plain or HLD shapes: text labels lying fully inside a dragged shape travel with it. Pen and touch drags are unchanged.
  const withCarriedLabels = (event: React.PointerEvent<HTMLCanvasElement>, originalItems: CanvasItem[], keys: Set<string>): Set<string> => {
    if (inputModeRef.current !== 'desktop' || event.pointerType !== 'mouse') return keys
    const carried = labelsInside(originalItems, keys)
    return carried.length === 0 ? keys : new Set([...keys, ...carried])
  }

  // Desktop mouse resize of one plain or HLD shape: the labels inside it at the start follow the resize (decided once, here).
  const resizeLabelKeys = (event: React.PointerEvent<HTMLCanvasElement>, originalItems: CanvasItem[], box: RectangleObject): string[] | undefined => {
    if (inputModeRef.current !== 'desktop' || event.pointerType !== 'mouse' || !isFlowBox(box)) return undefined
    const keys = labelsInside(originalItems, new Set([canvasItemKey(box)]))
    return keys.length > 0 ? keys : undefined
  }

  // The guides and snap state end with the drag, however it ends; the canvas is repainted only when a guide was showing.
  const clearSnapGuides = (repaint = true) => {
    const hadGuides = guidesRef.current.length > 0 || gapMarkersRef.current.length > 0 || gridOverlayRef.current !== null
    guidesRef.current = []
    gapMarkersRef.current = []
    gridOverlayRef.current = null
    snapStateRef.current = null
    if (hadGuides && repaint) renderAll()
  }
  // Shift while moving (Desktop mouse): the drag runs along its main axis; read live, so releasing Shift mid-drag frees it.
  const shiftAxisLock = (event: React.PointerEvent<HTMLCanvasElement>, dx: number, dy: number): { dx: number; dy: number; locked: 'dx' | 'dy' | null } =>
    event.shiftKey && event.pointerType === 'mouse' && inputModeRef.current === 'desktop' ? { ...axisLock(dx, dy), locked: lockedAxis(dx, dy) } : { dx, dy, locked: null }
  // The snap may nudge the locked axis; keep only that axis at zero (only while Shift locked one) so the move stays straight.
  const lockSnapped = (locked: 'dx' | 'dy' | null, snapped: { dx: number; dy: number }): { dx: number; dy: number } => keepLockedAxis(locked, snapped)
  // One drag move: the pointer's delta, nudged so the moving bounds line up with nearby boxes and labels. Off when the setting is off,
  // while Alt is held with a mouse in Desktop mode, and for selections without a box or label (ink and connectors alone never snap).
  const snapDragDelta = (event: React.PointerEvent<HTMLCanvasElement>, originalItems: CanvasItem[], keys: ReadonlySet<string>, dx: number, dy: number, duplicating = false): { dx: number; dy: number } => {
    gapMarkersRef.current = []
    // Grid snap replaces the smart guides while it is on (Desktop mouse): the selection's top-left lands on a grid point and everything moves together.
    const grid = gridActive(event)
    if (grid !== null) {
      guidesRef.current = []
      let gridState = snapStateRef.current
      if (!gridState || gridState.pointerId !== event.pointerId) {
        gridState = { pointerId: event.pointerId, moving: unpaddedSelectionBounds(routeConnectors(originalItems), keys), targets: [] }
        snapStateRef.current = gridState
      }
      gridOverlayRef.current = grid
      return gridState.moving ? snapMoveDelta(gridState.moving, dx, dy, grid, gridLattice()) : { dx, dy }
    }
    if (!snappingRef.current || snappingSuspended(event, inputModeRef.current)) {
      guidesRef.current = []
      gridOverlayRef.current = null
      return { dx, dy }
    }
    let state = snapStateRef.current
    if (!state || state.pointerId !== event.pointerId) {
      state = { pointerId: event.pointerId, moving: null, targets: [] }
      const rect = canvasRef.current?.getBoundingClientRect()
      if (rect && selectionCanSnap(originalItems, keys)) {
        state.moving = getCanvasSelectionBounds(routeConnectors(originalItems), keys)
        state.targets = cullTargets(snapTargetsFor(originalItems, keys), viewRectOf(viewportRef.current, rect.width, rect.height))
      }
      snapStateRef.current = state
    }
    if (!state.moving) return { dx, dy }
    const result = snapForDrag(true, false, { ...state.moving, x: state.moving.x + dx, y: state.moving.y + dy }, state.targets, event.pointerType, viewportRef.current.scale, !duplicating && inputModeRef.current === 'desktop' && event.pointerType === 'mouse')
    guidesRef.current = result?.guides ?? []
    gapMarkersRef.current = result?.gapMarkers ?? []
    return result ? { dx: dx + result.dx, dy: dy + result.dy } : { dx, dy }
  }

  // The canvas cursor for the tool, the hover and the pan state (Desktop mode; Tablet mode keeps the default).
  const applyCanvasCursor = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const key = hoverKeyRef.current
    const selected = key !== null && (selectedKeysRef.current.has(key) || key === `rectangle:${selectedRectangleIdRef.current}`)
    if (quickHoverRef.current !== null && inputModeRef.current === 'desktop' && mousePanRef.current === null && !spaceHeldRef.current) { canvas.style.cursor = 'pointer'; return }
    canvas.style.cursor = canvasCursor({ mode: inputModeRef.current, tool: clickToolName(), hover: key === null ? 'none' : selected ? 'selected' : 'item', panning: mousePanRef.current !== null, spaceHeld: spaceHeldRef.current })
  }
  const applyCursorRef = useRef(applyCanvasCursor)
  applyCursorRef.current = applyCanvasCursor
  const cursorTool = clickToolName()
  useEffect(() => {
    if (inputMode !== 'desktop') setMouseHover(null)
    applyCursorRef.current()
  }, [inputMode, cursorTool])

  // Desktop hover: the item under the mouse gets a light outline and a pointer cursor. The pick runs at most once a frame and
  // the canvas is redrawn only when the hovered item changes.
  const refreshHover = () => {
    hoverFrameRef.current = null
    const point = hoverPointRef.current
    const ready = point !== null && inputModeRef.current === 'desktop' && !eraser && !laserModeRef.current
    const target = ready ? hoverTarget(routeConnectors(strokesRef.current), point, viewportRef.current.scale) : null
    const key = target?.key ?? null
    const quickBox = ready ? quickConnectSource() : null
    const quick = quickBox && point ? hitQuickConnect(quickBox, point, viewportRef.current.scale, quickInsideSheet, false, quickConnectHeadEnds(strokesRef.current, quickBox.id)) : null
    const changed = key !== hoverKeyRef.current || quick !== quickHoverRef.current
    hoverKeyRef.current = key
    quickHoverRef.current = quick
    applyCanvasCursor()
    if (changed) renderAll()
  }
  const setMouseHover = (point: Point | null) => {
    hoverPointRef.current = point
    if (point === null) {
      if (hoverFrameRef.current !== null) { cancelAnimationFrame(hoverFrameRef.current); hoverFrameRef.current = null }
      if (hoverKeyRef.current !== null || quickHoverRef.current !== null) { hoverKeyRef.current = null; quickHoverRef.current = null; renderAll() }
      applyCanvasCursor()
      return
    }
    if (hoverFrameRef.current === null) hoverFrameRef.current = requestAnimationFrame(refreshHover)
  }

  // Tablet and Desktop, S Pen only: holding the pen still on a box's edge for 500 ms selects the box instead of drawing.
  const cancelEdgeHold = () => {
    const hold = edgeHoldRef.current
    if (!hold) return
    window.clearTimeout(hold.timer)
    edgeHoldRef.current = null
  }
  const fireEdgeHold = (pointerId: number) => {
    const hold = edgeHoldRef.current
    if (!hold || hold.pointerId !== pointerId) return
    edgeHoldRef.current = null
    const stroke = activeStrokeRef.current
    if (activePointerRef.current !== pointerId || !stroke || stroke.erase) return
    const last = stroke.points[stroke.points.length - 1]
    if (edgeHoldDecision(hold.start, last, performance.now() - hold.startedAt, viewportRef.current.scale) !== 'select') return
    const box = strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === hold.boxId)
    if (!box) return
    // Drop the dot the press started: nothing is drawn, and the press is spent until the pen lifts.
    clearShapeHoldTimer()
    activeStrokeRef.current = null
    activeStrokeBoxRef.current = null
    activePointerRef.current = null
    predictedPointsRef.current = []
    shapePreviewRef.current = null
    holdAnchorRef.current = null
    lastSignificantMoveAtRef.current = 0
    selectHitTarget({ key: canvasItemKey(box), kind: 'rectangle', id: box.id })
  }
  useEffect(() => () => { cancelEdgeHold(); if (hoverFrameRef.current !== null) cancelAnimationFrame(hoverFrameRef.current) }, [])

  // Font picker: the choice is the font for new labels, and also changes the single selected label (one undo step, re-measured once the font is ready).
  const selectedTextFont: TextFontId | null = selectedTextId === null ? null
    : (() => { const item = strokesRef.current.find((candidate) => candidate.kind === 'text' && candidate.id === selectedTextId); return item?.kind === 'text' ? item.fontFamily ?? LEGACY_TEXT_FONT : null })()
  const currentSelectionKeys = () => {
    const keys = new Set(selectedKeysRef.current)
    if (selectedRectangleIdRef.current !== null) keys.add(`rectangle:${selectedRectangleIdRef.current}`)
    return keys
  }
  /** The one selected label or plain shape that can be rotated (null for none, several, or other kinds). */
  const soleRotatable = (): TextObject | RectangleObject | null => {
    const keys = currentSelectionKeys()
    if (keys.size !== 1) return null
    const key = [...keys][0]
    const item = strokesRef.current.find((candidate) => canvasItemKey(candidate) === key)
    return item && (item.kind === 'text' || item.kind === 'rectangle') && isRotatable(item) ? item : null
  }
  /** The routed copy of the one selected connector when it shows endpoint handles (Select / lasso only; null otherwise). */
  const soleConnectorWithHandles = (): ConnectorObject | null => {
    if (!selectionMode && !lassoMode) return null
    const keys = currentSelectionKeys()
    if (keys.size !== 1 || ![...keys][0].startsWith('connector:')) return null
    return soleSelectedConnector(routeConnectors(strokesRef.current), keys)
  }
  /**
   * The one selected plain or HLD box that shows the quick-connect buttons: Desktop Select mode, not locked, not rotated, big enough on
   * screen, with no gesture or editor active. Null otherwise. Desktop: only the mouse starts a press. Tablet: a pen or one-finger tap
   * does (bigger buttons), and the buttons hide while a finger is down for navigation.
   */
  /** Buttons whose centre is off the page are hidden (and not hit): the page-bounds check would drop the press anyway. */
  const quickInsideSheet = (point: Point) => isPointWithinBounds(point, sheetBoundsRef.current)
  const quickConnectSource = (): RectangleObject | null => {
    if (!selectionMode) return null
    const tablet = inputModeRef.current === 'tablet'
    if (tablet && touchNav.touchCount() > 0) return null
    if (textEditorRef.current || codeEditorRef.current || activeMarqueeRef.current || activePointerRef.current !== null || activeConnectorRef.current || activeDragRef.current || activeResizeRef.current || activeRotateRef.current || activeEndpointRef.current || activeDividerRef.current || activeLassoRef.current || lassoDragRef.current || mousePanRef.current) return null
    const keys = currentSelectionKeys()
    if (keys.size !== 1) return null
    const item = strokesRef.current.find((candidate) => keys.has(canvasItemKey(candidate)))
    if (!item || item.kind !== 'rectangle' || !isFlowBox(item) || isItemLocked(item) || itemAngle(item) !== 0) return null
    return quickConnectFits(item, viewportRef.current.scale, tablet) ? item : null
  }
  /** Starts a quick-connect press when a mouse pointer lands on one of the buttons. A click (not a drag) runs Ctrl+Arrow for that side. */
  /** Desktop Shift + press: true when the press is on a resize handle of the current selection (one box, or a group / text / code selection). */
  const shiftPressOnSelectionHandle = (point: Point): boolean => {
    const tolerance = 14 / viewportRef.current.scale
    const box = selectedRectangleIdRef.current === null ? null : strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === selectedRectangleIdRef.current) ?? null
    if (box && hitTestRectangleResizeHandle(box, point, tolerance)) return true
    const soleKey = selectedKeysRef.current.size === 1 ? [...selectedKeysRef.current][0] : null
    if (selectedKeysRef.current.size > 1 || soleKey?.startsWith('text:') || soleKey?.startsWith('code:')) {
      const bounds = getCanvasSelectionBounds(routeConnectors(strokesRef.current), selectedKeysRef.current)
      if (bounds && hitTestRectangleResizeHandle(bounds, point, tolerance)) return true
    }
    return false
  }

  const startQuickConnectPress = (event: React.PointerEvent<HTMLCanvasElement>, point: Point): boolean => {
    const tablet = inputModeRef.current === 'tablet'
    // Desktop: the mouse (main button, no modifier). Tablet: the pen (not while its button erases) or a lone finger with no pen near.
    const allowed = tablet
      ? (event.pointerType === 'pen' && !isPenButtonHeld(event.nativeEvent)) || (event.pointerType === 'touch' && touchNav.touchCount() === 0 && !touchNav.penNear(performance.now()))
      : event.pointerType === 'mouse' && event.button === 0 && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey
    if (!allowed) return false
    const source = quickConnectSource()
    const direction = source ? hitQuickConnect(source, point, viewportRef.current.scale, quickInsideSheet, tablet, quickConnectHeadEnds(strokesRef.current, source.id)) : null
    if (!direction) return false
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    activeQuickRef.current = { pointerId: event.pointerId, direction, pointerType: event.pointerType, startScreen: getScreenPoint(event), dragged: false }
    // The press must not join a double-click pair (its second click would undo the new shape or open a label editor).
    clickPairRef.current = null
    clickBeforeRef.current = null
    quickHoverRef.current = null
    renderAll()
    return true
  }
  const moveQuickConnectPress = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const press = activeQuickRef.current
    if (!press) return
    event.preventDefault()
    const now = getScreenPoint(event)
    if (Math.hypot(now.x - press.startScreen.x, now.y - press.startScreen.y) >= (press.pointerType === 'mouse' ? CONNECTOR_CLICK_SLOP_PX : TABLET_QUICK_CONNECT_TAP_SLOP_PX)) press.dragged = true
  }
  const finishQuickConnectPress = () => {
    const press = activeQuickRef.current
    activeQuickRef.current = null
    quickClickAtRef.current = performance.now()
    if (press && !press.dragged) quickCreateShape(press.direction)
    renderAll()
  }
  const cancelQuickConnectPress = () => {
    if (activeQuickRef.current === null) return
    activeQuickRef.current = null
    renderAll()
  }
  /** Starts a handle gesture when `point` is on a handle of the selected connector. Returns true when it did. */
  const startConnectorHandleGesture = (event: React.PointerEvent<HTMLCanvasElement>, point: Point, labelOnly = false): boolean => {
    const connector = soleConnectorWithHandles()
    if (!connector) return false
    // The handles win; otherwise a press on the label of the selected connector drags it along the path (a click without movement does nothing, so double-click still edits).
    const which: ConnectorHandleKind | 'label' | null = (labelOnly ? null : hitConnectorHandle(connector, point, viewportRef.current.scale, event.pointerType)) ?? (hitConnectorLabel(connector, point) ? 'label' : null)
    if (!which) return false
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    activeEndpointRef.current = { pointerId: event.pointerId, pointerType: event.pointerType, id: connector.id, which, startScreen: getScreenPoint(event), startPoint: point, startBend: connector.bend ?? 0, startLabelPosition: connectorLabelPosition(connector), routedConnector: which === 'label' ? (routeConnectors(strokesRef.current).find((item): item is ConnectorObject => item.kind === 'connector' && item.id === connector.id) ?? null) : null, originalItems: strokesRef.current.slice(), dragged: false, saved: false, target: null }
    return true
  }
  const moveConnectorHandleGesture = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const gesture = activeEndpointRef.current
    if (!gesture) return
    event.preventDefault()
    const now = getScreenPoint(event)
    if (!gesture.dragged && Math.hypot(now.x - gesture.startScreen.x, now.y - gesture.startScreen.y) < CONNECTOR_CLICK_SLOP_PX) return
    gesture.dragged = true
    if (gesture.which === 'label') {
      // Dragging the label slides it along the routed path (fraction of its length, 0.05..0.95); one undo step per drag.
      event.currentTarget.style.cursor = 'grabbing'
      const connector = gesture.routedConnector // routed once at the start of the gesture (originalItems never change during it)
      if (!connector) return
      const next = setConnectorLabelPosition(gesture.originalItems, gesture.id, labelPositionForDrag(connector, gesture.startPoint, getBoundedPoint(event), gesture.startLabelPosition))
      if (next === strokesRef.current || (!gesture.saved && next === gesture.originalItems)) return
      if (!gesture.saved) { saveHistory(); gesture.saved = true }
      strokesRef.current = next
      renderAll()
      return
    }
    if (gesture.which === 'middle') {
      // Dragging the middle dot of an elbow connector moves its middle segment, of a curved one bends the curve (one undo step); on a straight connector it does nothing.
      const bend = bendForDrag(gesture.originalItems, gesture.id, gesture.startPoint, getBoundedPoint(event), gesture.startBend)
      if (bend === null) return
      const next = setConnectorBend(gesture.originalItems, gesture.id, bend)
      if (next === strokesRef.current || (!gesture.saved && next === gesture.originalItems)) return
      if (!gesture.saved) { saveHistory(); gesture.saved = true }
      strokesRef.current = next
      renderAll()
      return
    }
    const point = getBoundedPoint(event)
    const snapped = snapEndpointTarget(point, gesture.originalItems, CONNECTOR_SNAP_TOLERANCE / viewportRef.current.scale, (p) => isPointWithinBounds(p, workspaceBoundsRef.current))
    // A free end (not attaching to a box): Shift keeps its angle to the other end at 15 degree steps, otherwise Snap to grid puts it on a grid point. Attaching wins over both.
    let freePoint = point
    if (!snapped && gesture.pointerType === 'mouse' && inputModeRef.current === 'desktop') {
      const grid = gridActive(event)
      const connector = gesture.originalItems.find((item): item is ConnectorObject => item.kind === 'connector' && item.id === gesture.id)
      let candidate: { x: number; y: number } = point
      if (event.shiftKey && connector) candidate = snapPointAngle(gesture.which === 'start' ? connector.end : connector.start, point, 15)
      else if (grid !== null) candidate = snapPoint(point, grid, gridLattice())
      if (isPointWithinBounds(candidate as Point, workspaceBoundsRef.current)) freePoint = { ...point, x: candidate.x, y: candidate.y }
    }
    if (!gesture.saved) { saveHistory(); gesture.saved = true }
    strokesRef.current = moveConnectorEndpoint(gesture.originalItems, gesture.id, gesture.which, snapped?.point ?? freePoint, snapped)
    gesture.target = snapped?.attachment.rectangleId ?? null
    renderAll()
  }
  const finishConnectorHandleGesture = () => {
    const gesture = activeEndpointRef.current
    activeEndpointRef.current = null
    if (!gesture) return
    if (gesture.which === 'middle' && !gesture.dragged) {
      saveHistory()
      strokesRef.current = toggleConnectorRouting(gesture.originalItems, gesture.id)
      scheduleAutosave()
    } else if (gesture.saved && gesture.which === 'label' && connectorLabelPosition(strokesRef.current.find((item): item is ConnectorObject => item.kind === 'connector' && item.id === gesture.id) ?? {}) === gesture.startLabelPosition) {
      // The label ended exactly where it started: no change, so no history step.
      strokesRef.current = gesture.originalItems
      historyRef.current.discardLast()
      setCanUndo(historyRef.current.canUndo)
      setCanRedo(historyRef.current.canRedo)
    } else if (gesture.saved) scheduleAutosave()
    if (gesture.which === 'label') applyCanvasCursor()
    renderAll()
  }
  /** Escape or pointercancel mid-gesture: put the original items back and forget the history step the drag recorded. */
  const cancelConnectorHandleGesture = () => {
    const gesture = activeEndpointRef.current
    activeEndpointRef.current = null
    if (!gesture) return
    if (gesture.saved) {
      strokesRef.current = gesture.originalItems
      historyRef.current.discardLast()
      setCanUndo(historyRef.current.canUndo)
      setCanRedo(historyRef.current.canRedo)
      scheduleAutosave()
    }
    if (gesture.which === 'label') applyCanvasCursor()
    renderAll()
  }
  const setSelectedItemAngle = (radians: number) => {
    const item = soleRotatable()
    if (!item) return
    const next = setItemAngle(strokesRef.current, canvasItemKey(item), radians)
    if (next === strokesRef.current) return
    saveHistory()
    strokesRef.current = next
    renderAll()
    bumpSelectionColor((n) => n + 1)
  }
  /** Turns the selected label or shape to the slope of the nearest connector, so text can sit along a sloped line. */
  const alignSelectionToLine = () => {
    const item = soleRotatable()
    if (!item) return
    const center = itemCenter(item)
    const angle = nearestConnectorAngle(routeConnectors(strokesRef.current), { x: center.x, y: center.y, pressure: 0 })
    if (angle !== null) setSelectedItemAngle(angle)
  }

  /** Recolours the whole selection (ink, shape, box, connector or text); one undo step per picker drag or swatch click. */
  const recolorSelection = (hex: string, commit: boolean) => {
    const next = recolorItems(strokesRef.current, currentSelectionKeys(), hex)
    if (next !== strokesRef.current) {
      if (!recolorSessionRef.current) { saveHistory(); recolorSessionRef.current = true }
      strokesRef.current = next
      renderAll()
      bumpSelectionColor((n) => n + 1)
    }
    if (commit) recolorSessionRef.current = false
  }

  /** Fills the selected shapes (null = no fill); one undo step per picker drag or swatch click, like recolouring the outline. */
  const fillSelection = (hex: string | null, commit: boolean) => {
    const next = setFillColor(strokesRef.current, currentSelectionKeys(), hex)
    if (next !== strokesRef.current) {
      if (!recolorSessionRef.current) { saveHistory(); recolorSessionRef.current = true }
      strokesRef.current = next
      renderAll()
      bumpSelectionColor((n) => n + 1)
    }
    if (commit) recolorSessionRef.current = false
  }
  /** Sets the outline width of the selection; one undo step per slider drag or preset click (`commit` or `endWidthChange` closes it). */
  const changeSelectionWidth = (value: number, commit: boolean) => {
    const next = restrokeItems(strokesRef.current, currentSelectionKeys(), value)
    if (next !== strokesRef.current) {
      if (!widthSessionRef.current) { saveHistory(); widthSessionRef.current = true }
      strokesRef.current = next
      renderAll()
      bumpSelectionColor((n) => n + 1)
    }
    if (commit) widthSessionRef.current = false
  }
  const endWidthChange = () => { widthSessionRef.current = false }
  /** Line style of the selection (solid / dashed / dotted), or the default for new shapes when nothing is selected. */
  const changeLineDash = (dash: 'solid' | LineDash) => {
    const keys = currentSelectionKeys()
    if (keys.size === 0) {
      setLineDashDefaultState(dash)
      saveLineDashDefault(dash)
      // The newer choice wins: a stored default shape style takes the new line style too.
      if (newShapeStyleRef.current) storeNewShapeStyle(withNewShapeDash(newShapeStyleRef.current, dash))
      return
    }
    const next = setLineDash(strokesRef.current, keys, dash === 'solid' ? null : dash)
    if (next === strokesRef.current) return
    saveHistory()
    strokesRef.current = next
    renderAll()
    bumpSelectionColor((n) => n + 1)
  }
  const changeArrowheads = (heads: Arrowheads) => {
    const next = setArrowheads(strokesRef.current, currentSelectionKeys(), heads)
    if (next === strokesRef.current) return
    saveHistory()
    strokesRef.current = next
    renderAll()
    bumpSelectionColor((n) => n + 1)
  }
  /** Layer order of the selection (array order is paint order). One undo step; the saved picture of the page is dropped because it assumes items only get added on top. */
  const moveSelectionLayer = (move: LayerMove): boolean => {
    const keys = currentSelectionKeys()
    if (keys.size === 0) return false
    const next = reorderItems(strokesRef.current, keys, move)
    if (next === strokesRef.current) return true
    saveHistory()
    strokesRef.current = next
    historyCacheRef.current = null
    renderAll()
    bumpSelectionColor((n) => n + 1)
    return true
  }
  /** Aligns or distributes the selection; connectors attached to moved boxes follow. One undo step. */
  const arrangeSelection = (moves: ReturnType<typeof alignMoves>) => {
    if (moves.length === 0) return
    saveHistory()
    strokesRef.current = applyMoves(strokesRef.current, moves)
    historyCacheRef.current = null
    renderAll()
    bumpSelectionColor((n) => n + 1)
  }
  const alignSelection = (op: AlignOp) => arrangeSelection(alignMoves(strokesRef.current, currentSelectionKeys(), op))
  /** Center on page: the selection (one rigid set) moves so its bounding-box centre is the centre of this page's sheet; locked items stay. One undo step. */
  const centerSelectionOnPage = (op: CenterOp): boolean => {
    const sheet = sheetBoundsRef.current
    const moves = centerOnPageMoves(strokesRef.current, currentSelectionKeys(), sheet, op, workspaceBoundsRef.current)
    if (moves.length === 0) { showToast(canCenterOnPage(strokesRef.current, currentSelectionKeys()) ? 'Already centred' : 'Select an unlocked item to centre'); return false }
    arrangeSelection(moves)
    scheduleAutosave()
    return true
  }
  const distributeSelection = (op: DistributeOp) => arrangeSelection(distributeMoves(strokesRef.current, currentSelectionKeys(), op))
  /** Turns the hand-drawn style on or off for the whole diagram. Turning it on gives every shape that lacks one a stored seed, in the same undo step. */
  const toggleSketchy = () => {
    const turningOn = !sketchyRef.current
    if (turningOn) {
      const stamped = withSketchSeeds(strokesRef.current)
      if (stamped !== strokesRef.current) {
        saveHistory()
        strokesRef.current = stamped
      }
      pagesRef.current.forEach((slot, index) => { if (index !== pageIndexRef.current) slot.items = withSketchSeeds(slot.items) })
    }
    sketchyRef.current = turningOn
    setSketchy(turningOn)
  }

  /** Board style picker: sets the board theme and the hand-drawn style together. Never rewrites any item colour. */
  const chooseBoardStyle = (style: BoardStyleId, dark: boolean, shade: ChalkShade = 'green') => {
    const next = boardFieldsFor(style, dark, shade)
    if (next.sketchy !== sketchyRef.current) toggleSketchy()
    // Sketch and Chalkboard write new text in the hand-drawn font (Excalifont) unless it already is.
    if (style !== 'clean' && textFontId !== 'excalifont') setTextFontId('excalifont')
    boardRef.current = next.board
    setBoard(next.board)
  }

  /** Canvas type picker: sets the template and the additive canvas field together. Drawings never move. */
  const chooseCanvasType = (type: CanvasType) => {
    const next = canvasFieldsFor(type)
    pageCanvasRef.current = next.canvas
    setPageCanvas(next.canvas)
    pageTemplateRef.current = next.template
    setPageTemplate(next.template)
  }

  /**
   * Page size (round 13): gives the diagram a page size. `size` undefined = the standard growing page; `orient` only matters for paper sizes
   * (omit for the size's default); `custom` is the width / height of 'custom' (600..5000 x 600..6000, rounded to 10). All pages share it.
   * Not an undo step, nothing is moved; the sheet is kept large enough for the content of every page (the result says so). Autosaves.
   * Returns { enlarged } so a picker can show "Content is outside A4 - the page stays larger until you move it".
   */
  const setPageSize = (size: PageSizeWord | undefined, orient?: PageOrient, custom?: { width?: number; height?: number }): { enlarged: boolean; changed: boolean } => {
    const next = pageSpecFor(size, orient, custom)
    if (samePageSpec(next, pageSpecRef.current)) return { enlarged: sheetEnlargedRef.current, changed: false }
    const stored = stablePageSpec(pageSpecRef.current, next)
    pageSpecRef.current = stored
    setPageSpec(stored)
    if (!isFixedPageSize(next.size)) {
      // Back to the standard page: its height again, grown if the content of any page reaches past it.
      defaultSheetHeightRef.current = pagesRef.current.reduce((height, slot, index) => Math.max(height, sheetHeightForItems(index === pageIndexRef.current ? strokesRef.current : slot.items, defaultSheetHeightRef.current)), SHEET_MIN_HEIGHT)
    }
    const enlarged = applyPageSheetSize(true)
    openAtDefaultView()
    const label = pageSizeLabel(knownPageSize(next.size), size === undefined ? undefined : orient, next)
    showToast(enlarged ? `Page: ${label}. Content is outside it, so the page stays larger until you move it` : `Page: ${label}`)
    return { enlarged, changed: true }
  }

  /**
   * Page layout (round 14, #337 / #356): 'scroll' stacks the pages in one column, undefined shows one page at a time. Per diagram, autosaved
   * (the [pageLayout] effect redraws and saves), not an undo step. Leaving the stack first makes the page in view the active one, so the view stays on it.
   */
  const choosePageLayout = (layout: 'scroll' | undefined) => {
    if ((pageLayoutRef.current === 'scroll') === (layout === 'scroll')) return
    if (layout !== 'scroll' && !penBusy()) activateByView()
    pageLayoutRef.current = layout
    setPageLayout(layout)
    showToast(layout === 'scroll' ? 'Page layout: Vertical scroll' : 'Page layout: Separate pages')
  }

  /** Mark strength picker (Faint / Normal / Bold). Only the colour of dots, lines and lane borders changes; not an undo step. */
  const chooseMarkStrength = (strength: MarkStrength) => {
    const next = strength === 'normal' ? undefined : strength
    pageMarksRef.current = next
    setPageMarks(next)
  }

  /**
   * Lane settings: merges a change into the saved `lanes` (unknown keys from a newer InkPad stay). Rows is the default direction,
   * so it is stored as no `dir`; all-empty names are not stored; nothing left means no `lanes` field. Not an undo step.
   */
  const updateLanes = (patch: LaneSettings) => {
    const merged: LaneSettings & Record<string, unknown> = { ...(pageLanesRef.current ?? {}), ...patch }
    if (merged.dir === 'rows') delete merged.dir
    if (merged.fit !== false) delete merged.fit // on is the default and is not written
    if (merged.tint !== true) delete merged.tint // off is the default and is not written
    if (patch.names !== undefined) {
      const names = patch.names.slice(0, 8).map((name) => cleanPageName(name))
      while (names.length > 0 && names[names.length - 1] === '') names.pop()
      if (names.length > 0) merged.names = names
      else delete merged.names
    }
    const next = Object.keys(merged).length > 0 ? merged : undefined
    if (JSON.stringify(next ?? null) === JSON.stringify(pageLanesRef.current ?? null)) return
    pageLanesRef.current = next
    setPageLanes(next)
  }

  const rotatableForPanel = soleRotatable()
  const rotationPanel = rotatableForPanel
    ? { degrees: Math.round((itemAngle(rotatableForPanel) * 180) / Math.PI), onAlign: alignSelectionToLine, onReset: () => setSelectedItemAngle(0) }
    : null

  /** Desktop: the single selected text label, if any. */
  const selectedTextItem = (): TextObject | null => {
    if (inputModeRef.current !== 'desktop' || selectedTextId === null || selectedItemCount !== 1) return null
    const item = strokesRef.current.find((candidate) => candidate.kind === 'text' && candidate.id === selectedTextId)
    return item?.kind === 'text' ? item : null
  }
  const replaceTextItem = (updated: TextObject) => {
    saveHistory()
    strokesRef.current = strokesRef.current.map((candidate) => (candidate.kind === 'text' && candidate.id === updated.id ? updated : candidate))
    renderAll()
  }
  /** Picking a size by hand wins for that label (open editor or selected label): its auto-fit turns off. */
  const pickTextSize = (size: number) => {
    setTextSize(size)
    if (inputModeRef.current !== 'desktop') return
    const editor = textEditorRef.current
    if (editor) {
      const next = { ...editor, fontSize: size, pickedSize: size, fitOff: true }
      textEditorRef.current = next
      setTextEditor(next)
      return
    }
    const item = selectedTextItem()
    if (item && (item.fontSize !== size || item.fit !== 'off')) replaceTextItem(buildEditedLabel(item, item.text, { itemId: item.id, x: item.x, y: item.y, fontSize: size, fontFamily: item.fontFamily, initialText: item.text, fitOff: true }, createTextMeasure))
  }
  /** The one selected connector when it has a label (its size can be changed), else null. */
  const selectedLabelledConnector = (): ConnectorObject | null => {
    const keys = [...selectedKeysRef.current]
    if (keys.length !== 1 || !keys[0].startsWith('connector:')) return null
    const id = Number(keys[0].slice('connector:'.length))
    const item = strokesRef.current.find((candidate) => candidate.kind === 'connector' && candidate.id === id)
    return item?.kind === 'connector' && item.label ? item : null
  }
  /** Sets the label size of the selected labelled connector (panel buttons and the font keys); one undo step. */
  const pickConnectorLabelSize = (size: number) => {
    const connector = selectedLabelledConnector()
    if (!connector || connector.locked) return
    const next = setConnectorLabelFontSize(strokesRef.current, connector.id, size)
    if (next === strokesRef.current) return
    saveHistory()
    strokesRef.current = next
    historyCacheRef.current = null
    renderAll()
    bumpSelectionColor((n) => n + 1)
    scheduleAutosave()
  }
  /** End labels of a connector for the panel inputs, and the commit that sets one (one undo step per change). */
  const endLabelProps = (connectorId: number) => {
    const connector = strokesRef.current.find((item): item is ConnectorObject => item.kind === 'connector' && item.id === connectorId)
    return {
      startLabel: connector?.startLabel ?? '',
      endLabel: connector?.endLabel ?? '',
      connectorId,
      onEndLabel: (id: number, end: 'start' | 'end', text: string) => {
        const next = setConnectorEndLabel(strokesRef.current, id, end, text)
        if (next === strokesRef.current) return
        saveHistory()
        strokesRef.current = next
        historyCacheRef.current = null
        renderAll()
        bumpSelectionColor((n) => n + 1)
        scheduleAutosave()
      },
    }
  }
  /** Text labels the alignment buttons act on: the selected labels plus the labels inside a selected box (both modes). */
  const alignTargetKeys = (): Set<string> => {
    const selected = currentSelectionKeys()
    const keys = new Set([...selected].filter((key) => key.startsWith('text:')))
    for (const key of labelsInside(strokesRef.current, selected)) keys.add(key)
    return keys
  }
  /** Left / Centre / Right for every target label; one undo step. */
  const pickTextAlign = (align: TextAlign | 'left') => {
    const next = setTextAlign(strokesRef.current, alignTargetKeys(), align)
    if (next === strokesRef.current) return
    saveHistory()
    strokesRef.current = next
    historyCacheRef.current = null
    renderAll()
    bumpSelectionColor((n) => n + 1)
    scheduleAutosave()
  }
  /** The alignment panel state: the shared alignment of the target labels (null when mixed), or undefined when none are selected. */
  const textAlignPanel = (() => {
    const keys = alignTargetKeys()
    if (keys.size === 0) return undefined
    const aligns = new Set<TextAlign | 'left'>(strokesRef.current.filter((item): item is TextObject => item.kind === 'text' && keys.has(`text:${item.id}`) && !item.locked).map((item) => item.align ?? 'left'))
    if (aligns.size === 0) return undefined
    return { value: aligns.size === 1 ? [...aligns][0] : null, onPick: pickTextAlign }
  })()
  /** Font size keys with a plain or HLD box selected: the unlocked labels inside it step one size (each from its own size), one undo step. */
  const stepBoxLabelFontSizes = (direction: 1 | -1): boolean => {
    const labelKeys = new Set(labelsInside(strokesRef.current, currentSelectionKeys()))
    if (labelKeys.size === 0) return false
    let changed = false
    const next = strokesRef.current.map((candidate): CanvasItem => {
      if (candidate.kind !== 'text' || !labelKeys.has(canvasItemKey(candidate))) return candidate
      const size = stepTextSize(candidate.fontSize, direction)
      if (size === null) return candidate
      changed = true
      return buildEditedLabel(candidate, candidate.text, { itemId: candidate.id, x: candidate.x, y: candidate.y, fontSize: size, fontFamily: candidate.fontFamily, initialText: candidate.text, fitOff: true }, createTextMeasure)
    })
    if (changed) {
      saveHistory()
      strokesRef.current = next
      historyCacheRef.current = null
      renderAll()
      scheduleAutosave()
    }
    return true
  }
  /** Ctrl+Shift+. / Ctrl+Shift+, : the selected label one panel size step larger or smaller (turns its auto-fit off like a panel pick); one undo step. */
  const stepSelectedFontSize = (direction: 1 | -1): boolean => {
    const labelled = selectedLabelledConnector()
    if (labelled && !selectedTextItem()) {
      if (labelled.locked) return false
      const size = stepTextSize(connectorLabelFontSize(labelled), direction)
      if (size !== null) pickConnectorLabelSize(size)
      return true
    }
    const item = selectedTextItem()
    if (!item && inputModeRef.current === 'desktop') return stepBoxLabelFontSizes(direction)
    if (!item || isItemLocked(item)) return false
    const size = stepTextSize(item.fontSize, direction)
    if (size === null) return true
    pickTextSize(size)
    return true
  }
  /** The size keys while a text editor is open (Desktop; not a connector label editor, whose size is set on the selected connector): the text being edited steps one size, like a panel pick. */
  const stepEditorFontSize = (direction: 1 | -1): boolean => {
    const editor = textEditorRef.current
    if (!editor || inputModeRef.current !== 'desktop' || editor.connectorId !== undefined) return false
    const size = stepTextSize(editor.fontSize, direction)
    if (size !== null) { pickTextSize(size); showToast(`Text size ${size}`) }
    return true
  }
  /** The Desktop text panel toggle: auto-fit on or off for the label being edited or selected. */
  const textFitOn = (() => {
    if (inputMode !== 'desktop') return null
    if (textEditor) return !textEditor.fitOff
    return selectedTextItem() ? strokesRef.current.some((candidate) => candidate.kind === 'text' && candidate.id === selectedTextId && candidate.fit !== 'off') : null
  })()
  const toggleTextFit = () => {
    const editor = textEditorRef.current
    if (editor) {
      const next = editor.fitOff ? { ...editor, fitOff: false, pickedSize: editor.fontSize } : { ...editor, fitOff: true }
      textEditorRef.current = next
      setTextEditor(next)
      return
    }
    const item = selectedTextItem()
    if (!item) return
    if (item.fit !== 'off') { replaceTextItem(buildEditedLabel(item, item.text, { itemId: item.id, x: item.x, y: item.y, fontSize: item.fontSize, fontFamily: item.fontFamily, initialText: item.text, fitOff: true }, createTextMeasure)); return }
    const on = prepareEditorFit({ itemId: item.id, x: item.x, y: item.y, fontSize: item.fontSize, fontFamily: item.fontFamily, initialText: '' }, strokesRef.current, true)
    replaceTextItem(buildEditedLabel(item, item.text, on, createTextMeasure))
  }

  const changeTextFontChoice = (fontId: TextFontId) => {
    setTextFontId(fontId)
    const targetId = selectedTextId
    if (targetId === null) return
    void loadTextFont(fontId).then(() => {
      const index = strokesRef.current.findIndex((item) => item.kind === 'text' && item.id === targetId)
      const item = index === -1 ? null : strokesRef.current[index]
      if (!item || item.kind !== 'text' || (item.fontFamily ?? LEGACY_TEXT_FONT) === fontId) return
      saveHistory()
      strokesRef.current = strokesRef.current.map((candidate, candidateIndex) => (candidateIndex === index ? changeTextFont(item, fontId, createTextMeasure(item.fontSize, fontId)) : candidate))
      renderAll()
    })
  }

  const renderAll = useCallback((benchmarkBackground?: { template: PageTemplate; dpr?: number; viewport?: Viewport; onBackgroundRendered: (durationMs: number) => void }) => {
    const diagnostics = performanceDiagnosticsRef.current
    const measureFrame = diagnostics?.isStrokeActive() ?? false
    const renderStartedAt = measureFrame ? performance.now() : 0
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d', MAIN_CANVAS_OPTIONS) as CanvasRenderingContext2D | null | undefined
    if (!canvas || !ctx) return
    const mainCanvasStartedAt = measureFrame ? performance.now() : 0
    const inkLayer = getReusableCanvasLayer(inkLayerRef, canvas.width, canvas.height)
    const inkContext = inkLayer.getContext('2d', LAYER_CANVAS_OPTIONS)
    if (!inkContext) return
    const dpr = benchmarkBackground?.dpr ?? canvasPixelRatio()
    const viewport = benchmarkBackground?.viewport ?? viewportRef.current
    const editingTextId = textEditorRef.current?.itemId ?? null
    // A code block being edited is drawn by its (transparent) editor overlay only, like a label being edited.
    const editingCodeId = codeEditorRef.current?.id ?? null
    const nothingEdited = editingTextId === null && editingCodeId === null
    const items = strokesRef.current
    const liveStroke = activeStrokeRef.current
    // Focus ends when every kept item is gone (checked only when the items changed, never while a stroke is being written).
    if (focusKeptRef.current !== null && liveStroke === null && focusCheckedItemsRef.current !== items) {
      focusCheckedItemsRef.current = items
      const remaining = pruneFocus(items, focusKeptRef.current)
      if (remaining === null) { focusRef.current = null; focusKeptRef.current = null; focusCheckedItemsRef.current = null; historyCacheRef.current = null; setFocusActive(false) }
      else focusKeptRef.current = remaining
    }
    const penStrokeFrame = !benchmarkBackground && nothingEdited && liveStroke !== null && liveStroke.kind === 'stroke' && !liveStroke.erase
    const gestureFrame = !benchmarkBackground && nothingEdited && viewportGestureRef.current
    // The picture of everything already on the page is kept between frames and between strokes. A finished pen stroke is
    // added to it directly, so neither starting nor ending a stroke redraws the whole page.
    const viewCssWidth = canvas.width / dpr
    const viewCssHeight = canvas.height / dpr
    const view = viewRectOf(viewport, viewCssWidth, viewCssHeight)
    // Which drawing path to use depends on how much ink is in view, and only changes between strokes.
    if (!benchmarkBackground && liveStroke === null) {
      const visiblePoints = countVisiblePoints(items, view)
      const nextMode = chooseDrawMode(drawModeRef.current, visiblePoints, DIRECT_MAX_VISIBLE_POINTS)
      if (import.meta.env.DEV || DRAW_READOUT_ENABLED) {
        canvas.dataset.visiblePoints = String(visiblePoints)
        const readout = drawReadoutRef.current
        if (readout) {
          let erasers = 0
          let eraserPoints = 0
          for (const item of items) if (item.kind === 'stroke' && item.erase) { erasers += 1; eraserPoints += item.points.length }
          readout.textContent = `draw: ${nextMode} · visible ink points ${visiblePoints} · eraser points on page ${eraserPoints} · items ${items.length} · erasers ${erasers}`
        }
      }
      if (canvas.dataset.drawMode !== nextMode) canvas.dataset.drawMode = nextMode
      if (nextMode !== drawModeRef.current) {
        drawModeRef.current = nextMode
      }
    }
    const drawMode = drawModeRef.current
    const cacheAllowed = !benchmarkBackground && nothingEdited && PAGE_CACHE_ENABLED && drawMode === 'cached'
    // Vertical scroll layout: the neighbour pages in view are drawn into the same saved page picture as the active page. `stackNow` is what that
    // picture depends on besides the active items (null in the separate-pages layout, so that layout compares exactly as before).
    const stackActive = !benchmarkBackground && scrollLayoutOn()
    // The key, the visible neighbour list and the layer transform are built once per view / pages / active page and reused by the frames of a pen stroke
    // (nothing else can change them while the pen is down), so a pen frame does no stack work.
    const stackMemo = stackActive ? stackMemoFor(viewport, view, penStrokeFrame) : null
    const stackPages = stackMemo ? stackMemo.indexes : NO_STACK_PAGES
    const stackNow: StackKey | null = stackMemo ? stackMemo.key : null
    const cache = historyCacheRef.current
    const historyLayerNow = historyLayerRef.current
    const cacheBase = cacheAllowed && cache !== null && historyLayerNow !== null
      && cache.dpr === dpr && cache.width === canvas.width && cache.height === canvas.height && cache.mode === strokeDisplayMode && cache.theme === theme && cache.focus === focusRef.current && sameStackKey(cache.stack, stackNow)
    const viewportSame = cacheBase && cache!.scale === viewport.scale && cache!.offsetX === viewport.offsetX && cache!.offsetY === viewport.offsetY
    let itemsMatch = cacheBase && sameItems(cache!.snapshot, items, items.length)
    // One item added on top since the picture was made (a stroke, or a recognized rectangle or line, a connector, a text
    // label): draw just that item onto the picture, in the same order a full redraw would use.
    if (cacheBase && !itemsMatch && viewportSame && items.length === cache!.snapshot.length + 1 && sameItems(cache!.snapshot, items, cache!.snapshot.length)) {
      const historyContext = historyLayerNow!.getContext('2d', LAYER_CANVAS_OPTIONS)
      if (historyContext) {
        historyContext.save()
        historyContext.setTransform(dpr * viewport.scale, 0, 0, dpr * viewport.scale, dpr * viewport.offsetX, dpr * viewport.offsetY)
        historyContext.beginPath()
        historyContext.rect(workspaceBoundsRef.current.x, workspaceBoundsRef.current.y, workspaceBoundsRef.current.width, workspaceBoundsRef.current.height)
        historyContext.clip()
        for (const added of appendedItemsForRendering(routeConnectors(items))) drawItem(historyContext, added)
        historyContext.restore()
        cache!.snapshot = items.slice()
        itemsMatch = true
      }
    }
    const cacheUsable = itemsMatch
    const sameViewport = cacheUsable && viewportSame
    // With a pen stroke over a saved picture of the page, only the area around the stroke changes, so only that area is repainted.
    // Mid-gesture the saved picture is drawn straight onto the canvas, skipping the ink layer.
    const directGesture = cacheUsable && gestureFrame && !sameViewport
    const dirtyRect = DIRTY_RECT_ENABLED && penStrokeFrame && sameViewport && !gestureFrame && liveStroke && !liveStroke.shape && shapePreviewRef.current === null
      ? getDirtyRect(liveStroke.points, liveStroke.width, viewport, dpr, canvas.width, canvas.height)
      : null
    // A Raw pen stroke over the saved page picture is drawn piece by piece: each frame repaints only the small area
    // around the newest part of the stroke (see app/liveStroke.ts). The first frame of the stroke paints the page once
    // without the stroke and keeps a copy of it. Erasers, shapes, Smooth mode and gestures use the paths below.
    const incrementalLive = LIVE_INCREMENTAL_ENABLED && dirtyRect !== null && liveStroke !== null && liveStroke.kind === 'stroke'
      && !liveStroke.erase && strokeDisplayMode === 'raw'
    const liveState = liveStateRef.current
    const liveTransform = { scale: viewport.scale, offsetX: viewport.offsetX, offsetY: viewport.offsetY, dpr }
    const drawLiveFrame = () => {
      const base = liveBaseRef.current
      const live = liveLayerRef.current
      if (!base || !live || !liveStateRef.current || !liveStroke || liveStroke.kind !== 'stroke') return
      const activeStrokeRenderStartedAt = measureFrame ? performance.now() : 0
      // The live stroke draws in the colour it will have once saved: default ink on a dark board is the board's ink from the first dab (a string compare, no allocation).
      drawLiveStrokeFrame({ page: ctx, base, live, stroke: liveStroke, color: resolveInk(liveStroke.color, palette), predicted: PEN_PREDICTION_ENABLED ? predictedPointsRef.current : [], state: liveStateRef.current, transform: liveTransform, clip: workspaceBoundsRef.current })
      if (measureFrame) diagnostics?.recordActiveStrokeRender(performance.now() - activeStrokeRenderStartedAt)
    }
    if (incrementalLive && liveState && liveState.strokeId === liveStroke!.id
      && liveBaseRef.current?.width === canvas.width && liveBaseRef.current.height === canvas.height) {
      drawLiveFrame()
      // No minimap refresh while writing.
      if (measureFrame) diagnostics?.recordRenderComplete(performance.now() - renderStartedAt, performance.now())
      return
    }
    liveStateRef.current = null
    const startLive = incrementalLive
    const dirty = startLive ? null : dirtyRect
    // ?layers=one: draw the ink straight onto the page canvas instead of a second full-screen layer that is copied over.
    // Not while something is selected (its highlight sits under the ink) or during a pinch/pan frame.
    const oneLayer = ONE_LAYER_ENABLED && !benchmarkBackground && !startLive && !directGesture
      && selectedKeysRef.current.size === 0 && selectedRectangleIdRef.current === null
      && (!cacheAllowed || (sameViewport && cache !== null && historyLayerRef.current !== null))
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    if (dirty) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(dirty.x, dirty.y, dirty.width, dirty.height)
      ctx.clip()
    }
    ctx.clearRect(dirty?.x ?? 0, dirty?.y ?? 0, dirty?.width ?? canvas.width, dirty?.height ?? canvas.height)
    ctx.setTransform(dpr * viewport.scale, 0, 0, dpr * viewport.scale, dpr * viewport.offsetX, dpr * viewport.offsetY)
    // The sheet color, template and shadow live in a CSS layer behind this transparent canvas, so the canvas never
    // repaints a patterned sheet. The layer follows the same viewport transform used for every canvas draw below.
    const backgroundStartedAt = benchmarkBackground ? performance.now() : 0
    const sheetLayer = sheetLayerRef.current
    if (sheetLayer) {
      applySheetLayer(sheetLayer, sheetLayerAppliedRef.current, getSheetLayerState(
        benchmarkBackground?.template ?? canvasType,
        benchmarkBackground ? PAGE_BACKGROUND_COLORS.white : sheetColorForBoard(board, PAGE_BACKGROUND_COLORS[pageBackground]),
        viewport,
        pageSpacing,
        benchmarkBackground ? undefined : sheetMarksMemoRef.current(theme === 'light' ? undefined : palette, pageMarksRef.current, sheetColorForBoard(board, PAGE_BACKGROUND_COLORS[pageBackground]), palette.ink),
        benchmarkBackground ? undefined : pageLanesRef.current,
        sheetFrameRef.current,
      ))
    }
    if (benchmarkBackground) benchmarkBackground.onBackgroundRendered(performance.now() - backgroundStartedAt)
    // The neighbour sheets (CSS) share the viewport transform, shifted so page index 0 of the stack sits at its own offset from the active page; written only when it changes.
    const stackLayer = stackLayerRef.current
    if (stackLayer) {
      const transform = stackMemo ? stackMemo.transform : `translate3d(${viewport.offsetX}px, ${viewport.offsetY - pageIndexRef.current * stackStrideNow() * viewport.scale}px, 0) scale(${viewport.scale})`
      if (stackTransformRef.current !== transform) stackLayer.style.transform = stackTransformRef.current = transform
    }
    const drawSheetBorders = () => {
      ctx.save()
      ctx.strokeStyle = sheetBorderColor(theme)
      ctx.lineWidth = 1
      ctx.strokeRect(sheetBoundsRef.current.x + 0.5, sheetBoundsRef.current.y + 0.5, sheetWidthRef.current - 1, sheetHeightRef.current - 1)
      ctx.restore()
    }
    if (!oneLayer) drawSheetBorders()
    ctx.save()
    ctx.beginPath()
    // Vertical scroll: this clip stays on while the ink layer is copied below, so it spans every page of the stack (neighbour ink lives outside the active workspace).
    if (stackActive) {
      const stride = stackStrideNow()
      const ws = workspaceBoundsRef.current
      ctx.rect(ws.x, ws.y - pageIndexRef.current * stride, ws.width, ws.height + (pagesRef.current.length - 1) * stride)
    } else ctx.rect(workspaceBoundsRef.current.x, workspaceBoundsRef.current.y, workspaceBoundsRef.current.width, workspaceBoundsRef.current.height)
    ctx.clip()
    routeConnectors(strokesRef.current).forEach((item) => {
      if (!selectedKeysRef.current.has(canvasItemKey(item))) return
      if (item.kind === 'rectangle') {
        ctx.save()
        ctx.strokeStyle = '#5574ed'
        ctx.lineWidth = 3
        ctx.setLineDash([7, 4])
        if (itemAngle(item) !== 0) { ctx.translate(item.x + item.width / 2, item.y + item.height / 2); ctx.rotate(itemAngle(item)); ctx.strokeRect(-item.width / 2 - 5, -item.height / 2 - 5, item.width + 10, item.height + 10) }
        else ctx.strokeRect(item.x - 5, item.y - 5, item.width + 10, item.height + 10)
        ctx.restore()
      } else if (item.kind === 'text' || item.kind === 'code') {
        ctx.save()
        ctx.strokeStyle = '#5574ed'
        ctx.lineWidth = 2
        ctx.setLineDash([7, 4])
        if (itemAngle(item) !== 0) { ctx.translate(item.x + item.width / 2, item.y + item.height / 2); ctx.rotate(itemAngle(item)); ctx.strokeRect(-item.width / 2 - 6, -item.height / 2 - 6, item.width + 12, item.height + 12) }
        else ctx.strokeRect(item.x - 6, item.y - 6, item.width + 12, item.height + 12)
        ctx.restore()
      } else if (item.kind === 'connector') {
        if (inputModeRef.current === 'desktop') drawConnectorHalo(ctx, item, '#5574ed', item.strokeWidth + 6)
        else drawConnector(ctx, item, '#5574ed', item.strokeWidth + 8)
      } else if (item.kind === 'stroke' && !item.erase) {
        ctx.save()
        ctx.globalAlpha = 0.28
        drawStroke(ctx, { ...item, color: '#5574ed', width: item.width + 9 })
        ctx.restore()
      }
    })
    // The ink goes onto its own layer that is copied onto the page canvas, or (oneLayer) straight onto the page canvas,
    // which is already cleared, clipped to the changed area and set to the page transform.
    const target = oneLayer ? ctx : inkContext
    if (!oneLayer) {
      inkContext.setTransform(1, 0, 0, 1, 0, 0)
      if (dirty) {
        inkContext.save()
        inkContext.beginPath()
        inkContext.rect(dirty.x, dirty.y, dirty.width, dirty.height)
        inkContext.clip()
      }
      if (!directGesture) inkContext.clearRect(dirty?.x ?? 0, dirty?.y ?? 0, dirty?.width ?? inkLayer.width, dirty?.height ?? inkLayer.height)
      inkContext.setTransform(dpr * viewport.scale, 0, 0, dpr * viewport.scale, dpr * viewport.offsetX, dpr * viewport.offsetY)
    }
    target.save()
    target.beginPath()
    target.rect(workspaceBoundsRef.current.x, workspaceBoundsRef.current.y, workspaceBoundsRef.current.width, workspaceBoundsRef.current.height)
    target.clip()
    const historyInkStartedAt = measureFrame ? performance.now() : 0
    if (directGesture) {
      // nothing to draw into the ink layer; the saved picture is composited below
    } else if (sameViewport && cache && historyLayerRef.current) {
      target.save()
      target.setTransform(1, 0, 0, 1, 0, 0)
      if (dirty) target.drawImage(historyLayerRef.current, dirty.x, dirty.y, dirty.width, dirty.height, dirty.x, dirty.y, dirty.width, dirty.height)
      else target.drawImage(historyLayerRef.current, 0, 0)
      target.restore()
    } else {
      const redrawStartedAt = DRAW_READOUT_ENABLED && cacheAllowed ? performance.now() : 0
      if (focusRef.current !== null) focusDrawnRef.current.clear() // focus on: faded items are drawn once per full redraw (see drawItem)
      if (stackPages.length > 0) {
        // Neighbour pages, each translated by its offset and clipped to its own workspace, OUTSIDE the active page's workspace clip.
        target.restore()
        for (const index of stackPages) {
          const slot = pagesRef.current[index]
          if (!slot) continue
          const dy = pageOffsetY(index, pageIndexRef.current, stackStrideNow())
          const shifted = { x: view.x, y: view.y - dy, width: view.width, height: view.height }
          target.save()
          target.translate(0, dy)
          target.beginPath()
          target.rect(workspaceBoundsRef.current.x, workspaceBoundsRef.current.y, workspaceBoundsRef.current.width, workspaceBoundsRef.current.height)
          target.clip()
          target.strokeStyle = sheetBorderColor(theme)
          target.lineWidth = 1
          target.strokeRect(sheetBoundsRef.current.x + 0.5, sheetBoundsRef.current.y + 0.5, sheetWidthRef.current - 1, sheetHeightRef.current - 1)
          canvasItemsForRendering(routeConnectors(slot.items)).forEach((item) => { if (isItemVisible(item, shifted)) drawItem(target, item) })
          target.restore()
        }
        target.save()
        target.beginPath()
        target.rect(workspaceBoundsRef.current.x, workspaceBoundsRef.current.y, workspaceBoundsRef.current.width, workspaceBoundsRef.current.height)
        target.clip()
      }
      canvasItemsForRendering(routeConnectors(items)).forEach((item) => { if (!isItemVisible(item, view)) return; if ((editingTextId === null || item.kind !== 'text' || item.id !== editingTextId) && (editingCodeId === null || item.kind !== 'code' || item.id !== editingCodeId)) drawItem(target, item) })
      if (redrawStartedAt) {
        // Time of this full redraw (zoom, pan, undo, erase, opening a diagram): JS drawing time, and time until the next frame starts.
        const redrawJs = performance.now() - redrawStartedAt
        requestAnimationFrame(() => {
          redrawTrackerRef.current.record(redrawJs, performance.now() - redrawStartedAt)
          if (redrawReadoutRef.current) redrawReadoutRef.current.textContent = formatRedrawSummary(redrawTrackerRef.current.stats, Number(canvas.dataset.visiblePoints ?? 0))
        })
      }
      if (cacheAllowed) {
        const historyLayer = getReusableCanvasLayer(historyLayerRef, canvas.width, canvas.height)
        const historyContext = historyLayer.getContext('2d', LAYER_CANVAS_OPTIONS)
        if (historyContext) {
          historyContext.setTransform(1, 0, 0, 1, 0, 0)
          historyContext.clearRect(0, 0, historyLayer.width, historyLayer.height)
          historyContext.drawImage(inkLayer, 0, 0)
          historyCacheRef.current = { snapshot: items.slice(), mode: strokeDisplayMode, theme, scale: viewport.scale, offsetX: viewport.offsetX, offsetY: viewport.offsetY, dpr, width: canvas.width, height: canvas.height, focus: focusRef.current, stack: stackNow }
        }
      } else {
        historyCacheRef.current = null
      }
    }
    if (measureFrame) diagnostics?.recordHistoryInkRender(performance.now() - historyInkStartedAt)
    if (activeStrokeRef.current && !startLive) {
      const preview = shapePreviewRef.current
      const activeStrokeRenderStartedAt = measureFrame ? performance.now() : 0
      drawItem(target, preview ?? activeStrokeRef.current)
      // the stroke eraser never cuts a connector: draw them again over the live erase stroke
      if (!preview && activeStrokeRef.current.erase) for (const item of routeConnectors(items)) if (item.kind === 'connector') drawItem(target, item)
      if (measureFrame) diagnostics?.recordActiveStrokeRender(performance.now() - activeStrokeRenderStartedAt)
    }
    target.restore()
    if (!oneLayer && dirty) inkContext.restore()
    const compositeStartedAt = measureFrame ? performance.now() : 0
    if (oneLayer) {
      // The sheet borders sit under the ink: draw them behind what is already on the canvas.
      ctx.save()
      ctx.globalCompositeOperation = 'destination-over'
      drawSheetBorders()
      ctx.restore()
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    if (oneLayer) {
      // nothing to copy: the ink is already on the page canvas
    } else if (directGesture && cache && historyLayerRef.current) {
      const k = viewport.scale / cache.scale
      ctx.setTransform(k, 0, 0, k, dpr * (viewport.offsetX - k * cache.offsetX), dpr * (viewport.offsetY - k * cache.offsetY))
      ctx.drawImage(historyLayerRef.current, 0, 0)
    } else if (dirty) ctx.drawImage(inkLayer, dirty.x, dirty.y, dirty.width, dirty.height, dirty.x, dirty.y, dirty.width, dirty.height)
    else ctx.drawImage(inkLayer, 0, 0)
    if (measureFrame) diagnostics?.recordCompositeRender(performance.now() - compositeStartedAt)
    ctx.setTransform(dpr * viewport.scale, 0, 0, dpr * viewport.scale, dpr * viewport.offsetX, dpr * viewport.offsetY)
    const activeConnector = activeConnectorRef.current
    if (activeConnector) {
      const previewConnector = createConnector(0, activeConnector.start, activeConnector.end, color, width, undefined, undefined, activeConnector.relationshipType)
      drawConnector(ctx, previewConnector, '#5574ed', width + 5)
      drawConnector(ctx, previewConnector)
      const snapPoints = [
        activeConnector.startAttachment ? activeConnector.start : null,
        activeConnector.endAttachment ? activeConnector.end : null,
      ].filter((point): point is Point => point !== null)
      const targetBox = activeConnector.endAttachment ? strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === activeConnector.endAttachment?.rectangleId) : undefined
      if (targetBox) drawSideMidpointDots(ctx, targetBox, viewport.scale)
      if (snapPoints.length) {
        ctx.save()
        ctx.fillStyle = '#ffffff'
        ctx.strokeStyle = '#536fe0'
        ctx.lineWidth = 2
        for (const point of snapPoints) {
          ctx.beginPath()
          ctx.arc(point.x, point.y, 6, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
        }
        ctx.restore()
      }
    }
    const hoverKey = hoverKeyRef.current
    if (hoverKey !== null && !selectedKeysRef.current.has(hoverKey) && hoverKey !== `rectangle:${selectedRectangleIdRef.current}`) {
      const hovered = routeConnectors(strokesRef.current).find((item) => canvasItemKey(item) === hoverKey)
      if (hovered) {
        ctx.save()
        ctx.strokeStyle = 'rgba(83, 111, 224, 0.55)'
        ctx.lineWidth = 1.5 / viewport.scale
        if (hovered.kind === 'rectangle') ctx.strokeRect(hovered.x - 4, hovered.y - 4, hovered.width + 8, hovered.height + 8)
        else if (hovered.kind === 'text' || hovered.kind === 'code') ctx.strokeRect(hovered.x - 4, hovered.y - 4, hovered.width + 8, hovered.height + 8)
        else if (hovered.kind === 'connector') drawConnector(ctx, hovered, 'rgba(83, 111, 224, 0.3)', hovered.strokeWidth + 6)
        ctx.restore()
      }
    }
    const handleConnector = soleConnectorWithHandles()
    if (handleConnector) {
      // Excalidraw-style connector handles: a dot on each end, a smaller one mid-path (all a constant size on screen); the box an end would attach to is outlined.
      const scale = viewportRef.current.scale
      const handles = connectorHandlePositions(handleConnector)
      const target = activeEndpointRef.current?.target
      const box = target === null || target === undefined ? undefined : strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === target)
      ctx.save()
      if (box) {
        ctx.strokeStyle = '#5269df'
        ctx.lineWidth = 3 / scale
        ctx.strokeRect(box.x - 4 / scale, box.y - 4 / scale, box.width + 8 / scale, box.height + 8 / scale)
        drawSideMidpointDots(ctx, box, scale)
      }
      ctx.strokeStyle = '#5269df'
      ctx.fillStyle = '#ffffff'
      ctx.lineWidth = 2 / scale
      for (const [dot, radius] of [[handles.start, 6], [handles.end, 6], [handles.middle, 4]] as const) {
        ctx.beginPath()
        ctx.arc(dot.x, dot.y, radius / scale, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      ctx.restore()
    }
    const rotatableSelected = (selectionMode || lassoMode) ? soleRotatable() : null
    const rotatedSelected = rotatableSelected !== null && itemAngle(rotatableSelected) !== 0
    const selected = strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === selectedRectangleIdRef.current)
    if (selected) {
      ctx.save()
      ctx.strokeStyle = '#5269df'
      ctx.lineWidth = 2
      ctx.setLineDash([6, 4])
      if (itemAngle(selected) !== 0) { ctx.translate(selected.x + selected.width / 2, selected.y + selected.height / 2); ctx.rotate(itemAngle(selected)); ctx.strokeRect(-selected.width / 2 - 5, -selected.height / 2 - 5, selected.width + 10, selected.height + 10) }
      else ctx.strokeRect(selected.x - 5, selected.y - 5, selected.width + 10, selected.height + 10)
      ctx.restore()
    }
    const soleSelectedRectangle = selectedRectangleIdRef.current !== null
      ? strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === selectedRectangleIdRef.current)
      : selectedKeysRef.current.size === 1
        ? strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && selectedKeysRef.current.has(canvasItemKey(item)))
        : undefined
    const groupBounds = !soleSelectedRectangle && selectedKeysRef.current.size > 1
      ? getCanvasSelectionBounds(routeConnectors(strokesRef.current), selectedKeysRef.current)
      : null
    const soleTextKey = !soleSelectedRectangle && selectedKeysRef.current.size === 1 ? [...selectedKeysRef.current][0] : null
    const textBounds = soleTextKey?.startsWith('text:') || soleTextKey?.startsWith('code:') ? getCanvasSelectionBounds(strokesRef.current, selectedKeysRef.current) : null
    const resizeBounds = rotatedSelected ? undefined : soleSelectedRectangle ?? groupBounds ?? textBounds ?? undefined
    if (rotatableSelected) {
      // Excalidraw-style rotate handle above the item; a rotated item is outlined rotated and has no resize handles.
      const handle = rotateHandle(rotatableSelected, viewportRef.current.scale)
      ctx.save()
      ctx.strokeStyle = '#5269df'
      ctx.fillStyle = '#ffffff'
      ctx.lineWidth = 2 / viewportRef.current.scale
      if (handle) {
        ctx.beginPath()
        ctx.moveTo(handle.anchor.x, handle.anchor.y)
        ctx.lineTo(handle.point.x, handle.point.y)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(handle.point.x, handle.point.y, 7 / viewportRef.current.scale, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      ctx.restore()
    }
    if (groupBounds) {
      ctx.save()
      ctx.strokeStyle = '#5269df'
      ctx.lineWidth = 2
      ctx.setLineDash([6, 4])
      ctx.strokeRect(groupBounds.x - 5, groupBounds.y - 5, groupBounds.width + 10, groupBounds.height + 10)
      ctx.restore()
    }
    if (soleSelectedRectangle?.inkBox) {
      // Move grip above the top edge: pressing it always moves the whole box, whatever tool is active.
      const grip = inkBoxMoveGrip(soleSelectedRectangle, viewportRef.current.scale)
      ctx.save()
      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = '#5269df'
      ctx.lineWidth = 2 / viewportRef.current.scale
      ctx.beginPath()
      ctx.arc(grip.x, grip.y, grip.radius, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      const arm = grip.radius * 0.6
      const tip = grip.radius * 0.28
      ctx.beginPath()
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        ctx.moveTo(grip.x - dx * arm, grip.y - dy * arm)
        ctx.lineTo(grip.x + dx * arm, grip.y + dy * arm)
        ctx.moveTo(grip.x + dx * arm - (dx + dy) * tip * (dx !== 0 ? 1 : 1), grip.y + dy * arm - (dy - dx) * tip)
        ctx.lineTo(grip.x + dx * arm, grip.y + dy * arm)
        ctx.lineTo(grip.x + dx * arm - (dx - dy) * tip, grip.y + dy * arm - (dy + dx) * tip)
      }
      ctx.stroke()
      ctx.restore()
      // Grips on the two dividers: drag them up or down to resize the name, variables and methods sections.
      ctx.save()
      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = '#5269df'
      ctx.lineWidth = 2
      for (const dividerY of soleSelectedRectangle.hldShape ? [] : [soleSelectedRectangle.inkBox.top, soleSelectedRectangle.inkBox.mid]) {
        ctx.beginPath()
        ctx.arc(soleSelectedRectangle.x + soleSelectedRectangle.width, dividerY, 7, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      ctx.restore()
    }
    if (resizeBounds) {
      ctx.save()
      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = '#5269df'
      ctx.lineWidth = 2
      for (const { point } of getRectangleResizeHandles(resizeBounds)) {
        ctx.beginPath()
        ctx.rect(point.x - 5, point.y - 5, 10, 10)
        ctx.fill()
        ctx.stroke()
      }
      ctx.restore()
    }
    const quickSource = quickConnectSource()
    if (quickSource) {
      // Desktop quick-connect buttons: round, a constant size on screen, with an arrow pointing out; the hovered one is filled stronger and shows a hint.
      const scale = viewportRef.current.scale
      const hovered = activeQuickRef.current?.direction ?? quickHoverRef.current
      const tabletButtons = inputModeRef.current === 'tablet'
      ctx.save()
      ctx.lineWidth = 1.5 / scale
      ctx.strokeStyle = '#5269df'
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      for (const button of quickConnectButtons(quickSource, scale, quickInsideSheet, tabletButtons, quickConnectHeadEnds(strokesRef.current, quickSource.id))) {
        const { x, y } = button.center
        const r = button.radius
        const k = r * 0.4
        const [dx, dy] = button.direction === 'right' ? [1, 0] : button.direction === 'left' ? [-1, 0] : button.direction === 'up' ? [0, -1] : [0, 1]
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fillStyle = button.direction === hovered ? 'rgba(83, 111, 224, 0.92)' : 'rgba(255, 255, 255, 0.92)'
        ctx.fill()
        ctx.stroke()
        // Chevron pointing outward: tip at +k along the direction, the two tails behind it.
        ctx.beginPath()
        ctx.strokeStyle = button.direction === hovered ? '#ffffff' : '#5269df'
        ctx.moveTo(x - dx * k - dy * k, y - dy * k - dx * k)
        ctx.lineTo(x + dx * k, y + dy * k)
        ctx.lineTo(x - dx * k + dy * k, y - dy * k + dx * k)
        ctx.stroke()
        ctx.strokeStyle = '#5269df'
        if (button.direction === hovered && !tabletButtons) {
          const text = quickConnectHint(button.direction)
          ctx.font = `${12 / scale}px system-ui, sans-serif`
          ctx.textBaseline = 'middle'
          const w = ctx.measureText(text).width
          const pad = 6 / scale
          const h = 20 / scale
          const left = view.x + 4 / scale
          const right = view.x + view.width - 4 / scale
          const bx = Math.max(left, Math.min(x - w / 2 - pad, right - w - 2 * pad))
          const by = button.direction === 'down' ? y + r + 6 / scale : y - r - 6 / scale - h
          ctx.fillStyle = 'rgba(30, 36, 60, 0.92)'
          ctx.fillRect(bx, by, w + 2 * pad, h)
          ctx.fillStyle = '#ffffff'
          ctx.textAlign = 'left'
          ctx.fillText(text, bx + pad, by + h / 2)
        }
      }
      ctx.restore()
    }
    const lasso = activeLassoRef.current
    if (lasso && lasso.points.length > 1) {
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(lasso.points[0].x, lasso.points[0].y)
      lasso.points.slice(1).forEach((point) => ctx.lineTo(point.x, point.y))
      ctx.closePath()
      ctx.fillStyle = 'rgba(83, 111, 224, 0.08)'
      ctx.fill()
      ctx.strokeStyle = '#536fe0'
      ctx.lineWidth = 2
      ctx.setLineDash([7, 5])
      ctx.stroke()
      ctx.restore()
    }
    // Snap to grid: a faint dot grid over the visible area while a snapped drag or resize is active and the page is plain. Never saved or exported.
    const gridSize = gridOverlayRef.current
    if (gridSize !== null && pageTemplateRef.current === 'blank') {
      const dots = gridDots(view, gridSize)
      if (dots.length > 0) {
        ctx.save()
        ctx.fillStyle = 'rgba(83, 111, 224, 0.35)'
        const r = 1.2 / viewport.scale
        ctx.beginPath()
        for (const dot of dots) { ctx.moveTo(dot.x + r, dot.y); ctx.arc(dot.x, dot.y, r, 0, Math.PI * 2) }
        ctx.fill()
        ctx.restore()
      }
    }
    const guides = guidesRef.current
    if (guides.length > 0) {
      ctx.save()
      ctx.strokeStyle = '#e0245e'
      ctx.lineWidth = 1 / viewport.scale
      ctx.setLineDash([5 / viewport.scale, 3 / viewport.scale])
      ctx.beginPath()
      for (const guide of guides) {
        if (guide.axis === 'x') { ctx.moveTo(guide.position, guide.start); ctx.lineTo(guide.position, guide.end) }
        else { ctx.moveTo(guide.start, guide.position); ctx.lineTo(guide.end, guide.position) }
      }
      ctx.stroke()
      ctx.restore()
    }
    const dropConnectorId = dropConnectorRef.current
    if (dropConnectorId !== null) {
      // Round 10: the connector the dragged box would be inserted into: a wide accent halo along its drawn path (view only, never saved or exported).
      const target = strokesRef.current.find((item): item is ConnectorObject => item.kind === 'connector' && item.id === dropConnectorId)
      const path = dropPathsRef.current?.get(dropConnectorId) ?? []
      if (target && path.length > 1) {
        ctx.save()
        ctx.strokeStyle = 'rgba(83, 111, 224, 0.55)'
        ctx.lineWidth = Math.max(target.strokeWidth + 6, 8 / viewport.scale)
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.beginPath()
        ctx.moveTo(path[0].x, path[0].y)
        for (let i = 1; i < path.length; i += 1) ctx.lineTo(path[i].x, path[i].y)
        ctx.stroke()
        ctx.restore()
      }
    }
    const readout = sizeReadoutRef.current
    if (readout && activeResizeRef.current?.moved) {
      // Screen-sized pill, offset below-right of the pointer and clamped inside the visible canvas.
      const k = 1 / viewport.scale
      ctx.save()
      ctx.font = `600 ${12 * k}px system-ui, sans-serif`
      const text = sizeReadoutText(readout.width, readout.height)
      const padX = 7 * k
      const w = ctx.measureText(text).width + padX * 2
      const h = 20 * k
      const bx = Math.max(view.x + 4 * k, Math.min(readout.x + 14 * k, view.x + view.width - w - 4 * k))
      const by = Math.max(view.y + 4 * k, Math.min(readout.y + 14 * k, view.y + view.height - h - 4 * k))
      ctx.fillStyle = 'rgba(32, 38, 56, 0.88)'
      ctx.beginPath()
      ctx.roundRect(bx, by, w, h, 6 * k)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, bx + padX, by + h / 2)
      ctx.restore()
    }
    const gapMarkers = gapMarkersRef.current
    if (gapMarkers.length > 0) {
      // Equal-gap measure markers: a short line with end ticks and the gap size, drawn on the guide layer (never an item).
      const px = 1 / viewport.scale
      const tick = 4 * px
      ctx.save()
      ctx.strokeStyle = '#e0245e'
      ctx.fillStyle = '#e0245e'
      ctx.lineWidth = px
      ctx.font = `${11 * px}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'bottom'
      ctx.beginPath()
      for (const marker of gapMarkers) {
        ctx.moveTo(marker.x1, marker.y1); ctx.lineTo(marker.x2, marker.y2)
        if (marker.y1 === marker.y2) { ctx.moveTo(marker.x1, marker.y1 - tick); ctx.lineTo(marker.x1, marker.y1 + tick); ctx.moveTo(marker.x2, marker.y2 - tick); ctx.lineTo(marker.x2, marker.y2 + tick) }
        else { ctx.moveTo(marker.x1 - tick, marker.y1); ctx.lineTo(marker.x1 + tick, marker.y1); ctx.moveTo(marker.x2 - tick, marker.y2); ctx.lineTo(marker.x2 + tick, marker.y2) }
      }
      ctx.stroke()
      for (const marker of gapMarkers) ctx.fillText(String(Math.round(marker.size)), (marker.x1 + marker.x2) / 2 + (marker.y1 === marker.y2 ? 0 : 12 * px), (marker.y1 + marker.y2) / 2 - (marker.y1 === marker.y2 ? 3 * px : -5 * px))
      ctx.restore()
    }
    const marqueeNow = activeMarqueeRef.current
    if (marqueeNow) {
      const box = rectFromPoints(marqueeNow.start, marqueeNow.current)
      ctx.save()
      ctx.fillStyle = 'rgba(83, 111, 224, 0.08)'
      ctx.fillRect(box.x, box.y, box.width, box.height)
      ctx.strokeStyle = '#536fe0'
      ctx.lineWidth = 1.5 / viewport.scale
      ctx.setLineDash([6 / viewport.scale, 4 / viewport.scale])
      ctx.strokeRect(box.x, box.y, box.width, box.height)
      ctx.restore()
    }
    ctx.restore()
    if (dirty) ctx.restore()
    if (startLive && liveStroke) {
      // Keep the page as painted now (without the stroke) and start an empty layer for the stroke's final spans.
      const base = getReusableCanvasLayer(liveBaseRef, canvas.width, canvas.height)
      const baseContext = base.getContext('2d', LAYER_CANVAS_OPTIONS)
      const live = getReusableCanvasLayer(liveLayerRef, canvas.width, canvas.height)
      const liveContext = live.getContext('2d', LAYER_CANVAS_OPTIONS)
      if (baseContext && liveContext) {
        baseContext.setTransform(1, 0, 0, 1, 0, 0)
        baseContext.globalCompositeOperation = 'copy'
        baseContext.drawImage(canvas, 0, 0)
        baseContext.globalCompositeOperation = 'source-over'
        liveContext.setTransform(1, 0, 0, 1, 0, 0)
        liveContext.clearRect(0, 0, live.width, live.height)
        liveStateRef.current = createLiveStrokeState(liveStroke.id)
        drawLiveFrame()
      }
    }
    if (measureFrame) diagnostics?.recordMainCanvasRender(performance.now() - mainCanvasStartedAt)
    const minimapStartedAt = measureFrame ? performance.now() : 0
    // Never while a stroke is being written. Otherwise the viewport box moves at once (pinch, pan, minimap drag), using the saved ink
    // picture; the ink itself is redrawn MINIMAP_IDLE_DELAY_MS after the last change (dropped when a stroke starts).
    if (minimapIdleTimerRef.current !== null) {
      window.clearTimeout(minimapIdleTimerRef.current)
      minimapIdleTimerRef.current = null
    }
    if (!activeStrokeRef.current) {
      renderNavigator(false)
      if (!gestureFrame) {
        minimapIdleTimerRef.current = window.setTimeout(() => {
          minimapIdleTimerRef.current = null
          if (activeStrokeRef.current !== null || activePointerRef.current !== null) return
          minimapRenderedAtRef.current = performance.now()
          renderNavigator(true)
        }, MINIMAP_IDLE_DELAY_MS)
      }
    }
    if (measureFrame) diagnostics?.recordMinimapRender(performance.now() - minimapStartedAt)
    if (measureFrame) diagnostics?.recordRenderComplete(performance.now() - renderStartedAt, performance.now())
  }, [board, color, drawConnector, drawItem, drawStroke, canvasType, pageBackground, pageSpacing, renderNavigator, theme, palette, selectionMode, lassoMode, strokeDisplayMode, width])
  const renderAllRef = useRef(renderAll)
  renderAllRef.current = renderAll
  // Excalifont is a web font: load it at start and repaint (dropping the cached ink layer, which may hold fallback letters) when fonts finish loading.
  useEffect(() => {
    const refresh = () => { historyCacheRef.current = null; renderAllRef.current() }
    void loadTextFont(DEFAULT_TEXT_FONT).then(refresh)
    const fonts = typeof document === 'undefined' ? undefined : document.fonts
    fonts?.addEventListener?.('loadingdone', refresh)
    return () => fonts?.removeEventListener?.('loadingdone', refresh)
  }, [])
  // The tech logo table is a lazily loaded chunk: logos draw as placeholders until it arrives, then the page repaints (dropping the cached ink layer).
  useEffect(() => subscribeTechLogos(() => { historyCacheRef.current = null; renderAllRef.current() }), [])

  /** Fixed page sizes may zoom out until the whole sheet is in view (Fit page, slides); the standard page keeps the cover limit. One helper for every viewport clamp so a resize or spring-back never snaps back to cover. */
  const fitsWholeSheet = () => isFixedPageSize(pageSpecRef.current.size)

  /** Sets the page height (ref first, so the very next draw uses it) and keeps the view inside the new page. */
  const applySheetSize = (nextWidth: number, next: number, reach?: { left: number; top: number }) => {
    const sameReach = (sheetReachRef.current?.left ?? 0) === (reach?.left ?? 0) && (sheetReachRef.current?.top ?? 0) === (reach?.top ?? 0)
    if (sameReach && next === sheetHeightRef.current && next === sheetBoundsRef.current.height && nextWidth === sheetWidthRef.current && nextWidth === sheetBoundsRef.current.width) return
    sheetHeightRef.current = next
    sheetWidthRef.current = nextWidth
    sheetReachRef.current = reach
    sheetFrameRef.current = { width: sheetFrameWidthRef.current, baseHeight: sheetBaseHeightRef.current }
    sheetBoundsRef.current = sheetBoundsFor(next, nextWidth)
    workspaceBoundsRef.current = workspaceBoundsFor(next, nextWidth, reach)
    setSheetHeight(next)
    setSheetWidth(nextWidth)
    historyCacheRef.current = null
    const rect = canvasRef.current?.getBoundingClientRect()
    if (rect && rect.width > 0 && rect.height > 0) viewportRef.current = clampView(viewportRef.current, rect.width, rect.height)
    renderAll()
  }
  const applySheetHeight = (next: number) => applySheetSize(sheetWidthRef.current, next, sheetReachRef.current)

  /**
   * Gives the sheet the size the page settings ask for: the standard page at its grown height, or the chosen fixed size enlarged per axis
   * (rounded up to 50) so it holds the content of every page. Runs on load, on a size change and after a commit; never per pointer move.
   * Returns whether a fixed size is currently held larger than chosen because content lies outside it.
   */
  const applyPageSheetSize = (fresh = false): boolean => {
    const spec = pageSpecRef.current
    const chosen = chosenSheetSize(spec)
    sheetBaseHeightRef.current = chosen.height
    sheetFrameWidthRef.current = chosen.width
    const baseChanged = sheetFrameRef.current.baseHeight !== chosen.height || sheetFrameRef.current.width !== chosen.width
    if (baseChanged) sheetFrameRef.current = { width: chosen.width, baseHeight: chosen.height }
    const pagesItems = pagesRef.current.map((slot, index) => (index === pageIndexRef.current ? strokesRef.current : slot.items))
    // `fresh` (load, size change): measure from the chosen size. Otherwise ordinary edits only shrink the sheet back toward it (no creeping).
    const current = fresh ? undefined : { width: sheetWidthRef.current, height: sheetHeightRef.current }
    const effective = isFixedPageSize(spec.size)
      ? effectiveSheetSize(chosen, pagesItems, current)
      : standardSheetSize(defaultSheetHeightRef.current, pagesItems, current)
    applySheetSize(effective.width, effective.height, effective.reach)
    if (baseChanged) renderAll()
    sheetEnlargedRef.current = effective.enlarged
    setSheetEnlarged(effective.enlarged)
    return effective.enlarged
  }

  /** After a pen lift (or any change): if the newest item ends near the bottom of the page, add a strip, up to the limit. Never shrinks. */
  const growSheetForNewestItem = () => {
    if (isFixedPageSize(pageSpecRef.current.size)) { applyPageSheetSize(); return } // a fixed size never grows; it only stays larger while content lies outside it
    applyPageSheetSize() // the standard page is widened / heightened only for content beyond its workspace (and back when it is gone)
    if (pagesRef.current.length > 1) return // growing and several pages stay apart for now: every page keeps the diagram's height
    if (sheetHeightRef.current >= nextSheetHeight(SHEET_MIN_HEIGHT, Infinity)) return
    const newest = strokesRef.current[strokesRef.current.length - 1]
    if (!newest) return
    const next = nextSheetHeight(sheetHeightRef.current, itemBottom(newest))
    if (next === sheetHeightRef.current) return
    defaultSheetHeightRef.current = next
    applySheetHeight(next)
    scheduleAutosaveBase()
  }

  const cancelSpringBack = () => {
    if (springFrameRef.current === null) return
    cancelAnimationFrame(springFrameRef.current)
    springFrameRef.current = null
    viewportGestureRef.current = false
  }

  /** The pen landed while the view was still springing back: jump to where it was heading so the ink goes where the pen is. */
  const finishSpringBackNow = () => {
    if (springFrameRef.current === null) return
    cancelSpringBack()
    const rect = canvasRef.current?.getBoundingClientRect()
    if (rect && rect.width > 0 && rect.height > 0) viewportRef.current = clampView(viewportRef.current, rect.width, rect.height)
    renderAll()
  }

  /** After a finger drag stretched the view past its limit (rubber band), eases it back inside, then redraws sharply. */
  const settleViewportGesture = () => {
    const rect = canvasRef.current?.getBoundingClientRect()
    const from = viewportRef.current
    const target = rect && rect.width > 0 && rect.height > 0
      ? clampView(from, rect.width, rect.height)
      : from
    if (Math.abs(from.offsetX - target.offsetX) < 0.5 && Math.abs(from.offsetY - target.offsetY) < 0.5) {
      viewportGestureRef.current = false
      if (!activateByView()) renderAll()
      return
    }
    cancelSpringBack()
    const startedAt = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - startedAt) / SPRING_BACK_MS)
      const eased = 1 - Math.pow(1 - t, 3)
      if (t < 1) {
        viewportRef.current = { ...target, offsetX: from.offsetX + (target.offsetX - from.offsetX) * eased, offsetY: from.offsetY + (target.offsetY - from.offsetY) * eased }
        springFrameRef.current = requestAnimationFrame(step)
        scheduleRender()
        return
      }
      springFrameRef.current = null
      viewportRef.current = target
      viewportGestureRef.current = false
      if (!activateByView()) renderAll()
    }
    springFrameRef.current = requestAnimationFrame(step)
  }

  const applyViewport = (viewport: Viewport, gesture = false, skipRender = false) => {
    pinnedStackPageRef.current = null
    setInlineRename(null) // the rename field sits at a screen position: a moved view would leave it over the wrong label
    if (textEditorRef.current) commitTextEditor()
    cancelSpringBack()
    const canvas = canvasRef.current
    const rect = canvas?.getBoundingClientRect()
    // A finger drag may stretch the view a little past its limit (it springs back on release); everything else is held inside.
    const boundedViewport = rect
      ? (gesture
        ? clampView(viewport, rect.width, rect.height, true)
        : clampView(viewport, rect.width, rect.height))
      : viewport
    viewportRef.current = boundedViewport
    // The Fit width floor only lasts while the view stays below the cover scale.
    if (fitWidthFloorRef.current !== null && rect && boundedViewport.scale >= getCoverScale(rect.width, rect.height, sheetBoundsRef.current)) fitWidthFloorRef.current = null
    setZoomPercent(Math.round(boundedViewport.scale * 100))
    if (gesture) {
      // Pinch and pan: at most one cheap frame per display frame, then one sharp redraw when the fingers settle.
      viewportGestureRef.current = true
      if (gestureSettleTimerRef.current !== null) window.clearTimeout(gestureSettleTimerRef.current)
      gestureSettleTimerRef.current = window.setTimeout(() => {
        gestureSettleTimerRef.current = null
        settleViewportGesture()
      }, GESTURE_SETTLE_MS)
      scheduleRender()
      return
    }
    if (skipRender) { activateByView(); return } // edge auto-pan: the caller redraws once after its own move
    if (!activateByView()) renderAll()
  }

  const applyViewportRef = useRef(applyViewport)
  applyViewportRef.current = applyViewport

  // Wheel pan / Ctrl + wheel zoom, Space held for pan. The wheel listener is not passive so the page does not scroll or zoom.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const anyGestureBusy = () => activeQuickRef.current !== null || activeMarqueeRef.current !== null || activePointerRef.current !== null || activeConnectorRef.current !== null || activeDragRef.current !== null || activeResizeRef.current !== null || activeRotateRef.current !== null || activeEndpointRef.current !== null || activeDividerRef.current !== null || activeLassoRef.current !== null || lassoDragRef.current !== null || mousePanRef.current !== null
    const setPanCursor = () => applyCursorRef.current()
    const onWheel = (event: WheelEvent) => {
      if (inputModeRef.current !== 'desktop') return
      event.preventDefault()
      if (anyGestureBusy() || touchNav.touchCount() > 0) return
      clickPairRef.current = null
      const rect = canvas.getBoundingClientRect()
      const zoomAllowed = !navigationSettingsRef.current.zoomLocked
      if (event.ctrlKey && !zoomAllowed) return
      const next = wheelViewport(viewportRef.current, event, { x: event.clientX - rect.left, y: event.clientY - rect.top }, rect.height, zoomAllowed)
      if (next !== viewportRef.current) applyViewportRef.current(next, true)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (!spaceIsPanKey(event.key, target?.tagName ?? 'BODY', Boolean(target?.isContentEditable), inputModeRef.current)) return
      if (textEditorRef.current) return
      event.preventDefault()
      spaceHeldRef.current = true
      setPanCursor()
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== ' ') return
      spaceHeldRef.current = false
      setPanCursor()
    }
    const onBlur = () => { spaceHeldRef.current = false; setPanCursor() }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      canvas.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const scheduleRender = useCallback(() => {
    const diagnostics = performanceDiagnosticsRef.current
    const alreadyPending = frameRef.current !== null
    if (diagnostics?.isCapturing()) diagnostics.recordFrameRequest(performance.now(), alreadyPending)
    if (alreadyPending) return
    frameRef.current = requestAnimationFrame((frameTimestamp) => {
      frameRef.current = null
      if (diagnostics?.isCapturing()) diagnostics.recordFrameCallback(frameTimestamp)
      if (DRAW_READOUT_ENABLED && activeStrokeRef.current) {
        const drawStartedAt = performance.now()
        renderAll()
        frameRecorderRef.current.frame(frameTimestamp, performance.now() - drawStartedAt)
        return
      }
      renderAll()
    })
  }, [renderAll])

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const dpr = canvasPixelRatio()
    canvas.width = Math.round(rect.width * dpr)
    canvas.height = Math.round(rect.height * dpr)
    if (!initialViewDoneRef.current && rect.width > 0 && rect.height > 0) {
      initialViewDoneRef.current = true
      viewportRef.current = getInitialViewport(rect.width, rect.height, sheetHeightRef.current, sheetWidthRef.current, isFixedPageSize(pageSpecRef.current.size))
    }
    viewportRef.current = clampView(viewportRef.current, rect.width, rect.height)
    setZoomPercent(Math.round(viewportRef.current.scale * 100))
    if (textEditorRef.current) setTextEditor({ ...textEditorRef.current })
    const ctx = canvas.getContext('2d', MAIN_CANVAS_OPTIONS) as CanvasRenderingContext2D | null
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    renderAll()
  }, [renderAll])

  useEffect(() => {
    resizeCanvas()
    const observer = new ResizeObserver(resizeCanvas)
    if (canvasRef.current) observer.observe(canvasRef.current)
    window.addEventListener('orientationchange', resizeCanvas)
    return () => {
      observer.disconnect()
      window.removeEventListener('orientationchange', resizeCanvas)
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
      if (springFrameRef.current !== null) cancelAnimationFrame(springFrameRef.current)
      if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current)
      if (minimapIdleTimerRef.current !== null) window.clearTimeout(minimapIdleTimerRef.current)
    }
  }, [resizeCanvas])

  useEffect(() => {
    renderAll()
  }, [navigatorMinimized, renderAll])

  // The map box grows with the page; redraw it once the new size is laid out.
  useEffect(() => {
    renderNavigator(true)
  }, [renderNavigator, sheetHeight, sheetWidth])

  useEffect(() => {
    saveStrokeDisplayMode(strokeDisplayMode)
    renderAll()
  }, [renderAll, strokeDisplayMode])

  useEffect(() => {
    savePageTemplate(pageTemplate)
    renderAll()
    scheduleAutosave()
  }, [pageTemplate, renderAll])

  useEffect(() => {
    historyCacheRef.current = null
    renderAll()
    scheduleAutosave()
  }, [sketchy, renderAll])

  useEffect(() => {
    savePageSpacing(pageSpacing)
    renderAll()
    scheduleAutosave()
  }, [pageSpacing, renderAll])

  useEffect(() => {
    savePageBackground(pageBackground)
    renderAll()
    scheduleAutosave()
  }, [pageBackground, renderAll])

  useEffect(() => {
    historyCacheRef.current = null
    renderAll()
    scheduleAutosave()
  }, [board, pageCanvas, pageSpec, renderAll])

  // The page layout (and present mode, which shows one page at a time) changes what is drawn around the page: drop the saved picture, hold the view to the right limits, redraw.
  const layoutEffectSeenRef = useRef<{ scroll: boolean; present: boolean } | null>(null)
  useEffect(() => {
    const seen = layoutEffectSeenRef.current
    layoutEffectSeenRef.current = { scroll: pageLayout === 'scroll', present: presentMode }
    // Separate pages show one page either way, so toggling present mode there changes nothing drawn: no redraw, no autosave.
    if (seen && !seen.scroll && pageLayout !== 'scroll' && seen.present !== presentMode) return
    historyCacheRef.current = null
    stackTransformRef.current = ''
    const rect = canvasRef.current?.getBoundingClientRect()
    if (rect && rect.width > 0 && rect.height > 0) viewportRef.current = clampView(viewportRef.current, rect.width, rect.height)
    renderAllRef.current()
    scheduleAutosave()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageLayout, presentMode])

  // Mark strength and lane settings only change the sheet layer, the minimap and exports: no ink is redrawn and nothing is an undo step.
  useEffect(() => {
    renderAll()
    scheduleAutosave()
  }, [pageMarks, pageLanes, renderAll])


  useEffect(() => {
    if (!PERFORMANCE_DIAGNOSTICS_ENABLED || !performanceDiagnosticsOpen) return
    const updateRows = () => {
      const diagnostics = performanceDiagnosticsRef.current
      setPerformanceRows(diagnostics?.snapshot() ?? [])
      setBrowserStallSummary(diagnostics?.browserStallSnapshot() ?? null)
    }
    updateRows()
    const timer = window.setInterval(() => {
      if (!performanceDiagnosticsRef.current?.isStrokeActive()) updateRows()
    }, 500)
    return () => window.clearInterval(timer)
  }, [performanceDiagnosticsOpen, performanceCaptureActive])

  useEffect(() => {
    if (!PERFORMANCE_DIAGNOSTICS_ENABLED || !performanceCaptureActive) return
    const diagnostics = performanceDiagnosticsRef.current
    if (!diagnostics || typeof PerformanceObserver === 'undefined') {
      diagnostics?.setLongTaskSupport(false)
      diagnostics?.setLongAnimationFrameSupport(false)
      return
    }

    const observers: PerformanceObserver[] = []
    const supportedTypes = PerformanceObserver.supportedEntryTypes ?? []
    const observe = (type: 'longtask' | 'long-animation-frame', record: (duration: number) => void) => {
      if (!supportedTypes.includes(type)) {
        if (type === 'longtask') diagnostics.setLongTaskSupport(false)
        else diagnostics.setLongAnimationFrameSupport(false)
        return
      }
      try {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) record(entry.duration)
        })
        observer.observe({ type, buffered: false })
        observers.push(observer)
        if (type === 'longtask') diagnostics.setLongTaskSupport(true)
        else diagnostics.setLongAnimationFrameSupport(true)
      } catch {
        if (type === 'longtask') diagnostics.setLongTaskSupport(false)
        else diagnostics.setLongAnimationFrameSupport(false)
      }
    }
    observe('longtask', (duration) => diagnostics.recordBrowserStall('longtask', duration))
    observe('long-animation-frame', (duration) => diagnostics.recordBrowserStall('long-animation-frame', duration))
    setBrowserStallSummary(diagnostics.browserStallSnapshot())
    return () => observers.forEach((observer) => observer.disconnect())
  }, [performanceCaptureActive])

  useEffect(() => {
    if (!eraserMenuOpen) return
    const updateEraserPopoverPosition = () => {
      const anchor = eraserControlRef.current?.getBoundingClientRect()
      if (!anchor) return
      const width = Math.min(258, Math.max(0, window.innerWidth - 24))
      const estimatedHeight = 250
      const left = Math.max(12, Math.min(window.innerWidth - width - 12, anchor.right - width))
      const belowTop = anchor.bottom + 12
      const top = belowTop + estimatedHeight <= window.innerHeight - 12
        ? belowTop
        : Math.max(12, anchor.top - estimatedHeight - 12)
      setEraserPopoverPosition({ left, top, width })
    }
    updateEraserPopoverPosition()
    const toolbar = toolbarRef.current
    toolbar?.addEventListener('scroll', updateEraserPopoverPosition, { passive: true })
    window.addEventListener('resize', updateEraserPopoverPosition)
    return () => {
      toolbar?.removeEventListener('scroll', updateEraserPopoverPosition)
      window.removeEventListener('resize', updateEraserPopoverPosition)
    }
  }, [eraserMenuOpen])

  useEffect(() => {
    if (optionsFor === null) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null
      if (target?.closest?.('.context-panel, .eraser-popover, .tool-dock')) return
      setOptionsFor(null)
    }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOptionsFor(null) }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [optionsFor])

  const getScreenPoint = (event: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      pressure: pointerPressure(event.pointerType, event.pressure),
    }
  }

  const getPoint = (event: React.PointerEvent<HTMLCanvasElement>): Point => screenToCanvasPoint(getScreenPoint(event), viewportRef.current)

  const getBoundedPoint = (event: React.PointerEvent<HTMLCanvasElement>): Point => clampPointToBounds(getPoint(event), workspaceBoundsRef.current)

  const startUmlToolboxDrag = <T extends HTMLElement,>(event: React.PointerEvent<T>) => {
    event.stopPropagation()
    const toolbox = umlToolboxRef.current
    if (!toolbox) return
    const bounds = toolbox.getBoundingClientRect()
    suppressMinimizedToolboxClickRef.current = false
    umlToolboxDragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, left: bounds.left, top: bounds.top, moved: false }
    setUmlToolboxPosition({ left: bounds.left, top: bounds.top })
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const moveUmlToolbox = <T extends HTMLElement,>(event: React.PointerEvent<T>) => {
    const drag = umlToolboxDragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    event.preventDefault()
    event.stopPropagation()
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) >= 4) drag.moved = true
    const bounds = umlToolboxRef.current?.getBoundingClientRect()
    const width = bounds?.width ?? 168
    const height = bounds?.height ?? 320
    const left = Math.max(8, Math.min(window.innerWidth - width - 8, drag.left + event.clientX - drag.startX))
    const top = Math.max(8, Math.min(window.innerHeight - height - 8, drag.top + event.clientY - drag.startY))
    setUmlToolboxPosition({ left, top })
  }

  const endUmlToolboxDrag = <T extends HTMLElement,>(event: React.PointerEvent<T>) => {
    if (umlToolboxDragRef.current?.pointerId !== event.pointerId) return
    event.stopPropagation()
    suppressMinimizedToolboxClickRef.current = umlToolboxMinimized && umlToolboxDragRef.current.moved
    umlToolboxDragRef.current = null
  }

  const restoreUmlToolbox = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    if (suppressMinimizedToolboxClickRef.current) {
      suppressMinimizedToolboxClickRef.current = false
      event.preventDefault()
      return
    }
    setUmlToolboxMinimized(false)
  }

  const selectUmlConnectorTool = (relationshipType: ConnectorRelationshipType) => {
    setTextMode(false); setClassMode(false)
    setUmlConnectorType(relationshipType)
    setConnectorMode(false)
    setShapeMode(false); setShapeTool(null)
    setSelectionMode(false)
    setLassoMode(false)
    setEraser(false)
    setEraserMenuOpen(false)
    clearLassoSelection()
  }

  const translateWithinWorkspace = (items: CanvasItem[], keys: Set<string>, dx: number, dy: number): CanvasItem[] => {
    const bounds = getCanvasSelectionBounds(routeConnectors(items), keys)
    if (!bounds) return translateSelectedItems(items, keys, dx, dy)
    const translation = clampTranslationToBounds(bounds, dx, dy, workspaceBoundsRef.current)
    return translateSelectedItems(items, keys, translation.dx, translation.dy)
  }

  const snapConnectorEndpointWithinWorkspace = (point: Point) => {
    const snapped = snapConnectorEndpoint(point, strokesRef.current, CONNECTOR_SNAP_TOLERANCE / viewportRef.current.scale, inputModeRef.current === 'desktop')
    return snapped && isPointWithinBounds(snapped.point, workspaceBoundsRef.current) ? snapped : null
  }
  /**
   * Sets both ends of the Arrow / Line connector being drawn. Desktop: an end inside a box (not on or near the outline) attaches to the
   * middle of the side facing the other end, the same rule as the pen (facingSideSnap); other ends keep the snap they have.
   */
  const placeConnectorEnds = (gesture: NonNullable<typeof activeConnectorRef.current>, rawEnd: Point) => {
    let endSnap = snapConnectorEndpointWithinWorkspace(rawEnd)
    let startSnap = gesture.snappedStart ?? null
    if (inputModeRef.current === 'desktop' && gesture.rawStart) {
      const boxes = strokesRef.current.filter((item): item is RectangleObject => item.kind === 'rectangle')
      const facedStart = facingSideSnap(boxes, startSnap, gesture.rawStart, rawEnd, FACING_SIDE_INSET_PX / viewportRef.current.scale)
      const facedEnd = facingSideSnap(boxes, endSnap, rawEnd, gesture.rawStart, FACING_SIDE_INSET_PX / viewportRef.current.scale)
      if (facedStart && isPointWithinBounds(facedStart.point, workspaceBoundsRef.current)) startSnap = facedStart
      if (facedEnd && isPointWithinBounds(facedEnd.point, workspaceBoundsRef.current)) endSnap = facedEnd
    }
    gesture.start = startSnap?.point ?? gesture.rawStart ?? gesture.start
    gesture.startAttachment = startSnap?.attachment
    gesture.end = endSnap?.point ?? rawEnd
    gesture.endAttachment = endSnap?.attachment
  }

  const fitCanvasView = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    applyViewport({ scale: getCoverScale(rect.width, rect.height, sheetBoundsRef.current), offsetX: 0, offsetY: 0 })
  }

  const openAtDefaultView = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    applyViewport(getInitialViewport(rect.width, rect.height, sheetHeightRef.current, sheetWidthRef.current, isFixedPageSize(pageSpecRef.current.size)))
  }

  /** A new notebook starter: fit the page width with the top of page 1 in view, so its heading is on screen (a plain new diagram keeps the centred view). */
  const openAtPageTop = () => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || rect.height <= 0) return
    const fitted = fitWidthViewport({ scale: 1, offsetX: 0, offsetY: 0 }, rect.width, sheetBoundsRef.current, DESK_MARGIN_PX)
    fitWidthFloorRef.current = fitted.scale
    applyViewport(fitted)
  }

  const fitDrawingView = () => {
    if (navigationSettingsRef.current.zoomLocked) return
    const canvas = canvasRef.current
    if (!canvas) return
    const bounds = selectionBoundsWithEndLabels(routeConnectors(strokesRef.current), new Set(strokesRef.current.map(canvasItemKey)))
    if (!bounds) {
      fitCanvasView()
      return
    }
    const rect = canvas.getBoundingClientRect()
    applyViewport(fitViewportToBounds(bounds, rect.width, rect.height, 48))
  }

  /** Desktop Shift+2: fit the selection with padding (zoom clamped to the limits). With nothing selected, do nothing. */
  const zoomToSelection = (): boolean => {
    if (navigationSettingsRef.current.zoomLocked) return false
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return false
    const keys = currentSelectionKeys()
    if (keys.size === 0) return false
    const bounds = selectionBoundsWithEndLabels(routeConnectors(strokesRef.current), keys)
    if (!bounds) return false
    applyViewport(fitViewportToBoundsInset(bounds, rect.width, rect.height, DESKTOP_FIT_INSETS, 2))
    return true
  }

  /** Desktop Shift+1: fit the whole drawing into the area clear of the panel and dock, never above 100%. */
  const zoomToFitDesktop = () => {
    if (navigationSettingsRef.current.zoomLocked) return
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    const bounds = selectionBoundsWithEndLabels(routeConnectors(strokesRef.current), new Set(strokesRef.current.map(canvasItemKey)))
    if (!bounds) {
      fitCanvasView()
      return
    }
    applyViewport(fitViewportToBoundsInset(bounds, rect.width, rect.height, DESKTOP_FIT_INSETS, 1))
  }

  /** Fit page (Shift+3, the zoom menu, the palette): the whole sheet of the diagram's page size on screen. Desktop keeps it clear of the panel and dock. */
  const fitPageView = () => {
    if (navigationSettingsRef.current.zoomLocked) return
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || rect.height <= 0) return
    const sheet = sheetBoundsRef.current
    applyViewport(inputModeRef.current === 'desktop'
      ? fitViewportToBoundsInset(sheet, rect.width, rect.height, DESKTOP_FIT_INSETS, 2)
      : fitViewportToBounds(sheet, rect.width, rect.height, 24))
  }

  /** Fit width (Shift+4, the zoom menu, the palette): the page width plus the desk margin fills the window; the top of the view stays. */
  const fitWidthView = () => {
    if (navigationSettingsRef.current.zoomLocked) return
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || rect.height <= 0) return
    const fitted = fitWidthViewport(viewportRef.current, rect.width, sheetBoundsRef.current, DESK_MARGIN_PX)
    fitWidthFloorRef.current = fitted.scale
    applyViewport(fitted)
  }

  /** Desktop Ctrl+0 and the % readout: 100% zoom around the centre of the current view. */
  const zoomToActualSize = () => {
    if (navigationSettingsRef.current.zoomLocked) return
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    const viewport = viewportRef.current
    const center = { x: rect.width / 2, y: rect.height / 2, pressure: 1 }
    const anchor = screenToCanvasPoint(center, viewport)
    applyViewport({ scale: DEFAULT_ZOOM, offsetX: center.x - anchor.x * DEFAULT_ZOOM, offsetY: center.y - anchor.y * DEFAULT_ZOOM })
  }

  /** Zoom menu level: the given percentage around the centre of the current view. */
  const zoomToPercent = (percent: number) => {
    if (navigationSettingsRef.current.zoomLocked) return
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    const viewport = viewportRef.current
    const scale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, percent / 100))
    const center = { x: rect.width / 2, y: rect.height / 2, pressure: 1 }
    const anchor = screenToCanvasPoint(center, viewport)
    applyViewport({ scale, offsetX: center.x - anchor.x * scale, offsetY: center.y - anchor.y * scale })
  }

  /** Applies a choice from the zoom menu on the % readout, reusing the Shift+1 / Shift+2 handlers (the tablet fits the drawing with the plain fit). */
  const applyZoomChoice = (choice: ZoomMenuChoice) => {
    if (choice.kind === 'level') zoomToPercent(choice.percent)
    else if (choice.kind === 'fitDrawing') { if (inputMode === 'desktop') zoomToFitDesktop(); else fitDrawingView() }
    else if (choice.kind === 'fitPage') fitPageView()
    else if (choice.kind === 'fitWidth') fitWidthView()
    else zoomToSelection()
  }

  const resetView = () => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    applyViewport({ scale: DEFAULT_ZOOM, offsetX: rect.width / 2 - sheetWidthRef.current / 2 * DEFAULT_ZOOM, offsetY: rect.height / 2 - (isFixedPageSize(pageSpecRef.current.size) ? Math.min(sheetHeightRef.current, sheetWidthRef.current * 0.6) : SHEET_MIN_HEIGHT) / 2 * DEFAULT_ZOOM })
  }

  const getMinimapCanvasPoint = (event: React.PointerEvent<HTMLCanvasElement>, geometry: MinimapGeometry): Point => {
    const rect = event.currentTarget.getBoundingClientRect()
    return minimapToCanvasPoint({ x: event.clientX - rect.left, y: event.clientY - rect.top, pressure: 1 }, geometry)
  }

  const jumpToMinimapPoint = (point: Point, bounds: ViewBounds) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    applyViewport(centerViewportOnPoint(viewportRef.current, point, rect.width, rect.height, bounds))
  }

  const onMinimapPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const rect = event.currentTarget.getBoundingClientRect()
    const bounds = getCurrentMinimapBounds()
    const geometry = getMinimapGeometry(rect.width, rect.height, bounds)
    minimapDragPointerRef.current = { pointerId: event.pointerId, bounds, geometry }
    event.currentTarget.setPointerCapture(event.pointerId)
    jumpToMinimapPoint(getMinimapCanvasPoint(event, geometry), bounds)
  }

  const onMinimapPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = minimapDragPointerRef.current
    if (drag?.pointerId !== event.pointerId) return
    event.preventDefault()
    event.stopPropagation()
    jumpToMinimapPoint(getMinimapCanvasPoint(event, drag.geometry), drag.bounds)
  }

  const onMinimapPointerEnd = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (minimapDragPointerRef.current?.pointerId === event.pointerId) {
      minimapDragPointerRef.current = null
      renderAll()
    }
  }

  const updateTouchPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const next = touchNav.move(event.pointerId, getScreenPoint(event), performance.now(), viewportRef.current)
    if (next) applyViewport(next, true)
  }

  const finishTouchPointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    // A cancelled pointer never counts as a tap. Only real touch pointers up can complete a two- or three-finger tap.
    if (event.type !== 'pointerup' || event.pointerType !== 'touch') { touchNav.up(event.pointerId); return }
    const tap = touchNav.up(event.pointerId, performance.now())
    if (!tap || !tapUndoRef.current) return
    // A tap under an open editor or panel must not undo: the editor would later commit its text as an orphan step.
    if (editingBlocksCanvas()) return
    if (tap.fingers === 2) { if (historyRef.current.canUndo) { undo(); showTapToast('Undo') } } else if (historyRef.current.canRedo) { redo(); showTapToast('Redo') }
  }

  const finishStroke = useCallback((pointerId: number) => {
    if (activePointerRef.current !== pointerId) return
    clearShapeHoldTimer()
    if (activeStrokeRef.current) {
      const pointCount = activeStrokeRef.current.points.length
      if (DRAW_READOUT_ENABLED) {
        const summary = frameRecorderRef.current.finish()
        if (summary && frameReadoutRef.current) frameReadoutRef.current.textContent = formatFrameSummary(summary)
      }
      const diagnostics = performanceDiagnosticsRef.current
      if (diagnostics?.isCapturing()) {
        diagnostics.finishStroke(pointCount, performance.now())
        if (performanceDiagnosticsOpen) {
          setPerformanceRows(diagnostics.snapshot())
          setBrowserStallSummary(diagnostics.browserStallSnapshot())
        }
      }
      saveHistory()
      let stroke = shapePreviewRef.current
      const inkBoxId = activeStrokeBoxRef.current
      if (!stroke && inkBoxId !== null) stroke = activeStrokeRef.current
      if (!stroke && shapeToolRef.current !== null) {
        stroke = activeStrokeRef.current
      } else if (!stroke && mouseGestureRef.current && !shapeMode) {
        // A mouse is often held still while the user thinks: no hold-to-snap for it (the Shapes tool still recognises shapes).
        stroke = activeStrokeRef.current
      } else if (!stroke) {
        const heldStroke = activeStrokeRef.current
        const heldForMs = performance.now() - lastSignificantMoveAtRef.current
        const heldLongEnough = heldForMs >= SHAPE_RECOGNITION_HOLD_MS
        const recognizedShape = shapeMode
          ? recognizeShape(heldStroke)
          : recognizeClosedShapeOnHold(heldStroke, heldForMs, nextRectangleIdRef.current) ?? heldStroke
        if (!shapeMode && recognizedShape.kind === 'rectangle') nextRectangleIdRef.current += 1
        stroke = recognizedShape.kind === 'rectangle' || (recognizedShape.kind === 'stroke' && recognizedShape.shape)
          ? recognizedShape
          : heldLongEnough ? recognizeLine(heldStroke) : heldStroke
        stroke = styleNewShape(stroke)
      }
      const lineTool = shapeToolRef.current === 'line' || shapeToolRef.current === 'arrow' ? shapeToolRef.current : null
      // Desktop Arrow tool with a mouse: a drag that starts or ends on a plain or HLD shape makes an attached arrow connector instead of a stroke.
      let arrowConnector: ConnectorObject | null = null
      let selectDesktopArrow = false // only the desktop Arrow tool selects its new connector; a pen connector leaves the tool and Shapes mode alone
      if (lineTool === 'arrow' && inputModeRef.current === 'desktop' && mouseGestureRef.current && stroke.kind === 'stroke' && !stroke.erase && stroke.points.length >= 2) {
        const first = stroke.points[0]
        const last = stroke.points[stroke.points.length - 1]
        if (Math.hypot(last.x - first.x, last.y - first.y) >= 4) {
          arrowConnector = arrowToolConnector(strokesRef.current, first, last, { id: nextConnectorIdRef.current, color: stroke.color, width: stroke.width, dash: lineDashDefaultRef.current === 'solid' ? undefined : lineDashDefaultRef.current }, CONNECTOR_SNAP_TOLERANCE / viewportRef.current.scale, FACING_SIDE_INSET_PX / viewportRef.current.scale)
          if (arrowConnector) { nextConnectorIdRef.current += 1; selectDesktopArrow = true }
        }
      }
      // Pen/touch: a recognized arrow (Shapes mode) or a hold-straightened line that lands on boxes becomes an attached connector (src/penConnector.ts).
      if (!arrowConnector && !lineTool && inkBoxId === null && stroke.kind === 'stroke' && !stroke.erase && (stroke.shape === 'arrow' || stroke.shape === 'line') && stroke.points.length === 2) {
        arrowConnector = penConnectorFor(strokesRef.current, stroke.shape, stroke.points[0], stroke.points[1], { id: nextConnectorIdRef.current, color: stroke.color, width: stroke.width, dash: stroke.dash }, CONNECTOR_SNAP_TOLERANCE / viewportRef.current.scale)
        if (arrowConnector) nextConnectorIdRef.current += 1
      }
      if (arrowConnector) {
        // handled below: the connector replaces the stroke
      } else if (lineTool && stroke.kind === 'stroke' && !stroke.erase) {
        // Straight line or arrow from the press point to the release point; a click without a drag adds nothing.
        const first = stroke.points[0]
        const last = stroke.points[stroke.points.length - 1]
        stroke = Math.hypot(last.x - first.x, last.y - first.y) < 4 ? { ...stroke, points: [first] } : { ...stroke, shape: lineTool, points: [first, last], ...(lineDashDefaultRef.current !== 'solid' ? { dash: lineDashDefaultRef.current } : {}) }
      } else if (stroke.kind === 'stroke' && STROKE_THINNING_ENABLED) stroke = thinStroke(stroke)
      const targetBox = inkBoxId !== null && stroke.kind === 'stroke'
        ? strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === inkBoxId && item.inkBox !== undefined)
        : undefined
      if (targetBox && stroke.kind === 'stroke') {
        // The box keeps its own ink: it is one item, so move, undo and erase treat box and writing together.
        const grown = addStrokeToInkBox(targetBox, stroke)
        // The box just written in comes to the front, so its grown area and ink are never hidden under a neighbouring box.
        strokesRef.current = [...strokesRef.current.filter((item) => item !== targetBox), grown]
      } else if (arrowConnector) {
        strokesRef.current.push(arrowConnector)
        if (selectDesktopArrow && !toolLockRef.current) selectNewConnectorRef.current(canvasItemKey(arrowConnector))
        if (selectDesktopArrow) maybeShowKeepToolTip()
      } else {
        strokesRef.current.push(stroke)
        if (stroke.kind === 'stroke' && stroke.erase) strokesRef.current = compactAfterErase(strokesRef.current, () => nextStrokeIdRef.current++)
      }
      setHasInk(true)
    }
    activeStrokeBoxRef.current = null
    activeStrokeRef.current = null
    predictedPointsRef.current = []
    activeConnectorRef.current = null
    shapePreviewRef.current = null
    activePointerRef.current = null
    activeDragRef.current = null
    holdAnchorRef.current = null
    lastSignificantMoveAtRef.current = 0
    scheduleRender()
  }, [performanceDiagnosticsOpen, scheduleRender, shapeMode])

  const appendStrokeSample = (pointerId: number, point: Point): boolean => {
    const stroke = activeStrokeRef.current
    if (!stroke) return false
    const previous = stroke.points[stroke.points.length - 1]
    const clippedPoint = clipSegmentToBounds(previous, point, sheetBoundsRef.current)
    if (clippedPoint && shouldAppendStrokeSample(previous, clippedPoint)) {
      stroke.points.push(clippedPoint)
      // The line and arrow tools show a straight segment from the press point while dragging.
      if (shapeToolRef.current === 'line' || shapeToolRef.current === 'arrow') stroke.points = [stroke.points[0], clippedPoint]
    }
    if (!isPointWithinBounds(point, workspaceBoundsRef.current)) {
      finishStroke(pointerId)
      return false
    }
    return true
  }

  /** A circle at the pen tip shows what the eraser will remove: it follows the pen while it hovers and while it erases. It is a plain element moved directly, so it costs no canvas redraw. */
  const hideEraserCursor = () => {
    const cursor = eraserCursorRef.current
    if (cursor) cursor.style.display = 'none'
  }
  const moveEraserCursor = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const cursor = eraserCursorRef.current
    if (!cursor) return
    const ringPointer = event.pointerType === 'pen' || (event.pointerType === 'mouse' && inputModeRef.current === 'desktop')
    if ((!eraser && !isPenButtonHeld(event)) || !ringPointer) {
      cursor.style.display = 'none'
      return
    }
    // Different looks: the stroke eraser is a round circle of its real width; the whole eraser is a small square with an X.
    cursor.classList.toggle('whole', objectEraser)
    const rect = event.currentTarget.getBoundingClientRect()
    const diameter = eraserCursorDiameter(eraserSize, viewportRef.current.scale, objectEraser)
    cursor.style.display = 'block'
    cursor.style.width = `${diameter}px`
    cursor.style.height = `${diameter}px`
    cursor.style.transform = `translate(${event.clientX - rect.left - diameter / 2}px, ${event.clientY - rect.top - diameter / 2}px)`
    // Lifting the pen away sends no event, so the circle also hides after a short quiet moment (never while the pen is erasing).
    if (eraserCursorTimerRef.current !== null) window.clearTimeout(eraserCursorTimerRef.current)
    eraserCursorTimerRef.current = window.setTimeout(() => {
      eraserCursorTimerRef.current = null
      if (activePointerRef.current === null && activeObjectEraserRef.current === null) hideEraserCursor()
    }, ERASER_CURSOR_QUIET_MS)
  }

  const showPenButtonState = (type: string, event: React.PointerEvent<HTMLCanvasElement>) => {
    const readout = penButtonReadoutRef.current
    if (readout && event.pointerType === 'pen') readout.textContent = describePenEvent(type, event.nativeEvent)
  }

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    showPenButtonState('down', event)
    // Any press ends a pending click pair unless it is the second plain click of one (decided below, once the press is known to start a gesture).
    const priorClickPair = clickPairRef.current
    clickPairRef.current = null
    lastPointerTypeRef.current = event.pointerType
    // A pen landing ends a mouse marquee still being dragged (the pen always wins over the mouse).
    if (event.pointerType === 'pen' && activeMarqueeRef.current) { activeMarqueeRef.current = null; renderAll() }
    moveEraserCursor(event)
    // A pen landing ends a finger's quick-connect press (the pen wins).
    if (event.pointerType === 'pen' && activeQuickRef.current?.pointerType === 'touch') cancelQuickConnectPress()
    // A pen landing cancels a connector handle gesture a finger owns (palm rejection: the pen wins).
    if (event.pointerType === 'pen' && activeEndpointRef.current?.pointerType === 'touch') cancelConnectorHandleGesture()
    if (event.pointerType === 'pen') touchNav.penDown()
    if (event.pointerType === 'touch') {
      event.preventDefault()
      const touchQuick = activeQuickRef.current?.pointerType === 'touch' ? activeQuickRef.current : null
      if (touchQuick) {
        // A second finger ends the button press (nothing is made) and both fingers go to navigation (pinch, three-finger pan).
        const firstId = touchQuick.pointerId
        const firstStart = touchQuick.startScreen
        cancelQuickConnectPress()
        touchNav.down(firstId, firstStart, performance.now())
        touchNav.cancelTap()
      } else if (selectionMode && !laserModeRef.current && touchNav.touchCount() === 0 && startQuickConnectPress(event, getPoint(event))) {
        // A lone finger on a quick-connect button (tablet Select, one plain or HLD box selected): a tap makes the connected box; it is never navigation.
        return
      }
      const touchHandle = activeEndpointRef.current?.pointerType === 'touch' ? activeEndpointRef.current : null
      if (touchHandle) {
        // A second finger ends the handle drag (originals restored, no history step) and both fingers go to navigation (pinch, three-finger pan).
        const firstId = touchHandle.pointerId
        const firstStart = touchHandle.startScreen
        cancelConnectorHandleGesture()
        touchNav.down(firstId, firstStart, performance.now())
        touchNav.cancelTap() // the cancelled handle drag must not turn into an undo
      } else if (touchNav.touchCount() === 0 && activeEndpointRef.current === null && !touchNav.penNear(performance.now()) && startConnectorHandleGesture(event, getPoint(event))) {
        // A single finger on a handle of the selected connector drags it (Select / lasso) when no pen is near or down; every other touch is navigation.
        return
      }
      event.currentTarget.setPointerCapture(event.pointerId)
      touchNav.down(event.pointerId, getScreenPoint(event), performance.now())
      // Laser: one finger draws the trail; a second finger ends it and both fingers go to navigation (pinch, three-finger pan).
      if (laserModeRef.current) {
        const laserAction = laserOnTouchDown(laserPointerRef.current === null ? null : laserPointerTypeRef.current, touchNav.touchCount(), touchNav.penNear(performance.now()))
        if (laserAction === 'start') { laserPointerRef.current = event.pointerId; laserPointerTypeRef.current = 'touch'; pushLaserPoints([event]) } else if (laserAction === 'clear') { laserPointerRef.current = null; laserPointerTypeRef.current = null }
      }
      return
    }
    const penGestureActive = activePointerRef.current !== null || activeConnectorRef.current !== null || activeDragRef.current !== null || activeResizeRef.current !== null || activeRotateRef.current !== null || activeEndpointRef.current !== null || activeDividerRef.current !== null || activeLassoRef.current !== null || lassoDragRef.current !== null || activeQuickRef.current !== null
    const anyGestureActive = penGestureActive || textTapRef.current !== null || classTapRef.current !== null || activeObjectEraserRef.current !== null || minimapDragPointerRef.current !== null || umlToolboxDragRef.current !== null || mousePanRef.current !== null || activeMarqueeRef.current !== null
    if (startsMousePan(event.pointerType, event.button, inputModeRef.current, spaceHeldRef.current)) {
      // Middle button, or Space + left button: drag the view instead of using a tool. Refused while any other gesture or finger is active.
      if (anyGestureActive || mousePanRef.current !== null || touchNav.touchCount() > 0) return
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      finishSpringBackNow()
      if (textEditorRef.current) commitTextEditor()
      mousePanRef.current = { pointerId: event.pointerId, start: getScreenPoint(event), startViewport: viewportRef.current }
      touchNav.mouseDown()
      event.currentTarget.style.cursor = 'grabbing'
      return
    }
    // Laser pointer: handled before any drawing, selection or editing logic, and only while the laser is on. Pen and mouse (main button) draw the trail; touch is handled in the touch branch above.
    if (laserModeRef.current && (event.pointerType === 'pen' || (event.pointerType === 'mouse' && event.button === 0))) {
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      if (event.pointerType === 'mouse') touchNav.mouseDown()
      laserPointerRef.current = event.pointerId
      laserPointerTypeRef.current = event.pointerType
      pushLaserPoints([event])
      return
    }
    if (!canStartCanvasGesture(event.pointerType, event.button, inputModeRef.current, penGestureActive, anyGestureActive, touchNav.touchCount() > 0)) return
    mouseGestureRef.current = event.pointerType === 'mouse'
    if (mouseGestureRef.current) touchNav.mouseDown()
    lastNudgeAtRef.current = null
    event.preventDefault()
    finishSpringBackNow()
    // Vertical scroll layout: a pen or primary mouse press on another page's band makes that page active first (the view shifts so nothing moves),
    // then the press carries on below and lands on it. Touch stays navigation. Refs are synchronous, so the stroke / click is not lost.
    if (scrollLayoutOn() && (event.pointerType === 'pen' || (event.pointerType === 'mouse' && event.button === 0))) {
      const pressed = getPoint(event)
      const pressedPage = pageIndexAtY(pressed.y, pageIndexRef.current, pagesRef.current.length, sheetHeightRef.current, stackStrideNow())
      if (pressedPage !== pageIndexRef.current) switchStackPage(pressedPage, false)
      if (stackRetryRef.current !== null) { window.clearTimeout(stackRetryRef.current); stackRetryRef.current = null }
      pinnedStackPageRef.current = pageIndexRef.current
    }
    const rawPoint = getPoint(event)
    // The desk around the page is not writable: a pen landing there does nothing.
    if (!isPointWithinBounds(rawPoint, sheetBoundsRef.current)) return
    const point = getBoundedPoint(event)
    // Holding the S Pen button turns this stroke into an erase with the eraser used last (mode and size); letting go goes back to the pen.
    const buttonErase = !eraser && isPenButtonHeld(event.nativeEvent)
    penButtonEraseRef.current = buttonErase
    if (textEditorRef.current) commitTextEditor()
    if (event.pointerType === 'mouse' && inputModeRef.current === 'desktop' && event.button === 0 && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
      const { pair, continued } = clickPairOnDown(priorClickPair, { x: event.clientX, y: event.clientY, at: performance.now(), context: `${pageIndexRef.current}:${clickToolName()}:${viewportRef.current.scale}:${viewportRef.current.offsetX}:${viewportRef.current.offsetY}` })
      clickPairRef.current = pair
      if (!continued) clickBeforeRef.current = { items: strokesRef.current.slice(), history: historyRef.current.capture(), owner: historyRef.current }
    }
    if (event.pointerType === 'mouse') setMouseHover(null)
    if (selectionMode && startQuickConnectPress(event, point)) return
    if ((selectionMode || lassoMode) && (event.pointerType !== 'mouse' || event.button === 0) && startConnectorHandleGesture(event, point)) return
    if (event.pointerType === 'mouse' && inputModeRef.current === 'desktop') {
      if (event.shiftKey && !eraser) {
        // Shift + click adds or removes one item (a stroke too) without starting anything else,
        // except on a resize handle of the current selection: Shift held before grabbing a corner keeps proportions (round 10).
        const shiftHit = shiftPressOnSelectionHandle(point) ? null : shiftClickTarget(routeConnectors(strokesRef.current), point, viewportRef.current.scale)
        if (shiftHit) {
          applySelectionState(normalizeSelection(toggleGroupKeys(strokesRef.current, selectionKeysWithBox(), shiftHit.key)))
          return
        }
      }
      // Desktop: a left click selects the box, connector or text under it with any tool but the eraser, and dragging moves it.
      const clicked = clickSelectTarget(routeConnectors(strokesRef.current), point, viewportRef.current.scale, clickToolName(), selectedKeysRef.current.size > 0, selectedRectangleIdRef.current, event.altKey)
      if (clicked && selectedKeysRef.current.size > 1 && selectedKeysRef.current.has(clicked.key)) {
        // Pressing on a member of a group selection moves the whole group.
        startGroupDrag(event, point)
        return
      }
      const clickedItem = clicked ? selectHitTarget(clicked) : null
      if (clicked && clickedItem && selectedKeysRef.current.size > 1 && selectedKeysRef.current.has(clicked.key)) {
        // The click selected a whole group: dragging it moves every member.
        startGroupDrag(event, point)
        return
      }
      if (clicked && clickedItem) {
        event.currentTarget.setPointerCapture(event.pointerId)
        activeDragRef.current = { pointerId: event.pointerId, itemKey: clicked.key, start: point, originalItems: strokesRef.current.slice(), moved: false, editTextId: null, editClassBoxId: null, ...(duplicatePress(event) ? { duplicate: true } : {}) }
        return
      }
    }
    const boxShape = shapeTool === 'rectangle' || shapeTool === 'diamond' || shapeTool === 'ellipse' ? shapeTool : null
    if (boxShape) {
      // Press where the shape starts and drag to size it (Shift keeps it square); a plain click makes a default-sized shape.
      event.currentTarget.setPointerCapture(event.pointerId)
      saveHistory()
      // Snap to grid (Desktop mouse): the new shape starts on a grid point.
      const createGrid = gridActive(event)
      const startPoint = createGrid !== null ? snapPoint(point, createGrid, gridLattice()) : point
      const startX = startPoint.x
      const startY = startPoint.y
      const plainBox = createShapeBox(nextRectangleIdRef.current++, point.x, point.y, 4, 4, color, width, boxShape)
      const gridBox = createGrid !== null ? { ...plainBox, x: startX, y: startY } : plainBox
      const dashedBox = lineDashDefaultRef.current !== 'solid' ? { ...gridBox, dash: lineDashDefaultRef.current } : gridBox
      const styledBox = styleNewShape(dashedBox)
      const box = sketchyRef.current ? withSketchSeed(styledBox) : styledBox
      strokesRef.current.push(box)
      setHasInk(true)
      activeResizeRef.current = {
        pointerId: event.pointerId,
        rectangleId: box.id,
        selectedKeys: null,
        handle: 'se',
        start: { x: box.x + box.width, y: box.y + box.height, pressure: 1 },
        originalBounds: { x: box.x, y: box.y, width: box.width, height: box.height },
        originalItems: strokesRef.current.slice(),
        moved: false,
        created: true,
      }
      renderAll()
      return
    }
    if (textMode) {
      event.currentTarget.setPointerCapture(event.pointerId)
      textTapRef.current = { pointerId: event.pointerId, point }
      return
    }
    if (classMode && inkClassTool) {
      // Press where the box's top-left corner goes, then drag to size it; a plain tap makes a default-sized box.
      event.currentTarget.setPointerCapture(event.pointerId)
      saveHistory()
      const classGrid = gridActive(event)
      const boxPoint = classGrid !== null ? snapPoint(point, classGrid, gridLattice()) : point
      const boxX = boxPoint.x
      const boxY = boxPoint.y
      const newBox = hldShapeTool
        ? styleNewShape(createHldShape(nextRectangleIdRef.current++, boxX, boxY, INK_BOX_MIN_WIDTH, INK_BOX_MIN_HEIGHT, color, CLASS_BOX_DEFAULT_STROKE_WIDTH, hldShapeTool))
        : createInkClassBox(nextRectangleIdRef.current++, boxX, boxY, INK_BOX_MIN_WIDTH, INK_BOX_MIN_HEIGHT, color, CLASS_BOX_DEFAULT_STROKE_WIDTH)
      const box = sketchyRef.current ? withSketchSeed(newBox) : newBox
      strokesRef.current.push(box)
      setHasInk(true)
      activeResizeRef.current = {
        pointerId: event.pointerId,
        rectangleId: box.id,
        selectedKeys: null,
        handle: 'se',
        start: { x: box.x + box.width, y: box.y + box.height, pressure: 1 },
        originalBounds: { x: box.x, y: box.y, width: box.width, height: box.height },
        originalItems: strokesRef.current.slice(),
        moved: false,
        created: true,
      }
      renderAll()
      return
    }
    if (classMode) {
      event.currentTarget.setPointerCapture(event.pointerId)
      classTapRef.current = { pointerId: event.pointerId, point }
      return
    }
    if (connectorMode || umlConnectorType !== null) {
      event.currentTarget.setPointerCapture(event.pointerId)
      const snappedStart = snapConnectorEndpointWithinWorkspace(point)
      activeConnectorRef.current = {
        pointerId: event.pointerId,
        start: snappedStart?.point ?? point,
        end: point,
        relationshipType: umlConnectorType ?? 'association',
        startAttachment: snappedStart?.attachment,
        rawStart: point,
        snappedStart,
      }
      renderAll()
      return
    }
    if (selectionMode || lassoMode) {
      const rotating = soleRotatable()
      if (rotating && hitRotateHandle(rotating, point, viewportRef.current.scale)) {
        event.currentTarget.setPointerCapture(event.pointerId)
        activeRotateRef.current = { pointerId: event.pointerId, key: canvasItemKey(rotating), originalItems: strokesRef.current.slice(), moved: false }
        return
      }
    }
    if (lassoMode) {
      const selectedItems = routeConnectors(strokesRef.current).filter((item) => selectedKeysRef.current.has(canvasItemKey(item)))
      const singleSelectedRectangle = selectedItems.length === 1 && selectedItems[0].kind === 'rectangle' ? selectedItems[0] : null
      const selectedBounds = singleSelectedRectangle
        ? { x: singleSelectedRectangle.x, y: singleSelectedRectangle.y, width: singleSelectedRectangle.width, height: singleSelectedRectangle.height }
        : (selectedItems.length > 1 || (selectedItems.length === 1 && selectedItems[0].kind === 'text') || (selectedItems.length === 1 && selectedItems[0].kind === 'code')) ? getCanvasSelectionBounds(routeConnectors(strokesRef.current), selectedKeysRef.current) : null
      const resizeHandle = selectedBounds ? hitTestRectangleResizeHandle(selectedBounds, point, 14 / viewportRef.current.scale) : null
      if (selectedBounds && resizeHandle) {
        event.currentTarget.setPointerCapture(event.pointerId)
        activeResizeRef.current = {
          pointerId: event.pointerId,
          rectangleId: singleSelectedRectangle?.id ?? null,
          selectedKeys: singleSelectedRectangle ? null : new Set(selectedKeysRef.current),
          handle: resizeHandle,
          start: point,
          originalBounds: { ...selectedBounds },
          originalItems: strokesRef.current.slice(),
          moved: false,
        }
        return
      }
      const lassoInkBox = singleSelectedRectangle?.inkBox ? singleSelectedRectangle : null
      if (lassoInkBox && hitInkBoxMoveGrip(lassoInkBox, point, viewportRef.current.scale)) {
        event.currentTarget.setPointerCapture(event.pointerId)
        lassoDragRef.current = { pointerId: event.pointerId, start: point, keys: new Set(selectedKeysRef.current), originalItems: strokesRef.current.slice(), moved: false }
        return
      }
      const lassoDividerHit = lassoInkBox ? hitInkBoxDivider(lassoInkBox, point, 14 / viewportRef.current.scale) : null
      if (lassoInkBox && lassoDividerHit) {
        event.currentTarget.setPointerCapture(event.pointerId)
        activeDividerRef.current = { pointerId: event.pointerId, rectangleId: lassoInkBox.id, which: lassoDividerHit, originalItems: strokesRef.current.slice(), moved: false }
        return
      }
      const hitSelected = [...selectedItems].reverse().some((item) => itemHitTest(item, point, 12 / viewportRef.current.scale))
      if (selectedKeysRef.current.size > 0 && hitSelected) {
        event.currentTarget.setPointerCapture(event.pointerId)
        lassoDragRef.current = {
          pointerId: event.pointerId,
          start: point,
          keys: new Set(selectedKeysRef.current),
          originalItems: strokesRef.current.slice(),
          moved: false,
        }
        return
      }
      event.currentTarget.setPointerCapture(event.pointerId)
      activeLassoRef.current = { pointerId: event.pointerId, points: [point] }
      renderAll()
      return
    }
    if (selectionMode) {
      const soleTextKey = selectedKeysRef.current.size === 1 ? [...selectedKeysRef.current][0] : null
      if (selectedKeysRef.current.size > 1 || soleTextKey?.startsWith('text:') || soleTextKey?.startsWith('code:')) {
        // A group selection (Shift + click, marquee, Select all): its handles resize it and pressing a member moves it, as with the lasso.
        const routed = routeConnectors(strokesRef.current)
        const groupBounds = getCanvasSelectionBounds(routed, selectedKeysRef.current)
        const groupHandle = groupBounds ? hitTestRectangleResizeHandle(groupBounds, point, 14 / viewportRef.current.scale) : null
        if (groupBounds && groupHandle) {
          event.currentTarget.setPointerCapture(event.pointerId)
          activeResizeRef.current = { pointerId: event.pointerId, rectangleId: null, selectedKeys: new Set(selectedKeysRef.current), handle: groupHandle, start: point, originalBounds: { ...groupBounds }, originalItems: strokesRef.current.slice(), moved: false }
          return
        }
        if (selectedKeysRef.current.size > 1 && routed.some((item) => selectedKeysRef.current.has(canvasItemKey(item)) && itemHitTest(item, point, 12 / viewportRef.current.scale))) {
          startGroupDrag(event, point)
          return
        }
      }
      // Alt + click with the mouse looks through code blocks, so a shape or label under a block can still be reached.
      const passThroughCode = event.altKey && event.pointerType === 'mouse' && inputModeRef.current === 'desktop'
      if (event.pointerType === 'mouse' && inputModeRef.current === 'desktop' && !hitTarget(routeConnectors(strokesRef.current), point, viewportRef.current.scale, passThroughCode)) {
        // Empty space with the mouse: a marquee (Shift keeps the old selection); released, it selects what is fully inside.
        const before = selectionKeysWithBox()
        const base = event.shiftKey ? before : new Set<string>()
        if (!event.shiftKey) applySelectionState({ keys: [], rectangleId: null })
        event.currentTarget.setPointerCapture(event.pointerId)
        activeMarqueeRef.current = { pointerId: event.pointerId, start: point, current: point, shift: event.shiftKey, base, before }
        return
      }
      const currentlySelectedRectangle = selectedRectangleIdRef.current === null
        ? null
        : strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === selectedRectangleIdRef.current) ?? null
      const selectedHandle = currentlySelectedRectangle ? hitTestRectangleResizeHandle(currentlySelectedRectangle, point, 14 / viewportRef.current.scale) : null
      if (currentlySelectedRectangle && selectedHandle) {
        event.currentTarget.setPointerCapture(event.pointerId)
        activeResizeRef.current = {
          pointerId: event.pointerId,
          rectangleId: currentlySelectedRectangle.id,
          selectedKeys: null,
          handle: selectedHandle,
          start: point,
          originalBounds: { x: currentlySelectedRectangle.x, y: currentlySelectedRectangle.y, width: currentlySelectedRectangle.width, height: currentlySelectedRectangle.height },
          originalItems: strokesRef.current.slice(),
          moved: false,
          labelKeys: resizeLabelKeys(event, strokesRef.current, currentlySelectedRectangle),
        }
        return
      }
      const selectedInkBox = currentlySelectedRectangle?.inkBox ? currentlySelectedRectangle : null
      if (selectedInkBox && hitInkBoxMoveGrip(selectedInkBox, point, viewportRef.current.scale)) {
        event.currentTarget.setPointerCapture(event.pointerId)
        activeDragRef.current = { pointerId: event.pointerId, itemKey: canvasItemKey(selectedInkBox), start: point, originalItems: strokesRef.current.slice(), moved: false, editTextId: null, editClassBoxId: null }
        return
      }
      const dividerHit = selectedInkBox ? hitInkBoxDivider(selectedInkBox, point, 14 / viewportRef.current.scale) : null
      if (selectedInkBox && dividerHit) {
        event.currentTarget.setPointerCapture(event.pointerId)
        activeDividerRef.current = { pointerId: event.pointerId, rectangleId: selectedInkBox.id, which: dividerHit, originalItems: strokesRef.current.slice(), moved: false }
        return
      }
      const previouslySelectedRectangleId = selectedRectangleIdRef.current
      // Same order as hitTarget: label, code block, box, connector.
      const textHit = hitTestText(point)
      const codeHit = textHit || passThroughCode ? null : hitTestCode(point)
      const rectangle = textHit || codeHit ? null : hitTestRectangle(point)
      const connector = textHit || codeHit || rectangle ? null : hitTestConnector(point)
      const textWasSelected = textHit !== null && selectedKeysRef.current.has(canvasItemKey(textHit))
      setSelectedRectangle(rectangle?.id ?? null)
      updateSelectedItems(textHit ? [canvasItemKey(textHit)] : codeHit ? [canvasItemKey(codeHit)] : connector ? [canvasItemKey(connector)] : [])
      renderAll()
      // A press on the label of a connector that was not selected selects it and starts the label drag (a plain click only selects).
      if (connector && !textHit && !codeHit && !rectangle && (event.pointerType !== 'mouse' || event.button === 0) && !duplicatePress(event) && expandSelectionState({ keys: [canvasItemKey(connector)], rectangleId: null }).keys.length === 1 && startConnectorHandleGesture(event, point, true)) return
      const selectedItem = textHit ?? codeHit ?? rectangle ?? connector
      if (!selectedItem) return
      // A member of a group selects the whole group and a drag moves every member (mouse, pen and touch alike).
      const pressedGroup = expandSelectionState({ keys: [canvasItemKey(selectedItem)], rectangleId: null })
      if (pressedGroup.keys.length > 1) {
        applySelectionState(pressedGroup)
        startGroupDrag(event, point)
        return
      }
      event.currentTarget.setPointerCapture(event.pointerId)
      activeDragRef.current = {
        pointerId: event.pointerId,
        itemKey: canvasItemKey(selectedItem),
        start: point,
        originalItems: strokesRef.current.slice(),
        moved: false,
        // Tapping already-selected text (without dragging) edits it.
        editTextId: textWasSelected && textHit ? textHit.id : null,
        editClassBoxId: rectangle?.classBox && previouslySelectedRectangleId === rectangle.id ? rectangle.id : null,
        ...(duplicatePress(event) ? { duplicate: true } : {}),
      }
      return
    }
    if (!eraser && !buttonErase && !shapeMode && shapeTool === null && selectedRectangleIdRef.current !== null) {
      // A selected ink class box: its handles, dividers and border come first, so resizing or moving never draws ink. Only presses inside write.
      const selectedBox = strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === selectedRectangleIdRef.current && item.inkBox !== undefined)
      if (selectedBox) {
        const tolerance = 14 / viewportRef.current.scale
        if (hitInkBoxMoveGrip(selectedBox, point, viewportRef.current.scale)) {
          event.currentTarget.setPointerCapture(event.pointerId)
          activeDragRef.current = { pointerId: event.pointerId, itemKey: canvasItemKey(selectedBox), start: point, originalItems: strokesRef.current.slice(), moved: false, editTextId: null, editClassBoxId: null }
          return
        }
        const handle = hitTestRectangleResizeHandle(selectedBox, point, tolerance)
        if (handle) {
          event.currentTarget.setPointerCapture(event.pointerId)
          activeResizeRef.current = {
            pointerId: event.pointerId,
            rectangleId: selectedBox.id,
            selectedKeys: null,
            handle,
            start: point,
            originalBounds: { x: selectedBox.x, y: selectedBox.y, width: selectedBox.width, height: selectedBox.height },
            originalItems: strokesRef.current.slice(),
            moved: false,
            labelKeys: resizeLabelKeys(event, strokesRef.current, selectedBox),
          }
          return
        }
        const divider = hitInkBoxDivider(selectedBox, point, tolerance)
        if (divider) {
          event.currentTarget.setPointerCapture(event.pointerId)
          activeDividerRef.current = { pointerId: event.pointerId, rectangleId: selectedBox.id, which: divider, originalItems: strokesRef.current.slice(), moved: false }
          return
        }
        const band = 26 / viewportRef.current.scale
        const nearBorder = point.x >= selectedBox.x - band && point.x <= selectedBox.x + selectedBox.width + band
          && point.y >= selectedBox.y - band && point.y <= selectedBox.y + selectedBox.height + band
          && (point.x <= selectedBox.x + band || point.x >= selectedBox.x + selectedBox.width - band
            || point.y <= selectedBox.y + band || point.y >= selectedBox.y + selectedBox.height - band)
        if (nearBorder) {
          event.currentTarget.setPointerCapture(event.pointerId)
          activeDragRef.current = { pointerId: event.pointerId, itemKey: canvasItemKey(selectedBox), start: point, originalItems: strokesRef.current.slice(), moved: false, editTextId: null, editClassBoxId: null }
          return
        }
        // Writing somewhere else puts the box away (no handles) so they never get in the way of the page.
        if (!findInkBoxAt([selectedBox], point)) {
          setSelectedRectangle(null)
          renderAll()
        }
      }
    }
    if ((eraser || buttonErase) && objectEraser) {
      event.currentTarget.setPointerCapture(event.pointerId)
      activeObjectEraserRef.current = { pointerId: event.pointerId, lastPoint: point, changed: false }
      if (deleteWholeObjectAtPoint(point)) renderAll()
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    activePointerRef.current = event.pointerId
    lastSignificantMoveAtRef.current = performance.now()
    activeStrokeBoxRef.current = shapeMode || shapeTool !== null ? null : findInkBoxAt(strokesRef.current, point)?.id ?? null
    activeStrokeRef.current = eraser || buttonErase
      ? createEraserStroke(nextStrokeIdRef.current++, point, color, eraserSize)
      : { kind: 'stroke', id: nextStrokeIdRef.current++, points: [point], color, width, erase: false }
    const diagnostics = performanceDiagnosticsRef.current
    if (!eraser && !buttonErase && diagnostics?.isCapturing()) {
      diagnostics.startStroke(
        strokeDisplayMode,
        performance.now(),
        event.nativeEvent.timeStamp,
        getSceneComplexity(strokesRef.current, viewportRef.current.scale, Math.max(1, window.devicePixelRatio || 1), false),
      )
    }
    shapePreviewRef.current = null
    predictedPointsRef.current = []
    holdAnchorRef.current = point
    cancelEdgeHold()
    if (event.pointerType === 'pen' && !eraser && !buttonErase && !shapeMode && shapeTool === null) {
      const edgeBox = edgeBandBox(strokesRef.current, point, viewportRef.current.scale)
      if (edgeBox && edgeBox.id !== selectedRectangleIdRef.current && !selectedKeysRef.current.has(canvasItemKey(edgeBox))) {
        const pointerId = event.pointerId
        edgeHoldRef.current = { pointerId, boxId: edgeBox.id, start: point, startedAt: performance.now(), timer: window.setTimeout(() => fireEdgeHold(pointerId), EDGE_HOLD_MS) }
      }
    }
    if (activeStrokeBoxRef.current === null) scheduleShapePreview(point)
    scheduleRender()
  }

  /** An edit drag owned by this pointer: move, resize of an existing item, connector handle, marquee. Never ink, erase, lasso or a shape being drawn. */
  const editDragActive = (pointerId: number): boolean => {
    if (activeStrokeRef.current) return false
    const resize = activeResizeRef.current
    return activeDragRef.current?.pointerId === pointerId
      || lassoDragRef.current?.pointerId === pointerId
      || activeMarqueeRef.current?.pointerId === pointerId
      || (resize?.pointerId === pointerId && !resize.created)
      || activeEndpointRef.current?.pointerId === pointerId
  }
  /** True once the gesture owned by this pointer has really begun moving (a press alone, or one jitter step, must not pan). */
  const editDragStarted = (pointerId: number): boolean => {
    const resize = activeResizeRef.current
    const marquee = activeMarqueeRef.current
    return (activeDragRef.current?.pointerId === pointerId && activeDragRef.current.moved)
      || (lassoDragRef.current?.pointerId === pointerId && lassoDragRef.current.moved)
      || (resize?.pointerId === pointerId && !resize.created && resize.moved)
      || (activeEndpointRef.current?.pointerId === pointerId && activeEndpointRef.current.dragged)
      || (marquee?.pointerId === pointerId && edgePanArmedByDistance(marquee.start.x, marquee.start.y, marquee.current.x, marquee.current.y, viewportRef.current.scale))
  }
  const edgePanTick = () => {
    const pan = edgePanRef.current
    if (!pan) return
    const canvas = canvasRef.current
    if (!canvas || !editDragActive(pan.pointerId)) { edgePanRef.current = null; return }
    const rect = canvas.getBoundingClientRect()
    const step = edgePanStep(pan.state, pan.init.clientX ?? 0, pan.init.clientY ?? 0, rect, performance.now())
    pan.state = step.state
    // Scroll layout: the view may cross the whole stack but the dragged item stays on this page, so stop once this page's edge is on screen.
    const limited = scrollLayoutOn() ? edgePanStopAtBounds(step.dx, step.dy, viewportRef.current, workspaceBoundsRef.current, rect) : { dx: step.dx, dy: step.dy }
    if (limited.dx !== 0 || limited.dy !== 0) {
      const before = viewportRef.current
      // The same setter the wheel uses (clamps to the sheet / stack) but without its own redraw: the drag re-runs with the same screen point (a new canvas point), then one frame is scheduled.
      applyViewportRef.current(panViewport(before, -limited.dx, -limited.dy), false, true)
      const after = viewportRef.current
      if (after.offsetX !== before.offsetX || after.offsetY !== before.offsetY) {
        canvas.dispatchEvent(new PointerEvent('pointermove', { ...pan.init, bubbles: true, cancelable: true }))
        scheduleRender()
      }
    }
    if (edgePanRef.current !== pan) return // replaced meanwhile: the new pan owns its own loop
    pan.rafId = requestAnimationFrame(edgePanTick)
  }
  /** Called for every move of a mouse / pen drag; starts the loop on the first edit-drag move. Not touch, and nothing runs while ink is being drawn. */
  const trackEdgePan = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeStrokeRef.current || !edgePanPointerAllowed(event.pointerType) || !editDragActive(event.pointerId)) return
    const init: PointerEventInit = { pointerId: event.pointerId, pointerType: event.pointerType, isPrimary: event.isPrimary, clientX: event.clientX, clientY: event.clientY, shiftKey: event.shiftKey, ctrlKey: event.ctrlKey, altKey: event.altKey, metaKey: event.metaKey, buttons: event.buttons, button: event.button, pressure: event.pressure }
    const pan = edgePanRef.current
    if (pan && pan.pointerId === event.pointerId) { pan.init = init; return }
    if (!editDragStarted(event.pointerId)) return // armed by the drag, not by the press
    if (pan?.rafId != null) cancelAnimationFrame(pan.rafId)
    const next: NonNullable<typeof edgePanRef.current> = { pointerId: event.pointerId, init, state: { enteredAt: null } }
    edgePanRef.current = next
    next.rafId = requestAnimationFrame(edgePanTick)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (PEN_BUTTON_DEBUG) showPenButtonState('move', event)
    if (event.pointerType === 'pen') touchNav.penSeen(performance.now())
    moveEraserCursor(event)
    trackEdgePan(event)
    if (laserPointerRef.current === event.pointerId) {
      if (event.pointerType !== 'touch' || touchNav.touchCount() === 1) pushLaserPoints(event.nativeEvent.getCoalescedEvents?.().length ? event.nativeEvent.getCoalescedEvents() : [event])
      else laserPointerRef.current = null
      if (event.pointerType !== 'touch') { event.preventDefault(); return }
    }
    if (event.pointerType === 'mouse' && inputModeRef.current === 'desktop') cursorPointRef.current = getScreenPoint(event)
    if (clickPairRef.current && event.pointerType === 'mouse') clickPairRef.current = clickPairOnMove(clickPairRef.current, event.clientX, event.clientY)
    const mousePan = mousePanRef.current
    if (mousePan && mousePan.pointerId === event.pointerId) {
      event.preventDefault()
      const now = getScreenPoint(event)
      applyViewport(panViewport(mousePan.startViewport, now.x - mousePan.start.x, now.y - mousePan.start.y), true)
      return
    }
    if (activeEndpointRef.current?.pointerId === event.pointerId) { moveConnectorHandleGesture(event); return }
    if (activeQuickRef.current?.pointerId === event.pointerId) {
      const press = activeQuickRef.current
      moveQuickConnectPress(event)
      // One-finger pan on: a finger that drags off a quick-connect button past the tap slop becomes navigation (no shape is made).
      if (press.pointerType === 'touch' && press.dragged && navigationSettingsRef.current.oneFingerPan) {
        const { pointerId, startScreen } = press
        cancelQuickConnectPress()
        touchNav.down(pointerId, startScreen, performance.now())
        touchNav.cancelTap()
        updateTouchPoint(event)
      }
      return
    }
    if (touchNav.tracks(event.pointerId) || event.pointerType === 'touch') {
      event.preventDefault()
      updateTouchPoint(event)
      return
    }
    if (event.pointerType === 'mouse' && event.buttons === 0 && inputModeRef.current === 'desktop') setMouseHover(getPoint(event))
    const objectEraseGesture = activeObjectEraserRef.current
    if (objectEraseGesture?.pointerId === event.pointerId) {
      event.preventDefault()
      const samples = event.nativeEvent.getCoalescedEvents?.() ?? [event.nativeEvent]
      let changed = false
      for (const sample of samples) {
        const rect = event.currentTarget.getBoundingClientRect()
        const point = screenToCanvasPoint({
          x: sample.clientX - rect.left,
          y: sample.clientY - rect.top,
          pressure: sample.pressure,
        }, viewportRef.current)
        const maxSpacing = 6 / viewportRef.current.scale
        for (const sweepPoint of getEraserSweepPoints(objectEraseGesture.lastPoint, point, maxSpacing)) {
          if (isPointWithinBounds(sweepPoint, workspaceBoundsRef.current) && deleteWholeObjectAtPoint(sweepPoint)) changed = true
        }
        objectEraseGesture.lastPoint = point
      }
      if (changed) renderAll()
      return
    }
    const activeConnector = activeConnectorRef.current
    if (activeConnector?.pointerId === event.pointerId) {
      event.preventDefault()
      const point = getBoundedPoint(event)
      placeConnectorEnds(activeConnector, point)
      scheduleRender()
      return
    }
    const activeDivider = activeDividerRef.current
    if (activeDivider?.pointerId === event.pointerId) {
      event.preventDefault()
      const point = getBoundedPoint(event)
      const original = activeDivider.originalItems.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === activeDivider.rectangleId)
      if (!original) return
      const moved = moveInkBoxDivider(original, activeDivider.which, point.y)
      if (moved === original) return
      if (!activeDivider.moved) {
        saveHistory()
        activeDivider.moved = true
      }
      strokesRef.current = activeDivider.originalItems.map((item) => (item === original ? moved : item))
      renderAll()
      return
    }
    const activeRotate = activeRotateRef.current
    if (activeRotate?.pointerId === event.pointerId) {
      event.preventDefault()
      const original = activeRotate.originalItems.find((item) => canvasItemKey(item) === activeRotate.key)
      if (!original) return
      const point = getPoint(event)
      let angle = angleFromCenter(original, point)
      if (event.shiftKey) angle = snapAngle(angle, 15)
      if (!activeRotate.moved) { saveHistory(); activeRotate.moved = true }
      strokesRef.current = setItemAngle(activeRotate.originalItems, activeRotate.key, angle)
      renderAll()
      bumpSelectionColor((n) => n + 1)
      return
    }
    const activeResize = activeResizeRef.current
    if (activeResize?.pointerId === event.pointerId) {
      event.preventDefault()
      const point = getBoundedPoint(event)
      const bounds = getResizedRectangleBounds(
        activeResize.originalBounds,
        activeResize.handle,
        point.x - activeResize.start.x,
        point.y - activeResize.start.y,
      )
      if (activeResize.created && event.shiftKey && activeResize.rectangleId !== null && shapeToolRef.current !== null) {
        const side = Math.max(bounds.width, bounds.height)
        bounds.width = side
        bounds.height = side
      }
      // Shift on a corner of an existing box or selection keeps its proportions (Desktop mouse); grid snap is skipped then.
      const keepRatio = event.shiftKey && event.pointerType === 'mouse' && inputModeRef.current === 'desktop' && !activeResize.created && isCornerHandle(activeResize.handle)
      if (keepRatio) {
        const kept = keepAspect(activeResize.originalBounds, bounds, activeResize.handle, undefined, workspaceBoundsRef.current)
        bounds.x = kept.x; bounds.y = kept.y; bounds.width = kept.width; bounds.height = kept.height
      }
      const resizeGrid = gridActive(event)
      if (resizeGrid === null) gridOverlayRef.current = null
      if (resizeGrid !== null && !(activeResize.created && event.shiftKey) && !keepRatio) {
        // The moved edge(s) land on the grid (a new shape's corner too: its press point was snapped when it was made).
        // A group's bounds are padded by stroke width; snap the unpadded edges so boxes (not their outlines) land on the grid.
        const raw = activeResize.rectangleId === null && activeResize.selectedKeys ? unpaddedSelectionBounds(routeConnectors(activeResize.originalItems), activeResize.selectedKeys) : null
        const o = activeResize.originalBounds
        const pad = raw ? { l: raw.x - o.x, t: raw.y - o.y, r: o.x + o.width - raw.x - raw.width, b: o.y + o.height - raw.y - raw.height } : { l: 0, t: 0, r: 0, b: 0 }
        const inner = snapResizeBounds({ x: bounds.x + pad.l, y: bounds.y + pad.t, width: bounds.width - pad.l - pad.r, height: bounds.height - pad.t - pad.b }, activeResize.handle, resizeGrid, gridLattice())
        const snapped = { x: inner.x - pad.l, y: inner.y - pad.t, width: inner.width + pad.l + pad.r, height: inner.height + pad.t + pad.b }
        bounds.x = snapped.x; bounds.y = snapped.y; bounds.width = snapped.width; bounds.height = snapped.height
        if (snapStateRef.current?.pointerId !== event.pointerId) snapStateRef.current = { pointerId: event.pointerId, moving: null, targets: [] }
        gridOverlayRef.current = resizeGrid
      }
      const original = activeResize.originalBounds
      const unchanged = bounds.x === original.x && bounds.y === original.y
        && bounds.width === original.width && bounds.height === original.height
      if (!activeResize.moved && unchanged) return
      if (event.pointerType === 'mouse' && inputModeRef.current === 'desktop') sizeReadoutRef.current = { x: point.x, y: point.y, width: bounds.width, height: bounds.height }
      const nextItems = activeResize.rectangleId !== null
        ? (() => {
          const resized = resizeRectangleItems(activeResize.originalItems, activeResize.rectangleId, bounds)
          return activeResize.labelKeys ? followResizeLabels(resized, activeResize.rectangleId, original, bounds, activeResize.labelKeys, createTextMeasure) : resized
        })()
        : activeResize.selectedKeys?.size === 1 && [...activeResize.selectedKeys][0].startsWith('text:')
          ? resizeTextItem(activeResize.originalItems, Number([...activeResize.selectedKeys][0].slice('text:'.length)), original, bounds, activeResize.handle)
          : resizeSelectedItems(activeResize.originalItems, activeResize.selectedKeys ?? new Set(), bounds)
      if (!activeResize.moved) {
        if (!activeResize.created) saveHistory()
        activeResize.moved = true
      }
      strokesRef.current = nextItems
      renderAll()
      return
    }
    const lassoDrag = lassoDragRef.current
    if (lassoDrag?.pointerId === event.pointerId) {
      event.preventDefault()
      const point = getBoundedPoint(event)
      const rawX = point.x - lassoDrag.start.x
      const rawY = point.y - lassoDrag.start.y
      if (!lassoDrag.moved && Math.hypot(rawX, rawY) < 2) return
      const { dx: deltaX, dy: deltaY, locked: lockedAxisName } = shiftAxisLock(event, rawX, rawY)
      const lassoDup = lassoDrag.duplicate ? beginDuplicate(lassoDrag, lassoDrag.originalItems, lassoDrag.keys, event) : null
      const lassoBase = lassoDup?.items ?? lassoDrag.originalItems
      const lassoKeys = lassoDup ? lassoDup.copyKeys : withCarriedLabels(event, lassoDrag.originalItems, lassoDrag.keys)
      const lassoSnap = lockSnapped(lockedAxisName, snapDragDelta(event, lassoBase, lassoKeys, deltaX, deltaY, !!lassoDrag.duplicate))
      const nextItems = translateWithinWorkspace(lassoBase, lassoKeys, lassoSnap.dx, lassoSnap.dy)
      if (!lassoDrag.moved && nextItems.every((item, index) => item === lassoBase[index])) return
      if (!lassoDrag.moved) {
        saveHistory()
        lassoDrag.moved = true
      }
      strokesRef.current = nextItems
      if (lassoDup && !lassoDup.selected) { lassoDup.selected = true; applySelectionState(normalizeSelection(lassoDup.selectedKeys)) }
      renderAll()
      return
    }
    const activeLasso = activeLassoRef.current
    if (activeLasso?.pointerId === event.pointerId) {
      event.preventDefault()
      const samples = event.nativeEvent.getCoalescedEvents?.() ?? [event.nativeEvent]
      for (const sample of samples) {
        const rect = event.currentTarget.getBoundingClientRect()
        const point = clampPointToBounds(screenToCanvasPoint({ x: sample.clientX - rect.left, y: sample.clientY - rect.top, pressure: sample.pressure }, viewportRef.current), workspaceBoundsRef.current)
        const previous = activeLasso.points[activeLasso.points.length - 1]
        if (Math.hypot(point.x - previous.x, point.y - previous.y) >= 1.5) activeLasso.points.push(point)
      }
      scheduleRender()
      return
    }
    const marquee = activeMarqueeRef.current
    if (marquee?.pointerId === event.pointerId) {
      event.preventDefault()
      marquee.current = getBoundedPoint(event)
      scheduleRender()
      return
    }
    const drag = activeDragRef.current
    if (drag?.pointerId === event.pointerId) {
      event.preventDefault()
      const point = getBoundedPoint(event)
      const rawX = point.x - drag.start.x
      const rawY = point.y - drag.start.y
      if (!drag.moved && Math.hypot(rawX, rawY) < 2) return
      const { dx: deltaX, dy: deltaY, locked: lockedAxisName } = shiftAxisLock(event, rawX, rawY)
      const dragDup = drag.duplicate ? beginDuplicate(drag, drag.originalItems, new Set([drag.itemKey]), event) : null
      const dragBase = dragDup?.items ?? drag.originalItems
      const dragKeys = dragDup ? dragDup.copyKeys : withCarriedLabels(event, drag.originalItems, new Set([drag.itemKey]))
      const dragSnap = lockSnapped(lockedAxisName, snapDragDelta(event, dragBase, dragKeys, deltaX, deltaY, !!drag.duplicate))
      const nextItems = translateWithinWorkspace(dragBase, dragKeys, dragSnap.dx, dragSnap.dy)
      if (!drag.moved && nextItems.every((item, index) => item === dragBase[index])) return
      if (!drag.moved) {
        saveHistory()
        drag.moved = true
      }
      strokesRef.current = nextItems
      updateConnectorDropTarget(event, drag, nextItems)
      if (dragDup && !dragDup.selected) { dragDup.selected = true; applySelectionState(normalizeSelection(dragDup.selectedKeys)) }
      renderAll()
      return
    }
    if (activePointerRef.current !== event.pointerId || !activeStrokeRef.current) return
    event.preventDefault()
    const samples = getPointerSamples(event.nativeEvent)
    if (DRAW_READOUT_ENABLED) frameRecorderRef.current.samples(samples.length)
    const diagnostics = performanceDiagnosticsRef.current
    if (diagnostics?.isCapturing()) diagnostics.recordPointerMove(samples.map((sample) => sample.timeStamp), performance.now())
    const rect = event.currentTarget.getBoundingClientRect()
    for (const sample of samples) {
      const point = screenToCanvasPoint({
        x: sample.clientX - rect.left,
        y: sample.clientY - rect.top,
        pressure: pointerPressure(sample.pointerType, sample.pressure),
      }, viewportRef.current)
      if (!appendStrokeSample(event.pointerId, point)) return
    }
    // Where the browser expects the pen next: drawn just ahead of the ink so it keeps up with the tip, never saved.
    const liveNow = activeStrokeRef.current
    predictedPointsRef.current = PEN_PREDICTION_ENABLED && liveNow?.kind === 'stroke' && !liveNow.erase
      ? getPredictedPoints(event.nativeEvent, (clientX, clientY) => {
        const point = screenToCanvasPoint({ x: clientX - rect.left, y: clientY - rect.top, pressure: 0 }, viewportRef.current)
        return isPointWithinBounds(point, sheetBoundsRef.current) ? point : null
      }, liveNow.points[liveNow.points.length - 1], MAX_PREDICTION_DISTANCE_SCREEN_PX / viewportRef.current.scale)
      : []
    const latestPoint = activeStrokeRef.current.points[activeStrokeRef.current.points.length - 1]
    const edgeHold = edgeHoldRef.current
    if (edgeHold?.pointerId === event.pointerId && edgeHoldDecision(edgeHold.start, latestPoint, 0, viewportRef.current.scale) === 'draw') cancelEdgeHold()
    if (!holdAnchorRef.current || Math.hypot(latestPoint.x - holdAnchorRef.current.x, latestPoint.y - holdAnchorRef.current.y) >= SHAPE_HOLD_JITTER_PX) {
      shapePreviewRef.current = null
      lastSignificantMoveAtRef.current = performance.now()
      scheduleShapePreview(latestPoint)
    }
    scheduleRender()
  }

  const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (clickPairRef.current && event.pointerType === 'mouse') clickPairRef.current = clickPairOnUp(clickPairRef.current, performance.now())
    if (snapStateRef.current?.pointerId === event.pointerId) clearSnapGuides()
    if (edgeHoldRef.current?.pointerId === event.pointerId) cancelEdgeHold()
    if (event.pointerType === 'pen') touchNav.penUp(performance.now())
    else if (event.pointerType === 'mouse') touchNav.mouseUp()
    if (laserPointerRef.current === event.pointerId) { laserPointerRef.current = null; if (event.pointerType !== 'touch') return }
    if (mousePanRef.current?.pointerId === event.pointerId) {
      mousePanRef.current = null
      applyCanvasCursor()
      return
    }
    if (activeEndpointRef.current?.pointerId === event.pointerId) { finishConnectorHandleGesture(); return }
    if (activeQuickRef.current?.pointerId === event.pointerId) { finishQuickConnectPress(); return }
    if (touchNav.tracks(event.pointerId) || event.pointerType === 'touch') {
      finishTouchPointer(event)
      return
    }
    if (textTapRef.current?.pointerId === event.pointerId) {
      // The editor opens on pen-up (the end of the tap) so the on-screen keyboard is allowed to appear.
      const tap = textTapRef.current
      textTapRef.current = null
      const existing = hitTestText(tap.point)
      if (existing) editTextItem(existing)
      else openNewTextEditorAt(tap.point, event)
      return
    }
    if (classTapRef.current?.pointerId === event.pointerId) {
      // Like text, the dialog opens on pen-up so the keyboard is allowed to appear.
      const tap = classTapRef.current
      classTapRef.current = null
      const hitRectangle = hitTestRectangle(tap.point)
      // An ink class box keeps its own writing and an oval has no sections, so a tap on either starts a new class box.
      const existing = hitRectangle?.inkBox || hitRectangle?.ellipse ? null : hitRectangle
      if (existing) openClassBoxEditor({ rectangleId: existing.id, x: existing.x, y: existing.y, content: existing.classBox ?? EMPTY_CLASS_BOX })
      else openClassBoxEditor({ rectangleId: null, x: tap.point.x, y: tap.point.y, content: EMPTY_CLASS_BOX })
      return
    }
    if (activeMarqueeRef.current?.pointerId === event.pointerId) {
      const marquee = activeMarqueeRef.current
      activeMarqueeRef.current = null
      marquee.current = getBoundedPoint(event)
      const box = rectFromPoints(marquee.start, marquee.current)
      // A bare click (no real drag) just leaves the selection as the press set it.
      if (Math.max(box.width, box.height) * viewportRef.current.scale >= 4) applySelectionState(expandSelectionState(marqueeSelection(routeConnectors(strokesRef.current), box, marquee.base, marquee.shift)))
      else renderAll()
      return
    }
    if (activeObjectEraserRef.current?.pointerId === event.pointerId) {
      activeObjectEraserRef.current = null
      return
    }
    const activeConnector = activeConnectorRef.current
    if (activeConnector?.pointerId === event.pointerId) {
      const point = getBoundedPoint(event)
      placeConnectorEnds(activeConnector, point)
      if (Math.hypot(activeConnector.end.x - activeConnector.start.x, activeConnector.end.y - activeConnector.start.y) >= 2) {
        saveHistory()
        strokesRef.current.push(createConnector(
          nextConnectorIdRef.current++,
          activeConnector.start,
          activeConnector.end,
          color,
          width,
          activeConnector.startAttachment,
          activeConnector.endAttachment,
          activeConnector.relationshipType,
        ))
        setHasInk(true)
      }
      activeConnectorRef.current = null
      renderAll()
      return
    }
    if (activeDividerRef.current?.pointerId === event.pointerId) {
      activeDividerRef.current = null
      renderAll()
      return
    }
    if (activeRotateRef.current?.pointerId === event.pointerId) {
      activeRotateRef.current = null
      renderAll()
      return
    }
    if (activeResizeRef.current?.pointerId === event.pointerId) {
      const finished = activeResizeRef.current
      activeResizeRef.current = null
      if (finished.created && finished.rectangleId !== null) {
        const createdBox = strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === finished.rectangleId)
        if (createdBox && !createdBox.inkBox && !createdBox.classBox) {
          // A direct shape (rectangle, diamond, ellipse): a click makes a default size; then Select takes over with the shape selected.
          if (!finished.moved) {
            const size = createdBox.ellipse ? { width: 160, height: 110 } : createdBox.diamond ? { width: 140, height: 140 } : { width: 160, height: 100 }
            const x = Math.min(finished.originalBounds.x, workspaceBoundsRef.current.x + workspaceBoundsRef.current.width - size.width)
            const y = Math.min(finished.originalBounds.y, workspaceBoundsRef.current.y + workspaceBoundsRef.current.height - size.height)
            strokesRef.current = resizeRectangleItems(strokesRef.current, finished.rectangleId, { x, y, width: size.width, height: size.height })
          }
          fitIntoLanes(event, new Set([`rectangle:${finished.rectangleId}`]))
          if (toolLockRef.current) {
            // Tool lock: the shape tool stays active for the next one and the new shape is not left selected.
            setSelectedRectangle(null)
            updateSelectedItems([])
            renderAll()
            return
          }
          setShapeTool(null)
          setSelectionMode(true)
          setSelectedRectangle(finished.rectangleId)
          maybeShowKeepToolTip()
          updateSelectedItems([])
          renderAll()
          return
        }
        const createdNow = strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === finished.rectangleId)
        if (!finished.moved || (createdNow?.hldShape && isHldTapCreate(finished.originalBounds, createdNow, viewportRef.current.scale))) {
          const createdShape = createdNow?.hldShape
          const size = createdShape ? HLD_DEFAULT_SIZE[createdShape] : { width: INK_BOX_DEFAULT_WIDTH, height: INK_BOX_DEFAULT_HEIGHT }
          const x = Math.min(finished.originalBounds.x, workspaceBoundsRef.current.x + workspaceBoundsRef.current.width - size.width)
          const y = Math.min(finished.originalBounds.y, workspaceBoundsRef.current.y + workspaceBoundsRef.current.height - size.height)
          strokesRef.current = resizeRectangleItems(strokesRef.current, finished.rectangleId, { x, y, width: size.width, height: size.height })
        }
        fitIntoLanes(event, new Set([`rectangle:${finished.rectangleId}`]))
        // A new box is empty, so its sections start at the standard 15 / 70 / 15 split of its final size.
        strokesRef.current = strokesRef.current.map((item) => (item.kind === 'rectangle' && item.id === finished.rectangleId && item.inkBox ? { ...item, inkBox: newInkBoxContent(item.y, item.height) } : item))
        // The new box is ready to write in: back to the pen, with the box selected.
        setClassMode(false)
        setInkClassTool(false)
        setHldShapeTool(null)
        setSelectedRectangle(finished.rectangleId)
        updateSelectedItems([])
      }
      renderAll()
      return
    }
    const activeLasso = activeLassoRef.current
    if (activeLasso?.pointerId === event.pointerId) {
      const finalPoint = getBoundedPoint(event)
      const previous = activeLasso.points[activeLasso.points.length - 1]
      if (Math.hypot(finalPoint.x - previous.x, finalPoint.y - previous.y) >= 1.5) activeLasso.points.push(finalPoint)
      activeLassoRef.current = null
      updateSelectedItems([...expandToGroups(strokesRef.current, selectItemsByLasso(routeConnectors(strokesRef.current), activeLasso.points))])
      setSelectedRectangle(null)
      renderAll()
      return
    }
    if (lassoDragRef.current?.pointerId === event.pointerId) {
      const lassoDrag = lassoDragRef.current
      lassoDragRef.current = null
      if (lassoDrag.moved) fitIntoLanes(event, lassoDrag.dup ? lassoDrag.dup.copyKeys : withCarriedLabels(event, lassoDrag.originalItems, lassoDrag.keys))
      if (lassoDrag.moved) switchConnectorSides(lassoDrag.dup ? lassoDrag.dup.copyKeys : lassoDrag.keys)
      return
    }
    if (activeDragRef.current?.pointerId === event.pointerId) {
      const drag = activeDragRef.current
      activeDragRef.current = null
      if (drag.moved) fitIntoLanes(event, drag.dup ? drag.dup.copyKeys : withCarriedLabels(event, drag.originalItems, new Set([drag.itemKey])))
      if (drag.moved) switchConnectorSides(drag.dup ? drag.dup.copyKeys : new Set([drag.itemKey]))
      const dropConnectorId = dropConnectorRef.current
      dropConnectorRef.current = null
      if (drag.moved && dropConnectorId !== null) dropBoxOnConnector(drag.itemKey, dropConnectorId)
      dropPathsRef.current = null
      if (!drag.moved && drag.editTextId != null) {
        const tapped = strokesRef.current.find((item): item is TextObject => item.kind === 'text' && item.id === drag.editTextId)
        if (tapped) editTextItem(tapped)
      }
      if (!drag.moved && drag.editClassBoxId != null) {
        const tappedBox = strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && item.id === drag.editClassBoxId)
        if (tappedBox?.classBox) openClassBoxEditor({ rectangleId: tappedBox.id, x: tappedBox.x, y: tappedBox.y, content: tappedBox.classBox })
      }
      return
    }
    if (activePointerRef.current === event.pointerId && activeStrokeRef.current) {
      const finalPoint = getPoint(event)
      appendStrokeSample(event.pointerId, finalPoint)
      if (activeStrokeRef.current && holdAnchorRef.current && Math.hypot(finalPoint.x - holdAnchorRef.current.x, finalPoint.y - holdAnchorRef.current.y) >= SHAPE_HOLD_JITTER_PX) {
        lastSignificantMoveAtRef.current = performance.now()
      }
    }
    finishStroke(event.pointerId)
  }

  const onPointerEnd = (event: React.PointerEvent<HTMLCanvasElement>) => {
    clickPairRef.current = clickPairOnEnd(clickPairRef.current, event.type)
    if (snapStateRef.current?.pointerId === event.pointerId) clearSnapGuides()
    if (edgeHoldRef.current?.pointerId === event.pointerId) cancelEdgeHold()
    if (event.pointerType === 'pen') touchNav.penUp(performance.now())
    else if (event.pointerType === 'mouse') touchNav.mouseUp()
    if (laserPointerRef.current === event.pointerId) { laserPointerRef.current = null; if (event.pointerType !== 'touch') return }
    if (mousePanRef.current?.pointerId === event.pointerId) {
      mousePanRef.current = null
      applyCanvasCursor()
      return
    }
    if (activeEndpointRef.current?.pointerId === event.pointerId) { cancelConnectorHandleGesture(); return }
    if (activeQuickRef.current?.pointerId === event.pointerId) { cancelQuickConnectPress(); return }
    if (touchNav.tracks(event.pointerId) || event.pointerType === 'touch') {
      finishTouchPointer(event)
      return
    }
    if (textTapRef.current?.pointerId === event.pointerId) {
      textTapRef.current = null
      return
    }
    if (classTapRef.current?.pointerId === event.pointerId) {
      classTapRef.current = null
      return
    }
    if (activeMarqueeRef.current?.pointerId === event.pointerId) {
      activeMarqueeRef.current = null
      renderAll()
      return
    }
    if (activeObjectEraserRef.current?.pointerId === event.pointerId) {
      activeObjectEraserRef.current = null
      return
    }
    if (activeConnectorRef.current?.pointerId === event.pointerId) {
      activeConnectorRef.current = null
      renderAll()
      return
    }
    if (activeDividerRef.current?.pointerId === event.pointerId) {
      activeDividerRef.current = null
      renderAll()
      return
    }
    if (activeRotateRef.current?.pointerId === event.pointerId) {
      activeRotateRef.current = null
      renderAll()
      return
    }
    if (activeResizeRef.current?.pointerId === event.pointerId) {
      activeResizeRef.current = null
      renderAll()
      return
    }
    if (activeLassoRef.current?.pointerId === event.pointerId) {
      activeLassoRef.current = null
      renderAll()
      return
    }
    if (lassoDragRef.current?.pointerId === event.pointerId) {
      lassoDragRef.current = null
      renderAll()
      return
    }
    if (activeDragRef.current?.pointerId === event.pointerId) {
      activeDragRef.current = null
      dropPathsRef.current = null
      if (dropConnectorRef.current !== null) { dropConnectorRef.current = null; renderAll() }
      return
    }
    finishStroke(event.pointerId)
  }

  const runSyntheticBenchmark = async (mode: BenchmarkMode) => {
    if (benchmarkRunning) return
    setBenchmarkRunning(true)
    const oldItems = strokesRef.current
    const oldActive = activeStrokeRef.current
    const oldDiagnostics = performanceDiagnosticsRef.current
    const canvas = canvasRef.current
    const oldPointerEvents = canvas?.style.pointerEvents
    const oldCanvasWidth = canvas?.width
    const oldCanvasHeight = canvas?.height
    const actualEnvironment = {
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      dpr: Math.max(1, window.devicePixelRatio || 1),
      backingWidth: canvas?.width ?? 0,
      backingHeight: canvas?.height ?? 0,
      zoom: viewportRef.current.scale,
      offsetX: viewportRef.current.offsetX,
      offsetY: viewportRef.current.offsetY,
    }
    const effectiveViewport: Viewport = mode === 'controlled'
      ? { scale: CONTROLLED_BENCHMARK_VIEWPORT.zoom, offsetX: 0, offsetY: 0 }
      : { ...viewportRef.current }
    const effectiveDpr = mode === 'controlled' ? CONTROLLED_BENCHMARK_VIEWPORT.dpr : actualEnvironment.dpr
    if (canvas) canvas.style.pointerEvents = 'none'
    if (canvas && mode === 'controlled') {
      canvas.width = Math.round(CONTROLLED_BENCHMARK_VIEWPORT.width * CONTROLLED_BENCHMARK_VIEWPORT.dpr)
      canvas.height = Math.round(CONTROLLED_BENCHMARK_VIEWPORT.height * CONTROLLED_BENCHMARK_VIEWPORT.dpr)
    }
    const results: Record<string, unknown>[] = []
    const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve))
    try {
      for (const size of BENCHMARK_SCENE_SIZES) {
        strokesRef.current = createBenchmarkScene(size)
        activeStrokeRef.current = { kind: 'stroke', id: -1, points: Array.from({ length: 48 }, (_, index) => ({ x: 100 + index * 2, y: 300 + Math.sin(index / 4) * 18, pressure: 0.5 })), color: '#202124', width: 4, erase: false }
        const complexity = getSceneComplexity(strokesRef.current, effectiveViewport.scale, effectiveDpr, false)
        const warmup = new PerformanceDiagnostics()
        performanceDiagnosticsRef.current = warmup
        for (const template of ['blank', 'lined', 'dotted'] as const) {
          for (let frame = 0; frame < BENCHMARK_WARMUP_FRAMES; frame += 1) { await nextFrame(); renderAll({ template, dpr: effectiveDpr, viewport: effectiveViewport, onBackgroundRendered: () => undefined }) }
          const diagnostics = new PerformanceDiagnostics()
          performanceDiagnosticsRef.current = diagnostics
          diagnostics.startCapture()
          diagnostics.startStroke('raw', performance.now(), performance.now(), complexity)
          const backgroundSamples: number[] = []
          const laf: number[] = []
          let observer: PerformanceObserver | null = null
          if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')) {
            observer = new PerformanceObserver((list) => list.getEntries().forEach((entry) => laf.push(entry.duration)))
            observer.observe({ type: 'long-animation-frame', buffered: false })
          }
          for (let frame = 0; frame < BENCHMARK_MEASURED_FRAMES; frame += 1) {
            diagnostics.recordFrameRequest(performance.now(), false)
            await new Promise<void>((resolve) => requestAnimationFrame((timestamp) => {
              diagnostics.recordFrameCallback(timestamp)
              renderAll({ template, dpr: effectiveDpr, viewport: effectiveViewport, onBackgroundRendered: (duration) => backgroundSamples.push(duration) })
              resolve()
            }))
          }
          diagnostics.finishStroke(48, performance.now())
          diagnostics.stopCapture()
          await new Promise((resolve) => setTimeout(resolve, 0))
          const row = diagnostics.snapshot().find((entry) => entry.mode === 'raw' && entry.length === 'short')
          const metricNames = ['renderAllMs', 'historyInkMs', 'activeStrokeRenderMs', 'frameGapMs', 'compositeMs', 'minimapMs', 'pageOverviewMs'] as const
          const metrics = Object.fromEntries(metricNames.map((name) => {
            const metric = row?.metrics[name]
            return [name, { medianMs: metric?.p50Ms ?? 0, p95Ms: metric?.p95Ms ?? 0, maxMs: metric?.maxMs ?? 0, observations: metric?.observations ?? 0 }]
          }))
          results.push({ mode, objectCount: size, template, sheetColor: 'white', seed: BENCHMARK_SEED, warmupFrames: BENCHMARK_WARMUP_FRAMES, measuredFrames: BENCHMARK_MEASURED_FRAMES, environment: getBenchmarkEnvironment(mode, actualEnvironment), composition: { strokes: complexity.strokes, rectangles: complexity.rectangles, connectors: complexity.connectors, storedPoints: complexity.storedPoints }, metrics: { backgroundRenderMs: summarizeBenchmarkSamples(backgroundSamples), ...metrics }, longAnimationFrames: { supported: Boolean(observer), ...summarizeBenchmarkSamples(laf) } })
          observer?.disconnect()
        }
      }
      setBenchmarkResult({ schema: 'inkpad-synthetic-render-benchmark', version: 2, mode, generatedAt: new Date().toISOString(), device: getDiagnosticDeviceInfo(), captureType: 'synthetic; separate from S Pen diagnostics', results })
    } finally {
      strokesRef.current = oldItems
      activeStrokeRef.current = oldActive
      performanceDiagnosticsRef.current = oldDiagnostics
      if (canvas) canvas.style.pointerEvents = oldPointerEvents ?? ''
      if (canvas && oldCanvasWidth !== undefined && oldCanvasHeight !== undefined) {
        canvas.width = oldCanvasWidth
        canvas.height = oldCanvasHeight
      }
      renderAll()
      setBenchmarkRunning(false)
    }
  }

  // Development only (menu > Fill view with test ink): adds handwriting-like strokes over the current view, or removes them again.
  const fillTestInk = (targetPoints: number) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    cancelTextEditor()
    const strokes = createTestInk(viewRectOf(viewportRef.current, rect.width, rect.height), sheetBoundsRef.current, targetPoints, nextStrokeIdRef.current)
    if (!strokes.length) return
    nextStrokeIdRef.current += strokes.length
    saveHistory()
    strokesRef.current = [...strokesRef.current, ...strokes]
    setHasInk(true)
    renderAll()
  }

  const removeTestInk = () => {
    const kept = strokesRef.current.filter((item) => !isTestInk(item))
    if (kept.length === strokesRef.current.length) return
    cancelTextEditor()
    saveHistory()
    strokesRef.current = kept
    reconcileSelectedItems()
    setHasInk(kept.length > 0)
    renderAll()
  }

  const clearCanvas = () => {
    cancelTextEditor()
    if (!strokesRef.current.length) return
    saveHistory()
    strokesRef.current = []
    activeStrokeRef.current = null
    activeConnectorRef.current = null
    activeResizeRef.current = null
    activeDividerRef.current = null
    activeStrokeBoxRef.current = null
    shapePreviewRef.current = null
    activeLassoRef.current = null
    lassoDragRef.current = null
    updateSelectedItems([])
    activePointerRef.current = null
    activeObjectEraserRef.current = null
    holdAnchorRef.current = null
    setSelectedRectangle(null)
    clearShapeHoldTimer()
    setHasInk(false)
    renderAll()
    scheduleAutosave()
  }

  const slimInk = () => {
    const result = thinItems(strokesRef.current)
    if (result.after >= result.before) { setFileNotice('Ink is already slim.'); return }
    saveHistory()
    strokesRef.current = result.items
    setFileNotice(`Slimmed ink: ${result.before.toLocaleString()} → ${result.after.toLocaleString()} points.`)
    renderAll()
    scheduleAutosave()
  }

  // Switching tool or eraser mode/size hides the circle until the pen moves again.
  useEffect(() => { eraserCursorRef.current?.style.setProperty('display', 'none') }, [eraser, objectEraser, eraserSize])

  const onPointerLeave = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === 'pen') touchNav.penGone()
    if (event.pointerType === 'mouse') { setMouseHover(null); cursorPointRef.current = null }
    hideEraserCursor()
  }

  const toggleShapeTool = () => { setOptionsFor(null); setShapeMode((value) => !value); setTextMode(false); setClassMode(false); setSelectionMode(false); setLassoMode(false); setConnectorMode(false); clearLassoSelection(); setEraser(false) }
  const toggleShapeDrawTool = (kind: ShapeKind | 'arrow' | 'line') => {
    const next = shapeTool !== kind
    setShapeTool(next ? kind : null)
    setOptionsFor(null); setShapeMode(false); setTextMode(false); setClassMode(false); setSelectionMode(false); setLassoMode(false); setConnectorMode(false); setUmlConnectorType(null); setEraser(false); setEraserMenuOpen(false)
    if (next) { clearLassoSelection(); setSelectedRectangle(null) }
  }
  const toggleToolLock = () => { const next = !toolLockRef.current; toolLockRef.current = next; setToolLock(next); saveToolLock(next) }
  selectNewConnectorRef.current = (key) => { toggleSelectTool(); setSelectedRectangle(null); updateSelectedItems([key]) }
  const toggleSelectTool = () => { const next = !selectionMode; setSelectionMode(next); setTextMode(false); setClassMode(false); setLassoMode(false); setConnectorMode(false); setShapeMode(false); setShapeTool(null); setEraser(false); setEraserMenuOpen(false); clearLassoSelection() }
  const openTextOptions = () => { setTextMode(true); setClassMode(false); setShapeMode(false); setShapeTool(null); setSelectionMode(false); setLassoMode(false); setConnectorMode(false); setUmlConnectorType(null); setEraser(false); clearLassoSelection(); setOptionsFor('text') }
  const toggleTextTool = () => { const next = !textMode; setTextMode(next); setClassMode(false); setShapeMode(false); setShapeTool(null); setSelectionMode(false); setLassoMode(false); setConnectorMode(false); setUmlConnectorType(null); setEraser(false); setEraserMenuOpen(false); clearLassoSelection() }
  const toggleHldShapeTool = (shape: HldShape) => { const next = !(classMode && inkClassTool && hldShapeTool === shape); setHldShapeTool(next ? shape : null); setInkClassTool(next); setClassMode(next); setTextMode(false); setShapeMode(false); setShapeTool(null); setSelectionMode(false); setLassoMode(false); setConnectorMode(false); setUmlConnectorType(null); setEraser(false); setEraserMenuOpen(false); clearLassoSelection() }
  const toggleInkClassTool = () => { const next = !(classMode && inkClassTool && hldShapeTool === null); setHldShapeTool(null); setInkClassTool(next); setClassMode(next); setTextMode(false); setShapeMode(false); setShapeTool(null); setSelectionMode(false); setLassoMode(false); setConnectorMode(false); setUmlConnectorType(null); setEraser(false); setEraserMenuOpen(false); clearLassoSelection() }
  const toggleClassTool = () => { const next = !(classMode && !inkClassTool); setHldShapeTool(null); setInkClassTool(false); setClassMode(next); setTextMode(false); setShapeMode(false); setShapeTool(null); setSelectionMode(false); setLassoMode(false); setConnectorMode(false); setUmlConnectorType(null); setEraser(false); setEraserMenuOpen(false); clearLassoSelection() }
  const toggleLassoTool = () => { const next = !lassoMode; setLassoMode(next); setTextMode(false); setClassMode(false); setSelectionMode(false); setConnectorMode(false); setShapeMode(false); setShapeTool(null); setEraser(false); setEraserMenuOpen(false); setSelectedRectangle(null); clearLassoSelection() }
  const toggleConnectorTool = () => { const next = !connectorMode; setConnectorMode(next); setTextMode(false); setClassMode(false); setLassoMode(false); setSelectionMode(false); setShapeMode(false); setShapeTool(null); setEraser(false); setEraserMenuOpen(false); clearLassoSelection() }
  const isDoubleTap = (tool: string) => {
    const now = Date.now()
    const last = lastToolTapRef.current
    lastToolTapRef.current = { tool, time: now }
    return last !== null && last.tool === tool && now - last.time <= DOUBLE_TAP_MS
  }
  const tapPenTool = () => {
    const double = isDoubleTap('pen')
    selectPenMode()
    setOptionsFor(double ? 'pen' : null)
  }
  const tapEraserTool = () => {
    if (isDoubleTap('eraser')) {
      setTextMode(false); setClassMode(false); setShapeMode(false); setShapeTool(null); setSelectionMode(false); setLassoMode(false); setConnectorMode(false); setUmlConnectorType(null); clearLassoSelection()
      setEraser(true)
      setOptionsFor('eraser')
      return
    }
    setTextMode(false); setClassMode(false); setShapeMode(false); setShapeTool(null); setSelectionMode(false); setLassoMode(false); setConnectorMode(false); clearLassoSelection()
    setEraser((value) => !value)
    setOptionsFor(null)
  }
  const selectColor = (value: string) => { setColor(value); setEraser(false); setSelectionMode(false); setLassoMode(false); setConnectorMode(false); clearLassoSelection() }

  const zoomBy = (factor: number) => {
    if (navigationSettingsRef.current.zoomLocked) return
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    const viewport = viewportRef.current
    const scale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, viewport.scale * factor))
    const center = { x: rect.width / 2, y: rect.height / 2, pressure: 1 }
    const anchor = screenToCanvasPoint(center, viewport)
    applyViewport({ scale, offsetX: center.x - anchor.x * scale, offsetY: center.y - anchor.y * scale })
  }

  // Keyboard shortcuts (Desktop mode only). The window listener below calls the latest version of this, so it always sees current state.
  // Escape during a drag, resize, divider drag, marquee or lasso: put the original items (and selection) back and forget the step the drag recorded.
  const cancelActiveGesture = (): boolean => {
    let restored: CanvasItem[] | null = null
    let discardStep = false
    let handled = false
    let restoredSelection: SelectionState | null = null
    const drag = activeDragRef.current
    if (drag) { activeDragRef.current = null; handled = true; if (drag.moved) { restored = drag.originalItems; discardStep = true; restoredSelection = drag.dup?.before ?? null } }
    const lassoDrag = lassoDragRef.current
    if (lassoDrag) { lassoDragRef.current = null; handled = true; if (lassoDrag.moved) { restored = lassoDrag.originalItems; discardStep = true; restoredSelection = lassoDrag.dup?.before ?? null } }
    const divider = activeDividerRef.current
    if (divider) { activeDividerRef.current = null; handled = true; if (divider.moved) { restored = divider.originalItems; discardStep = true } }
    const rotate = activeRotateRef.current
    if (rotate) { activeRotateRef.current = null; handled = true; if (rotate.moved) { restored = rotate.originalItems; discardStep = true } }
    if (activeEndpointRef.current) { cancelConnectorHandleGesture(); handled = true }
    if (activeQuickRef.current) { cancelQuickConnectPress(); handled = true }
    const resize = activeResizeRef.current
    if (resize) {
      activeResizeRef.current = null
      handled = true
      if (resize.created && resize.rectangleId !== null) {
        // A box being sized out is not made at all; its history step was recorded when the press began.
        restored = resize.originalItems.filter((item) => !(item.kind === 'rectangle' && item.id === resize.rectangleId))
        discardStep = true
      } else if (resize.moved) { restored = resize.originalItems; discardStep = true }
    }
    if (activeLassoRef.current) { activeLassoRef.current = null; handled = true }
    const marquee = activeMarqueeRef.current
    if (marquee) {
      activeMarqueeRef.current = null
      handled = true
      const before = normalizeSelection(marquee.before)
      applySelectionState(before)
    }
    if (!handled) return false
    clearSnapGuides(false)
    dropConnectorRef.current = null
    dropPathsRef.current = null
    if (restored) strokesRef.current = restored
    // A duplicating drag put the selection on the copies: Escape removes them and selects the originals again.
    if (restoredSelection) applySelectionState(restoredSelection)
    if (discardStep) {
      historyRef.current.discardLast()
      setCanUndo(historyRef.current.canUndo)
      setCanRedo(historyRef.current.canRedo)
    }
    if (restored) {
      setHasInk(strokesRef.current.length > 0)
      reconcileSelectedItems()
      scheduleAutosave()
    }
    renderAll()
    return true
  }

  const copySelection = (): boolean => {
    const copied = copyItems(strokesRef.current, selectionKeysWithBox())
    if (copied.length === 0) return false
    clipboardRef.current = copied
    pasteCountRef.current = 0
    setClipboardCount(copied.length)
    return true
  }
  // Desktop wrappers: the same actions, with a toast.
  const copyWithToast = (): boolean => { const done = copySelection(); if (done) showToast('Copied'); return done }
  const cutWithToast = (): boolean => { const done = cutSelection(); if (done) showToast('Cut'); return done }
  const pasteWithToast = (at?: Point | null): boolean => {
    const empty = clipboardRef.current.length === 0
    const done = pasteClipboard(at)
    if (done) showToast('Pasted')
    else if (empty) showToast('Nothing to paste')
    return done
  }
  const duplicateWithToast = (): boolean => { const done = duplicateSelection(); if (done) showToast('Duplicated'); return done }
  // Copy as PNG: the selection, or the whole page when nothing is selected. Called straight from the key or click so the clipboard write keeps the gesture.
  // Copy style / Paste style (Ctrl+Alt+C / Ctrl+Alt+V, right-click menu): the stored style is session memory only.
  const copiedStyleRef = useRef<StyleSnapshot | null>(null)
  function storeNewShapeStyle(style: NewShapeStyle | null) {
    newShapeStyleRef.current = style
    setNewShapeStyleState(style)
    saveNewShapeStyle(style)
  }
  const defaultStyleSource = (): RectangleObject | null => {
    const source = soleStyleSource()
    return source && newShapeStyleFrom(source) ? (source as RectangleObject) : null
  }
  const resetDefaultShapeStyle = (): boolean => {
    if (!newShapeStyleRef.current) { showActionToast('No default shape style set'); return true }
    storeNewShapeStyle(null)
    showActionToast('New shapes use the normal style')
    return true
  }
  const useAsDefaultShapeStyle = (): boolean => {
    const style = newShapeStyleFrom(defaultStyleSource())
    if (!style) { showActionToast('Select one shape first'); return true }
    storeNewShapeStyle(style)
    showActionToast('New shapes use this style', { label: 'Reset', run: () => { resetDefaultShapeStyle() } })
    return true
  }
  const soleStyleSource = (): CanvasItem | null => {
    const keys = currentSelectionKeys()
    if (keys.size === 0) return null
    if (keys.size === 1) return strokesRef.current.find((item) => keys.has(canvasItemKey(item))) ?? null
    return groupStyleSource(strokesRef.current, keys)
  }
  const copyStyleWithToast = (): boolean => {
    const item = soleStyleSource()
    const style = item ? captureStyle(item) : null
    if (!style) return false
    copiedStyleRef.current = style
    showToast('Style copied')
    return true
  }
  const pasteStyleWithToast = (): boolean => {
    const style = copiedStyleRef.current
    if (!style) { showToast('Copy a style first'); return true }
    const keys = currentSelectionKeys()
    if (keys.size === 0) return false
    const pageAtPress = pageIndexRef.current
    const run = () => {
      // The font may take a moment: do nothing if a gesture started or the page changed meanwhile.
      if (pageIndexRef.current !== pageAtPress || activePointerRef.current !== null || activeConnectorRef.current !== null || activeDragRef.current !== null || activeResizeRef.current !== null || activeRotateRef.current !== null || activeEndpointRef.current !== null || activeDividerRef.current !== null || activeLassoRef.current !== null || lassoDragRef.current !== null || activeMarqueeRef.current !== null || mousePanRef.current !== null || touchNav.touchCount() > 0) return
      const next = applyStyle(strokesRef.current, keys, style, { measureFor: createTextMeasure })
      if (next === strokesRef.current) { showToast('Style pasted'); return }
      saveHistory()
      strokesRef.current = next
      historyCacheRef.current = null
      renderAll()
      bumpSelectionColor((n) => n + 1)
      showToast('Style pasted')
    }
    // A label font is loaded before its text is measured.
    if (style.fontFamily) void loadTextFont(style.fontFamily).then(run, run)
    else run()
    return true
  }

  const copyAsPng = (): boolean => {
    const keys = selectionKeysWithBox()
    void copyPngToClipboard(keys.size > 0 ? keys : null).then((error) => showToast(error ?? 'Copied as PNG'))
    return true
  }
  const exportSelectionAs = (kind: 'png' | 'svg') => {
    const keys = selectionKeysWithBox()
    if (keys.size === 0) return
    void (kind === 'png' ? exportPngFile(2, keys, true) : exportSvgFile(keys)).then((error) => { if (error) showToast(error) })
  }
  // Cut = copy + delete: one undo step (deleteSelection records it).
  const cutSelection = (): boolean => copySelection() && deleteSelection()
  // Adds fresh clones (new ids, +24 units per consecutive paste, kept inside the workspace) as one undo step and selects them.
  const pasteClipboard = (at?: Point | null): boolean => {
    const clip = clipboardRef.current
    if (clip.length === 0) return false
    const result = pasteItems(clip, { stroke: nextStrokeIdRef.current, rectangle: nextRectangleIdRef.current, connector: nextConnectorIdRef.current, text: nextTextIdRef.current }, PASTE_OFFSET * (pasteCountRef.current + 1), workspaceBoundsRef.current, at, strokesRef.current)
    if (!result) return false
    if (!at) pasteCountRef.current += 1
    return insertPasted(result)
  }
  const insertPasted = (result: PasteResult | null): boolean => {
    if (!result) return false
    saveHistory()
    nextStrokeIdRef.current = result.counters.stroke
    nextRectangleIdRef.current = result.counters.rectangle
    nextConnectorIdRef.current = result.counters.connector
    nextTextIdRef.current = result.counters.text
    strokesRef.current = [...strokesRef.current, ...result.items]
    setHasInk(true)
    fitIntoLanes(laneFitSkipEvent(), new Set(result.keys)) // #352: pasted / duplicated / inserted shapes, logos, HLD shapes and templates slide into their lane (same undo step; Alt skips)
    // A group is moved and resized with the select or lasso tool, so one of them is switched on first (as Select all does).
    if (!selectionMode && !lassoMode) toggleSelectTool()
    applySelectionState(normalizeSelection(result.keys))
    return true
  }
  // Duplicate = copy + paste at +24 in one step.
  // Duplicate = paste the selection straight away at +24 without touching the in-app clipboard.
  const duplicateSelection = (): boolean => {
    const copied = copyItems(strokesRef.current, selectionKeysWithBox())
    return copied.length > 0 && insertPasted(pasteItems(copied, { stroke: nextStrokeIdRef.current, rectangle: nextRectangleIdRef.current, connector: nextConnectorIdRef.current, text: nextTextIdRef.current }, PASTE_OFFSET, workspaceBoundsRef.current, null, strokesRef.current))
  }

  // Insert template: the template's items go through the paste path (new ids, counters, groups, workspace bounds), centred in the view, as one undo step, selected afterwards.
  const insertTemplate = (id: string): boolean => insertTemplateItems(buildTemplate(id))
  // "My templates" use the same path: the saved items are plain canvas items with local ids, so pasteItems gives them fresh ones.
  const insertUserTemplate = (id: string): boolean => insertTemplateItems(userTemplates.find((template) => template.id === id)?.items ?? null)
  // Insert logo: a logo box (and its name label) goes through the template path, centred in the view at its own size, one undo step; only the box is selected afterwards.
  const insertLogo = (logo: TechLogo, showName: boolean): boolean => {
    const boxId = nextRectangleIdRef.current
    if (!insertTemplateItems(buildLogoItems(logo, color, showName), null, false)) return false
    applySelectionState(normalizeSelection([`rectangle:${boxId}`]))
    return true
  }
  const insertTemplateItems = (items: CanvasItem[] | null, at: Point | null = null, fitToView = true, avoidOverlap = false): boolean => {
    const canvas = canvasRef.current
    setTemplateChooserOpen(false)
    if (!canvas || !items) return false
    if (textEditorRef.current) commitTextEditor()
    if (codeEditorRef.current) commitCodeEditor()
    const rect = canvas.getBoundingClientRect()
    let centre = at ?? screenToCanvasPoint({ x: rect.width / 2, y: rect.height / 2, pressure: 1 }, viewportRef.current)
    // Imports land in free space: when the placed bounds would overlap existing items, move them beside the content (right, else below).
    if (avoidOverlap && strokesRef.current.length > 0) {
      const own = getCanvasSelectionBounds(items, new Set(items.map(canvasItemKey)))
      if (own) {
        const shift = pasteTranslation(own, PASTE_OFFSET, workspaceBoundsRef.current, centre)
        const existingBounds: ViewBounds[] = []
        for (const item of strokesRef.current) {
          const itemBounds = getCanvasSelectionBounds([item], new Set([canvasItemKey(item)]))
          if (itemBounds) existingBounds.push(itemBounds)
        }
        const free = freeInsertOffset({ ...own, x: own.x + shift.dx, y: own.y + shift.dy }, existingBounds, workspaceBoundsRef.current)
        if (free.dx !== 0 || free.dy !== 0) centre = { x: own.x + own.width / 2 + shift.dx + free.dx, y: own.y + own.height / 2 + shift.dy + free.dy, pressure: 1 }
      }
    }
    const result = pasteItems(items, { stroke: nextStrokeIdRef.current, rectangle: nextRectangleIdRef.current, connector: nextConnectorIdRef.current, text: nextTextIdRef.current }, PASTE_OFFSET, workspaceBoundsRef.current, centre, strokesRef.current)
    if (!result) return false
    const done = insertPasted(sketchyRef.current ? { ...result, items: withSketchSeeds(result.items) } : result)
    if (done) {
      // A template larger than the view is zoomed out to fit (never zoomed in), so the whole layout is visible at once.
      const bounds = selectionBoundsWithEndLabels(routeConnectors(strokesRef.current), new Set(result.keys))
      if (fitToView && bounds && !navigationSettingsRef.current.zoomLocked) {
        const insets = inputModeRef.current === 'desktop' ? DESKTOP_FIT_INSETS : { top: 72, right: 24, bottom: 96, left: 24 }
        applyViewport(fitViewportToBoundsInset(bounds, rect.width, rect.height, insets, viewportRef.current.scale))
      }
      renderAll()
    }
    return done
  }

  // Insert from Mermaid (dialog, command palette and pasted Mermaid text): the same insert path as templates. Returns an error message, or null when inserted.
  const importMermaid = (text: string, at: Point | null = null): string | null => {
    const built = buildMermaidDiagram(text)
    if (!built.ok) return built.error
    if (!insertTemplateItems(built.items, at, true, true)) return 'Could not insert the diagram.'
    setMermaidOpen(false) // closed only after a successful insert; on failure the dialog stays open with the message
    showToast(mermaidInsertMessage(built.boxes, built.links, built.ignoredLines, built.kind, built.frames ?? 0))
    return null
  }
  // Excalidraw JSON (pasted clipboard text or an opened .excalidraw file): the same insert path as templates. Returns an error message, or null when inserted.
  // `source` may be an already built result (the paste check parses once).
  const importExcalidraw = (source: string | ExcalidrawResult, at: Point | null = null): string | null => {
    const built = typeof source === 'string' ? buildExcalidrawItems(source) : source
    if (!built.ok) return built.error
    if (!insertTemplateItems(built.items, at, true, true)) return 'Could not insert the drawing.'
    showToast(excalidrawInsertMessage(built.shapes, built.skipped))
    return null
  }
  const excalidrawFileRef = useRef<HTMLInputElement>(null)
  const MAX_EXCALIDRAW_FILE_BYTES = 20 * 1024 * 1024
  const openExcalidrawFile = (file: File | undefined) => {
    if (!file) return
    if (file.size > MAX_EXCALIDRAW_FILE_BYTES) { showToast('File too large'); return }
    file.text().then((text) => {
      const error = importExcalidraw(text)
      if (error) showToast(error)
    }, () => showToast('Not an Excalidraw file'))
  }
  // Desktop paste with an empty in-app clipboard: the browser's paste event carries the system clipboard text. Mermaid text becomes a diagram, other text one label.
  // Returns true when the paste was handled (including a shown error), false when there was nothing to paste.
  const pasteSystemText = (raw: string, at: Point | null, structuredOnly = false): boolean => {
    const full = normalizeText(raw).trim()
    if (full === '') return false
    // Mermaid is detected and parsed on the whole text (capped at MAX_MERMAID_TEXT); only the plain label below is cut to 2000 characters.
    // Excalidraw clipboard JSON comes first: it is inserted as shapes (a failed parse falls through to plain text).
    const excalidraw = isExcalidrawText(full) ? buildExcalidrawItems(full) : null
    if (excalidraw?.ok) {
      const error = importExcalidraw(excalidraw, at)
      if (error) showToast(error)
      return true
    }
    const mermaidText = full.slice(0, MAX_MERMAID_TEXT)
    if (isMermaidText(mermaidText)) {
      const parsed = buildMermaidDiagram(mermaidText)
      // A flowchart needs at least one link, otherwise it is just text that starts with "graph"; any other diagram header is unambiguous.
      if (parsed.ok && (parsed.links > 0 || (parsed.kind !== 'flowchart' && parsed.boxes > 0))) {
        const error = importMermaid(mermaidText, at)
        if (error) showToast(error)
        return true
      }
    }
    if (structuredOnly) return false // plain text never beats the in-app items
    const text = full.slice(0, 2000)
    const label = createTextObject(1, 0, 0, text, color, textSize, createTextMeasure(textSize, textFontId), textFontId)
    const done = insertTemplateItems([label], at, false)
    if (done) showToast('Pasted text')
    return done
  }

  /** #408 Copy page to a new diagram: a new diagram with only that page is saved in the same folder; the person stays here and can open it from the toast. */
  const copyPageToDiagram = async (index: number) => {
    const made = await copyPageToNewDiagram(index)
    if (!made) return
    showActionToast(`Copied to ${made.title}`, { label: 'Open', run: () => { void openStoredDiagram(made.id) } })
  }

  /** #407 Insert page list: one ordinary text item, a line per page ("1. Contents"), at the view centre in the default text style. One undo step (insertPasted saves history). */
  const insertPageList = () => {
    if (penBusy()) return
    const names = pagesRef.current.map((slot) => slot.name ?? '')
    const label = createTextObject(1, 0, 0, pageListText(names, names.length), color, textSize, createTextMeasure(textSize, textFontId), textFontId)
    if (insertTemplateItems([label], null, false)) showToast('Page list inserted')
  }

  // Ctrl+Arrow with one plain or HLD shape selected: a new empty shape of the same kind in that direction, joined by an arrow. One undo step.
  const quickCreateShape = (direction: FlowDirection): boolean => {
    const keys = selectionKeysWithBox()
    if (keys.size !== 1) return false
    const source = strokesRef.current.find((item): item is RectangleObject => item.kind === 'rectangle' && keys.has(canvasItemKey(item)))
    if (!source || !isFlowBox(source)) return false
    const made = quickCreateConnected(strokesRef.current, source, direction, workspaceBoundsRef.current, { rectangle: nextRectangleIdRef.current, connector: nextConnectorIdRef.current }, newInkBoxContent)
    if (!made) return true
    saveHistory()
    nextRectangleIdRef.current += 1
    nextConnectorIdRef.current += 1
    strokesRef.current = [...strokesRef.current, sketchyRef.current ? withSketchSeed(made.box) : made.box, made.connector]
    setHasInk(true)
    fitIntoLanes(laneFitSkipEvent(), new Set([`rectangle:${made.box.id}`])) // #352: the new box slides into its lane (same undo step; Alt skips)
    setSelectedRectangle(made.box.id)
    updateSelectedItems([])
    renderAll()
    return true
  }

  // Arrow keys: move the selection 1 unit (Shift 10) inside the workspace; connectors follow their boxes. A burst of presses is one undo step.
  const nudgeSelection = (dx: number, dy: number): boolean => {
    const keys = selectionKeysWithBox()
    if (keys.size === 0) return false
    // Snap to grid on (Desktop): one grid step (five with Shift) and the selection's top-left ends on a grid line.
    if (gridSnapApplies(gridSnapRef.current, inputModeRef.current, 'mouse')) {
      const bounds = unpaddedSelectionBounds(routeConnectors(strokesRef.current), keys)
      if (bounds) ({ dx, dy } = gridNudgeDelta(bounds, dx, dy, gridSpacingFor(effectiveCanvasType(pageTemplateRef.current, pageCanvasRef.current), pageSpacingRef.current), gridLattice()))
    }
    const next = translateWithinWorkspace(strokesRef.current, keys, dx, dy)
    if (next.every((item, index) => item === strokesRef.current[index])) return true
    const now = performance.now()
    if (nudgeStartsNewStep(lastNudgeAtRef.current, now)) saveHistory()
    else scheduleAutosave()
    lastNudgeAtRef.current = now
    strokesRef.current = next
    renderAll()
    return true
  }

  // Code blocks (Desktop): create one at the mouse (or the middle of the view), edit it in an overlay, and change its language, theme and text size.
  const soleCode = (): CodeObject | null => {
    const keys = currentSelectionKeys()
    if (keys.size !== 1) return null
    const key = [...keys][0]
    const item = key.startsWith('code:') ? strokesRef.current.find((candidate) => canvasItemKey(candidate) === key) : undefined
    return item?.kind === 'code' ? item : null
  }
  /** True while the code editor is open on a block that still exists; an editor whose block was deleted or undone away is closed here, so shortcuts and autosave never stay blocked. */
  function liveCodeEditor(): boolean {
    if (codeEditorIsLive(strokesRef.current, codeEditorRef.current)) return true
    if (codeEditorRef.current) { codeEditorRef.current = null; setCodeEditor(null) }
    return false
  }
  const commitCodeEditor = () => {
    const editor = codeEditorRef.current
    if (!editor) return
    codeEditorRef.current = null
    setCodeEditor(null)
    const next = setCodeText(strokesRef.current, editor.id, codeEditorValueRef.current)
    if (next !== strokesRef.current) { saveHistory(); strokesRef.current = next }
    renderAll()
  }
  const openCodeEditor = (id: number): boolean => {
    if (inputModeRef.current !== 'desktop') return false
    const item = strokesRef.current.find((candidate) => candidate.kind === 'code' && candidate.id === id)
    if (!item) return false
    if (textEditorRef.current) commitTextEditor()
    if (codeEditorRef.current) commitCodeEditor()
    codeEditorRef.current = { id }
    codeEditorValueRef.current = item.kind === 'code' ? item.text : ''
    setCodeEditor({ id })
    renderAll() // the block's canvas copy steps aside for the transparent editor
    return true
  }
  const insertCodeBlock = () => {
    const canvas = canvasRef.current
    if (!canvas || inputModeRef.current !== 'desktop') return
    if (codeEditorRef.current) commitCodeEditor()
    const rect = canvas.getBoundingClientRect()
    // At the mouse when it is over the canvas (K key); from the menu button, the middle of the view.
    const mouse = cursorPointRef.current
    const anchor = screenToCanvasPoint(mouse ?? { x: rect.width / 2, y: rect.height / 2, pressure: 1 }, viewportRef.current)
    const { x, y } = newCodeBlockOrigin(anchor, mouse !== null, workspaceBoundsRef.current)
    saveHistory()
    const block = createCodeObject(nextTextIdRef.current++, x, y)
    strokesRef.current = [...strokesRef.current, block]
    setHasInk(true)
    if (!selectionMode && !lassoMode) toggleSelectTool()
    setSelectedRectangle(null)
    updateSelectedItems([canvasItemKey(block)])
    openCodeEditor(block.id)
    renderAll()
  }
  // Sticky note: a plain yellow rectangle. Desktop (N key or More shapes): at the mouse, or the view centre from the menu, with the text editor opened inside it. Tablet (Insert tray): at the view centre, selected; the user writes in it with the pen as in any box.
  const insertStickyNote = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const desktop = inputModeRef.current === 'desktop'
    if (textEditorRef.current) commitTextEditor()
    if (codeEditorRef.current) commitCodeEditor()
    const rect = canvas.getBoundingClientRect()
    const mouse = desktop ? cursorPointRef.current : null
    const anchor = screenToCanvasPoint(mouse ?? { x: rect.width / 2, y: rect.height / 2, pressure: 1 }, viewportRef.current)
    // At the mouse the note's top-left corner sits on the pointer (as a code block does); from a menu it is centred.
    const centre = mouse ? { x: anchor.x + STICKY_WIDTH / 2, y: anchor.y + STICKY_HEIGHT / 2 } : anchor
    saveHistory()
    const plain = createStickyNote(nextRectangleIdRef.current++, centre, width, workspaceBoundsRef.current)
    const note = sketchyRef.current ? withSketchSeed(plain) : plain
    strokesRef.current = [...strokesRef.current, note]
    setHasInk(true)
    if (!selectionMode && !lassoMode) toggleSelectTool()
    updateSelectedItems([])
    setSelectedRectangle(note.id)
    if (desktop) {
      const middle = { x: note.x + note.width / 2, y: note.y + note.height / 2 }
      openTextEditor({ itemId: null, x: middle.x, y: middle.y - textSize * 0.65, fontSize: textSize, fontFamily: textFontId, color, initialText: '', centerOn: middle, mergeHistory: true })
      setSelectedRectangle(note.id)
    }
    renderAll()
  }
  const changeCode = (change: (items: CanvasItem[], id: number) => CanvasItem[]) => {
    const block = soleCode()
    if (!block) return
    const next = change(strokesRef.current, block.id)
    if (next === strokesRef.current) return
    saveHistory()
    strokesRef.current = next
    renderAll()
    bumpSelectionColor((n) => n + 1)
  }
  const codeForPanel = inputMode === 'desktop' ? soleCode() : null
  const codePanel = codeForPanel ? {
    language: codeForPanel.language,
    dark: codeForPanel.theme === 'dark',
    fontSize: codeFontSize(codeForPanel),
    canSmaller: codeFontSize(codeForPanel) > MIN_CODE_FONT_SIZE,
    canLarger: codeFontSize(codeForPanel) < MAX_CODE_FONT_SIZE,
    onLanguage: (language: string) => changeCode((items, id) => setCodeLanguage(items, id, language)),
    onTheme: (dark: boolean) => changeCode((items, id) => setCodeTheme(items, id, dark ? 'dark' : 'light')),
    onFontSize: (direction: 1 | -1) => changeCode((items, id) => setCodeFontSize(items, id, stepCodeFontSize(codeForPanel, direction))),
    onEdit: () => { openCodeEditor(codeForPanel.id) },
  } : null

  // Opens the editor of a text label or class box: the same editors and commit rules as a tap in the select tool.
  const openEditTarget = (target: { kind: 'text' | 'classBox' | 'code' | 'connector'; id: number }): boolean => {
    if (target.kind === 'connector') return editConnectorLabel(target.id)
    if (target.kind === 'code') return openCodeEditor(target.id)
    const item = strokesRef.current.find((candidate) => candidate.kind === (target.kind === 'text' ? 'text' : 'rectangle') && candidate.id === target.id)
    if (item?.kind === 'text') { editTextItem(item); return true }
    if (item?.kind === 'rectangle' && item.classBox) { openClassBoxEditor({ rectangleId: item.id, x: item.x, y: item.y, content: item.classBox }); return true }
    return false
  }
  const openShapeLabelAction = (shapeAction: NonNullable<ReturnType<typeof shapeDoubleClick>>) => {
    if (shapeAction.kind === 'editLabel') openEditTarget({ kind: 'text', id: shapeAction.id })
    else openTextEditor({ itemId: null, x: shapeAction.centre.x, y: shapeAction.centre.y - textSize * 0.65, fontSize: textSize, fontFamily: textFontId, color, initialText: '', centerOn: { x: shapeAction.centre.x, y: shapeAction.centre.y } })
  }
  const onCanvasDoubleClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (inputModeRef.current !== 'desktop' || lastPointerTypeRef.current !== 'mouse' || event.button !== 0 || textEditorRef.current || classBoxEditor) return
    // The second click of a double-click on a quick-connect button already made its shape: no undo, no label editor.
    if (performance.now() - quickClickAtRef.current < QUICK_CONNECT_DOUBLE_CLICK_MS) return
    const rect = event.currentTarget.getBoundingClientRect()
    const point = screenToCanvasPoint({ x: event.clientX - rect.left, y: event.clientY - rect.top, pressure: 1 }, viewportRef.current)
    const routed = routeConnectors(strokesRef.current)
    // Scroll layout: the "Page n · name" label above a sheet (it lies on the desk, outside every sheet) opens an inline name field.
    if (scrollLayoutOn()) {
      const labelPage = pageLabelAt(point, pageIndexRef.current, pagesRef.current.length, stackStrideNow(), (index) => pagesRef.current[index]?.name)
      if (labelPage !== null) {
        clickPairRef.current = null
        clickBeforeRef.current = null
        const view = viewportRef.current
        const box = pageLabelBox(labelPage, pageIndexRef.current, stackStrideNow(), pagesRef.current[labelPage]?.name)
        setInlineRename({ kind: 'page', index: labelPage, x: rect.left + view.offsetX + box.x * view.scale, y: rect.top + view.offsetY + box.y * view.scale, width: 260, value: pagesRef.current[labelPage]?.name ?? '' })
        return
      }
    }
    const target = doubleClickTarget(routed, point, viewportRef.current.scale)
    const pair = clickPairRef.current
    const before = clickBeforeRef.current
    clickPairRef.current = null
    clickBeforeRef.current = null
    if (target) {
      // The two clicks of a double-click on a connector's middle dot toggled its routing: put back what they did and their history steps, then edit the label.
      if (target.kind === 'connector' && before && before.owner === historyRef.current && !clickItemsUnchanged(before.items, strokesRef.current)) {
        historyRef.current.restore(before.history)
        setCanUndo(historyRef.current.canUndo)
        setCanRedo(historyRef.current.canRedo)
        strokesRef.current = before.items
        reconcileSelectedItems()
        scheduleAutosave()
        renderAll()
      }
      openEditTarget(target)
      return
    }
    // Select tool on a plain or HLD shape: edit the label already inside it, or start a new one centred in the shape (auto-fit as for any label inside a shape).
    const shapeHit = selectionMode ? hitTarget(routed, point, viewportRef.current.scale) : null
    const shapeAction = shapeHit?.kind === 'rectangle' ? shapeDoubleClick(strokesRef.current, shapeHit.id) : null
    if (shapeAction) {
      clickPairRef.current = null
      openShapeLabelAction(shapeAction)
      return
    }
    // Lanes canvas: a lane header (the name band) opens an inline name field. Items on top of a header were handled above; the two clicks are put back like a label double-click.
    const laneSlot = canvasType === 'lanes' ? laneHeaderAt(pageLanesRef.current, sheetWidthRef.current, sheetHeightRef.current, sheetFrameRef.current.baseHeight, sheetFrameRef.current.width, point) : null
    if (laneSlot !== null && activePointerRef.current === null) {
      if (before && before.owner === historyRef.current) {
        historyRef.current.restore(before.history)
        setCanUndo(historyRef.current.canUndo)
        setCanRedo(historyRef.current.canRedo)
        if (!clickItemsUnchanged(before.items, strokesRef.current)) {
          strokesRef.current = before.items
          setHasInk(strokesRef.current.length > 0)
          reconcileSelectedItems()
          scheduleAutosave()
          renderAll()
        }
      }
      const view = viewportRef.current
      const header = laneRects(pageLanesRef.current, sheetWidthRef.current, sheetHeightRef.current, sheetFrameRef.current.baseHeight, sheetFrameRef.current.width).find((lane) => lane.index === laneSlot)?.header
      if (header) {
        const centreX = rect.left + view.offsetX + (header.x + header.width / 2) * view.scale
        const centreY = rect.top + view.offsetY + (header.y + header.height / 2) * view.scale
        setInlineRename({ kind: 'lane', index: laneSlot, x: Math.max(rect.left + 8, centreX - 90), y: centreY - 16, width: 180, value: laneNames(pageLanesRef.current)[laneSlot] ?? '' })
      }
      return
    }
    const anyGesture = activePointerRef.current !== null || activeConnectorRef.current !== null || activeDragRef.current !== null || activeResizeRef.current !== null || activeRotateRef.current !== null || activeEndpointRef.current !== null || activeDividerRef.current !== null || activeLassoRef.current !== null || lassoDragRef.current !== null || textTapRef.current !== null || classTapRef.current !== null || activeObjectEraserRef.current !== null || minimapDragPointerRef.current !== null || umlToolboxDragRef.current !== null || mousePanRef.current !== null || activeMarqueeRef.current !== null || activeQuickRef.current !== null || touchNav.touchCount() > 0
    if (anyGesture || !before || before.owner !== historyRef.current || !isPointWithinBounds(point, sheetBoundsRef.current)) return
    // Empty canvas, any tool: a new label, as one undo step (the label) or nothing. The two single clicks already ran through the tool.
    const itemsChanged = !clickItemsUnchanged(before.items, strokesRef.current)
    const decision = labelDoubleClickDecision({
      pair, routedItems: routed, point, scale: viewportRef.current.scale, tool: clickToolName(),
      toolOpensEditor: textMode || (classMode && !inkClassTool), selectedKeys: selectedKeysRef.current, selectedRectangleId: selectedRectangleIdRef.current, itemsChanged,
    })
    if (!decision.create) return
    // Put back what the two clicks did (dot stroke, tiny shape, ...) and their history steps.
    historyRef.current.restore(before.history)
    setCanUndo(historyRef.current.canUndo)
    setCanRedo(historyRef.current.canRedo)
    if (decision.revert) {
      strokesRef.current = before.items
      setHasInk(strokesRef.current.length > 0)
      reconcileSelectedItems()
      scheduleAutosave()
      renderAll()
    }
    // Mouse only (guarded above): snaps to the ruled line like the Text tool, and Alt skips the snap.
    openNewTextEditorAt(point, { pointerType: 'mouse', altKey: event.altKey })
  }
  const closeContextMenu = () => setContextMenu(null)
  // Right-click (Desktop mouse): selects the item under the pointer when it is not already selected, then opens the menu there.
  const onCanvasContextMenu = (event: React.MouseEvent<HTMLCanvasElement>) => {
    event.preventDefault()
    const native = event.nativeEvent as MouseEvent & { pointerType?: string }
    if (inputModeRef.current !== 'desktop' || native.pointerType === 'touch' || native.pointerType === 'pen') return
    if (textEditorRef.current || classBoxEditor) return
    if (activePointerRef.current !== null || activeDragRef.current !== null || activeResizeRef.current !== null || activeRotateRef.current !== null || activeEndpointRef.current !== null || lassoDragRef.current !== null || activeMarqueeRef.current !== null || touchNav.touchCount() > 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    // Scroll layout (#377): a right-click on another visible page makes that page active first (same switch as a left press, the view does not jump), then the menu acts on what is under the pointer.
    if (scrollLayoutOn()) {
      finishSpringBackNow()
      const pressedPage = pageIndexAtY(screenToCanvasPoint({ x: event.clientX - rect.left, y: event.clientY - rect.top, pressure: 1 }, viewportRef.current).y, pageIndexRef.current, pagesRef.current.length, sheetHeightRef.current, stackStrideNow())
      if (pressedPage !== pageIndexRef.current && !stackSwitchBlocked()) {
        switchStackPage(pressedPage, false)
        if (stackRetryRef.current !== null) { window.clearTimeout(stackRetryRef.current); stackRetryRef.current = null }
        pinnedStackPageRef.current = pageIndexRef.current
      }
    }
    const point = screenToCanvasPoint({ x: event.clientX - rect.left, y: event.clientY - rect.top, pressure: 1 }, viewportRef.current)
    const routed = routeConnectors(strokesRef.current)
    const target = hitTarget(routed, point, viewportRef.current.scale)
    if (target && !selectionKeysWithBox().has(target.key)) selectHitTarget(target)
    // A locked item cannot be selected; right-clicking it offers Unlock for that item (the hit test here looks through the lock).
    const lockedKey = target ? null : hitTarget(routed, point, viewportRef.current.scale, false, true)?.key ?? null
    setMouseHover(null)
    contextMenuPointRef.current = point
    setContextMenu({ x: event.clientX, y: event.clientY, lockedKey })
  }
  const runContextMenuAction = (action: ContextMenuAction, lockedKey: string | null = null) => {
    if (action === 'shapesMore') { setContextMenu((menu) => menu && { ...menu, shapesExpanded: true, moreExpanded: true }); return }
    if (action === 'moreActions') { setContextMenu((menu) => menu && { ...menu, moreExpanded: !menu.moreExpanded }); return }
    setContextMenu(null)
    switch (action) {
      case 'cut': cutWithToast(); break
      case 'copy': copyWithToast(); break
      case 'paste': pasteWithToast(inputModeRef.current === 'desktop' ? contextMenuPointRef.current : null); break
      case 'duplicate': duplicateWithToast(); break
      case 'copyPng': copyAsPng(); break
      case 'copyStyle': copyStyleWithToast(); break
      case 'pasteStyle': pasteStyleWithToast(); break
      case 'lineStraight': changeSelectedConnectorRouting('straight'); break
      case 'lineElbow': changeSelectedConnectorRouting('elbow'); break
      case 'lineCurved': changeSelectedConnectorRouting('curved'); break
      case 'arrowBothEnds': setSelectedArrowEnds(true); break
      case 'arrowOneEnd': setSelectedArrowEnds(false); break
      case 'cornersRound': setSelectedCorners(true); break
      case 'cornersSharp': setSelectedCorners(false); break
      case 'useAsDefaultStyle': useAsDefaultShapeStyle(); break
      case 'exportPng': exportSelectionAs('png'); break
      case 'exportSvg': exportSelectionAs('svg'); break
      case 'saveTemplate': openSaveTemplate(); break
      case 'delete': deleteSelection(); break
      case 'selectAll': selectAllItems(); break
      case 'selectSimilar': selectSimilarItems(); break
      case 'selectConnected': selectConnectedItems(false); break
      case 'focus': startFocus(); break
      case 'addBoundary': addBoundaryAroundSelection(); break
      case 'sameWidth': sameSizeSelection('width'); break
      case 'sameHeight': sameSizeSelection('height'); break
      case 'sameSize': sameSizeSelection('both'); break
      case 'swapPositions': swapPositionsSelection(); break
      case 'insertBox': insertBoxIntoSelectedConnector(); break
      case 'flipHorizontal': flipSelection('horizontal'); break
      case 'centerPage': centerSelectionOnPage('both'); break
      case 'centerPageHorizontal': centerSelectionOnPage('horizontal'); break
      case 'centerPageVertical': centerSelectionOnPage('vertical'); break
      case 'flipVertical': flipSelection('vertical'); break
      case 'numberSteps': numberFlowSteps(); break
      case 'clearSteps': clearFlowSteps(); break
      case 'bringToFront': moveSelectionLayer('front'); break
      case 'sendToBack': moveSelectionLayer('back'); break
      case 'editText': { const target = editTargetForSelection(strokesRef.current, selectedKeysRef.current, selectedRectangleIdRef.current); if (target) openEditTarget(target); break }
      case 'zoomSelection': zoomToSelection(); break
      case 'lock': lockSelection(); break
      case 'group': groupSelection(); break
      case 'ungroup': ungroupSelection(); break
      case 'unlock': if (lockedKey) unlockItems(new Set([lockedKey])); break
      case 'unlockAll': unlockItems(null); break
      default: {
        const moveTarget = parseMoveAction(action)
        if (moveTarget !== null) moveSelectionToPageNow(moveTarget)
        else if (action.startsWith('shape:')) changeShapeSelection(action.slice('shape:'.length))
      }
    }
  }
  // Menu keyboard: arrows (and Home/End) move focus between the enabled rows; Enter runs the focused row (a button click); Escape is handled with the other keys.
  const onContextMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    // Left / Right move between the chips of the focused chip row (and are left alone elsewhere).
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const row = (document.activeElement as HTMLElement | null)?.closest('.canvas-context-chips-row')
      if (!row || !event.currentTarget.contains(row)) return
      event.preventDefault()
      event.stopPropagation()
      const chips = [...row.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
      const at = chips.indexOf(document.activeElement as HTMLButtonElement)
      if (chips.length > 0 && at >= 0) chips[(at + (event.key === 'ArrowRight' ? 1 : chips.length - 1)) % chips.length].focus()
      return
    }
    const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    event.stopPropagation()
    const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
    if (buttons.length === 0) return
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : event.key === 'ArrowDown' ? (current + 1) % buttons.length : (current <= 0 ? buttons.length - 1 : current - 1)
    buttons[next].focus()
  }
  const dockRange = () => { const r = document.querySelector('.tool-dock')?.getBoundingClientRect(); return r ? { left: r.left, right: r.right } : null }
  // The height estimate can be a little low (chip wrapping, fonts): after layout, a menu that still runs past the bottom edge is moved up to fit.
  useLayoutEffect(() => {
    const menu = contextMenuElementRef.current
    if (!contextMenu || !menu) return
    const rect = menu.getBoundingClientRect()
    const clearance = menuBottomClearance(rect.left, rect.width, dockRange())
    const overflow = rect.bottom - (window.innerHeight - clearance)
    if (overflow > 0) {
      // Never above the top clearance (the top bar); what still does not fit scrolls.
      const top = Math.max(CONTEXT_MENU_TOP_CLEARANCE, rect.top - overflow)
      menu.style.top = `${top}px`
      menu.style.maxHeight = `${contextMenuMaxHeight(top, window.innerHeight, clearance)}px`
    }
  }, [contextMenu])
  // Opening the menu puts focus on its first enabled row so the keyboard works at once.
  useEffect(() => {
    if (contextMenu) contextMenuElementRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
    // Opens (or reopens elsewhere) only: expanding More must keep focus on the More row.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextMenu === null, contextMenu?.x, contextMenu?.y])
  // The menu closes on an outside press, scrolling, losing focus, or leaving Desktop mode (Escape is handled with the other keys).
  useEffect(() => {
    if (!contextMenu) return
    const onPointerDown = (event: PointerEvent) => { if (!contextMenuElementRef.current?.contains(event.target as Node)) setContextMenu(null) }
    const close = () => setContextMenu(null)
    // Scrolling inside a tall menu (short windows) must not close it.
    const closeOutside = (event: Event) => { if (!contextMenuElementRef.current?.contains(event.target as Node)) setContextMenu(null) }
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('wheel', closeOutside, true)
    window.addEventListener('scroll', closeOutside, true)
    window.addEventListener('blur', close)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('wheel', closeOutside, true)
      window.removeEventListener('scroll', closeOutside, true)
      window.removeEventListener('blur', close)
      window.removeEventListener('resize', close)
    }
  }, [contextMenu])
  useEffect(() => { if (inputMode !== 'desktop') setContextMenu(null) }, [inputMode])

  useEffect(() => { if (inputMode !== 'desktop') commitCodeEditor() }, [inputMode])
  // The small sizes (10-16) exist in Desktop mode only: leaving it must not keep a size the tablet panel cannot show or change.
  useEffect(() => { if (inputMode !== 'desktop') setTextSize((size) => (TEXT_FONT_SIZES.includes(size) ? size : DEFAULT_TEXT_FONT_SIZE)) }, [inputMode])
  // When the highlighter library finishes loading, the saved picture of the page is stale (code drawn plain): draw it again.
  // Never a full redraw while a pen/touch stroke or pointer is active: wait until it ends.
  useEffect(() => {
    let timer: number | null = null
    const redrawWhenIdle = () => {
      timer = null
      if (activeStrokeRef.current !== null || activePointerRef.current !== null) { timer = window.setTimeout(redrawWhenIdle, 150); return }
      historyCacheRef.current = null
      renderAll()
    }
    const off = onCodeHighlighterReady(() => { if (timer === null) redrawWhenIdle() })
    return () => { off(); if (timer !== null) window.clearTimeout(timer) }
  }, [renderAll])

  const [shortcutHelpOpen, setShortcutHelpOpen] = useState(false)
  const [templateChooserOpen, setTemplateChooserOpen] = useState(false)
  /** Counter: the empty-page "Choose board" button bumps it and TopLeftBar opens the menu at the Board section. */
  const [menuRequest, setMenuRequest] = useState(0)
  /** Which section the next menu request scrolls to: the Board (empty-page "Choose board") or the Page (palette "Page size: Custom…"). */
  const [menuTarget, setMenuTarget] = useState<'board' | 'page'>('board')
  const [logoDialogOpen, setLogoDialogOpen] = useState(false)
  const [mermaidOpen, setMermaidOpen] = useState(false)
  // "My templates": saved on this device only (localStorage). Re-read each time the chooser opens; `templateSaveMode` opens it with the name field showing.
  const [userTemplates, setUserTemplates] = useState<UserTemplate[]>(() => loadUserTemplates())
  const [templateSaveMode, setTemplateSaveMode] = useState(false)
  useEffect(() => {
    if (templateChooserOpen) setUserTemplates(loadUserTemplates())
    else setTemplateSaveMode(false)
  }, [templateChooserOpen])
  const openSaveTemplate = () => {
    if (selectionKeysWithBox().size === 0) { showToast('Select something first to save it as a template'); return }
    setTemplateSaveMode(true)
    setTemplateChooserOpen(true)
  }
  // Returns an error message for the chooser to show, or null when the template was saved.
  const saveSelectionAsTemplate = (name: string): string | null => {
    const blocked = userTemplatesBlockedMessage()
    if (blocked) return blocked
    const copied = copyItems(strokesRef.current, selectionKeysWithBox())
    const stored = loadUserTemplates()
    const result = addUserTemplate(stored, name, copied, newTemplateId(), new Date().toISOString())
    if (!result.ok) return result.message
    if (!saveUserTemplates(result.templates)) return 'Could not save on this device (storage is full or blocked).'
    setUserTemplates(result.templates)
    setTemplateChooserOpen(false)
    showToast(`Saved template “${result.template.name}” on this device`)
    return null
  }
  const deleteUserTemplate = (id: string) => {
    const blocked = userTemplatesBlockedMessage()
    if (blocked) { showToast(blocked); return }
    const next = removeUserTemplate(loadUserTemplates(), id)
    if (saveUserTemplates(next)) setUserTemplates(next)
    else showToast('Could not update the saved templates on this device')
  }
  const toggleLibrary = () => {
    void refreshLibrary()
    if (!libraryOpen) window.setTimeout(() => void captureThumbnail(), 250) // after the Library has painted
    setLibraryOpen((open) => !open)
  }
  // Command palette (Desktop, Ctrl/Cmd+K). The ref is cleared the moment the palette closes so the command it runs is not refused as "a dialog is open".
  const [paletteOpen, setPaletteOpen] = useState(false)
  const paletteOpenRef = useRef(false)
  const openPalette = () => { paletteOpenRef.current = true; setPaletteOpen(true) }
  const closePalette = () => { paletteOpenRef.current = false; setPaletteOpen(false) }
  // The "Open: <title>" rows come from the Library list: each time the palette opens, the list is refreshed (rows appear when it arrives).
  useEffect(() => { if (paletteOpen) void refreshLibraryIfStale() }, [paletteOpen])
  // Text outline (Markdown) of the whole diagram: copied to the clipboard or downloaded as a .md file.
  const currentOutline = (): string => buildDiagramOutline(docTitle, pagesRef.current.map((slot, index) => (index === pageIndexRef.current ? strokesRef.current : slot.items)), pagesRef.current.map((slot) => slot.name ?? ''))
  const copyOutline = () => {
    const text = currentOutline()
    lastWrittenTextRef.current = text
    const done = () => showToast('Outline copied')
    const failed = () => showToast('Could not copy the outline')
    try {
      navigator.clipboard.writeText(text).then(done, failed)
    } catch {
      failed()
    }
  }
  // Current page as a Mermaid flowchart on the clipboard.
  const copyMermaid = () => {
    const result = buildMermaid(strokesRef.current)
    const text = result.text
    lastWrittenTextRef.current = text
    const noun = result.kind === 'class' ? (result.boxes === 1 ? 'class' : 'classes') : result.kind === 'sequence' ? (result.boxes === 1 ? 'participant' : 'participants') : result.boxes === 1 ? 'box' : 'boxes'
    const linkNoun = result.kind === 'sequence' ? (result.links === 1 ? 'message' : 'messages') : result.links === 1 ? 'link' : 'links'
    const done = () => showToast(result.kind === 'er' ? `Copied ER diagram as Mermaid${result.skipped ? '; text and ink skipped' : ''}` : `Copied ${result.boxes} ${noun} and ${result.links} ${linkNoun} as Mermaid${result.skipped ? '; text and ink skipped' : ''}`)
    const failed = () => showToast('Could not copy Mermaid')
    try {
      navigator.clipboard.writeText(text).then(done, failed)
    } catch {
      failed()
    }
  }
  // Excalidraw export: the selection when something is selected, else the current page.
  const downloadExcalidraw = () => {
    const keys = selectionKeysWithBox()
    // The saved file has its own background, so on a dark board it gets the board's sheet colour and the resolved ink (default ink would vanish on it).
    // The clipboard variant (copy as Excalidraw) keeps the stored colours: it is pasted into whatever scene the user has open.
    const exportPalette = boardPalette(boardRef.current)
    const exportItems = exportPalette.theme === 'light' ? strokesRef.current : strokesRef.current.map((item) => resolveItemForBoard(item, exportPalette, strokesRef.current))
    const built = buildExcalidrawFile(exportItems, keys, sheetColorForBoard(boardRef.current, PAGE_BACKGROUND_COLORS[pageBackgroundRef.current]))
    if (built.count === 0) { showToast(excalidrawExportMessage(built, 'Saved', false)); return }
    downloadBlob(new Blob([built.text], { type: 'application/json' }), excalidrawFileName(docTitle))
    showToast(excalidrawExportMessage(built, 'Saved', keys.size > 0))
  }
  const copyExcalidraw = () => {
    const keys = selectionKeysWithBox()
    const built = buildExcalidrawClipboard(strokesRef.current, selectionKeysWithBox())
    if (built.count === 0) { showToast(excalidrawExportMessage(built, 'Copied', false)); return }
    const text = built.text
    lastWrittenTextRef.current = text
    const done = () => showToast(excalidrawExportMessage(built, 'Copied', keys.size > 0))
    const failed = () => showToast('Could not copy for Excalidraw')
    try {
      navigator.clipboard.writeText(text).then(done, failed)
    } catch {
      failed()
    }
  }
  const downloadOutline = () => {
    downloadBlob(new Blob([currentOutline()], { type: 'text/markdown' }), outlineFileName(docTitle))
    showToast('Outline downloaded')
  }
  /** Extra palette entries beyond the keyboard shortcuts. Add one line here to make a new command searchable (a later template list can append its own). */
  const paletteExtras = (): Array<PaletteEntry & { run: () => void }> => [
    ...HLD_SHAPES.map((shape) => ({ id: `hld:${shape}`, label: `Insert shape: ${HLD_SHAPE_LABELS[shape]}`, group: 'Shapes', keywords: `hld system design add ${shapeKeywords(shape)}`, run: () => toggleHldShapeTool(shape) })),
    ...DIAGRAM_TEMPLATES.map((template) => ({ id: `template:${template.id}`, label: `Template: ${template.name}`, group: 'Templates', keywords: `insert starter layout ${template.description}`, run: () => { insertTemplate(template.id) } })),
    ...(alignTargetKeys().size > 0 ? (['left', 'center', 'right'] as const).map((align) => ({ id: `align:${align}`, label: `Align text ${align === 'center' ? 'centre' : align}`, group: 'Edit', keywords: 'text label alignment justify', run: () => pickTextAlign(align) })) : []),
    { id: 'excalidraw:import', label: 'Import Excalidraw file…', group: 'Templates', keywords: 'excalidraw open diagram json import paste', run: () => excalidrawFileRef.current?.click() },
    { id: 'logo:insert', label: 'Insert logo…', group: 'Shapes', keywords: 'tech brand icon logos simple icons kafka postgres redis docker kubernetes', run: () => setLogoDialogOpen(true) },
    { id: 'mermaid:insert', label: 'Insert from Mermaid…', group: 'Templates', keywords: 'import flowchart graph diagram text paste plantuml uml class sequence', run: () => setMermaidOpen(true) },
    { id: 'template:choose', label: 'Insert template…', group: 'Templates', keywords: 'starter layout my templates saved', run: () => setTemplateChooserOpen(true) },
    ...(selectionKeysWithBox().size > 0 ? [{ id: 'template:save', label: 'Save selection as template…', group: 'Templates', keywords: 'my templates store reuse', run: openSaveTemplate }] : []),
    { id: 'export:png', label: 'Export PNG', group: 'Export', keywords: 'image picture download', run: () => void exportPngFile(2, undefined, true).then((error) => { if (error) showToast(error) }) },
    { id: 'export:svg', label: 'Export SVG', group: 'Export', keywords: 'vector download', run: () => void exportSvgFile().then((error) => { if (error) showToast(error) }) },
    { id: 'view:presentPages', label: 'Present pages (slides: arrow keys or buttons step pages, each page fitted)', group: 'View', keywords: 'present slides slideshow talk pages fullscreen hide toolbars next previous', run: presentPages },
    { id: 'page:overview', label: 'Page overview', group: 'Pages', keywords: 'pages thumbnails grid reorder move jump', run: () => setPageOverviewOpen(true) },
    { id: 'page:insertBefore', label: 'Insert page before this one', group: 'Pages', keywords: 'add new blank page front cover earlier', run: insertPageBefore },
    { id: 'page:list', label: 'Insert page list', group: 'Pages', keywords: 'contents table of contents index pages names text', run: insertPageList },
    { id: 'page:copyToDiagram', label: 'Copy page to a new diagram', group: 'Pages', keywords: 'copy page export separate new diagram notebook split reuse', run: () => { void copyPageToDiagram(pageIndexRef.current) } },
    { id: 'page:duplicate', label: 'Duplicate page', group: 'Pages', keywords: 'copy page clone', run: duplicatePage },
    ...(currentSelectionKeys().size > 0 ? movePaletteEntries(pagesRef.current.map((slot) => slot.name ?? ''), pageIndexRef.current, canAddPage(pagesRef.current.length)).map((row) => ({ id: row.id, label: row.label, group: 'Pages', keywords: 'move selection send items to page', run: () => { moveSelectionToPageNow(row.target) } })) : []),
    ...goToPageRows(pagesRef.current.map((slot) => slot.name ?? '')).map((row) => ({ id: row.id, label: row.label, group: 'Pages', keywords: row.keywords, run: () => goToPage(row.index) })),
    { id: 'select:next', label: 'Select next item', group: 'Select', keywords: 'tab walk keyboard step forward reading order', run: () => { if (!walkTo(1) && !selectionMode) showToast('Switch to the Select tool first') } },
    { id: 'select:previous', label: 'Select previous item', group: 'Select', keywords: 'shift tab walk keyboard step back reading order', run: () => { if (!walkTo(-1) && !selectionMode) showToast('Switch to the Select tool first') } },
    ...(soleSelectedKey() !== null ? (['right', 'left', 'up', 'down'] as const).map((direction) => ({ id: `select:linked-${direction}`, label: `Select linked box: ${direction}`, group: 'Select', keywords: 'alt arrow walk neighbour connected keyboard', run: () => { if (!walkLinked(direction)) showToast('No linked box that way') } })) : []),
    ...(soleSelectedKey() !== null ? [{ id: 'select:similar', label: 'Select similar', group: 'Select', keywords: 'same kind shape matching', run: () => { if (!selectSimilarItems()) showToast('No similar items') } }] : []),
    ...(selectedConnectorId !== null ? [
      { id: 'connector:straight', label: 'Straight connector', group: 'Edit', keywords: 'line shape routing connector arrow', run: () => changeSelectedConnectorRouting('straight') },
      { id: 'connector:elbow', label: 'Elbow connector', group: 'Edit', keywords: 'line shape routing right angle connector arrow', run: () => changeSelectedConnectorRouting('elbow') },
      { id: 'connector:curved', label: 'Curved connector', group: 'Edit', keywords: 'line shape routing smooth bezier curve connector arrow', run: () => changeSelectedConnectorRouting('curved') },
    ] : []),
    ...(canInsertBoxNow() ? [{ id: 'connector:insert-box', label: 'Insert box into connector', group: 'Edit', keywords: 'add rectangle middle split connector arrow line box between', run: () => { insertBoxIntoSelectedConnector() } }] : []),
    ...(canSwapPositions(strokesRef.current, currentSelectionKeys()) ? [{ id: 'arrange:swap', label: 'Swap positions', group: 'Arrange', keywords: 'exchange switch two boxes places', run: () => { swapPositionsSelection() } }] : []),
    ...(canFlipSelection(strokesRef.current, flipKeysWithLabels()) ? [
      { id: 'arrange:flip-horizontal', label: 'Flip horizontal', group: 'Arrange', keywords: 'mirror reflect left right selection', run: () => { flipSelection('horizontal') } },
      { id: 'arrange:flip-vertical', label: 'Flip vertical', group: 'Arrange', keywords: 'mirror reflect up down selection', run: () => { flipSelection('vertical') } },
    ] : []),
    ...(canCenterOnPage(strokesRef.current, currentSelectionKeys()) ? [
      { id: 'arrange:center-page', label: 'Center on page', group: 'Arrange', keywords: 'centre middle page sheet align selection both', run: () => { centerSelectionOnPage('both') } },
      { id: 'arrange:center-page-horizontal', label: 'Center on page horizontally', group: 'Arrange', keywords: 'centre middle page sheet align selection left right', run: () => { centerSelectionOnPage('horizontal') } },
      { id: 'arrange:center-page-vertical', label: 'Center on page vertically', group: 'Arrange', keywords: 'centre middle page sheet align selection up down', run: () => { centerSelectionOnPage('vertical') } },
    ] : []),
    ...(canSameSize(strokesRef.current, currentSelectionKeys()) ? [
      { id: 'arrange:same-width', label: 'Same width', group: 'Arrange', keywords: 'size equal resize boxes match', run: () => { sameSizeSelection('width') } },
      { id: 'arrange:same-height', label: 'Same height', group: 'Arrange', keywords: 'size equal resize boxes match', run: () => { sameSizeSelection('height') } },
      { id: 'arrange:same-size', label: 'Same size', group: 'Arrange', keywords: 'width height equal resize boxes match', run: () => { sameSizeSelection('both') } },
    ] : []),
    ...(() => {
      const corners = cornersChoice(strokesRef.current, currentSelectionKeys())
      return corners === null ? [] : [corners === 'round'
        ? { id: 'corners:round', label: 'Corners: round', group: 'Edit', keywords: 'rounded rectangle corner radius box', run: () => { setSelectedCorners(true) } }
        : { id: 'corners:sharp', label: 'Corners: sharp', group: 'Edit', keywords: 'square rectangle corner box', run: () => { setSelectedCorners(false) } }]
    })(),
    ...(() => {
      const choice = arrowEndsChoice(strokesRef.current, selectedKeysRef.current)
      return choice === null ? [] : [
        ...(choice === 'both' ? [{ id: 'arrow:both-ends', label: 'Arrow: both ends', group: 'Edit', keywords: 'arrowhead two way bidirectional double connector', run: () => { setSelectedArrowEnds(true) } }] : []),
        ...(choice === 'one' ? [{ id: 'arrow:one-end', label: 'Arrow: one end', group: 'Edit', keywords: 'arrowhead one way single direction connector', run: () => { setSelectedArrowEnds(false) } }] : []),
      ]
    })(),
    ...(currentSelectionKeys().size > 0 ? [{ id: 'arrange:boundary', label: 'Add boundary', group: 'Arrange', keywords: 'frame group box around zone region trust', run: () => { addBoundaryAroundSelection() } }] : []),
    ...(currentSelectionKeys().size > 0 ? [{ id: 'view:focus', label: 'Focus on selection', group: 'View', keywords: 'fade dim highlight spotlight present explain isolate linked', run: () => { startFocus() } }] : []),
    ...(focusActive ? [{ id: 'view:focus-exit', label: 'Exit focus', group: 'View', keywords: 'focus fade dim leave stop', run: exitFocus }] : []),
    ...(canSelectConnected(strokesRef.current, currentSelectionKeys()) ? [
      { id: 'select:connected', label: 'Select connected', group: 'Select', keywords: 'neighbours arrows linked attached boxes', run: () => { selectConnectedItems(false) } },
      { id: 'select:linked', label: 'Select all linked', group: 'Select', keywords: 'transitive reachable chain connected everything arrows', run: () => { selectConnectedItems(true) } },
    ] : []),
    ...(stepTargets(strokesRef.current, currentSelectionKeys()).length > 0 ? [
      { id: 'flow:number', label: 'Number steps', group: 'Select', keywords: 'flow order sequence connectors arrows label 1 2 3', run: () => { numberFlowSteps() } },
      { id: 'flow:clear', label: 'Clear step numbers', group: 'Select', keywords: 'flow order sequence connectors arrows remove', run: () => { clearFlowSteps() } },
    ] : []),
    { id: 'export:outline-copy', label: 'Copy as text outline', group: 'Export', keywords: 'markdown summary list copy', run: copyOutline },
    { id: 'export:excalidraw-file', label: 'Download .excalidraw', group: 'Export', keywords: 'excalidraw export file save diagram json', run: downloadExcalidraw },
    ...(inputMode === 'desktop' ? [{ id: 'export:excalidraw-copy', label: 'Copy for Excalidraw', group: 'Export', keywords: 'excalidraw export clipboard paste copy diagram', run: copyExcalidraw }] : []),
    { id: 'style:use-as-default', label: 'Use as default for new shapes', group: 'Edit', keywords: 'default style new shape fill line width corners remember', run: () => { useAsDefaultShapeStyle() } },
    ...(newShapeStyle ? [{ id: 'style:reset-default', label: 'Reset default shape style', group: 'Edit', keywords: 'default style new shapes normal clear', run: () => { resetDefaultShapeStyle() } }] : []),
    { id: 'export:mermaid-copy', label: 'Copy as Mermaid', group: 'Export', keywords: 'flowchart diagram text copy markdown', run: copyMermaid },
    { id: 'export:outline-download', label: 'Download outline (.md)', group: 'Export', keywords: 'markdown text summary file', run: downloadOutline },
    { id: 'library:new', label: 'New diagram…', group: 'Diagrams', keywords: 'new create blank start fresh diagram page board chooser', run: () => { if (!libraryOpen) toggleLibrary() } },
    { id: 'library:open', label: 'Open library', group: 'Diagrams', keywords: 'library folders diagrams files browse home recent', run: () => { if (!libraryOpen) toggleLibrary() } },
    { id: 'storage:versions', label: 'Versions…', group: 'Diagram', keywords: 'history versions earlier older restore recover copy', run: () => setVersionsOpen(true) },
    { id: 'storage:backup', label: 'Back up library', group: 'Export', keywords: 'backup save everything folders diagrams zip download safety copy', run: () => { if (!backupApi.isBusy()) { setBackupFolder(null); setBackupDialog('backup-download') } } },
    { id: 'storage:restore', label: 'Restore from backup', group: 'Export', keywords: 'restore backup import library rebuild recover inkpadbackup', run: () => { if (!backupApi.isBusy()) setBackupDialog('restore-file') } },
    { id: 'export:notebooklm', label: 'Export for NotebookLM', group: 'Export', keywords: 'notebook lm google', run: () => void exportToNotebookLm() },
    ...(inputMode === 'desktop' ? [{ id: 'setting:grid-snap', label: gridSnap ? 'Snap to grid: off' : 'Snap to grid: on', group: 'Settings', keywords: 'snap grid align dots', run: () => updateGridSnap(!gridSnapRef.current) }] : []),
    ...(inputMode === 'desktop' ? [
      { id: 'edit:text-bigger', label: 'Bigger text', group: 'Edit', keys: textSizeShortcutKeys('Larger'), keywords: 'font size larger increase label text', run: () => { keyActionsRef.current({ kind: 'fontSize', direction: 1 }) } },
      { id: 'edit:text-smaller', label: 'Smaller text', group: 'Edit', keys: textSizeShortcutKeys('Smaller'), keywords: 'font size decrease reduce label text', run: () => { keyActionsRef.current({ kind: 'fontSize', direction: -1 }) } },
    ] : []),
    { id: 'setting:snapping', label: 'Toggle snapping', group: 'Settings', keywords: 'snap guides align', run: () => updateSnapping(!snappingRef.current) },
    { id: 'setting:sketchy', label: 'Toggle hand-drawn style', group: 'Settings', keywords: 'sketchy rough', run: toggleSketchy },
    ...boardCommands(boardStyleOf(board, sketchy), isDarkBoard(board)).map((command) => ({
      id: `setting:${command.id}`, label: command.label, group: 'Settings', keywords: command.keywords,
      run: command.kind === 'style' ? () => chooseBoardStyle(command.style, command.dark, command.shade) : () => chooseCanvasType(command.canvas),
    })),
    { id: 'page:size:current', label: `Page size: ${pageSizeLabel(undefined)}`, group: 'Pages', keywords: 'page size paper standard default growing sheet', run: () => { setPageSize(undefined) } },
    { id: 'page:layout:scroll', label: 'Page layout: Vertical scroll', group: 'Pages', keywords: 'page layout vertical scroll continuous stack pages one column long notes', run: () => { choosePageLayout('scroll') } },
    { id: 'page:layout:separate', label: 'Page layout: Separate pages', group: 'Pages', keywords: 'page layout separate pages one at a time single', run: () => { choosePageLayout(undefined) } },
    ...(Object.keys(PAGE_SIZES) as Array<keyof typeof PAGE_SIZES>).flatMap((word) => (['portrait', 'landscape'] as const).map((orient) => ({ id: `page:size:${word}:${orient}`, label: `Page size: ${pageSizeLabel(word, orient)}`, group: 'Pages', keywords: `page size paper sheet ${word} ${PAGE_SIZES[word].label.toLowerCase()} ${orient} print slide`, run: () => { setPageSize(word, orient) } }))),
    { id: 'page:size:custom', label: 'Page size: Custom…', group: 'Pages', keywords: 'page size paper sheet custom width height dimensions menu', run: () => { setMenuTarget('page'); setMenuRequest((count) => count + 1) } },
    ...(printMarginsApply(pageSpec.size) ? [{ id: 'view:printMargins', label: 'Print margins', group: 'View', keywords: 'paper print margin guide a4 letter a5 dashed', run: () => choosePrintMargins(!printMargins) }] : []),
    { id: 'view:fitPage', label: 'Fit page', group: 'View', keywords: 'zoom whole page sheet screen fit', run: fitPageView },
    { id: 'view:fitWidth', label: 'Fit width', group: 'View', keywords: 'zoom page width window fill scroll', run: fitWidthView },
    ...(['faint', 'normal', 'bold'] as const).map((strength) => ({ id: `setting:marks:${strength}`, label: `Marks: ${strength[0].toUpperCase()}${strength.slice(1)}`, group: 'Settings', keywords: 'marks dots lines strength projector contrast board', run: () => chooseMarkStrength(strength) })),
    // Always last: equal search scores keep list order, so commands stay above diagrams. Opening goes through the Library's own open function (the open diagram is saved first).
    ...diagramPaletteEntries(library, folders, currentDocId).map((entry) => ({ ...entry, run: () => { const id = diagramIdFromEntry(entry.id); if (id) void openStoredDiagram(id) } })),
  ]
  const runPaletteEntry = (id: string) => {
    const row = DESKTOP_SHORTCUTS.find((entry) => shortcutEntryId(entry) === id)
    if (row) {
      const input = shortcutKeyInput(row)
      if (input) { const command = keyCommand(input, 'desktop'); if (command) keyActionsRef.current(command) }
      return
    }
    const logoSlug = logoSlugFromEntry(id)
    if (logoSlug !== null) {
      const logo = findTechLogo(logoSlug)
      if (logo) insertLogo(logo, true)
      return
    }
    paletteExtras().find((entry) => entry.id === id)?.run()
  }
  // Find on the canvas (both modes): the bar, the query and which match is shown. Matches are searched again on every step, so edits and undo never leave stale ones.
  const [findOpen, setFindOpen] = useState(false)
  const [findQuery, setFindQuery] = useState('')
  const [findIndex, setFindIndex] = useState(-1)
  const [findFocusTick, setFindFocusTick] = useState(0)
  const findQueryRef = useRef('')
  const findIndexRef = useRef(-1)
  const [findReplaceOpen, setFindReplaceOpen] = useState(false)
  const [findReplacement, setFindReplacement] = useState('')
  const findReplacementRef = useRef('')
  const openFind = (withReplace = false) => { setFindOpen(true); if (withReplace) setFindReplaceOpen(true); setFindFocusTick((tick) => tick + 1) }
  const closeFind = () => setFindOpen(false)
  const findMatches = (query: string): SearchMatch[] => searchCanvas(pagesRef.current.map((slot, index) => (index === pageIndexRef.current ? strokesRef.current : slot.items)), query)
  // The bar's count is memoised on the query and a fingerprint of the searchable text of every page, so an ordinary re-render does not search again but an in-place label edit refreshes the count.
  const findCountCacheRef = useRef<{ query: string; fingerprint: string[]; count: number } | null>(null)
  const findCount = (query: string): number => {
    if (!query.trim()) return 0
    const sources = pagesRef.current.map((slot, index) => (index === pageIndexRef.current ? strokesRef.current : slot.items))
    const fingerprint = searchFingerprint(sources)
    const cache = findCountCacheRef.current
    if (cache && cache.query === query && sameSearchFingerprint(cache.fingerprint, fingerprint)) return cache.count
    const count = searchCanvas(sources, query).length
    findCountCacheRef.current = { query, fingerprint, count }
    return count
  }
  /** Shows the match: switches page, centres the view on the item (zooming out only when it does not fit) and selects it (a locked item is only shown). */
  const goToFindMatch = (match: SearchMatch): boolean => {
    if (match.pageIndex !== pageIndexRef.current) goToPage(match.pageIndex)
    if (pageIndexRef.current !== match.pageIndex) return false
    const canvas = canvasRef.current
    const item = strokesRef.current.find((candidate) => canvasItemKey(candidate) === match.key)
    if (!canvas || !item) return false
    const bounds = selectionBoundsWithEndLabels(routeConnectors(strokesRef.current), new Set([match.key]))
    if (bounds) {
      const rect = canvas.getBoundingClientRect()
      const insets = inputModeRef.current === 'desktop' ? DESKTOP_FIT_INSETS : { left: 16, top: 120, right: 16, bottom: 96 }
      const viewport = viewportRef.current
      const freeWidth = rect.width - insets.left - insets.right
      const freeHeight = rect.height - insets.top - insets.bottom
      const fits = bounds.width * viewport.scale <= freeWidth && bounds.height * viewport.scale <= freeHeight
      if (!fits && !navigationSettingsRef.current.zoomLocked && freeWidth >= 120 && freeHeight >= 120) {
        applyViewport(fitViewportToBoundsInset(bounds, rect.width, rect.height, insets, viewport.scale))
      } else {
        const targetX = (insets.left + rect.width - insets.right) / 2
        const targetY = (insets.top + rect.height - insets.bottom) / 2
        applyViewport({ scale: viewport.scale, offsetX: targetX - (bounds.x + bounds.width / 2) * viewport.scale, offsetY: targetY - (bounds.y + bounds.height / 2) * viewport.scale })
      }
    }
    if (isItemLocked(item)) { renderAll(); return true }
    // Selecting needs the Select tool (as Select all and paste do).
    if (!selectionMode && !lassoMode) toggleSelectTool()
    applySelectionState(normalizeSelection(expandToGroups(strokesRef.current, new Set([match.key]))))
    return true
  }
  const setFindCurrent = (index: number) => { findIndexRef.current = index; setFindIndex(index) }
  const changeFindQuery = (query: string) => {
    findQueryRef.current = query
    setFindQuery(query)
    const matches = findMatches(query)
    if (matches.length === 0) { setFindCurrent(-1); return }
    setFindCurrent(0)
    goToFindMatch(matches[0])
  }
  const changeFindReplacement = (text: string) => { findReplacementRef.current = text; setFindReplacement(text) }
  /** Replaces on all pages, or in one item. Each changed page gets one undo step on its own history (the current page through the normal history path); the result refreshes Find. */
  const runReplace = (only?: { pageIndex: number; key: string }): { replacements: number; changedItems: number } => {
    const query = findQueryRef.current
    if (!query.trim() || penBusy()) return { replacements: 0, changedItems: 0 }
    if (textEditorRef.current) commitTextEditor()
    pagesRef.current[pageIndexRef.current].items = strokesRef.current
    const result = replaceAcrossPages(pagesRef.current, pageIndexRef.current, strokesRef.current, query, findReplacementRef.current, { measureFor: createTextMeasure, fontMeasure: createFontMeasure(), ...(only ? { only } : {}) })
    if (result.replacements === 0) return { replacements: 0, changedItems: 0 }
    if (result.currentItems !== strokesRef.current) {
      saveHistory()
      strokesRef.current = result.currentItems
      historyCacheRef.current = null
      reconcileSelectedItems()
      setHasInk(strokesRef.current.length > 0)
    } else {
      scheduleAutosave() // only other pages changed
    }
    renderAll()
    bumpSelectionColor((n) => n + 1)
    return { replacements: result.replacements, changedItems: result.changedItems }
  }
  const replaceAllFind = () => {
    const done = runReplace()
    showToast(replaceToast(done.replacements, done.changedItems))
    if (done.replacements === 0) return
    const matches = findMatches(findQueryRef.current)
    setFindCurrent(matches.length === 0 ? -1 : 0)
    if (matches.length > 0) goToFindMatch(matches[0])
  }
  const replaceCurrentFind = () => {
    const matches = findMatches(findQueryRef.current)
    if (matches.length === 0) return
    const at = findIndexRef.current >= 0 && findIndexRef.current < matches.length ? findIndexRef.current : 0
    const current = matches[at]
    const done = runReplace({ pageIndex: current.pageIndex, key: current.key })
    showToast(replaceToast(done.replacements, done.changedItems))
    // The replaced item usually left the list, so the same index is the next match; when it still matches (its replacement contains the query) move on one.
    const next = findMatches(findQueryRef.current)
    if (next.length === 0) { setFindCurrent(-1); return }
    const stay = next[at]
    const index = stay && stay.key === current.key && stay.pageIndex === current.pageIndex ? (at + 1) % next.length : at % next.length
    setFindCurrent(index)
    goToFindMatch(next[index])
  }
  const stepFind = (delta: 1 | -1) => {
    const matches = findMatches(findQueryRef.current)
    if (matches.length === 0) { setFindCurrent(-1); return }
    const from = findIndexRef.current
    const next = from < 0 || from >= matches.length ? (delta > 0 ? 0 : matches.length - 1) : (from + delta + matches.length) % matches.length
    setFindCurrent(next)
    goToFindMatch(matches[next])
  }
  // A panel, dialog or text editor is open: shortcuts and Desktop paste leave the canvas alone.
  const overlayOpen = (): boolean => paletteOpenRef.current || shortcutHelpOpen || templateChooserOpen || logoDialogOpen || mermaidOpen || pageOverviewOpen || filePanelOpen || storagePanelOpen || libraryOpen || performanceDiagnosticsOpen || backupDialog !== null || Boolean(textEditor) || textEditorRef.current !== null || Boolean(classBoxEditor) || versionsOpen
  const editingBlocksCanvas = (): boolean => overlayOpen() || Boolean(codeEditor && liveCodeEditor())
  const canvasGestureActive = (): boolean => activePointerRef.current !== null || activeConnectorRef.current !== null || activeDragRef.current !== null || activeResizeRef.current !== null || activeRotateRef.current !== null || activeEndpointRef.current !== null || activeDividerRef.current !== null || activeLassoRef.current !== null || lassoDragRef.current !== null || textTapRef.current !== null || classTapRef.current !== null || activeObjectEraserRef.current !== null || minimapDragPointerRef.current !== null || umlToolboxDragRef.current !== null || mousePanRef.current !== null || activeQuickRef.current !== null
  // Shared by the keyboard commands and the Desktop paste event: an overlay or editor, an open context menu, any canvas gesture or marquee, or fingers down.
  const canvasCommandBlocked = (): boolean => editingBlocksCanvas() || Boolean(contextMenuRef.current) || canvasGestureActive() || activeMarqueeRef.current !== null || touchNav.touchCount() > 0
  // Desktop Ctrl+V with an empty in-app clipboard is not handled on keydown (so the browser still fires its paste event): this reads the system clipboard text from that event.
  const pasteEventRef = useRef<(event: ClipboardEvent) => void>(() => undefined)
  pasteEventRef.current = (event) => {
    if (inputModeRef.current !== 'desktop' || event.defaultPrevented) return
    const target = event.target as HTMLElement | null
    if (isTypingTarget(target?.tagName ?? 'BODY', Boolean(target?.isContentEditable))) return
    // Same guards as the Ctrl+V keydown path: no paste under a dialog, editor, context menu, gesture, marquee or fingers on the canvas (and then no preventDefault).
    if (canvasCommandBlocked()) return
    event.preventDefault()
    const at = cursorPointRef.current ? screenToCanvasPoint(cursorPointRef.current, viewportRef.current) : null
    const systemText = event.clipboardData?.getData('text/plain') ?? ''
    if (clipboardRef.current.length > 0) {
      // In-app items win over plain text, but Excalidraw JSON or Mermaid copied elsewhere wins over them (unless InkPad wrote that text itself).
      if (!isOwnClipboardText(systemText, lastWrittenTextRef.current) && pasteSystemText(systemText, at, true)) return
      pasteWithToast(at)
      return
    }
    if (!pasteSystemText(systemText, at)) showToast('Nothing to paste')
  }
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => pasteEventRef.current(event)
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])
  // Ctrl+N and the File panel "New": the choice remembered by the new-diagram chooser (none remembered = the older blank page).
  const newFromRemembered = () => {
    const options = rememberedNewDiagramOptions()
    if (options && newDiagramUsesHandFont(options) && textFontId !== 'excalifont') setTextFontId('excalifont')
    void newDiagram(options?.template, options)
  }
  const keyActionsRef = useRef<(command: KeyCommand) => boolean>(() => false)
  keyActionsRef.current = (command) => {
    if (command.kind === 'library' && libraryOpen) return true // the Library is already open: only keep the browser's open dialog away
    if (command.kind === 'saveNowRepeat') return true // a held Ctrl+S: swallowed, the first press already saved
    if (command.kind === 'saveNow') { if (activeStrokeRef.current === null && activePointerRef.current === null) saveNowWithToast(); return true } // saving works under dialogs, the Library and the palette too; never mid-stroke (the autosave follows when the stroke ends)
    // Nothing runs under a panel or dialog, while text is being edited, or in the middle of any canvas gesture.
    if (editingBlocksCanvas()) return false
    // Present mode: arrow keys step pages (see onKeyDown) and never nudge a selection.
    if (presentModeRef.current && command.kind === 'nudge') return true
    const gestureActive = canvasGestureActive()
    if (contextMenuRef.current) {
      // While the menu is open Escape closes it and no other shortcut runs.
      if (command.kind === 'deselect') { closeContextMenu(); return true }
      return false
    }
    const cancelableGesture = activeDragRef.current !== null || activeResizeRef.current !== null || activeRotateRef.current !== null || activeEndpointRef.current !== null || activeDividerRef.current !== null || activeLassoRef.current !== null || lassoDragRef.current !== null || activeMarqueeRef.current !== null || activeQuickRef.current !== null
    if (command.kind === 'deselect') {
      // Esc leaves the laser first (it has no selection or gesture of its own).
      if (laserModeRef.current && !cancelableGesture) { leaveLaser(); return true }
      // Then focus mode ends (before the selection is cleared); a drag in progress is cancelled first.
      if (focusRef.current !== null && !cancelableGesture && !gestureActive && touchNav.touchCount() === 0) { exitFocus(); return true }
      const action = escapeAction({ cancelableGesture, anyGesture: gestureActive || touchNav.touchCount() > 0, hasSelection: selectedKeysRef.current.size > 0 || selectedRectangleIdRef.current !== null })
      if (action === 'cancelGesture') return cancelActiveGesture()
      if (action === 'none') {
        // Nothing to cancel or deselect: Esc shows the toolbars again, but never under a stroke, a drag or a pinch.
        if (presentModeRef.current && !gestureActive && touchNav.touchCount() === 0) { setPresentMode(false); return true }
        return false
      }
    }
    if (gestureActive || activeMarqueeRef.current !== null || touchNav.touchCount() > 0) return false
    if (command.kind !== 'nudge') lastNudgeAtRef.current = null
    switch (command.kind) {
      case 'undo': undo(); return true
      case 'redo': redo(); return true
      case 'library': toggleLibrary(); return true
      case 'newDiagram': newFromRemembered(); return true
      case 'palette': openPalette(); return true
      case 'find': openFind(); return true
      case 'findReplace': openFind(true); return true
      case 'zoomIn': if (!navigationSettingsRef.current.zoomLocked) zoomBy(ZOOM_STEP); return true
      case 'zoomOut': if (!navigationSettingsRef.current.zoomLocked) zoomBy(1 / ZOOM_STEP); return true
      case 'zoomReset': zoomToActualSize(); return true
      case 'zoomFit': zoomToFitDesktop(); return true
      case 'zoomSelection': zoomToSelection(); return true
      case 'zoomPage': fitPageView(); return true
      case 'zoomWidth': fitWidthView(); return true
      case 'focus': return startFocus()
      case 'flip': return currentSelectionKeys().size > 0 ? (flipSelection(command.axis), true) : false
      case 'pagePrev': goToPage(pageIndexRef.current - 1); return true
      case 'pageNext': goToPage(pageIndexRef.current + 1); return true
      case 'presentMode': togglePresentMode(); return true
      case 'gridSnap': updateGridSnap(!gridSnapRef.current); return true
      case 'help': setShortcutHelpOpen((open) => !open); return true
      case 'deselect':
        if (selectedKeysRef.current.size === 0 && selectedRectangleIdRef.current === null) return false
        clearLassoSelection()
        return true
      case 'quickCreate': return quickCreateShape(command.direction)
      case 'walk': return walkTo(command.step)
      case 'walkLinked': return walkLinked(command.direction)
      case 'nudge': return nudgeSelection(command.dx, command.dy)
      case 'edit': {
        const target = editTargetForSelection(strokesRef.current, selectedKeysRef.current, selectedRectangleIdRef.current)
        if (target) return openEditTarget(target)
        // Desktop: Enter on one selected shape labels it, as a double-click does (letters stay tool shortcuts).
        const shapeAction = inputModeRef.current === 'desktop' ? shapeLabelForSelection(strokesRef.current, selectedKeysRef.current, selectedRectangleIdRef.current) : null
        if (!shapeAction) return false
        openShapeLabelAction(shapeAction)
        return true
      }
      case 'copy': return copyWithToast()
      case 'cut': return cutWithToast()
      case 'copyPng': return copyAsPng()
      case 'copyStyle': return copyStyleWithToast()
      case 'pasteStyle': return pasteStyleWithToast()
      case 'paste':
        // Desktop: no preventDefault, the browser's paste event brings the system clipboard text (see pasteEventRef), which decides between it and the in-app items.
        if (inputModeRef.current === 'desktop') return false
        return pasteWithToast(null)
      case 'duplicate': return duplicateWithToast()
      case 'deleteSelection': return deleteSelection()
      case 'selectAll': return selectAllItems()
      case 'layer': return moveSelectionLayer(command.move)
      case 'lock': return lockSelection()
      case 'toolLock': toggleToolLock(); return true
      case 'fontSize': return stepSelectedFontSize(command.direction)
      case 'group': return groupSelection()
      case 'ungroup': return ungroupSelection()
      case 'tool':
        setOptionsFor(null)
        switch (command.tool) {
          case 'pen': selectPenMode(); break
          case 'select': if (!selectionMode) toggleSelectTool(); break
          case 'eraser':
            setTextMode(false); setClassMode(false); setShapeMode(false); setShapeTool(null); setSelectionMode(false); setLassoMode(false); setConnectorMode(false); setUmlConnectorType(null); clearLassoSelection()
            setEraser(true)
            break
          case 'text': if (!textMode) toggleTextTool(); break
          case 'code': insertCodeBlock(); break
          case 'sticky': insertStickyNote(); break
          case 'laser': toggleLaserTool(); break
          case 'lasso': if (!lassoMode) toggleLassoTool(); break
          case 'connector': if (!connectorMode) toggleConnectorTool(); break
          case 'classBox': if (!(classMode && inkClassTool && hldShapeTool === null)) toggleInkClassTool(); break
          case 'rectangle': case 'diamond': case 'ellipse': case 'arrow': case 'line': if (shapeTool !== command.tool) toggleShapeDrawTool(command.tool); break
        }
        return true
    }
  }
  // Slides (present mode): these keys change page. Registered before the shortcut listener and stops it, so the same key never also nudges or pages twice.
  const slideKeyRef = useRef<(event: KeyboardEvent) => void>(() => undefined)
  slideKeyRef.current = (event) => {
    if (!presentModeRef.current) return
    const target = event.target as HTMLElement | null
    const tag = (target?.tagName ?? 'BODY').toUpperCase()
    const slideTarget = slideKeyTarget(event, pageIndexRef.current, pagesRef.current.length)
    // Not while a field, editor, dialog, menu or canvas gesture has the keyboard. Space is not a slide key (it pans on the desktop).
    if (slideTarget === null || isTypingTarget(tag, Boolean(target?.isContentEditable))) return
    if (canvasCommandBlocked()) return
    event.preventDefault()
    event.stopImmediatePropagation()
    // Same page (a held key, or the first / last page): swallow the key but do not redraw or refit.
    if (slideTarget === pageIndexRef.current) return
    showSlide(slideTarget)
  }
  useEffect(() => {
    const onSlideKey = (event: KeyboardEvent) => slideKeyRef.current(event)
    window.addEventListener('keydown', onSlideKey)
    return () => window.removeEventListener('keydown', onSlideKey)
  }, [])
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      clickPairRef.current = null
      const command = keyCommand(event, inputModeRef.current)
      if (!command) return
      const target = event.target as HTMLElement | null
      if (isTypingTarget(target?.tagName ?? 'BODY', Boolean(target?.isContentEditable))) {
        if (command.kind === 'saveNow') { event.preventDefault(); keyActionsRef.current(command); return } // Ctrl+S saves inside a text field too, without committing or closing it
        if (command.kind === 'palette' || command.kind === 'find' || command.kind === 'findReplace' || command.kind === 'saveNowRepeat') event.preventDefault() // Chrome's Ctrl+K (search bar) and Ctrl+F (find bar) never win, even inside a text field
        return
      }
      // Tab and Alt+Arrow walk the items only from the canvas: on a focused button, link or panel Tab keeps moving focus.
      if ((command.kind === 'walk' || command.kind === 'walkLinked') && !['BODY', 'CANVAS', 'MAIN', 'SECTION'].includes((target?.tagName ?? 'BODY').toUpperCase())) { if (command.kind === 'walkLinked') event.preventDefault(); return } // Alt+Left/Right on a focused button must not navigate Back
      // Enter on a focused button or link activates it: only a canvas-level Enter edits.
      if (command.kind === 'edit' && ['BUTTON', 'A'].includes((target?.tagName ?? '').toUpperCase())) return
      const handled = keyActionsRef.current(command)
      // Group, Ungroup, Library and the style shortcuts never fall through to the browser (Ctrl+G opens Chrome's find bar), even when they do nothing.
      if (handled || alwaysPreventsDefault(command, inputModeRef.current)) event.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Lane names (round 12): plain text children of the sheet layer, sized in sheet units because the layer is scaled by its transform.
  // They render only when the lane settings, the board or the sheet height change, never per stroke or frame.
  const laneHeaderLabels = canvasType === 'lanes' ? (() => {
    const dir = laneDir(pageLanes)
    return laneRects(pageLanes, sheetWidth, sheetHeight, sheetFrame.baseHeight, sheetFrame.width).map((rect) => {
      const label = laneLabel(rect, dir)
      if (!label) return null
      return (
        <span key={rect.slot} className="lane-label" style={{ left: label.x, top: label.y, fontSize: label.fontSize, color: palette.ink, transform: `translate(-50%, -50%)${label.rotate ? ` rotate(${label.rotate}deg)` : ''}` }}>{label.text}</span>
      )
    })
  })() : null

  // Vertical scroll layout (round 14): copies of the sheet around the active one (within 3 pages), each at its own place in a wrapper that shares the
  // viewport transform (written by renderAll), with the page-break label ("Page n" and the name) in the gap just above it. Absolute positions, so a
  // page switch moves nothing here (only the wrapper transform changes, in the same frame). Hidden in present mode.
  const printMarginsGuide = printMarginsVisible(printMargins, pageSpec.size) ? <div className="print-margins" style={{ ...printMarginsBox(sheetFrame), borderColor: palette.ink }} /> : null
  const stackSheets = pageLayout === 'scroll' && !presentMode ? (() => {
    const stride = stackStrideNow()
    const css = getPageTemplateCss(canvasType, pageSpacing, sheetMarksMemoRef.current(theme === 'light' ? undefined : palette, pageMarks, sheetColorForBoard(board, PAGE_BACKGROUND_COLORS[pageBackground]), palette.ink), pageLanes, sheetFrame)
    const labelColor = pageBreakLabelColor(theme)
    return (
      <div ref={stackLayerRef} className="stack-layer" aria-hidden="true">
        {stackSheetPages(pageIndex, pageCount).map((index) => (
          <div
            key={index}
            className="sheet-layer stack-sheet"
            data-board={chalkTextureApplies(board) ? theme : undefined}
            style={{ width: sheetWidth, height: sheetHeight, top: index * stride, backgroundColor: sheetColorForBoard(board, PAGE_BACKGROUND_COLORS[pageBackground]), backgroundImage: css.backgroundImage, backgroundSize: css.backgroundSize, ...(css.backgroundPosition !== undefined ? { backgroundPosition: css.backgroundPosition } : {}), ...(chalkGrain ? ({ '--chalk-grain': chalkGrain } as CSSProperties) : null) }}
          >
            {canvasType === 'lanes' && laneHeaderLabels}
            {printMarginsGuide}
            <span className="page-break-label" style={{ color: labelColor }}>{pageBreakLabel(index, pagesRef.current[index]?.name)}</span>
          </div>
        ))}
      </div>
    )
  })() : null

  return (
    <main className={`app-shell${presentMode ? ' ui-hidden' : ''}`} data-input-mode={inputMode}>
      <section className="canvas-stage" aria-label="Drawing canvas" data-board={theme === 'light' ? undefined : theme}>
        {stackSheets}
        <div
          ref={sheetLayerRef}
          className="sheet-layer"
          aria-hidden="true"
          data-board={chalkTextureApplies(board) ? theme : undefined}
          style={{ width: sheetWidth, height: sheetHeight, ...(chalkGrain ? ({ '--chalk-grain': chalkGrain } as CSSProperties) : null) }}
        >
          {canvasType === 'lanes' && laneHeaderLabels}
          {printMarginsGuide}
        </div>
        <div className={`page-pill${pagePill.visible ? ' page-pill-visible' : ''}`} role="status" aria-live="polite">{pagePill.text}</div>
        <div ref={eraserCursorRef} className="eraser-cursor" aria-hidden="true" />
        {laserMode && <canvas ref={laserCanvasRef} className="laser-overlay" aria-hidden="true" />}
        {PEN_BUTTON_DEBUG && <div ref={penButtonReadoutRef} className="pen-button-readout" role="status">pen button: waiting for the pen</div>}
        <canvas
          ref={canvasRef}
          className={`drawing-canvas${selectionMode ? ' selecting' : ''}${connectorMode || umlConnectorType !== null ? ' connecting' : ''}`}
          aria-label="White drawing canvas. Use an S Pen to draw."
          onPointerDown={onPointerDown}
          onContextMenu={onCanvasContextMenu}
          onDoubleClick={onCanvasDoubleClick}
          onMouseDown={(event) => { if (event.button === 1 && inputModeRef.current === 'desktop') event.preventDefault() }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}
          onPointerLeave={onPointerLeave}
        />
        {inlineRename && inputMode === 'desktop' && (
          <InlineRenameInput
            key={`${inlineRename.kind}:${inlineRename.index}`}
            x={inlineRename.x} y={inlineRename.y} width={inlineRename.width} value={inlineRename.value}
            maxLength={inlineRename.kind === 'lane' ? LANE_NAME_MAX_LENGTH : MAX_PAGE_NAME_LENGTH}
            label={inlineRename.kind === 'lane' ? `Lane ${inlineRename.index + 1} name` : `Name of page ${inlineRename.index + 1}`}
            onSave={(raw) => {
              if (inlineRename.kind === 'page') renamePage(inlineRename.index, raw)
              else updateLanes({ names: laneNamesWith(pageLanesRef.current, inlineRename.index, raw) })
              setInlineRename(null)
            }}
            onCancel={() => setInlineRename(null)}
          />
        )}
        {contextMenu && inputMode === 'desktop' && (() => {
          const hasSelection = selectedItemCount > 0 || hasSelectedRectangle
          const styleSource = soleStyleSource()
          const entries = contextMenuEntries({
            canCopyStyle: styleSource !== null && captureStyle(styleSource) !== null,
            canPasteStyle: copiedStyleRef.current !== null && hasSelection,
            hasSelection,
            clipboardHasItems: clipboardCount > 0,
            pageHasItems: hasInk,
            canEditText: editTargetForSelection(strokesRef.current, selectedKeysRef.current, selectedRectangleIdRef.current) !== null,
            lockedTarget: contextMenu.lockedKey !== null,
            anyLocked: strokesRef.current.some(isItemLocked),
            canGroup: canGroup(strokesRef.current, currentSelectionKeys()),
            canUngroup: canUngroup(strokesRef.current, currentSelectionKeys()),
            changeShapes: changeShapeChoices(strokesRef.current, currentSelectionKeys())?.choices ?? [],
            changeShapesExpanded: contextMenu.shapesExpanded === true,
            canNumberSteps: stepTargets(strokesRef.current, currentSelectionKeys()).length > 0,
            canSameSize: canSameSize(strokesRef.current, currentSelectionKeys()),
            canSwap: canSwapPositions(strokesRef.current, currentSelectionKeys()),
            canInsertBox: canInsertBoxNow(),
            canFlip: canFlipSelection(strokesRef.current, flipKeysWithLabels()),
            canCenterPage: canCenterOnPage(strokesRef.current, currentSelectionKeys()),
            canSelectConnected: canSelectConnected(strokesRef.current, currentSelectionKeys()),
            lineShape: selectedConnectorId !== null ? selectedConnectorRouting : null,
            arrowEnds: arrowEndsChoice(strokesRef.current, selectedKeysRef.current),
            corners: cornersChoice(strokesRef.current, currentSelectionKeys()),
            canSetDefaultStyle: defaultStyleSource() !== null,
            canSelectSimilar: (() => { const key = soleSelectedKey(); return key !== null && similarItemKeys(strokesRef.current, key).length > 0 })(),
            movePages: moveMenuChips(pagesRef.current.map((slot) => slot.name ?? ''), pageIndexRef.current, canAddPage(pagesRef.current.length)),
          })
          const split = splitContextMenuEntries(entries)
          const moreExpanded = contextMenu.moreExpanded === true
          const position = clampMenuPosition(contextMenu.x, contextMenu.y, CONTEXT_MENU_WIDTH, contextMenuSplitHeight(split, moreExpanded), window.innerWidth, window.innerHeight - menuBottomClearance(contextMenu.x, CONTEXT_MENU_WIDTH, dockRange()), CONTEXT_MENU_TOP_CLEARANCE)
          const maxHeight = contextMenuMaxHeight(position.y, window.innerHeight, menuBottomClearance(position.x, CONTEXT_MENU_WIDTH, dockRange()))
          const origin = `${position.x < contextMenu.x ? 'right' : 'left'} ${position.y < contextMenu.y ? 'bottom' : 'top'}`
          const renderRows = (list: ContextMenuEntry[], tag: string) => contextMenuRows(list).map((row, index) => row.separator
                ? <div key={`${tag}separator-${index}`} className="canvas-context-separator" role="separator" />
                : row.chips ? (
                  <div key={`${tag}chips-${row.chips[0].chipGroup}`} className="canvas-context-chips" role="group" aria-label={row.chips[0].chipGroup}>
                    <span className="canvas-context-chips-caption">{row.chips[0].chipGroup}</span>
                    <div className="canvas-context-chips-row">
                      {row.chips.map((chip) => (
                        <button key={chip.action} type="button" role="menuitem" className="canvas-context-chip" disabled={chip.disabled} title={chip.hint ? `${chip.label} (${chip.hint})` : chip.label} aria-label={chip.hint ? `${chip.label} (${chip.hint})` : chip.label} onClick={() => runContextMenuAction(chip.action, contextMenu.lockedKey)}>{chip.chip}</button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <button key={`${tag}${row.entry.action}`} type="button" role="menuitem" disabled={row.entry.disabled} onClick={() => runContextMenuAction(row.entry.action, contextMenu.lockedKey)}>
                    <span>{row.entry.label}</span>
                    {row.entry.hint && <kbd className="canvas-context-hint">{row.entry.hint}</kbd>}
                  </button>
                ))
          return (
            <div ref={contextMenuElementRef} className="canvas-context-menu" role="menu" aria-label="Canvas actions" style={{ left: position.x, top: position.y, maxHeight, transformOrigin: origin }} onContextMenu={(event) => event.preventDefault()} onKeyDown={onContextMenuKeyDown}>
              {renderRows(split.primary, 'p-')}
              {split.hasMore && (
                <button type="button" role="menuitem" className="canvas-context-more" aria-expanded={moreExpanded} onClick={() => runContextMenuAction('moreActions', contextMenu.lockedKey)}>
                  <span>{moreExpanded ? 'Fewer actions' : 'More actions'}</span>
                  <svg className="canvas-context-more-chevron" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              )}
              {split.hasMore && moreExpanded && <><div className="canvas-context-separator" role="separator" />{renderRows(split.secondary, 's-')}</>}
            </div>
          )
        })()}
        <div className={`app-toast${toast ? ' app-toast-visible' : ''}${hideEmptyToast(toast?.text, inputMode === 'desktop') ? ' app-toast-empty' : ''}`} role="status" aria-live="polite">{toast?.text ?? ''}{toast?.action && <button type="button" className="app-toast-action" onClick={() => { const run = toast.action?.run; setToast(null); run?.() }}>{toast.action.label}</button>}</div>
        {DRAW_READOUT_ENABLED && (
          <div className="draw-readouts" aria-hidden="true">
            <div className="draw-readout">{DRAW_FLAGS_TEXT}</div>
            <div ref={frameReadoutRef} className="draw-readout">last stroke: write a stroke to see frame timing</div>
            <div ref={redrawReadoutRef} className="draw-readout">page redraw (zoom/pan/undo/open): none yet</div>
            <div ref={drawReadoutRef} className="draw-readout" />
          </div>
        )}
        {textEditor && <TextEditorOverlay
          key={`${textEditor.itemId ?? 'new'}:${textEditor.x}:${textEditor.y}`}
          editor={textEditor}
          displayColor={resolveInk(textEditor.color, palette)}
          dark={theme !== 'light'}
          viewport={viewportRef.current}
          measure={createTextMeasure}
          onChange={(value) => { textEditorValueRef.current = value }}
          onCommit={commitTextEditor}
          onSizeKey={inputMode === 'desktop' ? stepEditorFontSize : undefined}
          onCancel={inputMode === 'desktop' ? () => { const e = textEditorRef.current; if (e && labelEscapeAction(e.itemId !== null || e.connectorId !== undefined, textEditorValueRef.current)==='cancel') cancelTextEditor(); else commitTextEditor() } : cancelTextEditor}
        />}
        {codeEditor && inputMode === 'desktop' && (() => {
          const block = strokesRef.current.find((candidate) => candidate.kind === 'code' && candidate.id === codeEditor.id)
          return block?.kind === 'code' ? <CodeEditorOverlay key={codeEditor.id} item={block} viewport={viewportRef.current} onChange={(value) => { codeEditorValueRef.current = value }} onCommit={commitCodeEditor} /> : null
        })()}
        {!hasInk && !textEditor && !codeEditor && !classBoxEditor && !libraryOpen && !filePanelOpen && !storagePanelOpen && !shortcutHelpOpen && !templateChooserOpen && !mermaidOpen && <EmptyCanvasHint desktop={inputMode === 'desktop'} onTemplates={() => setTemplateChooserOpen(true)} onBoard={() => { setMenuTarget('board'); setMenuRequest((count) => count + 1) }} />}
        <aside
          ref={umlToolboxRef}
          className={`uml-toolbox${umlToolboxMinimized ? ' minimized' : ''}${inputMode === 'desktop' ? ' desktop' : ''}`}
          aria-label="UML connector tools"
          style={umlToolboxPosition ? { left: umlToolboxPosition.left, top: umlToolboxPosition.top, transform: 'none' } : undefined}
        >
          {umlToolboxMinimized ? (
            <button
              className="uml-toolbox-restore"
              type="button"
              aria-label="Restore UML connector tools"
              title={inputMode === 'desktop' ? undefined : 'Restore UML connector tools (drag to move)'}
              onPointerDown={startUmlToolboxDrag}
              onPointerMove={moveUmlToolbox}
              onPointerUp={endUmlToolboxDrag}
              onPointerCancel={endUmlToolboxDrag}
              onLostPointerCapture={endUmlToolboxDrag}
              onClick={restoreUmlToolbox}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="7" height="6" rx="1"/><rect x="14" y="14" width="7" height="6" rx="1"/><path d="m9 9 6 6"/></svg>
              {inputMode === 'desktop' && <DockTip name={UML_RESTORE_TIP} hint="Drag to move" />}
            </button>
          ) : (
            <>
              <div
                className="uml-toolbox-header"
                onPointerDown={startUmlToolboxDrag}
                onPointerMove={moveUmlToolbox}
                onPointerUp={endUmlToolboxDrag}
                onPointerCancel={endUmlToolboxDrag}
                onLostPointerCapture={endUmlToolboxDrag}
              >
                <span>UML connectors</span>
                <span className="uml-toolbox-header-actions">
                  <span className="uml-toolbox-grip" aria-hidden="true">⠿</span>
                  <button
                    className="uml-toolbox-minimize"
                    type="button"
                    aria-label="Minimize UML toolbox"
                    title="Minimize"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => setUmlToolboxMinimized(true)}
                  >−</button>
                </span>
              </div>
              <div className="uml-toolbox-tools">
                {UML_CONNECTOR_TOOLS.map(({ type, label }) => (
                  <button
                    key={type}
                    className={`uml-tool-button${umlConnectorType === type ? ' selected' : ''}`}
                    type="button"
                    aria-label={`${label} connector`}
                    aria-pressed={umlConnectorType === type}
                    title={`Draw a ${label.toLowerCase()} connector`}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => selectUmlConnectorTool(type)}
                  >
                    <UmlConnectorIcon type={type} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </aside>
        <aside className={`viewport-navigator${navigatorMinimized ? ' minimized' : ''}`} aria-label="Canvas navigation">
          <PageControls index={pageIndex} count={pageCount} canAdd={canAddPage(pageCount) && hasInk} addHint={!canAddPage(pageCount) ? 'Page limit reached' : hasInk ? 'Add page after this one' : 'Write something on this page first'} onPrevious={() => goToPage(pageIndex - 1)} onNext={() => goToPage(pageIndex + 1)} onAdd={addPage} onInsertBefore={inputMode === 'desktop' ? insertPageBefore : undefined} onCopyToDiagram={inputMode === 'desktop' ? () => void copyPageToDiagram(pageIndex) : undefined} onDuplicate={duplicatePage} canDuplicate={canAddPage(pageCount)} duplicateHint={canAddPage(pageCount) ? 'Duplicate page: copy this page right after it' : 'Page limit reached'} onDelete={deletePage} onOverview={() => setPageOverviewOpen(true)} name={pagesRef.current[pageIndex]?.name ?? ''} desktop={inputMode === 'desktop'} />
          {navigatorMinimized ? (
            <button className="navigator-restore" type="button" aria-label="Show workspace map" title="Show workspace map" onClick={() => setNavigatorMinimized(false)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><rect x="7" y="8.5" width="6" height="5" rx="1"/></svg>
            </button>
          ) : (
            <>
              <div className="navigator-header">
                <span className="navigator-map-label">Workspace</span>
                <button
                  className="navigator-expand-button"
                  type="button"
                  aria-label="Minimize workspace map"
                  title="Minimize"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => { event.stopPropagation(); setNavigatorMinimized(true) }}
                >
                  <span aria-hidden="true">−</span>
                </button>
              </div>
              <div className="navigator-maps">
                <div className="navigator-map-section">
                  <canvas
                    ref={minimapRef}
                    className="navigator-map"
                    style={{ height: Math.min(220, 108 + Math.max(0, sheetHeight - SHEET_MIN_HEIGHT) * 0.06) }}
                    aria-label="Workspace overview. Click or drag to navigate the full drawing area."
                    onPointerDown={onMinimapPointerDown}
                    onPointerMove={onMinimapPointerMove}
                    onPointerUp={onMinimapPointerEnd}
                    onPointerCancel={onMinimapPointerEnd}
                    onLostPointerCapture={onMinimapPointerEnd}
                  />
                </div>
              </div>
              <div className="navigator-controls">
                <button type="button" onClick={fitCanvasView}>Fit canvas</button>
                <button type="button" onClick={fitDrawingView}>Fit drawing</button>
                <button type="button" onClick={fitPageView}>Fit page</button>
                <button type="button" onClick={resetView}>Reset</button>
              </div>
            </>
          )}
          <div className={`navigator-status status-${saveStatus}`} role="status">{statusLabel(saveStatus, storage.kind)}</div>
        </aside>
      </section>
      {/* With the zoom lock on the screen is in focus mode: the menu, folders, title and account hide; undo/redo, the dock, the pen colours and the zoom controls stay. */}
      {!zoomLockActive && (
        <TopLeftBar
          history={inputMode === 'desktop' ? { canUndo, canRedo, onUndo: undo, onRedo: redo } : undefined}
          title={docTitle}
          onRenameTitle={renameDiagram}
          pageTemplate={pageTemplate}
          onPageTemplate={(value) => chooseCanvasType(value)}
          pageCanvas={pageCanvas}
          onCanvasType={chooseCanvasType}
          board={board}
          onBoardStyle={chooseBoardStyle}
          marks={pageMarks}
          onMarks={chooseMarkStrength}
          lanes={pageLanes}
          onLanes={updateLanes}
          menuRequest={menuRequest}
          menuTarget={menuTarget}
          pageSpec={pageSpec}
          onPageSize={setPageSize}
          pageLayout={pageLayout}
          onPageLayout={choosePageLayout}
          sheetEnlarged={sheetEnlarged}
          printMargins={printMargins}
          onPrintMargins={choosePrintMargins}
          pageSpacing={pageSpacing}
          onPageSpacing={setPageSpacing}
          sketchy={sketchy}
          onSketchy={toggleSketchy}
          pageBackground={pageBackground}
          onPageBackground={setPageBackground}
          inputMode={inputMode}
          onInputMode={updateInputMode}
          snapping={snapping}
          onSnapping={updateSnapping}
          gridSnap={gridSnap}
          onGridSnap={updateGridSnap}
          onShortcutHelp={() => setShortcutHelpOpen(true)}
          onCommandPalette={openPalette}
          onInsertPageList={insertPageList}
          oneFingerPan={navigationSettings.oneFingerPan}
          onOneFingerPan={(value) => updateNavigationSettings({ oneFingerPan: value })}
          tapUndo={tapUndo}
          onTapUndo={(value) => { setTapUndo(value); saveTapUndo(value) }}
          hasInk={hasInk}
          filePanelOpen={filePanelOpen}
          onToggleFilePanel={() => setFilePanelOpen((open) => !open)}
          onClear={clearCanvas}
          onSlimInk={slimInk}
          libraryOpen={libraryOpen}
          statusText={statusLabel(saveStatus, storage.kind)}
          statusOk={saveStatus === 'saved'}
          onOpenLibrary={toggleLibrary}
          storage={storage}
          onOpenStorage={() => setStoragePanelOpen(true)}
          onOpenVersions={() => setVersionsOpen(true)}
          backupReminder={backupReminderNotice ? { text: backupReminderNotice.text, onBackUp: () => { if (!backupApi.isBusy()) { setBackupFolder(null); setBackupDialog('backup-download') } }, onLater: snoozeBackupNotice } : null}
          diagnostics={{ enabled: PERFORMANCE_DIAGNOSTICS_ENABLED, open: performanceDiagnosticsOpen, onToggle: () => setPerformanceDiagnosticsOpen((open) => !open), onFillTestInk: fillTestInk, onRemoveTestInk: removeTestInk }}
        />
      )}
      {(inputMode !== 'desktop' || zoomLockActive) && <HistoryBar desktop={inputMode !== 'tablet'} canUndo={canUndo} canRedo={canRedo} onUndo={undo} onRedo={redo} />}
      <AccountButton profile={driveProfile} needsReconnect={storage.kind === 'drive' && storage.locked} onReconnect={() => void reconnectDeviceFolder()} hideAccount={zoomLockActive} onOpenStorage={() => setStoragePanelOpen(true)} leading={inputMode === 'desktop' ? <DesktopStatusCluster status={saveStatus} hasContent={hasInk} text={desktopStatusText(saveStatus, statusLabel(saveStatus, storage.kind), hasInk, true, autosavePending)} onSave={saveNowWithToast} onExport={() => setFilePanelOpen((open) => !open)} exportOpen={filePanelOpen} hideExport={zoomLockActive} flashKey={statusFlash} /> : accountLeading(penModeActive, inputMode, <PenColors color={color} onColor={selectColor} theme={theme} />)} />
      <ContextPanel boardTheme={theme}
        desktop={inputMode === 'desktop'}
        contextName={inputMode === 'desktop' ? optionsContextName({ count: selectedItemCount + (hasSelectedRectangle && selectedItemCount === 0 ? 1 : 0), selectedKind: hasSelectedRectangle && selectedItemCount === 0 ? 'rectangle' : (selectedItemCount === 1 ? (strokesRef.current.find((item) => currentSelectionKeys().has(canvasItemKey(item)))?.kind ?? null) : null), tool: shapeTool, eraser, text: textMode, editing: textEditor ? (textEditor.connectorId !== undefined || textEditor.centerOn ? 'label' : 'text') : null }) : undefined}
        showDisplayMode={shapeTool === null}
        showSelectionColor={inputMode === 'desktop' && (selectedItemCount > 0 || hasSelectedRectangle)}
        selectionColor={selectionColor(strokesRef.current, currentSelectionKeys())}
        onSelectionColor={recolorSelection}
        fill={inputMode === 'desktop' && selectionHasFillable(strokesRef.current, currentSelectionKeys())
          ? { color: selectionFillColor(strokesRef.current, currentSelectionKeys()), onFill: fillSelection, onMatchOutline: (hex) => recolorSelection(hex, true), outlineFor: matchingOutline }
          : null}
        showEraser={inputMode === 'desktop' && eraser}
        selectionWidth={inputMode === 'desktop' && selectionHasOutlineWidth(strokesRef.current, currentSelectionKeys())
          ? { value: selectionStrokeWidth(strokesRef.current, currentSelectionKeys()), onChange: changeSelectionWidth, onEnd: endWidthChange }
          : null}
        lineStyle={inputMode === 'desktop'
          ? (currentSelectionKeys().size > 0
            ? (strokesRef.current.some((item) => currentSelectionKeys().has(canvasItemKey(item)) && hasLineDash(item)) ? { value: selectionDash(strokesRef.current, currentSelectionKeys()), label: 'Line style', onChange: changeLineDash } : null)
            : (shapeTool !== null ? { value: lineDashDefault, label: 'Line style for new shapes', onChange: changeLineDash } : null))
          : null}
        arrowheads={inputMode === 'desktop' && selectionHasArrowheads(strokesRef.current, currentSelectionKeys())
          ? { value: selectionArrowheads(strokesRef.current, currentSelectionKeys()), onChange: changeArrowheads }
          : null}
        newShapeDefault={currentSelectionKeys().size > 0 || newShapeStyle ? { canSet: defaultStyleSource() !== null, isSet: newShapeStyle !== null, onSet: () => { useAsDefaultShapeStyle() }, onReset: () => { resetDefaultShapeStyle() } } : null}
        logoName={(() => { const target = selectedLogoBox(strokesRef.current, currentSelectionKeys(), findTechLogo); return target === null ? null : { shown: findLogoNameLabels(strokesRef.current, target.box, target.logo).length > 0, onChange: setSelectedLogoName } })()}
        logoColor={(() => { const choice = logoColorChoice(strokesRef.current, currentSelectionKeys()); return choice === null ? null : { brand: choice === 'brand', onChange: setSelectedLogoColor } })()}
        corners={(() => { const choice = cornersChoice(strokesRef.current, currentSelectionKeys()); return choice === null ? null : { rounded: choice === 'sharp', onChange: setSelectedCorners } })()}
        changeShape={(() => { const offered = changeShapeChoices(strokesRef.current, currentSelectionKeys()); return offered ? { choices: offered.choices, onChange: (id) => { changeShapeSelection(id) } } : null })()}
        centerPage={canCenterOnPage(strokesRef.current, currentSelectionKeys()) ? { onCenter: (op) => { centerSelectionOnPage(op) } } : null}
        flip={canFlipSelection(strokesRef.current, flipKeysWithLabels()) ? { onFlip: (axis) => { flipSelection(axis) } } : null}
        sameSize={canSameSize(strokesRef.current, currentSelectionKeys()) ? { onSameSize: (mode) => { sameSizeSelection(mode) } } : null}
        boundaryTools={currentSelectionKeys().size > 0 ? { onFocus: () => { startFocus() }, onAddBoundary: () => { addBoundaryAroundSelection() }, onSelectConnected: canSelectConnected(strokesRef.current, currentSelectionKeys()) ? () => { selectConnectedItems(false) } : null } : null}
        selectionTools={inputMode !== 'desktop' && currentSelectionKeys().size > 0 ? (() => {
          const keys = currentSelectionKeys()
          const sole = soleSelectedKey()
          const source = soleStyleSource()
          return {
            onSelectSimilar: sole !== null && similarItemKeys(strokesRef.current, sole).length > 0 ? () => { selectSimilarItems() } : null,
            onCopyStyle: source !== null && captureStyle(source) !== null ? () => { copyStyleWithToast() } : null,
            onPasteStyle: () => { pasteStyleWithToast() },
            canPasteStyle: copiedStyleRef.current !== null,
            onNumberSteps: stepTargets(strokesRef.current, keys).length > 0 ? () => { numberFlowSteps() } : null,
          }
        })() : null}
        movePages={inputMode !== 'desktop' && currentSelectionKeys().size > 0
          ? { chips: moveMenuChips(pagesRef.current.map((slot) => slot.name ?? ''), pageIndexRef.current, canAddPage(pagesRef.current.length)), onMove: (action) => { const target = parseMoveAction(action); if (target !== null) moveSelectionToPageNow(target) } }
          : null}
        layer={inputMode === 'desktop' && (selectedItemCount > 0 || hasSelectedRectangle) ? { onMove: (move) => { moveSelectionLayer(move) } } : null}
        arrange={inputMode === 'desktop' && canAlign(strokesRef.current, currentSelectionKeys())
          ? { canAlign: true, canDistribute: canDistribute(strokesRef.current, currentSelectionKeys()), onAlign: alignSelection, onDistribute: distributeSelection }
          : null}
        group={(canGroup(strokesRef.current, currentSelectionKeys()) || canUngroup(strokesRef.current, currentSelectionKeys()))
          ? { canGroup: canGroup(strokesRef.current, currentSelectionKeys()), canUngroup: canUngroup(strokesRef.current, currentSelectionKeys()), onGroup: () => { groupSelection() }, onUngroup: () => { ungroupSelection() } }
          : null}
        rotation={rotationPanel}
        code={codePanel}
        objectEraser={objectEraser}
        eraserSize={eraserSize}
        onEraserMode={(whole) => { setObjectEraser(whole); setEraser(true) }}
        onEraserSize={(size) => { setEraserSize(size); setObjectEraser(false); setEraser(true) }}
        showStyle={inputMode === 'desktop' ? ((penModeActive || shapeTool !== null) && selectedItemCount === 0 && !hasSelectedRectangle) : optionsFor === 'pen' && penModeActive}
        color={color}
        onColor={selectColor}
        width={width}
        onWidth={setWidth}
        strokeDisplayMode={strokeDisplayMode}
        onStrokeDisplayMode={setStrokeDisplayMode}
        showTextSizes={(optionsFor === 'text' || inputMode === 'desktop') && textMode}
        textSize={inputMode === 'desktop' ? (textEditor ? textEditor.fontSize : (selectedTextItem()?.fontSize ?? textSize)) : textSize}
        onTextSize={pickTextSize}
        textSizeChoices={inputMode === 'desktop' ? TEXT_FONT_SIZES_DESKTOP : undefined}
        textAlign={textAlignPanel}
        connectorLabelSize={selectedConnectorLabel && selectedItemCount === 1 && selectedConnectorId !== null ? (() => { const c = selectedLabelledConnector(); return c && !c.locked ? { size: connectorLabelFontSize(c), onPick: pickConnectorLabelSize } : undefined })() : undefined}
        textFit={textFitOn === null ? undefined : { on: textFitOn, onToggle: toggleTextFit }}
        showTextFonts={((optionsFor === 'text' || inputMode === 'desktop') && textMode) || (selectedTextId !== null && selectedItemCount === 1)}
        textFontId={selectedTextFont ?? textFontId}
        onTextFont={changeTextFontChoice}
        selectedItemCount={selectedItemCount}
        onClearSelection={clearLassoSelection}
        canDelete={selectedItemCount > 0 || hasSelectedRectangle}
        onDeleteSelection={() => { deleteSelection() }}
        canCopy={selectedItemCount > 0 || hasSelectedRectangle}
        canPaste={clipboardCount > 0}
        onCopy={() => { copySelection() }}
        onPaste={() => { pasteClipboard() }}
        onDuplicate={() => { duplicateSelection() }}
        relationship={selectedConnectorId !== null && selectedConnectorType !== null
          ? { type: selectedConnectorType, reversed: selectedConnectorReversed, routing: selectedConnectorRouting, hasLabel: selectedConnectorLabel, twoWay: selectedConnectorTwoWay, onTwoWay: setSelectedArrowEnds, onEditLabel: () => { if (selectedConnectorId !== null) editConnectorLabel(selectedConnectorId) }, canInsertBox: canInsertBoxNow(), onInsertBox: () => { insertBoxIntoSelectedConnector() }, onChange: changeSelectedConnectorType, onReverse: reverseSelectedConnector, onRouting: changeSelectedConnectorRouting, ...endLabelProps(selectedConnectorId) }
          : null}
      />
      {pageOverviewOpen && <PageOverview count={pageCount} current={pageIndex} names={pagesRef.current.map((slot) => slot.name ?? '')} onRename={renamePage} onInsertBefore={() => { insertPageBefore(); setPageOverviewOpen(false) }} canInsertBefore={canAddPage(pageCount) && hasInk} insertBeforeHint={!canAddPage(pageCount) ? 'Page limit reached' : hasInk ? `Add a blank page in front of page ${pageIndex + 1}` : 'Write something on this page first'} onCopyToDiagram={(index) => { setPageOverviewOpen(false); void copyPageToDiagram(index) }} loadThumbnail={renderPageThumbnail} onGo={(index) => { goToPage(index); setPageOverviewOpen(false) }} onMove={movePageTo} onClose={() => setPageOverviewOpen(false)} />}
      {deletedPageNumber !== null && <PageUndoBar pageNumber={deletedPageNumber} onUndo={undoDeletePage} />}
      {moveUndoBar !== null && deletedPageNumber === null && <MoveUndoBar message={moveUndoBar.message} onUndo={undoMoveToPage} />}
      {findOpen && <FindBar query={findQuery} onQueryChange={changeFindQuery} count={findCount(findQuery)} index={findIndex} onNext={() => stepFind(1)} onPrevious={() => stepFind(-1)} onClose={closeFind} focusTick={findFocusTick} desktop={inputMode === 'desktop'} replaceOpen={findReplaceOpen} onToggleReplace={() => setFindReplaceOpen((open) => !open)} replacement={findReplacement} onReplacementChange={changeFindReplacement} onReplace={replaceCurrentFind} onReplaceAll={replaceAllFind} />}
      {shortcutHelpOpen && inputMode === 'desktop' && <ShortcutHelp onClose={() => setShortcutHelpOpen(false)} />}
      {paletteOpen && inputMode === 'desktop' && <CommandPalette entries={[...withoutDuplicateTextSizeEntries(shortcutPaletteEntries()), ...paletteExtras()]} onRun={runPaletteEntry} onClose={closePalette} />}
      <input ref={excalidrawFileRef} type="file" accept=".excalidraw,application/json" hidden onChange={(event) => { openExcalidrawFile(event.target.files?.[0]); event.target.value = '' }} />
      {logoDialogOpen && <LogoDialog onInsert={insertLogo} onClose={() => setLogoDialogOpen(false)} />}
      {mermaidOpen && <MermaidDialog onInsert={importMermaid} onClose={() => setMermaidOpen(false)} />}
      {templateChooserOpen && <TemplateChooser onChoose={insertTemplate} onClose={() => setTemplateChooserOpen(false)} onMermaid={() => { setTemplateChooserOpen(false); setMermaidOpen(true) }} userTemplates={userTemplates} onChooseUser={insertUserTemplate} onDeleteUser={deleteUserTemplate} canSave={selectedItemCount > 0 || hasSelectedRectangle} startSaving={templateSaveMode} onSave={saveSelectionAsTemplate} />}
      <ZoomControls desktop={inputMode === 'desktop'} hasSelection={currentSelectionKeys().size > 0} onZoomChoice={applyZoomChoice} zoomPercent={zoomPercent} locked={zoomLockActive} onToggleLock={() => updateNavigationSettings({ zoomLocked: !zoomLockActive })} onZoomIn={() => zoomBy(ZOOM_STEP)} onZoomOut={() => zoomBy(1 / ZOOM_STEP)} />
      <ToolDock
        desktop={inputMode === 'desktop'}
        dockRef={toolbarRef}
        eraserControlRef={eraserControlRef}
        penActive={penModeActive}
        eraserActive={eraser}
        eraserMenuOpen={eraserMenuOpen}
        selectionActive={selectionMode}
        lassoActive={lassoMode}
        connectorActive={connectorMode || umlConnectorType !== null}
        textActive={textMode}
        classActive={classMode && !inkClassTool}
        inkClassActive={classMode && inkClassTool && hldShapeTool === null}
        hldShapeActive={classMode && inkClassTool ? hldShapeTool : null}
        onHldShape={toggleHldShapeTool}
        onLogo={insertLogo}
        shapeActive={shapeMode}
        shapeTool={shapeTool}
        onShapeTool={toggleShapeDrawTool}
        onPen={tapPenTool}
        onEraser={tapEraserTool}
        onSelect={toggleSelectTool}
        onLasso={toggleLassoTool}
        onConnector={toggleConnectorTool}
        onText={toggleTextTool}
        onTextOptions={openTextOptions}
        onClass={toggleClassTool}
        onInkClass={toggleInkClassTool}
        onShapes={toggleShapeTool}
        tidyLabel={tidyScope(strokesRef.current, selectedKeysRef.current).selection ? 'Tidy selected' : 'Tidy all'}
        onTidy={tidyDiagram}
        onCode={insertCodeBlock}
        onFind={openFind}
        onSticky={insertStickyNote}
        toolLock={toolLock}
        onToolLock={toggleToolLock}
        onTemplates={() => setTemplateChooserOpen(true)}
        onMermaid={() => setMermaidOpen(true)}
        onExcalidraw={() => excalidrawFileRef.current?.click()}
        laserActive={laserMode}
        onLaser={toggleLaserTool}
        presentActive={presentMode}
        onPresent={togglePresentMode}
        onDuplicatePage={duplicatePage}
        onPageOverview={() => setPageOverviewOpen(true)}
        canDuplicatePage={canAddPage(pageCount)}
      />
      {focusActive && <button className="focus-chip" type="button" title="Exit focus (Esc)" onClick={exitFocus}>Focused · Exit</button>}
      {showSlideControl(presentMode, pageCount) && (
        <div className="slide-nav" role="group" aria-label="Slides">
          <button type="button" aria-label="Previous page" title="Previous page (Left arrow or PageUp)" disabled={!slideStepEnabled(pageIndex, pageCount).previous} onClick={() => showSlide(pageIndexRef.current - 1)}>‹</button>
          <span className="slide-nav-label" aria-live="polite" aria-label={`Page ${pageIndex + 1} of ${pageCount}`}>{slideLabel(pageIndex, pageCount)}</span>
          <button type="button" aria-label="Next page" title="Next page (Right arrow, PageDown or Space)" disabled={!slideStepEnabled(pageIndex, pageCount).next} onClick={() => showSlide(pageIndexRef.current + 1)}>›</button>
        </div>
      )}
      {presentMode && <button className="show-toolbars-pill" type="button" title="Show the toolbars (Alt+Z or Esc)" onClick={() => setPresentMode(false)}>Show toolbars</button>}
      {classBoxEditor && <ClassBoxDialog
        key={`${classBoxEditor.rectangleId ?? 'new'}:${classBoxEditor.x}:${classBoxEditor.y}`}
        initial={classBoxEditor.content}
        isNew={classBoxEditor.rectangleId === null || !classBoxEditor.content.name && !classBoxEditor.content.attributes && !classBoxEditor.content.methods}
        onDone={commitClassBox}
        onCancel={() => setClassBoxEditor(null)}
      />}
      {storagePanelOpen && <StoragePanel
        storage={storage}
        profile={driveProfile}
        saveStatus={saveStatus}
        notice={fileNotice}
        onClose={() => { setStoragePanelOpen(false); setStorageFolderId(null) }}
        onChooseDeviceFolder={() => void chooseDeviceFolder()}
        onReconnect={() => void reconnectDeviceFolder()}
        onConnectDrive={() => void connectDrive()}
        onUseBrowserStorage={() => void useBrowserStorage()}
        onCopyBrowserHere={() => void copyBrowserToDevice()}
        lastBackupLine={lastBackupLine}
        openFolder={folders.find((folder) => folder.id === storageFolderId) ?? null}
        onOpenBackup={(mode, folder) => { if (!backupApi.isBusy()) { setBackupFolder(folder ?? null); setBackupDialog(mode) } }}
      />}
      {versionsOpen && <VersionsDialog api={versionsApi} docId={currentDocId} onClose={() => setVersionsOpen(false)} />}
      {backupDialog && <BackupDialog key={`${backupDialog}:${backupFolder?.id ?? ''}`} mode={backupDialog} api={backupApi} folder={backupFolder ?? undefined} onClose={() => { setBackupDialog(null); setBackupFolder(null) }} />}
      {libraryOpen && <HomeScreen
        loadForSearch={loadForSearch}
        library={library}
        folders={folders}
        currentId={currentDocId}
        thumbnails={thumbnails}
        starredIds={starredIds}
        onToggleStar={(id) => void toggleStar(id)}
        starsSync={storage.kind === 'drive'}
        notice={fileNotice}
        storageText={storageLabel(storage)}
        storageLocked={storage.locked}
        showConnectHint={storage.kind === 'browser'}
        onClose={() => setLibraryOpen(false)}
        onOpenDiagram={(id) => { setLibraryOpen(false); void openStoredDiagram(id) }}
        onNewDiagram={(folderId, template, options, starter) => {
          setLibraryOpen(false)
          // Same as picking Sketch or Chalkboard on an open diagram: new text uses the hand-drawn font.
          if (newDiagramUsesHandFont(options) && textFontId !== 'excalifont') setTextFontId('excalifont')
          void newDiagramIn(folderId, template, options, starter)
        }}
        onImportFile={(file) => void importDocumentFile(file)}
        onCreateFolder={(name, parentId) => createFolder(name, parentId)}
        onRenameFolder={(id, name) => renameFolder(id, name)}
        onRenameDiagram={(id, title) => renameStoredDiagram(id, title)}
        onMakeCopy={(id) => copyStoredDiagram(id)}
        onDeleteFolder={(id, confirmed) => deleteFolder(id, confirmed)}
        onFolderDeleteScheduled={(id) => releaseFolderTarget(id)}
        onBackupFolder={(folder) => { if (!backupApi.isBusy()) { setBackupFolder(folder); setBackupDialog('backup-download') } }}
        onOpenFolderChange={(id) => { libraryFolderRef.current = id }}
        onMoveDiagram={(docId, folderId) => moveDiagram(docId, folderId)}
        canMoveFolders={storage.kind !== 'device'}
        onMoveFolder={(id, parentId) => moveFolder(id, parentId)}
        onDeleteDiagram={(id) => deleteStoredDiagram(id)}
        onChangeStorage={() => { setStorageFolderId(libraryFolderRef.current); setLibraryOpen(false); setStoragePanelOpen(true) }}
        desktop={inputMode === 'desktop'}
      />}
      {inputMode === 'desktop' && <ChromeTooltip />}
      {filePanelOpen && <FilePanel
        title={docTitle}
        saveStatus={saveStatus}
        notice={fileNotice}
        canExport={hasInk}
        canExportPages={hasInk || pagesRef.current.some((slot, index) => index !== pageIndex && slot.items.length > 0)}
        canOutline={hasInk || pagesRef.current.some((slot, index) => index !== pageIndex && slot.items.some((item) => !(item.kind === 'stroke' && item.erase)))}
        storage={storage}
        onClose={() => setFilePanelOpen(false)}
        onTitleChange={renameDiagram}
        onNew={() => newFromRemembered()}
        onExportDocument={exportDocumentFile}
        onImportFile={(file) => void importDocumentFile(file)}
        onCopyOutline={copyOutline}
        onCopyMermaid={copyMermaid}
        onDownloadOutline={downloadOutline}
        onDownloadExcalidraw={downloadExcalidraw}
        onCopyExcalidraw={inputMode === 'desktop' ? copyExcalidraw : undefined}
        onExportSvg={() => void exportSvgFile().then((error) => { if (inputMode === 'desktop') showToast(exportToastText('SVG', error)) })}
        onExportPng={(scale) => void exportPngFile(scale, undefined, inputMode === 'desktop').then((error) => { if (inputMode === 'desktop') showToast(exportToastText('PNG', error)) })}
        onExportPagesPdf={() => { const only = exportPagesIndices(); if (only === null) return; void exportPagesPdf(only).then((error) => { if (inputMode === 'desktop') showToast(exportToastText('PDF', error)) }) }}
        transparent={transparentExport}
        onTransparentChange={setTransparentExport}
        onExportNotebookLm={() => void exportToNotebookLm()}
        exportBusy={exportBusy}
        pagesPngBusy={pagesPngBusy}
        pdfPageNumbers={pdfPageNumbers}
        onPdfPageNumbersChange={setPdfPageNumbers}
        pageCount={pageCount}
        pagesText={exportPagesText}
        onPagesTextChange={setExportPagesText}
        pagesRange={exportPagesRange}
        onExportAllPagesPng={(scale) => { const only = exportPagesIndices(); if (only === null) return; void exportAllPagesPng(scale, only).then((result) => { if (inputMode === 'desktop') showToast(tallPngToastText(result.error, result.scaled)) }) }}
        onExportPagesPng={(scale) => { const only = exportPagesIndices(); if (only === null) return; void exportPagesPng(scale, only).then((error) => { if (inputMode === 'desktop') showToast(exportToastText('PNG', error)) }) }}
        desktop={inputMode === 'desktop'}
      />}
      {PERFORMANCE_DIAGNOSTICS_ENABLED && performanceDiagnosticsOpen && <section id="inkpad-performance-panel" className="performance-panel" aria-label="Development performance diagnostics">
        <div className="performance-panel-header">
          <div><strong>InkPad drawing latency diagnostics</strong><span>Development only · capture is opt-in · each group keeps up to 40 strokes</span></div>
          <div className="performance-panel-actions">
            <button type="button" aria-pressed={performanceCaptureActive} onClick={() => {
              const diagnostics = performanceDiagnosticsRef.current
              if (!diagnostics) return
              if (performanceCaptureActive) {
                diagnostics.stopCapture()
                setPerformanceRows(diagnostics.snapshot())
                setBrowserStallSummary(diagnostics.browserStallSnapshot())
                setPerformanceCaptureActive(false)
              } else {
                diagnostics.startCapture()
                setPerformanceRows(diagnostics.snapshot())
                setBrowserStallSummary(diagnostics.browserStallSnapshot())
                setPerformanceCaptureActive(true)
              }
            }}>{performanceCaptureActive ? 'Stop capture' : 'Start capture'}</button>
            <button type="button" disabled={benchmarkRunning || performanceCaptureActive} onClick={() => { void runSyntheticBenchmark('controlled') }}>{benchmarkRunning ? 'Benchmarking…' : 'Run controlled'}</button>
            <button type="button" disabled={benchmarkRunning || performanceCaptureActive} onClick={() => { void runSyntheticBenchmark('native') }}>{benchmarkRunning ? 'Benchmarking…' : 'Run native'}</button>
            <button type="button" disabled={!benchmarkResult} onClick={() => {
              if (!benchmarkResult) return
              const blob = new Blob([JSON.stringify(benchmarkResult, null, 2)], { type: 'application/json' })
              const url = URL.createObjectURL(blob)
              const link = document.createElement('a')
              link.href = url
              link.download = `inkpad-benchmark-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
              link.click()
              URL.revokeObjectURL(url)
            }}>Export benchmark JSON</button>
            <button type="button" onClick={() => {
              const diagnostics = performanceDiagnosticsRef.current
              if (!diagnostics) return
              const data = diagnostics.exportJson(getDiagnosticDeviceInfo())
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
              const url = URL.createObjectURL(blob)
              const download = document.createElement('a')
              download.href = url
              download.download = `inkpad-diagnostics-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
              document.body.appendChild(download)
              download.click()
              download.remove()
              window.setTimeout(() => URL.revokeObjectURL(url), 1000)
            }}>Export JSON</button>
            <button type="button" onClick={() => {
              const diagnostics = performanceDiagnosticsRef.current
              diagnostics?.reset()
              setPerformanceRows(diagnostics?.snapshot() ?? [])
              setBrowserStallSummary(diagnostics?.browserStallSnapshot() ?? null)
            }}>Reset</button>
            <button type="button" aria-label="Close performance diagnostics" onClick={() => {
              performanceDiagnosticsRef.current?.stopCapture()
              setPerformanceRows(performanceDiagnosticsRef.current?.snapshot() ?? [])
              setBrowserStallSummary(performanceDiagnosticsRef.current?.browserStallSnapshot() ?? null)
              setPerformanceCaptureActive(false)
              setPerformanceDiagnosticsOpen(false)
            }}>×</button>
          </div>
        </div>
        <div className="performance-browser-stalls">
          <span>Long tasks: {browserStallSummary ? formatBrowserStall(browserStallSummary.longTaskDuration, browserStallSummary.longTaskSupported) : 'not captured'}</span>
          <span>Long animation frames: {browserStallSummary ? formatBrowserStall(browserStallSummary.longAnimationFrameDuration, browserStallSummary.longAnimationFrameSupported) : 'not captured'}</span>
        </div>
        <section className="performance-latency-focus" aria-label="Pointer and animation frame latency P95">
          <div className="performance-latency-focus-heading">
            <strong>Pointer → frame P95</strong>
            <span>Compare delivery, RAF wait, canvas and navigator stages. The largest P95 is a clue, not a causal or digitizer-to-screen measurement.</span>
          </div>
          <div className="performance-latency-focus-grid">
            {performanceRows.map((row) => {
              const largestStage = getLargestMeasuredLatencyStage(row.metrics)
              return <article key={`focus-${row.mode}-${row.length}`}>
                <h3>{row.mode === 'raw' ? 'Raw' : 'Smooth'} · {row.length} <span>({row.strokes} strokes)</span></h3>
                <dl>
                  <div><dt>Pointer event → handler</dt><dd>{formatFocusedP95(row.metrics.sampleToHandlerMs)}</dd></div>
                  <div><dt>Render request → RAF</dt><dd>{formatFocusedP95(row.metrics.frameWaitMs)}</dd></div>
                  <div><dt>Main canvas render</dt><dd>{formatFocusedP95(row.metrics.mainCanvasMs)}</dd></div>
                  <div><dt>Minimap / page overview</dt><dd>{formatFocusedP95(row.metrics.minimapMs)} / {formatFocusedP95(row.metrics.pageOverviewMs)}</dd></div>
                  <div><dt>Latest sample → render complete</dt><dd>{formatFocusedP95(row.metrics.latestSampleToRenderMs)}</dd></div>
                </dl>
                <p>Largest measured stage: <strong>{largestStage.label}</strong>{largestStage.observations ? ` · P95 ${largestStage.p95Ms.toFixed(2)} ms` : ''}</p>
              </article>
            })}
          </div>
        </section>
        <div className="performance-table-scroll"><table>
          <thead><tr>
            <th>Mode / length</th><th>Strokes</th><th>Avg stroke ms</th><th>Active pts</th><th>Moves/s</th><th>Samples/move</th><th>Scene items</th><th>Scene pts</th><th>Zoom / DPR</th><th>Page inset %</th>
            <th>Sample→handler</th><th>Sample Δt</th><th>RAF wait</th><th>RAF gap</th><th>RAF merged</th><th>Render total</th><th>Main canvas</th><th>History ink</th><th>Active stroke</th><th>Composite</th><th>Minimap</th><th>Page view</th><th>Latest→render</th><th>Oldest→render</th>
          </tr></thead>
          <tbody>{performanceRows.map((row) => <tr key={`${row.mode}-${row.length}`}>
            <th>{row.mode === 'raw' ? 'Raw' : 'Smooth'} · {row.length}</th><td>{row.strokes}</td><td>{row.avgDurationMs.toFixed(0)}</td><td>{row.avgPoints.toFixed(0)}</td>
            <td>{row.avgPointerHz.toFixed(1)}</td><td>{row.avgSamplesPerMove.toFixed(2)}</td>
            <td>{row.avgSceneItems.toFixed(0)} ({row.avgSceneStrokes.toFixed(0)}s/{row.avgSceneRectangles.toFixed(0)}r/{row.avgSceneConnectors.toFixed(0)}c)</td><td>{row.avgScenePoints.toFixed(0)}</td>
            <td>{row.avgZoom.toFixed(2)}× / {row.avgDevicePixelRatio.toFixed(2)}</td><td>{row.pageOverviewUsePercent.toFixed(0)}</td>
            <td>{formatMetricSummary(row.metrics.sampleToHandlerMs)}</td><td>{formatMetricSummary(row.metrics.sampleIntervalMs)}</td>
            <td>{formatMetricSummary(row.metrics.frameWaitMs)}</td><td>{formatMetricSummary(row.metrics.frameGapMs)}</td><td>{row.avgMergedFrameRequests.toFixed(2)}</td>
            <td>{formatMetricSummary(row.metrics.renderAllMs)}</td><td>{formatMetricSummary(row.metrics.mainCanvasMs)}</td>
            <td>{formatMetricSummary(row.metrics.historyInkMs)}</td><td>{formatMetricSummary(row.metrics.activeStrokeRenderMs)}</td>
            <td>{formatMetricSummary(row.metrics.compositeMs)}</td><td>{formatMetricSummary(row.metrics.minimapMs)}</td>
            <td>{formatMetricSummary(row.metrics.pageOverviewMs)}</td><td>{formatMetricSummary(row.metrics.latestSampleToRenderMs)}</td>
            <td>{formatMetricSummary(row.metrics.oldestSampleToRenderMs)}</td>
          </tr>)}</tbody>
        </table></div>
        <p>Short ≤120 retained points; long &gt;120. Times are milliseconds. P95 uses up to 512 observations per stroke; maxima and total counts cover every observation. RAF gap is between requested drawing callbacks, not display refresh. Scene complexity is sampled at pen-down. Sample→render ends before browser compositing/display scanout and is not digitizer-to-photon latency. Browser stall APIs are feature-detected.</p>
      </section>}
      {eraserMenuOpen && inputMode !== 'desktop' && eraserPopoverPosition && createPortal(
        <div
          className="eraser-popover"
          role="group"
          aria-label="Eraser options"
          style={{ left: eraserPopoverPosition.left, top: eraserPopoverPosition.top, width: eraserPopoverPosition.width }}
        >
          <div className="eraser-mode-options" role="group" aria-label="Eraser mode">
            <button className={`eraser-mode-card${!objectEraser ? ' selected' : ''}`} type="button" aria-pressed={!objectEraser} onClick={() => { setObjectEraser(false); setEraser(true) }}>
              <svg viewBox="0 0 36 24" aria-hidden="true"><path d="M3 17c5-10 9 7 15-2s9-6 15-8" /></svg><span>Stroke Eraser</span>
            </button>
            <button className={`eraser-mode-card${objectEraser ? ' selected' : ''}`} type="button" aria-pressed={objectEraser} onClick={() => { setObjectEraser(true); setEraser(true) }}>
              <svg viewBox="0 0 36 24" aria-hidden="true"><rect x="7" y="3" width="22" height="18" strokeDasharray="3 2" /></svg><span>Whole Eraser</span>
            </button>
          </div>
          <div className="eraser-size-heading"><label className="popover-label" htmlFor="eraser-size-range">Size</label><output htmlFor="eraser-size-range">{eraserSize} px</output></div>
          <input id="eraser-size-range" className="eraser-size-range" aria-label="Eraser size" type="range" min="8" max="96" step="1" value={eraserSize} onChange={(event) => { setEraserSize(Number(event.target.value)); setObjectEraser(false); setEraser(true) }} />
          <div className="eraser-sizes" aria-label="Eraser size presets">{ERASER_SIZES.map((size) => <button className={`eraser-size${eraserSize === size && !objectEraser ? ' selected' : ''}`} type="button" key={size} aria-label={`${size} pixel eraser preset`} aria-pressed={eraserSize === size && !objectEraser} onClick={() => { setEraserSize(size); setObjectEraser(false); setEraser(true) }}><span style={{ width: Math.max(7, Math.min(20, size / 3)), height: Math.max(7, Math.min(20, size / 3)) }} /></button>)}</div>
        </div>,
        document.body,
      )}
    </main>
  )
}

export default App
