# InkPad UI round 11 (2026-11-29)

Sync: desktop-20x had no commits missing from ui-polish; nothing to merge. Icon search and canvas-type picker are still not on desktop-20x, so they were not reviewed.

## 1. What changed
- Page size tiles (menu and new-diagram chooser on desktop) now say "210 × 297 mm", "8.5 × 11 in", "16:9", "Grows", "Big board", "Long page" instead of pixel sizes. Hover a tile to see the pixels. Tablet unchanged.
- Top-bar tooltips no longer squeeze into three lines near the window edge (Export's tip was covering the button under it). Export's tip now mentions PDF.
- In Vertical scroll layout, the "Page 2 of 3" pill appears just below the top bars instead of on the page edge, in the app font, with a small drop-in.
- Export dialog: when the board is empty, a line explains why the image tiles are greyed out. The "Text and other apps" fold has a proper chevron.

## 2. Screenshots (docs/ui-shots/2026-11-29-r11/)
- Before: docs/ui-shots/2026-11-29-r14/menu-page-layout-desktop.png, scroll-desktop-page-pill.png
- After: 1440-menu-page-Clean.png, 1440-menu-page-Chalkboard.png, 1440-export-tooltip.png, 1440-page-pill-forced.png, 1440-export-Clean.png, 1024-export-Chalkboard.png

## 3. Device checklist
- Laptop: open the menu, Page section: tile captions read in mm/in/ratio; hover shows pixels. Switch A4 to Landscape: caption flips to 297 × 210 mm.
- Hover Export (top right): one-line tooltip, not over the button below.
- Vertical scroll layout with 3 pages: scroll; the page pill shows under the top bars and fades.
- Empty board, open Export: greyed tiles with the explanation line; open "Text and other apps" (chevron turns).
- Tablet: menu page tiles still show pixel sizes; page pill still at the top edge; nothing else changed.

## 4. Held back
- Export dialog at 1024x700 is taller than the window; the fold needs scrolling. A compact two-column layout would fix it; held to keep this round small.
- Dark chrome for Chalkboard/Dark boards (owner decision still open).
- Backup/restore dialog polish; drag-to-connect circles; export preview.
- Icon search and canvas-type picker review: waiting for them on desktop-20x.

## 5. Owner decisions
- Tile words "Grows", "Big board", "Long page" are my picks; say if you prefer other wording or the pixel sizes back.
- Floating chrome stays light on Chalkboard/Dark (unchanged).

## Checks run
npm test 2255 pass / 0 fail; npm run build ok; headless desktop capture at 1440x900 and 1024x700 (Clean, Chalkboard) with no console errors. Review was done by the orchestrator, not a separate agent (small CSS/copy changes). No real-device check.
