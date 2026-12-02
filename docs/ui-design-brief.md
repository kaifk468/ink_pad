# InkPad desktop design brief

> Handoff note (2026-11-29): the scheduled UI/UX job that maintained this brief is disabled. The brief stays the visual rulebook for any UI work: follow it, and add a dated section when you change a decision. Open owner decision: dark chrome on Chalkboard/Dark boards. See `docs/HANDOFF.md`.

Living document. Every UI round builds against it and updates it when a decision changes.
Scope: **Desktop mode only** (`inputMode === 'desktop'`). Tablet mode is frozen and must not change.
Created: 2026-11-27 (UI round 1). Owner can reverse any decision; reasons are recorded so that is easy.

## 1. Personality: calm, hand-made, precise

- **Calm**: the canvas is the hero. Chrome is quiet, low-contrast at rest, clear on hover/focus. No loud gradients, no busy borders.
- **Hand-made**: InkPad is pen-first. A small handwritten accent (the bundled Excalifont, plus slightly irregular "ink" strokes in illustrations) appears in empty states and the welcome moment only, never in controls.
- **Precise**: system-design diagrams need trust. Alignment, spacing and type are exact; every control states its shortcut.

How we differ from Excalidraw: warm paper neutrals instead of cool white, an ink-blue accent (not violet), a single slide-in sheet for navigation instead of a dropdown, labelled tool groups, and a highlighter-yellow "delight" colour used only for moments (save tick, snap pulse, welcome).

## 2. Colour tokens

Tokens live in `src/app/tokens.css` as CSS custom properties, scoped to `.app-shell[data-input-mode="desktop"]` (and the library/home screen on desktop) so tablet styles are untouched.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--ip-bg` | `#f7f6f2` | `#15171c` | app background outside panels |
| `--ip-surface` | `#ffffff` | `#1e2128` | panels, menus, dock |
| `--ip-surface-2` | `#f1f0ec` | `#262a33` | hover rows, segmented-control track |
| `--ip-line` | `#e4e2dc` | `#323743` | hairlines, panel borders |
| `--ip-text` | `#1f2126` | `#eceef2` | primary text (contrast ≥ 12:1) |
| `--ip-muted` | `#62666f` | `#a3a9b6` | secondary text (≥ 4.5:1 on surface) |
| `--ip-faint` | `#8d919a` | `#7b8190` | shortcut hints only (non-essential text) |
| `--ip-accent` | `#2f54d6` | `#7d97ff` | ink blue: active tool, primary button, focus |
| `--ip-accent-soft` | `#e8edff` | `#27304f` | selected row / active tool fill |
| `--ip-on-accent` | `#ffffff` | `#0f1220` | text on accent |
| `--ip-delight` | `#f5c242` | `#f5c242` | highlighter: save tick, snap pulse, welcome underline |
| `--ip-danger` | `#c0362c` | `#ff8a80` | destructive rows |
| `--ip-success` | `#1f8a5b` | `#5ad19a` | saved status dot |

Dark theme: **held back** (round 1 review: only token surfaces turned dark). Ship it only when every desktop surface reads tokens; then chrome follows `prefers-color-scheme`. The paper/canvas colour stays the user's sheet colour; a dark sheet is a later decision (open question for owner).

## 3. Type

- UI: **DM Sans** 400/500/600 (already loaded). Brand word and big headings: **Manrope** 700/800.
- Hand accent: **Excalifont** (bundled, offline-safe) for empty-state headlines and welcome only.
- Scale (px): 11 (shortcut keys, overlines) · 12 (hints) · 13 (secondary rows) · 14 (body / menu rows) · 16 (panel titles) · 20 (dialog titles) · 28 (empty-state headline).
- Overlines: 11px, 600, letter-spacing .06em, uppercase, `--ip-muted`.
- Never let a label wrap under a control: rows use grid with the control in its own column (this was the hamburger overlap bug).
- Fonts are bundled (round 5): DM Sans 400–700 and Manrope 500–800 via @fontsource, latin woff2 only, so nothing needs the network; latin-ext glyphs fall back to the system font. Stack: `'DM Sans', system-ui, -apple-system, 'Segoe UI', sans-serif`.

