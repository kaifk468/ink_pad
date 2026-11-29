# InkPad handoff guide

Written 2026-11-29 (after feature round 16 and UI round 12b), when development moved out of Claude to other AI tools and people. This is the one file to read first. It is tool-neutral: nothing here needs a particular AI product. Everything else is linked from section 14.

If something here disagrees with the code, the code wins; then fix this file.

## 1. What InkPad is

A web app for pen-first note taking and system-design diagrams (HLD and LLD), like Samsung Notes plus Excalidraw. Users are software developers drawing diagrams for study, design and interviews. Two main devices:

- **Tablet**: Galaxy Tab S9 FE+ with S Pen (Apple Pencil is a design target too). This is the primary target. Pen writing smoothness is non-negotiable.
- **Desktop**: laptop with mouse and keyboard ("Desktop mode", a switch in the app, stored as `localStorage inkpad.inputMode` = `desktop` | `tablet`). Desktop mode has its own chrome (side sheet menu, tool dock, options panel, command palette Ctrl+K, shortcut help `?`).

Stack: React 18, TypeScript 5.6, Vite 5, plain HTML canvas (no canvas library). No backend of ours. Deployed as static files on Cloudflare Workers (`wrangler.jsonc`, assets from `dist/`, single-page-app fallback). Live URL recorded in project-context.md: https://ink-pad.kaifk468.workers.dev. How the deploy is triggered is not recorded in the repo (the owner did it by hand after pushing; see section 12).

The owner is Kaif (GitHub `kaifk468`, repo `kaifk468/ink_pad`).

## 2. Get running in five minutes

```
npm ci
npm run dev          # vite --host 0.0.0.0, usually http://localhost:5173
npm test             # node --test tests/*.test.mjs  (about 2,360 tests)
npm run build        # tsc -b && vite build  (type-checks everything)
npm run preview      # serve the production build
```

- Node 22 was used for all rounds. No `.nvmrc` or `engines` field exists; add one if you want to pin it.
- **The full test suite is slow: about 5 minutes on a quiet machine, up to 15 minutes under load.** Run it in the background and poll the log; use `node --test tests/<file>.test.mjs` while developing. Some tool environments time out at 10 minutes.
- Tests are plain `.mjs` files run by Node's built-in test runner. Pure modules are imported straight from `src/*.ts` through `tests/helpers/loadModule.mjs` (type-stripping loader). Fake backends: `tests/helpers/fakeDrive.mjs`, `fakeDirectory.mjs`. `tests/helpers/appSource.mjs` reads source files for "wiring regex" tests.
- **Wiring regex tests**: many tests read `src/App.tsx`, `useDocuments.ts`, menus or `styles.css` as text and assert that certain code exists (and sometimes in a certain order). They guard wiring that cannot be unit-tested without a browser. They are brittle by design: when you move code and one fails, read what it asserts before editing the test. Known order-sensitive spots: the `overlayOpen` chain in App.tsx (new overlays go at the END of the chain), `moveEraserCursor` before `trackEdgePan` in `onPointerMove`, the tablet context-panel block order (`tests/desktop-options-panel.test.mjs`), and `styles.css`: everything after the comment marker "Desktop navigation sheet" must be selectors scoped to desktop mode (`tests/desktopPolishB.test.mjs`), so put tablet-visible CSS before that marker.
- **Headless browser walks** (screenshots and behaviour checks): `scripts/round*-shots.cjs`, `scripts/board-shots.cjs`, `scripts/round14-perf.cjs`. They `require('playwright')`, which is NOT in `package.json` (it was preinstalled in the Claude sandbox). To use them: `npm i -D playwright && npx playwright install chromium`, then `npx vite preview --port 4320 &` and `node scripts/round16-shots.cjs docs/ui-shots/<folder>`. Each script has its usage on line 2-3. Set `INKPAD_URL` to point at another port. They drive desktop mode through the command palette (Ctrl+K) and `localStorage.inkpad.inputMode`.
- `scripts/gen-code-map.mjs` regenerates `docs/code-map.md` (file list with first-line descriptions).
- `scripts/build-tech-logos.mjs` rebuilds the tech logo data (`src/techLogoData.ts`, from the `simple-icons` dev dependency).

