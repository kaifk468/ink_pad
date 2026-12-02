# InkPad UI round 10 (2026-11-29)

Small round. Synced desktop-20x first (9 feature commits: page sizes, collapsible Board/Page/Preferences sections, Chalkboard black shade, backup and restore), then reviewed their look on Clean and Chalkboard at 1440x900 and 1024x700.

## 1. What changed
- **Real tooltips on the desktop chrome.** Top bar, zoom, page rail and menu tiles used the browser's slow grey tooltip. They now show the same dark pill as the toolbar, with the shortcut as a key chip (for example "Undo [Ctrl+Z]"). Appears after a short pause, instantly when moving between buttons, never over the drawing area, readable on Chalkboard.
- **Menu text no longer cut off.** Descriptions such as "A mouse draws and edits. The pen …" were clipped with "…" on smaller windows. They now wrap to two lines.
- **Zoom control no longer peeks out under the open menu** on short or narrow windows; it fades away while the menu is open.
- **"New diagram" in the command palette.** Typing "new diagram" in Ctrl+K found nothing. It now opens the Library with its new-diagram chooser; "Open library" was added too.

## 2. Screenshots (docs/ui-shots/2026-11-29-r10/)
- Before: `1024-menu-Clean-bottom.png` (clipped descriptions, zoom pill under the menu). After: `after-1024-menu-bottom.png`.
- Tooltips: `after-tip-undo-chalkblack.png`, `after-tip-library.png`, `after-tip-zoom.png`.
- New feature UI review: `1440-menu-Chalkboard.png`, `*-backup-*.png`, `*-restore-*.png`.

## 3. Device checklist
Laptop with a mouse:
- Hover Undo, Redo, Library, Menu, zoom buttons and the page rail: a dark pill with the key appears after about half a second; moving to the next button shows it at once.
- Open the menu on a small window: descriptions wrap, nothing is cut, the zoom control is hidden until the menu closes.
- Ctrl+K, type "new": "New diagram…" opens the Library.
Tablet: nothing should differ (tooltip and menu changes are desktop-only). Confirm the menu and dock look as before.

## 4. Held back
- Dark chrome for Chalkboard/Dark boards (still waiting on the owner decision below).
- Backup/restore dialogs look acceptable; body text is small (12-13px) and could get a short illustrated header later.
- Page-size tiles show pixel sizes ("1600 × 1200"); consider mm/inches or dropping them.
- Drag-to-connect circles, Export preview (from earlier lists).
- Icon search box and canvas-type picker review: waiting until they appear on desktop-20x.

## 5. Owner decisions
- Menu descriptions now wrap to two lines (reverses the round 3 one-line rule). Say if you prefer one line.
- Floating chrome stays light on Chalkboard/Dark (unchanged).

## Checks run
npm test 2186 pass / 0 fail; npm run build ok; headless desktop walk at 1440x900 and 1024x700 with no console errors; tablet-mode load with no tooltip and no errors. No real-device check.
