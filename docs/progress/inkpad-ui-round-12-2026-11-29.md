# InkPad UI round 12 (2026-11-29)

## 1. What changed
- Export dialog (desktop): now fits a 1024x700 window. Options and diagram-file buttons sit on the left, the image choices on the right. The title bar stays put; extra content scrolls inside the dialog instead of off-screen.
- Backup/restore dialog: same frame and spacing as Export, clearer buttons (Cancel left, main action right in accent), visible keyboard focus, warnings in red.
- Both checked over Clean, Chalkboard and Dark boards: they read well.

## 2. Screenshots
docs/ui-shots/2026-11-29-r12/before-export-clean-1024x700.png vs docs/ui-shots/2026-11-29-r12/after-export-clean-1024x700.png; docs/ui-shots/2026-11-29-r12/after-export-chalkboard-1024x700.png; docs/ui-shots/2026-11-29-r12/before-backup-clean-1440x900.png vs docs/ui-shots/2026-11-29-r12/after-backup-clean-1440x900.png.

## 3. Device checklist
- Laptop: open Export in a small window (about 1024x700): everything visible, Esc closes, Tab shows focus rings. Open "Text and other apps": it scrolls inside the dialog.
- Laptop: Backup, then Restore with a real backup file: check the new restore tree (feature round 16, merged after this styling) sits well inside the restyled dialog, plus the done step.
- Tablet: open Export and Backup; confirm they look exactly as before.

## 4. Held back
- Dark chrome for Chalkboard/Dark boards (owner decision open).
- Drag-to-connect circles, export preview thumbnail.
- Icon search and canvas-type picker review: the canvas-type picker (BoardPreviews/new diagram chooser) exists; a full look-and-contrast review is next round's first item.
- Window widths 900-1024px only lightly checked.

## 5. Owner decisions
- Floating chrome stays light on dark boards (unchanged). Say if you want dark chrome.

## Checks run
npm test 2303 pass / 0 fail before merge; after merging feature round 16: 2364 pass / 0 fail, build ok. Headless captures 1440x900 and 1024x700, no console errors or page scroll. Build by a Sonnet agent, visual review by orchestrator from screenshots; no first-time-user pass this round. No real-device check.