## 3. Branches and repository state (read this before pushing)

| Branch | State on 2026-11-29 | Meaning |
|---|---|---|
| `desktop-20x` | 661c151 | The real development line. All features since 2026-11-19 are here. |
| `ui-polish` | 661c151 (identical) | Was the UI/UX job's branch; kept identical to `desktop-20x`. |
| `main` | fff1062 (2026-11-18) | **370 commits behind.** Never updated by the automated jobs. A fast-forward to `desktop-20x` is possible (main has no commits of its own). |
| `push-access-test` | 0b84728 | A test branch from setting up push access. Safe to delete. |

**Recommended first action for the new owner of the project: fast-forward `main` to `desktop-20x`** (`git push origin desktop-20x:main`) and develop on `main` from then on, or keep `desktop-20x` as the line and change the default branch. This was never done because the automated jobs were told "never touch main"; there is no technical blocker. Decide, then update this section.

Rules that stayed in force through all rounds: never force-push; run `npm test` and `npm run build` before every commit; commit small and often with messages that say what changed; never commit `node_modules`, `dist`, `_to_delete`, `.claude/settings*.json`.

Commit trailers: earlier commits carry `Co-Authored-By: Claude ...` lines. That was a requirement of the old tooling, not of the project. Any tool may use its own convention.

## 4. Non-negotiable rules (from AGENTS.md, expanded)

1. **Pen writing performance** (Raw stroke mode especially) must not get worse. Anything touching the sheet, viewport, scrolling, render loop or pointer handlers needs a before/after check (section 9).
2. **Saved format is additive.** File version stays 1 (multi-page files use a second version number, see 6). Old files must load and re-save unchanged. Unknown fields, kinds and words from newer files are preserved, never dropped silently. Stored canvas coordinates are never rebased or migrated.
3. **Never lose user data.** Backups and restores never delete or silently overwrite. Autosave must never be slowed or blocked by optional features.
4. **Gesture separation**: S Pen draws or edits per the active tool; two-finger touch is pinch zoom; three-finger touch pans; one-finger pan is an off-by-default menu switch. Do not add one-finger scrolling that fights the pen.
5. **Tablet mode is behaviourally frozen** unless a task deliberately improves it. Desktop-only code is gated on `inputMode === 'desktop'` (CSS: `.app-shell[data-input-mode="desktop"]`).
6. **No derived render artifacts as canvas items.** Contents lists, tints, marks, lane bands etc. are drawn from settings, or inserted as ordinary items once; nothing live-computed lives in `items`.
7. Add regression tests for behaviour changes; report real results and what still needs a device.
8. Reuse existing item and history models (snapshot undo/redo per page).

## 5. Architecture in one page

**State and rendering.** `src/App.tsx` (about 7,700 lines) is the app shell and the biggest file: refs and state, pointer handlers (`onPointerDown` ~line 4500, `onPointerMove` ~5000, `onPointerUp` ~5270), tools, menus wiring, export wiring, the command palette entries (`paletteExtras`). It deliberately stays thin wiring over pure modules in `src/*.ts`, which have the unit tests. When adding logic, put it in a new pure module and call it from App.tsx.

Drawing: `src/app/canvasRenderer.ts` draws all items onto one `<canvas>`; `sketchyRender.ts` is the hand-drawn variant; `liveStroke.ts` / `visibleInk.ts` / `frameRecorder.ts` serve the pen path. The sheet colour, template marks, chalk grain and lane tints are a CSS layer behind a transparent canvas, never repainted per stroke. The canvas keeps a saved "page picture" during pinch/pan and redraws sharply when the gesture ends.

**Data model.** `src/canvasModel.ts`: item kinds `stroke`, `rectangle` (also class boxes, ink boxes, HLD shapes via `hldShape`), `text`, `connector` (attached to boxes, routing straight/elbow/curved, UML relationship types), `code` block, logos, etc. Items live in canvas coordinates (units, not pixels). A page = list of items plus its own undo history. A diagram = up to 50 pages plus page settings.

