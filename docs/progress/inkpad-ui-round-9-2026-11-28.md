# InkPad UI round 9 (2026-11-28)

## 1. What changed
- Options panel (desktop) now sits at the bottom-left, above the zoom controls, so the top-left and centre of a new board stay clear for your first drawing. It grows upward and scrolls if tall.
- Dock tooltips get a faint light ring so they read on Chalkboard and dark boards (tooltips with name and shortcut already existed on every dock button).
- Right-click menu is shorter: common actions first, the rest under "More actions" (works with arrow keys and Enter). Short menus are not split.

## 2. Screenshots
docs/ui-shots/2026-11-28-r9/: clean-empty-options-panel.png, clean-dock-tooltip.png, clean-context-menu-collapsed.png, clean-context-menu-more-open.png, chalkboard-dock-tooltip-options-panel.png, chalkboard-context-menu.png

## 3. Device checklist
- Laptop: select a box; check the bottom-left panel does not get in your way. Right-click a box, open "More actions" with mouse and with keyboard. Hover dock icons on a Chalkboard board.
- Tablet: confirm options panel, dock and menus are unchanged.

## 4. Held back for next run
- Dark chrome variant for Chalkboard/Dark (awaiting decision below).
- Drag-to-connect circles, Export preview, tooltips for top bar / zoom / page rail (still native titles).
- 1024x700 screenshot set for this round (checked locally only).

## 5. Owner decisions
- Options panel moved to bottom-left. If you prefer it on the right edge, say so.
- Floating chrome stays light on Chalkboard/Dark (unchanged default).

## Checks run
npm test 2045 pass / 0 fail; npm run build ok; headless desktop walk at 1440x900 with no console errors. No real-device check.
