/** Edge auto-pan during edit drags (move, resize, connector handle, marquee) with a mouse or pen: pure math, no DOM. */
export type EdgeRect = { left: number; top: number; right: number; bottom: number }
export type EdgePanState = { enteredAt: number | null }

export const EDGE_PAN_BAND_PX = 32
export const EDGE_PAN_DELAY_MS = 150
export const EDGE_PAN_MAX_PX = 18

/** Touch never auto-pans (it is pinch / pan navigation). */
export const edgePanPointerAllowed = (pointerType: string): boolean => pointerType === 'mouse' || pointerType === 'pen'

/** -1..0 near `low`, 0..1 near `high`, 0 in the middle; reaches +-1 at or beyond the edge. */
function depth(value: number, low: number, high: number, band: number): number {
  if (value < low + band) return -Math.min(1, (low + band - value) / band)
  if (value > high - band) return Math.min(1, (value - (high - band)) / band)
  return 0
}

/** Pan direction and speed in screen px per frame (positive x = view moves right, positive y = down); zero outside the band. Linear in depth, diagonal in corners. */
export function edgePanVelocity(clientX: number, clientY: number, rect: EdgeRect, band = EDGE_PAN_BAND_PX, max = EDGE_PAN_MAX_PX): { x: number; y: number } {
  const x = depth(clientX, rect.left, rect.right, band) * max
  const y = depth(clientY, rect.top, rect.bottom, band) * max
  return { x: x === 0 ? 0 : x, y: y === 0 ? 0 : y }
}

export const inEdgeBand = (clientX: number, clientY: number, rect: EdgeRect, band = EDGE_PAN_BAND_PX): boolean => {
  const v = edgePanVelocity(clientX, clientY, rect, band, 1)
  return v.x !== 0 || v.y !== 0
}

/** One animation frame: tracks when the pointer entered the band; pans only after it has stayed EDGE_PAN_DELAY_MS. */
export function edgePanStep(state: EdgePanState, clientX: number, clientY: number, rect: EdgeRect, now: number, delay = EDGE_PAN_DELAY_MS): { state: EdgePanState; dx: number; dy: number } {
  if (!inEdgeBand(clientX, clientY, rect)) return { state: { enteredAt: null }, dx: 0, dy: 0 }
  const enteredAt = state.enteredAt ?? now
  if (now - enteredAt < delay) return { state: { enteredAt }, dx: 0, dy: 0 }
  const v = edgePanVelocity(clientX, clientY, rect)
  return { state: { enteredAt }, dx: v.x, dy: v.y }
}

/** An edit drag arms the auto-pan only after it has really started (past its own movement threshold); a press held in the band must not pan. */
export const EDGE_PAN_ARM_MOVE_PX = 4
export const edgePanArmedByDistance = (startX: number, startY: number, curX: number, curY: number, scale: number, threshold = EDGE_PAN_ARM_MOVE_PX): boolean =>
  Math.hypot(curX - startX, curY - startY) * scale > threshold

/** Scroll layout: the view may pan across the whole stack, but the dragged item stays in the current page. Zero an axis once that page's edge in that direction is already on screen (view = canvas-to-screen scale and offset, size = canvas client size). */
export function edgePanStopAtBounds(dx: number, dy: number, view: { scale: number; offsetX: number; offsetY: number }, bounds: { x: number; y: number; width: number; height: number }, size: { width: number; height: number }): { dx: number; dy: number } {
  const left = bounds.x * view.scale + view.offsetX
  const right = (bounds.x + bounds.width) * view.scale + view.offsetX
  const top = bounds.y * view.scale + view.offsetY
  const bottom = (bounds.y + bounds.height) * view.scale + view.offsetY
  return {
    dx: (dx > 0 && right <= size.width) || (dx < 0 && left >= 0) ? 0 : dx,
    dy: (dy > 0 && bottom <= size.height) || (dy < 0 && top >= 0) ? 0 : dy,
  }
}