**Page model** (`src/pageSize.ts`, `pages.ts`, `pageStack.ts`, `viewport.ts`, `sheetGrowth.ts`): one sheet size per diagram (the "page size": Current, Wide, A4/A5/Letter portrait+landscape, Slide 16:9/4:3, Tall, custom), default sheet 2500 x 1500 growing in 500 steps to 3000 for the legacy "Current" page. Workspace = sheet + 5% margin; every pointer point is clamped to it. Layout per diagram: Separate pages (one at a time) or Vertical scroll (pages stacked; neighbours in view drawn into the same saved picture; the page under the view centre becomes active). Positions in sheet units (Cornell marks, lanes, notebook margin) scale with the sheet.

**Board and canvas look.** Per diagram: board style Clean / Sketch / Chalkboard (green `chalk`, black `chalkblack`) / Dark (`page.board`, `sketchy` flag); canvas type Blank / Dots / Lined / Grid / Isometric / Cornell / Lanes / Notebook (`page.template`, `page.canvas`, `lanes`, `marks`). Colour rule: explicit colours stay as stored; only the default ink and default fill follow the board, resolved at draw time (`src/boardColors.ts`).

**Storage** (`src/storageBackend.ts` is the interface, `StorageBackend`): three backends with the same shape and the same folder tree of `.inkpad` files:
- `browser`: `documentStore.ts` (IndexedDB).
- `device`: `deviceStore.ts` (File System Access API; a user-chosen folder; not available in every browser).
- `drive`: `googleDrive.ts` + `googleAuth.ts` + `driveCache.ts` + `driveProfile.ts`. Google Identity Services token flow; the client id is in `src/googleDrive.ts` (`GOOGLE_CLIENT_ID`, public by design); scope `drive.appdata` (hidden app-data area of the user's own Drive; folders are Drive folders, diagrams are `<title>.inkpad`, ids are Drive file ids); a second token with scope `drive.file` is used only for exporting to the user's visible Drive. Tokens live in memory/sessionStorage; sign-in lapses after about an hour and the app stops autosaving and shows "Storage locked" until the user signs in again, keeping the sheet. If another device changed a diagram, the other version is kept as `<name> (other device <time>).inkpad`. The Google Cloud project must list the deployed origin as an Authorized JavaScript origin and have the Drive API enabled. Drive was built against a fake (`tests/helpers/fakeDrive.mjs`) and is in real use by the owner, but the newest features (backup/restore, versions) were never run against real Drive (section 11).
- `src/app/useDocuments.ts` (about 1,650 lines) is the hook that owns open/save/autosave/library/folders/export/backup/versions wiring for whichever backend is active. `safetyCopy.ts` keeps a second always-writable copy of the open diagram in IndexedDB so a locked storage never loses an edit.

**Other subsystems** (each has a header comment; see `docs/code-map.md`): command palette (`commandPalette.ts`, `app/CommandPalette.tsx`), desktop shortcuts table (`desktopShortcuts.ts`, checked against the key handler by a test), desktop pointer rules (`desktopInput.ts`), snapping and guides (`snapping.ts`, `gridSnap.ts`), connectors (`connectorRoute.ts`, `connectorHandles.ts`, `quickConnect.ts`), Mermaid/PlantUML/Excalidraw import and export, SVG/PNG/PDF exports (`sheetExport.ts`, `pagePdf.ts`, `pagePngZip.ts`, `pagesTallPng.ts`, `pdfExport.ts`, `notebookExport.ts` for the NotebookLM PDF), tech logo library (`techLogo*.ts`, lazy chunk), library backup/restore (`libraryBackup.ts`, `restoreSelection.ts`, `app/BackupDialog.tsx`), local version history (`versionHistory.ts`, `app/VersionsDialog.tsx`), edge auto-pan (`edgePan.ts`), user templates and notebook starters (`userTemplates.ts`, `diagramTemplates.ts`, `notebookStarters.ts`).

**Styles**: `src/styles.css` (about 1,200 lines, tablet and shared) plus `src/app/*.css` (`tokens.css` design tokens; `desktop-*.css` desktop chrome). Follow `docs/ui-design-brief.md` for any UI.

## 6. Saved formats

**Diagram file** (`.inkpad`, also what every backend stores): JSON, `format: "inkpad-document"`, `version` 1 for single-page and a second version (`MULTI_PAGE_VERSION`) when the document has extra pages. Code: `src/documentFormat.ts` (`parseDocument`, `stringifyDocument`, `isLossyParse`, `sanitizeItem`). A parse is *lossy* when it dropped damaged items or fields this version does not understand; the app then refuses to silently overwrite (backups keep the raw text).

**New-field checklist** (every earlier round followed it; follow it too): add the field to the `canvasModel`/document type; parse and write it in `documentFormat` with lossy tracking (invalid value marks lossy, unknown future word is kept or falls back safely); draw it in `canvasRenderer` and `sketchyRender`; include it in `sheetExport` (SVG/PNG); include it in `sameSignature` so edits autosave; reset it in the App load/new-diagram paths so state never leaks between diagrams; add a round-trip test (old file → load → save → identical).

**Page fields added in rounds 11-15** (all optional, additive): `board`, `sketchy`, `template`, `canvas`, `lanes` (with `tint`), `marks`, `size`/`orient`/`width`/`height` (page size), `layout` ('scroll'), `sheetHeight`, per-page names (`pageNames`).

**Library backup file** (new in round 13; format name and version are in `libraryBackup.ts`): a zip named `InkPad-backup-<date>.inkpadbackup` with `manifest.json` (format, version, date, counts, folder tree, stars) and one `.inkpad` file per diagram under its folder path. A backup of a lossy diagram keeps the raw text. A backup can also be written as a plain folder tree. Restore shows a preview and a conflict rule (skip / keep both / overwrite only if the backup is newer) and never deletes anything.

**Local-only data** (this browser, never uploaded): IndexedDB `inkpad-versions` (version history), safety-copy store, Drive offline cache, browser library. `localStorage` keys all start with `inkpad.` (input mode, last document per storage, last page, menu section open state, snapping, export options, backup snooze, starred ids, recent colours, user templates, ...). Grep `'inkpad.` in `src` for the full list.

## 7. How the work was organised (so you can continue or change it)

Two scheduled AI jobs ran every few hours, each doing a "round":

- **Feature round job** (branch `desktop-20x`): researched user journeys, brainstormed 25+ candidates, picked about 10, wrote acceptance criteria in `docs/feature-backlog.md`, built, reviewed with an independent pass, ran headless walks with screenshots, then recorded the result in the backlog and `project-context.md`. Rounds 1-16 are recorded.
- **UI/UX job** (branch `ui-polish`): redesigned the desktop look and feel against `docs/ui-design-brief.md` and wrote `docs/progress/inkpad-ui-round-N-*.md` reports. Rounds 1-12b are recorded. It owned look-and-feel; the feature job owned behaviour.

**Both jobs are disabled** (checked 2026-11-29; the scheduler entries still exist in the owner's Claude account: "InkPad feature round (every 4 hours)", "InkPad desktop UI/UX redesign (every 6 hours)"; a third, unrelated weekly status job is also disabled). Nothing will push to this repository by itself. Their full prompts (rules, model routing, process) are summarised in this guide and in AGENTS.md; if you want an equivalent loop, recreate it in your own tool.

The process worth keeping, whatever tool you use:
1. Read AGENTS.md, this file, the top of `project-context.md` (latest status), `docs/feature-backlog.md` (never rebuild "done" rows; finish "in progress" first).
2. Walk the user's journeys and write candidates (problem, who/how often, benefit, risk, size). Pick by impact over risk. Write acceptance criteria "the user can ... and sees ..." before coding.
3. Build in small steps with tests. Keep App.tsx thin.
4. Review the diff independently (fresh eyes, a data-safety review for anything storage-related). Fix findings with regression tests.
5. Walk the result in a headless browser in desktop and tablet size, look at the screenshots, fix layout problems.
6. Record: backlog row status, a dated `project-context.md` entry (what was built, formats changed, checks actually run with results, what was NOT verified on a device, manual checklist for the owner).

The `.claude/agents/*.md` files and the model-routing table in CLAUDE.md are Claude Code specific (sub-agent definitions); other tools can ignore them.

## 8. Current feature set (as of round 16)

Drawing and editing: pen and eraser (stroke and object), shapes with hold-to-straighten and shape recognition, connectors with labels, endpoint handles, elbow/curved routing and UML relationship types, class boxes (ink and text), HLD icon shapes (database, queue, service, user, cache, load balancer, CDN, gateway ...), tech logo library, code blocks with syntax highlighting, text with four fonts, sticky notes, grouping, lock, align/distribute/center on page, equal-gap guides, snapping, lasso, copy/paste/style paste, Ctrl+drag duplicate, find and replace across pages, edge auto-pan.
Pages: per-diagram page size and layout (separate / vertical scroll), page strip, overview, insert before/after, go to page, copy page to a new diagram, page list, move selection to page, present mode with slides.
Looks: board styles and shades, canvas types, mark strength, chalk texture, sketchy style.
Import/export: PNG, SVG, transparent, copy as PNG, page PDF (with page numbers), PNG per page (zip), one tall PNG, page range, NotebookLM PDF, Mermaid import (flowchart, sequence, class, ER, state), Mermaid export (flowchart, sequence, ER), PlantUML import, Excalidraw import/export, `.inkpad` files.
Library: folders, search, stars, recents, move, duplicate, thumbnails with page-size badges, notebook starters (Interview, Study notes, Slide deck).
Data safety: safety copy, Drive conflict copies, library backup/restore (zip or folder, selective restore), local version history, backup reminder.

## 9. Performance: how it is measured

- URL flags: `?debug=on` shows three lines bottom-left (active flags; last stroke frame gap mid/95%/max, share of slow frames over 20 ms, our draw time, samples per frame; draw path and visible point count). Others: `?live=incremental`, `?predict=on`, `?direct=N`, `?thin=off`, `?cache=off`, `?desync=on`, `?dirty=box`.
- Benchmarks: the "smooth writing" table at the top of `project-context.md` (Galaxy Tab S9 FE+, 90 Hz: 11/11/11 ms gap, 0% slow) is the reference. `PERFORMANCE_BENCHMARK.md` describes the in-app synthetic render benchmark (Perf button in dev). `scripts/round14-perf.cjs` is a headless A/B check (headless Chromium is not the tablet; compare two builds the same way, as round 16 did against the previous commit).
- Rule of thumb from the owner: redraw after zoom/pan under about 300 ms on the big page; pen frames must not do extra work (no allocations or storage in the pointer-move path).

## 10. Gotchas learned the hard way

- `useDocuments.ts` save path: optional features (versions, badges, backup reminder) must be best-effort and off the critical path.
- Device-folder diagram ids are file paths; they change on rename/move. Anything keyed by id (safety copy, versions) must be re-keyed (`rekey`).
- Drive `load()` may return the cached copy first and call `onFresher` later; use `loadText`/`loadFresh` when you need stored text.
- State leaks between diagrams are a recurring bug class: when adding per-diagram state, reset it in the load/new-diagram paths.
- `styles.css` ordering rule (section 2) and the `overlayOpen` chain are enforced by tests.
- Git worktrees used by agents start on a stale commit; reset to the current branch tip before working.
- Tests that assert exact test counts or regexes on source change whenever you refactor; update them deliberately.

## 11. Not verified on real devices or services (carry forward)

Nothing in rounds 11-16 was verified on the real tablet or with real Google Drive; everything was checked with unit tests, fake backends and headless Chromium. The owner's manual checklists are at the end of each dated entry in `project-context.md`. The important ones:
- S Pen writing, pinch and pan in each page size and in Vertical scroll; edge auto-pan with mouse and pen (and that a pen held near the edge never pans).
- Both chalkboard shades: pen colour readability and every control.
- Back up the Drive library, restore into an empty Drive folder or second account, compare; selective restore; Skip twice makes no duplicates.
- Versions in a long-lived browser profile (quota, eviction), and rename/move on device-folder storage.
- Tall PNG on iPad Safari and the Galaxy Tab (memory); starters' text size on the tablet; lane tint readability.
- Drive sign-in on the deployed site with a real account (refresh, close/reopen, silent renewal, two devices).

## 12. Open decisions and next steps

Owner decisions waiting:
1. Which branch is canonical (section 3). 
2. How deployment works going forward (Cloudflare Workers: `npm run build` then deploy `dist/` with wrangler, or Git-connected builds; not recorded in the repo).
3. Dark app chrome on Chalkboard/Dark boards (UI job left the floating chrome light; owner decision open).
4. Privacy policy page: required before more than about 100 test users can sign in with Google (OAuth consent screen is in testing mode). Not built.

Product backlog (full table with sizes and risks in `docs/feature-backlog.md`, search for status `idea`; highest value first):
- Obstacle-avoiding connector routing (high value, high risk, own round); Tidy my diagram; arrowhead kinds per end checks.
- Images on the canvas (new item kind, Drive size concerns); insert table.
- Tablet pen gestures: scribble to erase (touches the pen path; needs device testing).
- Pages: minimap of the whole stack; drag a selection across a page break; slide frame guides; per-page tint; templates per page size.
- Safety: automatic backup to a device folder (never to any server of ours), restore preview with thumbnails.
- Small: custom sheet colour, swimlane-aware Mermaid export, loading indicator when switching to an uncached Drive diagram (ROADMAP.md item; not found in code), starters at a readable zoom on the tablet.
- UI (from the design brief): connecting boxes is still the biggest friction for new users (quick-connect circles look draggable but are click-to-spawn), long right-click menu, first-time tour, library pinned rows.

Documentation hygiene: after any significant task, update the Current Status in `project-context.md` and append a dated entry; update the backlog row status; regenerate `docs/code-map.md` when files are added.

## 13. Glossary

Sheet: the drawable page area (units). Desk: area outside the sheet. Workspace: sheet plus 5% margin (pointer clamp). Board: the colour scheme of the sheet (Clean, Dark, Chalkboard green/black). Canvas type: the printed marks (dots, lines, Cornell, lanes ...). Page size: dimensions of the sheet. Layout: Separate pages or Vertical scroll. Raw stroke mode: pen strokes drawn exactly as sampled (latency-critical). Page picture: cached bitmap of the page used while pinching/panning. Safety copy: second copy of the open diagram in IndexedDB. Lossy parse: a parse that dropped data. Input mode: the Tablet/Desktop switch.

## 14. Where everything is

| Need | File |
|---|---|
| Rules for any agent or contributor | `AGENTS.md` |
| This guide | `docs/HANDOFF.md` |
| Latest status and every dated change entry (newest first, after the benchmark table) | `project-context.md` |
| Every idea ever considered, with status, acceptance criteria and decisions per round | `docs/feature-backlog.md` |
| Visual rules for any UI | `docs/ui-design-brief.md` |
| UI round reports and checklists | `docs/progress/inkpad-ui-round-*.md` |
| Desktop mode plan (historical, 2026-11-19) | `docs/desktop-20x-plan.md` |
| File-by-file map | `docs/code-map.md` |
| Screenshots by round | `docs/ui-shots/` |
| Early product roadmap (kept for history; see its banner) | `ROADMAP.md` |
| Synthetic render benchmark how-to | `PERFORMANCE_BENCHMARK.md` |
| Very early viewport/navigator change log (2026-10-30 onward) | `Project Contacts.md` |
| Claude Code specific instructions and agents | `CLAUDE.md`, `.claude/agents/` |

The owner also kept copies of the round notes as documents in a claude.ai Project named "ink_pad" (progress notes `claude/inkpad-progress-*` and `claude/inkpad-ui-round-*`, plus early patch files). Everything that matters from there is already in this repository (`project-context.md` entries and `docs/progress/`); the early `*.patch` files are superseded by merged commits and can be ignored.