## 4. Spacing, radius, elevation

- Spacing scale (px): 2, 4, 8, 12, 16, 20, 24, 32, 48. Panel padding 12; row height 36 (desktop, mouse) with 8px icon gap.
- Radius: 6 (chips, keys), 10 (buttons, rows), 14 (panels, menus, dock), 20 (dialogs, sheets), 999 (pills, toasts).
- Elevation (shadows are static, never animated on the canvas path):
  - `--ip-shadow-1`: `0 1px 2px rgba(20,22,28,.06), 0 1px 1px rgba(20,22,28,.04)` floating buttons.
  - `--ip-shadow-2`: `0 8px 24px rgba(20,22,28,.10), 0 2px 6px rgba(20,22,28,.06)` panels, dock, menus.
  - `--ip-shadow-3`: `0 24px 60px rgba(20,22,28,.18)` sheets and dialogs.
  - Dark: same offsets, black at 2.5× opacity, plus a 1px `--ip-line` border.
- No `backdrop-filter` blur over the canvas (repaint cost while drawing). Scrims are flat colour.

## 5. Motion

- Durations: 120ms (hover, press), 180ms (menus, popovers, toasts), 240ms (sheets, dialogs). Nothing longer than 250ms.
- Easing: `--ip-ease-out: cubic-bezier(.2,.8,.2,1)` for entering; `--ip-ease-in: cubic-bezier(.4,0,1,1)` for leaving (leave is ~20% faster).
- Animate **only `transform` and `opacity`**. Never animate width/height/top/left or anything on the canvas element.
- Patterns: popovers scale from 0.97 + fade from their anchor; sheets slide 16px + fade; toasts rise 8px + fade; press = scale(.97).
- `prefers-reduced-motion: reduce` → all `--ip-dur-*` become 0.01ms and transforms are dropped (fade only, instant). Implemented once in tokens.css.

## 6. Icons

- 24px grid, 1.75px stroke, round caps and joins, `currentColor`, no fills except the active state. Matches the existing inline SVG icons; new icons follow the same rules.
- Every icon-only button has `aria-label` and a tooltip with the shortcut (`title="Rectangle (R)"` style until a custom tooltip lands).

## 7. Focus and accessibility

- Focus ring: `outline: 2px solid var(--ip-accent); outline-offset: 2px;` on `:focus-visible` only. Never remove outlines without a replacement.
- Contrast: text ≥ 4.5:1, large headline ≥ 3:1. The old empty-canvas hint (#c3c7ce on white) failed and was fixed in round 1.
- Keyboard: every menu/sheet is reachable, Esc closes, focus returns to the opener.

## 8. Layout principles by area

### Navigation sheet (replaces the hamburger dropdown)
- Opens as a left **sheet** (width 320, top 72 / bottom 90 to clear the top bar and dock, radius 20), slides in 240ms. Transparent click-catcher (no dim over canvas).
- Header: brand mark + save status pill.
- **Search field** at top ("Search menu"): filters rows by label and keywords; Enter runs the first safe match (never Clear canvas).
- Sections: **Diagram** (Library, Export and import, Storage) · **Board** (Style tiles Clean/Sketch/Chalkboard, Light/Dark, Canvas tiles, Spacing, Sheet colour; round 11) · **Preferences** (Desktop mode, Hand-drawn style, Snap and guides) · **Help** (Keyboard shortcuts, Command palette). Clear canvas sits alone at the bottom in danger colour.
- Each row: icon | label (+ description that wraps to at most two lines; round 10 replaced the one-line ellipsis) | trailing control or shortcut `kbd`. Grid layout guarantees no overlap.
- Tablet-only rows (One-finger pan, Two-finger tap) do not appear in Desktop mode.

### Library / folder explorer
- Thumbnail cards (4:3) with title, relative time, folder chip; Starred and Recent rows at the top; rename in place; drag cards onto folders.
- Empty state: hand-written headline, two big actions (New blank diagram, Start from a template), one tip line. Never a lone grey sentence.

### Top bar
- Left: ONE 44px surface: menu | library | divider | editable title (ellipsis 280/360px) | divider | undo, redo (32px icons). Top-centre history pill is tablet-only.
- Right: save status pill (dot: success / delight / danger, single 180ms pulse on save) + Export button (opens export dialog) + account. Pill stays in focus mode. The bottom-right status text is hidden on desktop. (Built round 2.) Round 6: the pill is a button ("Save now", Ctrl+S in the tooltip) with hover surface-2; status text is announced by a hidden live region outside the button.

### Tool dock
- **Icon-only** (round 2): 40px buttons, 20px icons, no text labels or corner digits; groups (Select · Draw · Shapes · Connect · System shapes · More) separated by a small gap and a 1x20px tick. Dock is 54px tall, centred, token surface, shadow-2.
- Tooltip (`DockTip`): dark pill above the button after 400ms hover or at once on keyboard focus: name + key chips, optional muted second line (e.g. "Shift: square"). Active tool: accent-soft fill + accent icon. Native titles dropped on desktop.
- Compact (round 5): below 900px wide, 36px buttons / 18px icons and tighter gaps; below 740px the System shapes group moves into the More tray (with shape search and Sticky note) and More shows selected while a system shape tool is on.
- Zoom controls and right clusters sit on the dock row (bottom 16) and lift only when they would overlap it.

### Canvas
- Dot grid at rest; selection handles 8px squares with 1.5px accent border and white fill; hover outline 1px accent at 40% opacity. Toasts sit **above** the dock, never over it, and above dialog scrims (`--ip-z-toast` 70 > scrim 60).

### Options panel, context menu, palette, dialogs, toasts
- Same surface, radius 14, shadow-2, 12px padding, overline section titles, `kbd` chips for shortcuts.
- Options panel (round 2): 240px, 32px controls on surface-2 without borders, related choices as segmented controls with equal segments, layer as icons, one-row 28px swatches, max-height above the zoom controls with a scroll shadow.
- Options panel (round 4): collapsible. 36px header (current colour swatch, context name, chevron button with aria-expanded); collapsed = header only, remembered per viewer (localStorage). Order for every context: colour, width/size, style rows (fill, line, corners), layer/arrange (incl. Flip, Same size), then a closed "More actions" disclosure for Change shape, Focus, Add boundary, Select connected, rotation, Use as default. Expand = fade + translateY(-4px), no height animation.
- Options panel (round 5): overlines are Stroke / Fill / Width (presets and px slider under one Width). Stroke swatches are circles, fill swatches rounded squares (radius 6); No fill is a square with a neutral --ip-muted diagonal (never red). Collapsed panel is max-content (min 140, max 240). Header reads Text or Label while an editor is open. Text-size row: exactly one active segment.
- Context menu (round 2): 32px rows at 14px, shortcuts 12px mono faint, 28px chips, accent focus ring; keeps 100px clear of the bottom only when it would cover the dock.
- Context menu (round 6): 296px wide. Chip rows are a grid: 84px overline caption column (two lines max), chips start at the same x on every row. Captions are unique and plain (Style, Corners, Line, Arrowheads, Step numbers, Order, Position, Selection, Move to page, Save as). Top never above 68px (clears the top bar); a menu that does not fit sits at 68 with an inline max-height ending above the dock and scrolls with top/bottom scroll shadows. ArrowUp/Down walk rows, ArrowLeft/Right walk chips. Opens with opacity + scale .98→1, 140ms, origin at the click side.
- Options panel connector section (round 6): Line (Straight/Elbow/Curved) · Arrowheads (End/Both + Reverse icon, disabled when Both) · Add label / Insert box · closed "Diagram notation (UML)" disclosure holding relationship (plain names with the UML term in brackets), End labels and Reverse for UML types; opens by default when the connector already has a UML type. UML jargon never appears at the top level.
- Canvas selection (round 6): a selected connector shows a soft halo of its path only (accent, alpha .4, stroke +6, no arrowhead), never a scaled copy of its head.

### Export dialog (round 3)
- Titled "Export". Order: Image (PNG / SVG tiles with one-line captions, Scale 1x/2x segmented, Transparent switch) · Diagram file (Export / Import .inkpad, New diagram as secondary chips) · "Text and other apps" disclosure (outline, Mermaid, Excalidraw, NotebookLM), closed by default. No title field on desktop (the top bar owns the title). Focus lands on the PNG tile. Round 6: settings come before actions: an "Options" row (PNG scale, Transparent) sits above the tiles, and each tile shows the exact file name it downloads.

### Command palette and shortcut dialog (round 3)
- Palette 600px, radius 20, shadow-3: search icon + "Search commands and diagrams" + Esc chip; empty query shows overline groups, a query shows flat ranked rows with a muted group chip. Labels with a parenthetical split into a title and a muted second line (`splitCommandLabel`). Selected row: accent-soft fill + 3px accent bar.
- Shortcut dialog: same surface, overline groups, two columns at >= 1100px; max-height 100dvh - 32px with a pinned header and a scrolling body with scroll shadows (round 5).

### Library chrome (round 4)
- Desktop library reads the --ip tokens (scoped to `.home-desktop`): paper background, surface sidebar with hairline, one primary button (+ New diagram), ghost Back/Import, 40px surface-2 search, segmented grid/list toggle (aria-pressed), native sort select styled 36px with a custom chevron, one-line "Saved in" card.

### Status and pages (round 4)
- Save pill: "Autosave on" (faint dot) on an empty never-saved page; "Saving soon" only while the autosave timer runs; "Not saved yet" otherwise when idle with content; saved/error wording unchanged.
- Page rail: one-line "1 / 1" chip, slash muted, aria "Page 1 of 1".
- First visit on a mouse-only computer starts in Desktop mode (touch devices stay Tablet).

### Library cards (round 3)
- Radius 14, hairline border, token surface, paper-colour thumbnail well, 14px/600 title with ellipsis + tooltip, 12px muted meta, hover lift 2px (transform only; none while dragging or with reduced motion). Round 5: true 4:3 well, thumbnail contained with 14px padding, star in the title row (never over the drawing). Desktop thumbnails embed Excalifont so labels match the canvas.

### Interaction rules (round 2)
- Desktop starts on the Select tool. Enter on one selected shape opens its label; Esc in the label editor commits (restores if an existing label was blanked). Export success shows a toast. Ctrl+S saves now (also in text fields and under dialogs, never mid-stroke) with a toast ("Saved" / "Nothing to save yet" / the error) and a one-shot pill flash. The first auto-return to Select per session shows "Tip: press Q (Keep tool)". Chrome text is not selectable (inputs, editors and notices are).

## 9. Round log

| Round | Date | Built against brief | Changed in brief |
|---|---|---|---|
| 1 | 2026-11-27 | tokens, navigation sheet with search, empty canvas, toast placement, library empty state | brief created; dark theme held back (only new surfaces went dark); sheet sits top 72 / bottom 90 to clear the dock |
| 2 | 2026-11-27 | top bar, icon-only dock + tooltips, options panel, context menu, canvas chrome, first-time label flow | dock changed from labelled to icon-only; status pill moved to top bar (removed from sheet header); Esc commits labels; Select is the desktop start tool |
| 3 | 2026-11-27 | export dialog, command palette + shortcut dialog, Ctrl+S feedback, keep-tool tip, library cards, walk fixes | export dialog order fixed (image first, no title field); palette groups as overlines; transitions on new surfaces limited to transform/opacity (state colour changes are instant) |
| 4 | 2026-11-27 | collapsible options panel, save pill wording, page chip, library tokens, first-visit desktop default, review fixes | options panel order fixed (colour first, secondary actions in More); library joins the token system; Desktop is the first-visit default on mouse-only computers |
| 5 | 2026-11-27 | options panel colour section, compact dock, shortcut dialog fit, toast layering, bundled fonts, panel naming, library thumbnails, menu scroll cue, review fixes | Stroke/Fill/Width naming and square fill swatches; fonts bundled; System shapes move into More below 740px |
| 6 | 2026-11-28 | connector panel plain language, context menu redesign, connector halo, save button, export options first, shortcut chips, menu descriptions, library search, review fixes | UML moved behind a disclosure; context menu caption grid and 68px top clamp; export settings above tiles; save pill clickable |

## 10. Unfinished / next rounds
Next (from round 6 walk and review): connecting boxes is still the biggest friction (quick-connect circles look draggable but are click-to-spawn; Arrow tool has no attach preview) and still needs the owner's call; the right-click menu is long (about 790px for a connector) and should be split into a short first level plus a "More" submenu; the options panel opens over the canvas where a new user is about to drag (round 6 walk lost a first box under it) — consider opening it collapsed for a shape tool with nothing selected, or placing it so the first drag lands on canvas; dock is 17 icon-only buttons and first-timers had to hover everything (consider group captions on hover or a one-time labelled dock); empty-canvas hint chips look clickable but are not; Export dialog could show a small preview. Then: library recent/pinned rows and card action menu, dark theme, consolidating the right-edge floating islands, latin-ext font subset. See the newest `docs/progress/inkpad-ui-round-*.md`.

## Round 7 (2026-11-28)
- Picker dialogs on desktop use named tiles (icon over a one-line caption, 84px min column), a count line with the Enter target, the Enter target outlined in accent, and an empty state that suggests what to type. Hover lift 1px, 140ms, off under reduced motion.
- Open question: chrome on the Chalkboard board stays light cards for now.


## Board styles rule (round 8)
- Any text drawn straight on the board (empty-state hint, captions) must switch to light ink (#eef1ec, muted at 78%) when `.canvas-stage[data-board]` is set (Dark, Chalkboard). Floating chrome stays light cards pending owner decision.

## Round 10 (2026-11-29)
- Desktop chrome tooltips: every chrome button with a `title` shows the shared dark pill (`ChromeTooltip`, styles in desktop-dock.css): 450 ms delay, instant within 600 ms of the last one, opacity fade only (none under reduced motion), shortcut in a trailing "(Ctrl+Z)" becomes a key chip. Never inside the canvas, inputs or the dock (dock keeps `DockTip`). New chrome should keep using `title="Name (Key)"`.
- Menu sheet: descriptions wrap to two lines; the zoom control fades out while the menu is open.
- Command palette has "New diagram…" and "Open library" (both open the Library).
- Next: dark chrome decision for Chalkboard/Dark; backup/restore dialog polish; page-size tile units; review icon search and canvas-type picker when they land.

## Round 11 (2026-11-29)
- Page tiles on desktop speak in units people know: A4/A5 in mm, Letter in inches (orientation-aware), slides as ratios, Current "Grows", Wide "Big board", Tall "Long page"; the tooltip keeps the pixel size. Touch pickers keep pixels (tablet frozen).
- Chrome tooltip uses `width: max-content` so the edge clamp works and long tips stay on one line.
- Scroll-layout page pill on desktop sits at top 72px (under the bars), DM Sans 13px, 4px drop-in over 200ms; reduced motion = no movement.
- Export dialog: disabled image tiles get a reason line; folds use a drawn chevron (rotates 90° in 160ms), never the browser triangle.
- Next: dark chrome decision for Chalkboard/Dark; Export dialog height at 1024x700 (needs scroll to reach the fold); backup/restore dialog polish; review icon search and canvas-type picker when they land.

## Round 12b (2026-11-29)
- Export and Backup/Restore dialogs share one frame: header pinned with a hairline, body scrolls inside the dialog (scroll shadows), never the page; max-height 100dvh - 32px. Export is 560px, and 860px at windows >= 900px wide with Options + Diagram file on the left and the Image tiles on the right (fits 1024x700 without scrolling; the "Text and other apps" fold or a 5th tile scrolls inside). Backup is 480px with actions pinned in a footer (secondary left, primary accent right), settings-style radios, plan summary on surface-2. Close buttons are 36px with title "Close (Esc)". Chrome stays light on Chalkboard and Dark boards (checked at 1440x900 and 1024x700).
