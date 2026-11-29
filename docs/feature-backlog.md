# InkPad feature backlog

The memory between autonomous feature rounds. Every idea has a status: **done** (round and commit), **in progress** (next round finishes it first), **skipped** (and why), or **idea**. Never rebuild a done item; prefer items that extend earlier rounds.

> Handoff note (2026-11-29): the scheduled feature job that wrote this file is disabled; development continues in other tools. Keep using this file the same way (status per row, acceptance criteria before coding, a result section per round). Newest round is at the bottom (Round 16). The open `idea` rows are summarised by value in `docs/HANDOFF.md` section 12. Row numbers continue from #428; new rounds should start at #429.

Users: developers drawing HLD/LLD diagrams for study, design and interviews, on a Galaxy Tab with an S Pen and on a laptop with mouse and keyboard.

Earlier work (before this file): desktop 20x round 2026-11-19 (docs/desktop-20x-plan.md: shortcut help, zoom keys, line style, arrowheads, layer order, align/distribute, sticky arrows, Ctrl+Arrow quick create, type inside shapes, copy as PNG, export selection, lock, right-click menu).

## Round 1 — 2026-11-24 (branch desktop-20x)

### User journeys walked (friction found)
1. Open the app, find a diagram: library has search and stars, but no "recently opened" row; renaming a diagram is only possible from inside it; folder actions (create, rename, move, delete) give no confirmation that they happened; nested folders show no path.
2. Start a new diagram: an empty sheet gives no hint of what to do (which keys, double-click to type, how to pan on the tablet).
3. Draw boxes, label, connect: tool keys are letters only and are hidden in tooltips; HLD only has Database, Queue, Service, so users, browsers, caches, load balancers and CDNs are drawn by hand; arrows cannot carry a label ("REST", "publishes"), so a free text label is placed near the arrow and is left behind when things move.
4. Rearrange as it grows: a connector attached to the wrong side or box can only be deleted and redrawn; boxes with their labels cannot be grouped; resizing a box leaves its labels where they were; duplicating while dragging needs Ctrl+D then a drag.
5. Restyle: making ten boxes look like one other box means setting colour, fill, width and dash on each.
6. Tablet and laptop: the same diagram must keep working on both; pen writing and pinch/pan are not touched.

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 1 | Connector endpoint handles | Re-attaching a connector to another side/box means delete and redraw | everyone, every diagram | high | medium (select pointer paths) | M | **done** 3072e34 (+fixes cc30931) |
| 2 | Shortcut badges on dock + number keys 1-0 | Tool keys are invisible; reaching tools needs the mouse | desktop, constantly | medium-high | low | S | **done** 6fb6829 |
| 3 | Library: recent row, rename card, breadcrumb, feedback, empty-folder CTA, `/` search, Ctrl+O | Finding and organising diagrams is slow and silent | everyone, daily | high | low | M | **done** 4290fc5 (+fixes 9938789, 1759f05) |
| 4 | Labels on connectors | Arrow labels drift away when boxes move | HLD users, every diagram | high | medium (new field, editor) | M | **done** 91b9216 |
| 5 | HLD icon shapes (user, browser, mobile, cache, load balancer, CDN) | Common HLD parts must be hand drawn | HLD users, every diagram | high | low-medium (new hldShape values) | M | **done** 9861515 (+tap size fix cc30931) |
| 6 | Group / ungroup (Ctrl+G) | A box + its labels/icons can't move as one unit | growing diagrams, often | high | high (all selection paths, paste) | L | **done** 1cee701 (+click/pen fix cc30931) |
| 7 | Empty-canvas hint | New users don't know keys/gestures | first use, each new diagram | medium | low | S | **done** 1432e3a |
| 8 | Copy / paste style | Restyling many items is repetitive | desktop, often | medium | low | S | **done** 39ae82b |
| 9 | Labels inside a box follow its resize | Resizing leaves labels outside the box | everyone, often | medium | medium | S-M | **done** ff47d04 |
| 10 | Ctrl+drag duplicates | Duplicating then moving is two steps | desktop, often | medium | low-medium | S | **done** 1b96306 |
| 11 | Alt+drag duplicate (Excalidraw) | same as 10 | | | Alt already = no snapping / look through code | | skipped: would rework round 2026-11-19 Alt meaning; Ctrl+drag instead |
| 12 | Elbow bend handle (drag the middle segment) | Elbow paths can't be adjusted | LLD users | medium | medium (new saved bend field) | M | idea (this round: middle dot toggles straight/elbow) |
| 13 | Command palette Ctrl+K | Commands hidden in menus | power users | medium | low | M | idea |
| 14 | Duplicate a diagram from the library | Reusing an interview template | sometimes | medium | medium (store, Drive) | M | idea |
| 15 | Drag diagrams onto folders | Move dialog is a detour | sometimes | low-medium | medium (touch DnD) | M | idea |
| 16 | Eyedropper | match a colour | sometimes | low | low | S | idea (copy/paste style covers most) |
| 17 | Scribble-to-erase pen gesture | erase without switching tools | tablet, often | medium | high (writing path) | M | skipped: touches the pen writing path; needs device testing |
| 18 | Shape recognition on desktop | | rare on desktop | low | low | S | skipped: desktop has direct shape tools |
| 19 | Diagram starter templates (client-server-db) | Interview warm-up | sometimes | medium | low | M | idea |
| 20 | Snap target highlight while drawing connectors | Unsure where the end attaches | everyone | medium | low | S | **done** (part of 1) |
| 21 | Frames / sections | large diagrams | sometimes | medium | high | L | idea |
| 22 | Sticky notes | brainstorming | sometimes | low-medium | low | S | idea |
| 23 | Text bound inside shapes as one object | label is a separate item | everyone | medium | high (format) | L | idea (9 covers resize) |
| 24 | Move folders into other folders | restructure | rare | low | medium (Drive) | M | idea |
| 25 | Pinned/collapsible folder tree | many folders | rare | low | low | S | idea |
| 26 | Mermaid / PlantUML import | text-first users | rare | medium | medium | L | idea |
| 27 | Keyboard focus ring cycling with Tab | accessibility | rare | low | low | S | idea |

### Acceptance criteria (picked items)
1. **Connector endpoint handles**: with the Select tool, the user selects a connector and sees a round dot on each end and a small dot in the middle. Dragging an end dot moves that end; the box under the pointer is highlighted and the end snaps to its outline (attached, follows the box afterwards); dropping on empty canvas leaves the end free (detached). Clicking the middle dot switches straight / elbow. Each change is one undo step; Esc during a drag cancels. Works with mouse, pen and touch; drawing and pinch/pan unchanged.
2. **Shortcut badges / number keys**: in Desktop mode each dock tool button shows a small key hint in its corner and its tooltip says "Rectangle — R or 2". Keys 1 Select, 2 Rectangle, 3 Diamond, 4 Ellipse, 5 Arrow, 6 Line, 7 Pen, 8 Text, 9 Connector, 0 Eraser switch tools; the `?` help lists them. Tablet dock unchanged.
3. **Library**: the user sees a "Recent" row of the last opened/edited diagrams at the top of All diagrams; can rename a diagram from its card; sees the folder path (Parent › Child) as the heading; gets a short confirmation after creating, renaming, moving and deleting; an empty folder offers "New diagram here"; `/` focuses search; Ctrl+O on the desktop canvas opens the library.
4. **Connector labels**: the user double-clicks a connector (or presses Enter / uses "Add label" in the panel) and types; the label sits in the middle of the connector with a gap in the line, moves with it, is saved, exported (SVG/PNG) and undoable in one step; empty text removes the label.
5. **HLD icons**: the user can add User, Browser, Mobile, Cache, Load balancer and CDN shapes (desktop dock "More shapes" popover and tablet Insert tray); each behaves like Database/Queue/Service (write or type inside, connect, resize, export).
6. **Group**: the user selects several items, presses Ctrl+G (or panel/menu "Group"); clicking any member then selects the whole group; moving, deleting, copying and pasting act on the group; Ctrl+Shift+G ungroups. One undo step each.
7. **Empty hint**: on an empty page a faint hint shows what to do (desktop: tools/keys, double-click to type, `?`; tablet: write with the pen, two fingers zoom, three fingers pan); it disappears on the first item and never blocks input.
8. **Copy / paste style**: Ctrl+Alt+C on a selected item copies its style; Ctrl+Alt+V applies colour, fill, width, line style, arrowheads, font to the selection (only what each item can take). Also in the right-click menu. One undo step; toast confirms.
9. **Labels follow resize**: resizing a box with its handles keeps the labels that were inside it inside, at the same relative position. One undo step with the resize.
10. **Ctrl+drag duplicate**: holding Ctrl while starting to drag a selection (desktop mouse) leaves the original and drags a copy; one undo step; connectors between copied boxes are copied too.

### Round 1 result (2026-11-24)
All 10 picked items built, reviewed (independent Opus review: 11 defects, all fixed) and walked through in headless Chromium (desktop 1440x900 / 1024x700 / 1024x600, tablet 1280x800 with touch+pen emulation). Details and manual checklist: project-context.md, 2026-11-24 entry.

Follow-ups found this round (ideas for the next round):
- Elbow bend handle (#12): drag the middle segment of an elbow connector (needs a saved bend offset).
- Connector label overlaps the middle dot on diagonal connectors; consider offsetting the dot or hiding it under a label.
- Labels inside a box are not refitted after the box is resized smaller (text can spill out of a tiny box).
- Pen/touch tablet: labels inside boxes do not follow drag/resize (desktop-mouse only, same as earlier rounds' drag carry).
- Tablet tap on a group member selects the group, but the tablet has no Group/Ungroup control yet (desktop keys/menu/panel only).
- Older InkPad builds drop connector `label`, `group` and the new HLD shapes on save: keep the tablet PWA updated before mixed use.
- Rename of a not-opened diagram refuses when the file has damaged items or unknown top-level fields (safe, but the user must open it first).

## Round 2 — 2026-11-24 (branch desktop-20x)

### User journeys walked (friction found, on top of round 1)
1. Open the app and find a diagram: the Library is only sorted by last edit; there is no way to start from a copy of an existing diagram (interview template, last week's design) without exporting and importing.
2. Start a new diagram: every diagram starts blank; the common interview skeletons (client → LB → service → cache/DB, a queue-based pipeline, a class diagram, a requirements/API/HLD board) are drawn by hand every time.
3. Draw boxes, label, connect: arrows end anywhere on a side, so lines that should be straight and centred end up slightly off; adding the next box needs Ctrl+Arrow, which nobody discovers; there is no quick "note" for requirements or assumptions.
4. Rearrange as it grows: an elbow connector's middle segment cannot be moved, so two elbows overlap or run through a label; the connector label hides the middle dot; shrinking a box leaves the text inside spilling out; finding "Redis" in a 40-box diagram means panning around; restyling all connectors means clicking each.
5. Desktop power use: commands live in menus, panels and the ? list, but there is no single place to type a command name.
6. Tablet: the Group / Ungroup buttons are desktop-only although tablet taps already select whole groups.

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 28 | Command palette (Ctrl+K) | Commands hidden in menus; shortcuts must be memorised | desktop, daily | high | low (overlay, reuses key commands) | M | **done** a21f2ae |
| 29 | Find on canvas (Ctrl+F) | Finding a label in a big diagram means panning | everyone with big diagrams | high | low (pure search + zoom) | M | **done** 4ee0328 |
| 30 | Diagram templates (insert a starter layout) | Same skeleton drawn every interview | HLD/LLD users, every new diagram | high | low (plain items via paste path) | M | **done** 577af9a (+fit 17233f5) (was #19) |
| 31 | Sticky note (N) | No quick note for requirements/assumptions | everyone, often | medium | low (filled rectangle + label, no new kind) | S | **done** c91eac2 (was #22) |
| 32 | Elbow bend handle | Elbow middle segment cannot be moved; overlapping elbows | LLD users, often | medium-high | medium (new saved field) | M | **done** 819d1c6 (+relative drag 0d77109) (was #12, + label/middle-dot overlap follow-up) |
| 33 | Connectors snap to side midpoints + anchor dots | Arrow ends slightly off-centre, crooked lines | everyone, every connector | high | low-medium (snap behaviour, tablet too) | S | **done** 590f9a3 |
| 34 | Quick-connect buttons around a selected shape | Ctrl+Arrow is undiscoverable | desktop, every diagram | high | medium (select pointer path) | M | **done** b1228d3 (+fixes 9aec479) |
| 35 | Library: Make a copy | Reusing a diagram needs export+import | sometimes, interview prep | medium-high | medium (store/Drive create) | M | **done** 987fdd8 (+fixes 84fdb92) (was #14) |
| 36 | Library: sort by edited / name / created | Only "last edited" order | many diagrams | medium | low | S | **done** da33588 |
| 37 | Select similar (right-click) | Restyling all connectors/boxes means clicking each | desktop, often | medium | low | S | **done** 5695ab6 |
| 38 | Tablet Group / Ungroup buttons | Groups can't be made on the tablet | tablet, sometimes | medium | low | S | **done** f760e46 (round 1 follow-up) |
| 39 | Refit text after a box shrinks | Text spills out of a box made smaller | everyone, often | medium | medium (resize path) | S-M | **done** bf258c7 (+shrink-only 0d77109) (round 1 follow-up) |
| 40 | Recent colours in the colour picker | — | | | | | skipped: already built (ColorPicker recent row) |
| 41 | Laser pointer for interviews (fading trail, not saved) | Pointing at parts while screen sharing | interviews | medium | low-medium (new tool, overlay) | M | idea (next round) |
| 42 | Undo toast naming the action ("Undid: Move") | Unsure what undo did | everyone | low-medium | high (every history call site) | M | skipped: touches every saveHistory site |
| 43 | Drag diagram cards onto folders | Move dialog is a detour | sometimes | low-medium | medium (touch DnD) | M | idea (#15) |
| 44 | Move folders into folders | restructure | rare | low | medium (Drive) | M | idea (#24) |
| 45 | Shape search inside More shapes | many shapes | rare today (12 shapes) | low | low | S | idea |
| 46 | Flow step numbers on connectors (1, 2, 3) | request-flow order | HLD, sometimes | medium | medium (format) | M | idea (labels can say "1") |
| 47 | Frames / sections | large boards | sometimes | medium | high | L | idea (#21) |
| 48 | Scribble-to-erase | tablet | | | high (writing path) | | skipped again (#17) |
| 49 | Mermaid import | text-first users | rare | medium | medium | L | idea (#26) |
| 50 | Floating mini toolbar near selection | panel is far from the item | desktop | medium | high (layout) | L | idea |
| 51 | Font size keys (Ctrl+Shift+< / >) | resizing text needs the panel | desktop | low-medium | low | S | idea |
| 52 | Swap the two ends of a connector (reverse) for all kinds | — | | | | | skipped: reverse exists for UML kinds; arrowheads cover plain arrows |
| 53 | Template from the current diagram ("save as template") | own skeletons | sometimes | medium | medium (storage) | M | idea (Make a copy covers most) |
| 54 | Hover quick preview of a diagram in the Library | which one is it | rare | low | low | S | skipped: cards already show thumbnails |

### Acceptance criteria (picked items)
28. **Command palette**: in Desktop mode Ctrl+K (Cmd+K) opens a centred box with a search field; the user types part of a name ("zoom", "group", "redis", "export") and sees matching commands with their shortcut on the right; arrow keys move, Enter runs, Esc or a click outside closes. It lists every keyboard command from the ? table plus tools, HLD shapes, templates, Find, export and library actions. Listed in the ? help. Tablet unchanged.
29. **Find**: Ctrl+F (desktop) or "Find" in the More menu (both modes) opens a small find bar; typing shows "2 of 5"; Enter / Shift+Enter (or the arrows) go to the next/previous match on any page: the page is switched, the view centres on it and the item is selected. Text labels, connector labels, class boxes (name, attributes, methods) and code blocks are searched, case-insensitive. Esc closes. The browser's own find bar does not open.
30. **Templates**: "Insert template" (More menu, command palette, and a button on the empty-page hint) offers Client–server–DB, Cache + queue microservice, Class diagram and Interview board; choosing one places the items in the middle of the view, selected, as one undo step; they are ordinary boxes, labels and connectors (connectors attached) that the user edits normally.
31. **Sticky note**: N (desktop), the More shapes popover and the tablet Insert tray add a yellow note (filled box) at the pointer / view centre; on desktop the text editor opens inside it at once. One undo step. Saved as an ordinary filled rectangle with a label (no new kind).
32. **Elbow bend**: with an elbow connector selected, dragging its middle dot moves the middle segment sideways (it stays moved when a box is moved, as an offset); a click still toggles straight/elbow; double-click on the middle dot or the label opens the label. One undo step, Esc cancels. A connector label no longer covers the middle dot (the dot sits just beside the label). Saved as an additive `bend` number on elbow connectors; old files unchanged.
33. **Midpoint snap**: drawing a connector or dragging its end near the middle of a box side snaps exactly to that midpoint; while the end is over a box its four side midpoints show as small dots. Works for pen, touch and mouse. Existing connectors are not moved.
34. **Quick-connect**: in Desktop Select mode, with one plain or HLD box selected, four small arrow buttons appear just outside its sides; hovering one shows a hint, clicking it creates a connected copy in that direction exactly like Ctrl+Arrow (one undo step). They don't appear on the tablet, while dragging, or for locked items.
35. **Make a copy**: each Library card has "Make a copy"; the user gets "<title> (copy)" in the same folder with all pages and items, a toast, and the original untouched (works for local, device-folder and Drive storage).
36. **Sort**: the Library has a Sort control (Last edited, Name, Created); the choice is remembered on the device.
37. **Select similar**: right-click an item → "Select similar" selects every unlocked item on the page of the same kind (all connectors; all rectangles of that shape; all labels; all pen strokes). One click, no undo entry.
38. **Tablet group**: on the tablet, selecting several items with the lasso shows Group / Ungroup buttons in the selection panel; they work as on desktop (one undo step).
39. **Refit after shrink**: resizing a box smaller (desktop) makes a wrapped/auto-fitted label inside it rewrap or shrink so it stays inside the box; making it bigger again doesn't blow the text up beyond its chosen size. Same undo step as the resize.

### Round 2 result (2026-11-24)
All 12 picked items built (#28-#39), plus an independent Opus review (9 findings, all fixed in 84fdb92 / 0d77109; three were data-safety fixes, one of them pre-existing: device-folder rename could drop unknown/damaged data because the lossy-file guard never fired for device files) and a second Opus pass over the fixes and quick-connect (1 defect + 3 minor, fixed in 9aec479). Headless walk found the oversized template (fixed 17233f5). Details and checklist: project-context.md, 2026-11-24 round 2 entry.

Follow-ups found this round (ideas for the next round):
- Laser pointer for interviews (#41) — not started.
- Template labels are placed with estimated text widths; HLD templates are large (the view zooms out to fit). Consider smaller default HLD template sizes.
- Elbow bend: a bend pushed through the end box snaps back to the default route instead of clamping; a bend only applies to Z-shaped routes.
- Find count is cached on page-array identity + length; an in-place edit keeping both could show a stale count until the next query.
- Library copy toast names "X (copy)" even when a device folder numbers the file "X (copy) (2)".
- Tablet lasso does not expand to whole groups (tap does).
- Select similar has no shortcut; consider adding it to the command palette list explicitly (it is reachable only via right-click).
- Older builds drop connector `bend` on save (like round-1 fields): keep the tablet PWA updated.

## Round 3 — 2026-11-24 (branch desktop-20x)

### User journeys walked (friction found, on top of rounds 1-2)
1. Open the app and find a diagram: deleting a diagram or folder is instant and permanent ("cannot be undone"), so one wrong click loses work; moving a diagram into a folder always goes through the Move dialog, even with a mouse; a "Make a copy" into a device folder can name the toast wrongly.
2. Start a new diagram: templates exist, but the HLD templates are large and the view zooms out to fit.
3. Draw boxes, label, connect: after each rectangle/diamond/ellipse the tool falls back to Select, so drawing five service boxes means pressing R five times; a box drawn as a rectangle that should be a Database/Cache must be deleted and redrawn (losing its label position and connectors); text size changes need the panel.
4. Rearrange and grow: a design that evolves (v1 → v2 → scaled) is drawn again on a new page instead of starting from a copy of the current page; on the tablet a lasso catches half a group.
5. Interviews and screen sharing: there is no way to point at a part of the diagram without drawing on it, and the toolbars take space on a shared screen.
6. Export for notes (NotebookLM): only pictures (PNG/SVG/PDF) leave the app; NotebookLM and plain notes work far better with text (components, connections, labels, class members).
7. Desktop power use: "Select similar" is only reachable by right-click; the find count can go stale after an in-place edit.

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 55 | Library: Undo after delete | A wrong delete click loses a diagram or folder for good | everyone, occasionally (high cost) | high (data safety) | low-medium (deferred delete) | S-M | **done** 4b56094 (+fixes baab0f2) |
| 56 | Tool lock (Q / dock lock button) | Drawing several boxes means re-picking the tool each time | everyone, every diagram | high | low-medium (shape finish path) | S | **done** 4f407ed (+cf84484: "Keep tool" pin) |
| 57 | Laser pointer (X, More menu, tablet More tray) (was #41) | Can't point at parts while presenting without drawing | interviews, weekly | high for interviews | medium (new pointer branch, overlay) | M | **done** e3b9e90 (+palm fix dbffcf3) |
| 58 | Hide toolbars / present mode (Alt+Z) | UI chrome takes space when screen sharing | interviews | medium | low | S | **done** 6e1c693 (+dbffcf3) |
| 59 | Duplicate page | Evolving a design (v1 → v2) means redrawing on a new page | HLD users, often | high | low-medium (id remap) | S-M | **done** 28518ad (+dbffcf3) |
| 60 | Change shape (rectangle ↔ diamond ↔ ellipse; HLD shape ↔ HLD shape) | Wrong shape must be deleted and redrawn, losing connectors | everyone, often | medium-high | medium (shape flags) | M | **done** 65be2df (+dbffcf3, cf84484) |
| 61 | Text outline export (Markdown, copy or download) | NotebookLM/notes get only pictures, no searchable text | NotebookLM users, every study diagram | high | low (pure module) | M | **done** a33c337 (+dbffcf3) |
| 62 | Drag diagram cards onto folders (desktop mouse) (was #43/#15) | Move dialog is a detour | desktop, often while organising | medium | medium (DnD, mouse only) | M | **done** 5070c55 |
| 63 | Font size keys Ctrl+Shift+. / Ctrl+Shift+, (was #51) | Text size needs the panel | desktop, often | medium | low | S | **done** 608e062 (+boxes dbffcf3) |
| 64 | Tablet lasso expands to whole groups (round 2 follow-up) | Lasso catches half a group on the tablet | tablet, sometimes | medium | low (selection only) | S | already done in round 1 (1cee701); stale item |
| 65 | Round 2 follow-ups: Select similar in the palette, find count refresh, exact copy toast name, smaller HLD template sizes | small paper cuts | | low-medium | low | S | **done** a7ab0ea, a33c337, 25602f6 |
| 66 | Hover outline in Desktop Select (what a click will pick) | thin connectors and groups are hard to predict | desktop | medium | medium (redraw per mouse move, perf) | S-M | idea (needs a cheap overlay first) |
| 67 | Page names / page overview grid | many pages are just "3 / 7" | sometimes | medium | medium (format field) | M | idea |
| 68 | Number connectors 1..n (flow steps) via labels | request order | HLD, sometimes | low-medium | low | S | idea (labels already do it by hand) |
| 69 | Elbow bend clamps instead of snapping back | — | LLD | low | medium | S | idea (round 2 follow-up) |
| 70 | Tablet long-press opens the right-click menu | tablet lacks Select similar, copy style, lock | tablet | medium | high (touch pan/pinch timing) | M | skipped: risks touch navigation; needs device testing |
| 71 | Eyedropper (was #16) | — | | low | | S | skipped again: copy/paste style covers it |
| 72 | Save the current diagram as a template (was #53) | own skeletons | sometimes | medium | medium (storage) | M | idea (Make a copy covers most) |
| 73 | Library content search (labels inside diagrams) | find "the one with Kafka" | sometimes | medium | high (loads every file, Drive) | L | idea |
| 74 | Library multi-select (bulk move/delete) | reorganising many diagrams | rare | low-medium | medium | M | idea |
| 75 | Frames / sections (was #21/#47) | large boards | sometimes | medium | high | L | idea |
| 76 | Mermaid import (was #26/#49) | text-first users | rare | medium | medium | L | idea |
| 77 | Curved connectors | nicer arrows | sometimes | low-medium | medium (format, routing) | M | idea |
| 78 | Scribble-to-erase (was #17/#48) | tablet | | | high (writing path) | | skipped again |
| 79 | Undo toast naming the action (was #42) | | | | high | | skipped again |
| 80 | Export PNG scale choice (1x/2x/3x) | sharper slides | rare | low | low | S | idea (export is already 2x) |
| 81 | Move folders into folders (was #24/#44) | restructure | rare | low | medium (Drive) | M | idea |

### Acceptance criteria (picked items)
55. **Undo delete in the Library**: after confirming Delete on a diagram card or a folder, the item disappears at once and a toast says "Deleted “X”" with an **Undo** button for about 8 s; Undo brings it back exactly as it was (nothing was removed from storage); when the toast ends (or another delete starts) the delete really happens. Closing the tab during the toast keeps the item (it is never half-deleted). Works for browser, device-folder and Drive storage (the store call is unchanged, only delayed).
56. **Tool lock**: a lock button at the end of the dock (both modes, tooltip "Keep the tool after drawing (Q)") and the Q key (desktop) toggle it; while on, drawing a rectangle/diamond/ellipse/arrow/line keeps that tool active for the next one (the new shape is still created normally, one undo step each); off (default) behaves exactly as before. Remembered on the device. Pen writing is unaffected.
57. **Laser pointer**: X (desktop), the command palette and the More menu/tray (both modes) pick the laser; moving the mouse with the button down, or the pen/one finger, draws a short red glowing trail that fades within about a second; nothing is saved, no undo entry, no item is selected or moved. Two-finger pinch and three-finger pan still work; Esc or picking another tool leaves it.
58. **Hide toolbars**: Alt+Z (desktop), the command palette and the More menu toggle a clean view: dock, panels, top bar, minimap and page controls hide; a small "Show toolbars" pill in a corner brings them back (and Alt+Z / Esc). Drawing, zoom and pan keep working; the laser works in it.
59. **Duplicate page**: a "Duplicate page" button in the page controls (and the More menu / command palette) inserts a copy of the current page right after it and switches to it; all items, labels, connectors (still attached) and groups are copied with new ids; the original is unchanged; the copy can be deleted with the usual page delete (with its Undo bar).
60. **Change shape**: right-clicking a plain rectangle/diamond/ellipse shows "Change shape → Rectangle / Diamond / Ellipse"; for an HLD box, the other HLD shapes. The box keeps its position, size, colour, fill, label and connectors (re-routed to the new outline). One undo step. Several selected boxes of one family change together. The desktop panel shows the same choice as small buttons.
61. **Text outline**: Export menu → "Copy as text outline" and "Download outline (.md)" produce Markdown: the diagram title, one section per page, the boxes with their labels (and HLD kind, e.g. "Redis (cache)"), connections as "A → B: label", free text notes, class boxes with attributes and methods, and code blocks fenced with their language. Ink handwriting is listed as "(handwriting)" count only. A toast confirms copy.
62. **Drag to folder**: on the desktop with a mouse, dragging a diagram card onto a folder in the folder list (or the "All diagrams"/root entry) moves it there; the folder highlights while hovered; a toast confirms ("Moved “X” to Y"). Touch/pen Library is unchanged (Move dialog).
63. **Font size keys**: with text, a label, a shape with a label or a connector label selected, Ctrl+Shift+. makes the text one step larger and Ctrl+Shift+, one step smaller (same steps as the panel); one undo step per press; listed in ? help and the palette.
64. **Tablet lasso groups**: on the tablet, a lasso that catches any member of a group selects the whole group (as a tap already does); Group/Ungroup buttons show as before.
65. **Follow-ups**: "Select similar" appears in the command palette (acts on the selected item); the Find count updates after editing a label in place; the "Make a copy" toast names the real new title; the HLD templates use smaller default sizes so they fit at a readable zoom.

### Round 3 result (2026-11-24)
10 picked items built (#55-#63, #65); #64 was already done in round 1. Independent Opus review: 13 defects, all fixed (baab0f2, dbffcf3). Headless walk fixes in cf84484. Details and checklist: project-context.md, 2026-11-24 round 3 entry.

Follow-ups found this round (ideas for the next round):
- Leaving the laser returns to Pen instead of the previous tool.
- The HLD right-click menu shows 8 "Change shape" rows; consider a submenu or a compact chip row.
- Connector labels have no font size (needs an additive `labelFontSize` field) — font keys skip them.
- Outline: ink inside HLD boxes is not counted; the panel's outline buttons are disabled when the current page is empty even if other pages have content.
- Laser shows no active state in the dock (only in the More tray).
- Hover outline in Desktop Select (#66), page names/overview (#67), elbow bend clamp (#69) remain ideas.

## Round 4 — 2026-11-24 (branch desktop-20x)

### User journeys walked (friction found, on top of rounds 1-3)
1. Open the app and find a diagram: on the desktop, switching to another diagram always goes through the Library (Ctrl+O, scroll, click), even when the user knows its name.
2. Start a new diagram: the four built-in templates are generic; the user's own skeleton (their interview board, their usual client → gateway → services layout) must be copied from an old diagram.
3. Draw boxes, label, connect: a two-line label inside a box ("Order\nService") is drawn left-aligned and looks ragged; connector labels have one fixed size, so "publishes" on a big HLD reads tiny and the font keys skip them; request-flow order (1, 2, 3 …) is typed into each connector label by hand.
4. Rearrange and restyle: the HLD right-click menu lists 8 "Change shape" rows, so the menu is tall and scrolls; on the tablet there is no Change shape, Select similar or copy/paste style (desktop right-click only).
5. Pages: a diagram with v1/v2/v3 pages (round 3 Duplicate page) is navigated with up/down arrows and "2 / 5"; pages cannot be reordered; there is no overview of what is on which page.
6. Presenting: after using the laser the tool falls back to Pen instead of the tool used before; the dock shows no laser state.
7. NotebookLM export: handwriting inside HLD boxes is not counted; the outline buttons are disabled when the current page is empty although other pages have content.

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 82 | Laser returns to the previous tool + dock laser state (round 3 follow-up) | After pointing, the user is dropped into Pen and must re-pick the tool | interviews, every use of the laser | medium | low | S | **done** 75495e0 (+X toggles off cad6398) |
| 83 | Connector label font size (`labelFontSize`, additive) + font keys + panel sizes (round 3 follow-up) | Arrow labels are fixed-size: tiny on large HLDs, font keys skip them | HLD users, every diagram with labels | medium-high | medium (new saved field) | M | **done** 155fbf4 (+f200d5a) |
| 84 | Compact "Change shape" row in the right-click menu (round 3 follow-up) | 8 rows make the HLD menu tall and scroll | desktop, often | medium | low | S | **done** 1c6cc65 (+ddb6830, cad6398) |
| 85 | Outline follow-ups: count ink in HLD boxes, buttons enabled when any page has content | NotebookLM outline misses handwriting; buttons look broken on an empty page | NotebookLM users | low-medium | low | S | **done** 4c49ed7 |
| 86 | Number flow steps on connectors (#68) | Request-flow order is typed into every arrow label by hand | HLD users, interviews | medium-high | low (labels only) | S-M | **done** a5d7d3a (+strict numbers f200d5a) |
| 87 | My templates: save the selection as a template, insert it from the chooser (#72/#53) | Own skeletons must be copied from old diagrams | interview prep, weekly | high | low-medium (local storage size) | M | **done** f051e99 (+3678d69) |
| 88 | Page overview: thumbnails of every page, jump, move a page earlier/later (#67 without names) | Many pages are just "2 / 5"; pages cannot be reordered | multi-page users, often | medium-high | medium (page undo history) | M | **done** 150e418 (+3678d69) |
| 89 | Open a diagram from the command palette by name | Switching diagrams always goes through the Library | desktop, daily | medium-high | low | S-M | **done** 51b7225 (+3678d69) |
| 90 | Tablet selection panel: Change shape, Select similar, Copy/Paste style | These are desktop right-click only | tablet, often | medium | low (buttons only, no new gestures) | S-M | **done** 7dccb30 (+f200d5a) (instead of long-press #70) |
| 91 | Text alignment (left / centre / right) for text labels; new labels typed inside a shape are centred | Multi-line labels in boxes look ragged | everyone, every multi-line label | medium-high | medium (new saved field `align`) | M | **done** 520ee23 (+f200d5a, 637fb63) |
| 92 | Hover outline in Desktop Select (#66) | — | | | | | already built (ac80e0d "hover outline"); stale item |
| 93 | Elbow bend clamps instead of snapping back (#69) | bend pushed through the end box resets | LLD, rare | low | medium | S | idea |
| 94 | Page names (needs a page-level saved field) | pages have no titles | sometimes | medium | medium (document keys) | M | idea (overview first) |
| 95 | Curved connectors (#77) | nicer arrows | sometimes | low-medium | medium-high (routing, hit test, export) | M-L | idea |
| 96 | Library multi-select (#74) | bulk move/delete | rare | low-medium | medium (pending delete) | M | idea |
| 97 | Move folders into folders (#81) | restructure | rare | low | medium (Drive) | M | idea |
| 98 | Shape search inside More shapes (#45) | many shapes | rare (12 shapes) | low | low | S | idea |
| 99 | Connector label drag along the path | label covers a box | sometimes | low-medium | medium (format) | M | idea |
| 100 | Mermaid / text-to-diagram import (#76) | text-first users | rare | medium | medium | L | idea |
| 101 | Frames / sections (#75) | large boards | sometimes | medium | high | L | idea |
| 102 | Alt+Arrow selects the connected neighbour | keyboard-only walking | rare | low | low | S | idea |
| 103 | Paste a list of lines as stacked boxes | quick component list | sometimes | medium | low-medium | M | idea |
| 104 | Library content search (#73) | find by label | sometimes | medium | high (loads every file) | L | idea |
| 105 | Tablet long-press menu (#70) | | | | high (touch timing) | | skipped again: #90 gives the same commands without touching gestures |
| 106 | Scribble-to-erase (#17/#48/#78) | | | | high (writing path) | | skipped again |
| 107 | Undo toast naming the action (#42/#79) | | | | high | | skipped again |
| 108 | Eyedropper (#16/#71) | | | | | | skipped again: copy/paste style covers it |

### Acceptance criteria (picked items)
82. **Laser back to the previous tool**: the user is on Rectangle (or any tool), presses X, points, presses X / Esc / picks Laser again → the Rectangle tool is active again (Pen only if Pen was active). While the laser is on, the dock's More button (desktop and tablet) shows an active state and its tooltip says "Laser pointer on (X)".
83. **Connector label size**: with a labelled connector selected, Ctrl+Shift+. / , (and the panel's text size buttons) make its label one step larger/smaller; the label stays centred on the path, gap and hit area follow; saved as `labelFontSize` (omitted at the default), exported to SVG/PNG/PDF, restored after reload; one undo step. Old files unchanged.
84. **Compact Change shape**: right-clicking a box shows one "Change shape" row holding small labelled chips (Rectangle / Diamond / Ellipse, or the HLD shapes) instead of one row per shape; the menu no longer scrolls on a 1024x700 screen; a click on a chip changes the shape as before.
85. **Outline**: handwriting inside HLD boxes is listed as "(handwriting)" for that box; the outline buttons are enabled whenever any page has items.
86. **Step numbers**: with connectors (or boxes and connectors) selected, right-click → "Number steps" (also in the command palette and the tablet panel) labels the selected connectors 1, 2, 3 … following the flow (from boxes nothing points into, then onwards; ties top-to-bottom, left-to-right); an existing label keeps its text after the number ("2. publishes"), old numbers are replaced; "Clear step numbers" removes them. One undo step each; toast "Numbered 5 steps".
87. **My templates**: with items selected, "Save selection as template…" (right-click menu, command palette, and the template chooser) asks for a name and stores the items on this device; the template chooser shows a "My templates" section where the user inserts one (exactly like built-in templates: centred, selected, one undo step) or deletes one (confirm). A toast confirms saving; too-large selections are refused with a clear message. Device-only (local storage), documented in the tooltip.
88. **Page overview**: a "Pages" button in the page controls (and More menu / palette "Page overview") opens a grid of page thumbnails with numbers; clicking one goes to that page; each tile has "Move earlier / Move later" buttons; Esc or a click outside closes. Moving a page keeps its items and its undo history; one-page diagrams show one tile. Works with mouse and touch.
89. **Open from the palette**: in Desktop mode the command palette lists "Open: <title>" for the other diagrams (most recently edited first, folder name as hint); Enter opens it (the current one is saved first, like the Library does).
90. **Tablet panel commands**: on the tablet, the selection panel shows the Change shape choices for boxes, a "Select similar" button for a single item, and Copy style / Paste style buttons; same behaviour and undo as on desktop. Pen writing, pinch and pan unchanged.
91. **Text alignment**: a text label (or the label inside a box) has Left / Centre / Right buttons in the panel (desktop and tablet); multi-line text lines are aligned inside the label box; a new label typed inside a shape (double-click / Enter / sticky note / quick create) is centred. Saved as `align` ('center' | 'right', omitted for left); renderer, sketchy, SVG/PNG/PDF export and the editor overlay honour it; old files unchanged (left).

### Round 4 result (2026-11-24)
All 10 picked items built (#82-#91); #92 (hover outline) was already built. Independent Opus review: 13 findings (4 medium, 9 low, none high), 12 fixed in cad6398 / f200d5a / 3678d69, one needed no change (no Enter/quick-create label path exists). Headless walk fixes in 637fb63 (template labels centred; desktop minimised UML button overlapped the taller page strip). Details and checklist: project-context.md, 2026-11-24 round 4 entry.

Follow-ups found this round (ideas for the next round):
- Right-click menu with one HLD box AND connectors selected (Step numbers chips shown) is ~714 px: still scrolls slightly at 1024x700.
- Step-number pattern: a bare 1-2 digit label ("7", "12") counts as a step number; "404" or "200 OK" do not.
- Page overview: Move earlier/later use < > arrows (tooltips say what they do); page names (#94) would make tiles clearer.
- Label size / alignment buttons in the panel have no visible heading (tooltips and aria-labels only), like the existing text size buttons.
- At 1440x900 an open minimap sits partly under the dock's right end (pre-existing, not changed).
- Labels from older templates/diagrams have no `align`: editing them to two lines keeps them left-aligned (use the Centre button).
- Older InkPad builds drop `labelFontSize` and `align` on save (like earlier round fields): keep the tablet PWA updated.
- Palette refreshes the library list on every Ctrl+K (a network list call with Drive).

## Round 5 — 2026-11-25 (branch desktop-20x)

### User journeys walked (friction found, on top of rounds 1-4)
1. Start a new diagram: developers often already have the design as text (a Mermaid flowchart from a README, notes or an AI chat) and must redraw every box and arrow by hand; pasting plain text onto the canvas does nothing.
2. Export and share: the outline (round 3) is prose; a README, GitHub issue or NotebookLM note wants the diagram as Mermaid text that renders again elsewhere.
3. Tablet writing: undo/redo means moving the pen to the top bar every time; GoodNotes, Notability and Procreate users expect a two-finger tap to undo and a three-finger tap to redo.
4. Rearrange and tidy: making five service boxes the same size means resizing each by eye; drawing a VPC / region / "Payments domain" boundary means drawing a dashed rectangle, sending it back and adding a label in four steps; moving a whole subsystem means shift-clicking every box and arrow.
5. Connector labels sit at the middle of the path and cover a box or another label on short or crossing connectors; there is no way to slide them along.
6. Library: tidying up after an interview season means moving or deleting diagrams one at a time.
7. Paper cuts from round 4: the palette re-lists the library on every Ctrl+K (a network call with Drive); the right-click menu with step-number chips still scrolls at 1024x700; at 1440x900 an open minimap sits partly under the dock; text size / alignment panel buttons have no heading.

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 109 | Import Mermaid flowchart (dialog: More menu, palette, template chooser; Ctrl+V of Mermaid text on desktop) (was #100) | Design already exists as text; redrawn by hand | developers, often | high | low (creates ordinary items via the paste path) | M | **done** 820c994 (+dad0af2) |
| 110 | Paste plain text as a text label (desktop, internal clipboard empty) | Pasting text onto the canvas does nothing | desktop, often | medium | low-medium (paste path) | S | **done** 820c994 (+dad0af2) |
| 111 | Copy as Mermaid (Export panel, palette) | Diagram can't be pasted into README/issues/NotebookLM as renderable text | developers, weekly | medium-high | low (pure module) | S-M | **done** 93ce880 (+dad0af2) |
| 112 | Two-finger tap undo, three-finger tap redo (tablet, setting) | Undo needs a trip to the top bar | tablet, constantly | high | medium (touch navigator; pinch/pan must not change) | M | **done** b221d0a (+dad0af2) |
| 113 | Make same size (width / height / both) | Equal boxes by eye | everyone, often | medium | low | S | **done** e8cfd3f |
| 114 | Add boundary around the selection (dashed labelled container sent behind) | VPC/region/domain boundary takes four steps | HLD users, most diagrams | medium-high | low (ordinary rectangle + label) | S | **done** e8cfd3f (+b834e23 boundary interior click-through) |
| 115 | Select connected (box + its connectors and neighbours; whole subsystem) | Moving a subsystem means shift-clicking everything | growing diagrams, often | medium | low | S | **done** e8cfd3f |
| 116 | Drag a connector label along its path (saved `labelPosition`) (was #99) | Label covers a box or another label | HLD users, often | medium-high | medium (new saved field, select pointer path) | M | **done** 0cdf917 (+dad0af2) |
| 117 | Library multi-select: bulk Move and Delete (with Undo) (was #74/#96) | Organising many diagrams one at a time | everyone, occasionally | medium | medium (pending delete queue) | M | **done** 0e1058b |
| 118 | Round 4 paper cuts: palette library cache, menu height, minimap vs dock, panel headings | small friction | | low-medium | low | S | **done** a253bbd, e9f1f54, 629e1fa, 0bcc4d2 (+b828266 panel squash) |
| 119 | Page names (#94) | pages have no titles | sometimes | medium | medium (page-level saved key, documentFormat drops page keys today) | M | idea |
| 120 | Last-used style for new shapes (Excalidraw) | restyling every new box | desktop | medium | medium (tablet pen colours interplay) | M | idea |
| 121 | Snap to grid toggle | neat alignment | desktop | low-medium | medium (all drag/resize paths); smart guides exist | M | idea |
| 122 | Move folders into folders (#97) | restructure | rare | low | medium (Drive) | M | idea |
| 123 | Curved connectors (#95) | nicer arrows | sometimes | low-medium | medium-high | M-L | idea |
| 124 | Frames / sections (#101) | large boards | sometimes | medium | high | L | idea (boundary #114 covers the drawing part) |
| 125 | Alt+Arrow selects the connected neighbour (#102) | keyboard walking | rare | low | low | S | idea |
| 126 | Elbow bend clamp (#93) | | rare | low | medium | S | idea |
| 127 | Shape search in More shapes (#98) | | rare | low | low | S | idea |
| 128 | Library content search (#104) | find by label | sometimes | medium | high (loads every file) | L | idea |
| 129 | Images on the canvas (paste a screenshot) | reference screenshots | sometimes | medium | high (new item kind, storage size, Drive) | L | idea |
| 130 | Zoom presets menu on the % readout | | rare | low | low | S | idea (Shift+1/2, Ctrl+0 exist) |
| 131 | Export PNG scale (#80) | | rare | low | low | S | idea |
| 132 | Scribble-to-erase (#17/#48/#78/#106) | | | | high (writing path) | | skipped again |
| 133 | Undo toast naming the action (#42/#79/#107) | | | | high | | skipped again |
| 134 | Tablet long-press menu (#70/#105) | | | | high | | skipped again (tablet panel has the commands) |

### Acceptance criteria (picked items)
109. **Mermaid import**: "Insert from Mermaid…" (More menu both modes, command palette, template chooser) opens a dialog with a text area (and a Paste button); the user pastes `flowchart LR` / `graph TD` text and presses Insert; the nodes become boxes (`A[Text]` rectangle, `A(Text)`/`A([Text])` rounded→rectangle, `A((Text))` ellipse, `A{Text}` diamond, `A[(Text)]` Database HLD shape, `A[[Text]]` Service) with centred labels, edges `-->`, `---`, `-.->`, `==>` become attached connectors (arrow / plain / dashed), `-->|label|` and `-- label -->` become connector labels; laid out left-to-right or top-to-bottom as the header says; placed in the middle of the view, selected, one undo step, view fits it. Unknown lines are ignored and the dialog says how many; text with no edges or nodes shows an error and inserts nothing. On desktop, Ctrl+V of text that starts with `graph`/`flowchart` (internal clipboard empty) does the same.
110. **Text paste**: on desktop with the internal clipboard empty, Ctrl+V of plain text (not Mermaid) creates a text label at the pointer (or view centre) with that text (first 2000 characters), selected; one undo step. Internal clipboard paste unchanged.
111. **Copy as Mermaid**: Export panel "Copy as Mermaid" and the palette copy the current page as `flowchart LR` text: one node per box (label text, shape bracket by kind: diamond `{}`, ellipse `(())`, database `[()]`, others `[]`), one edge per connector between two boxes (label as `|text|`, dashed `-.->`, no arrow `---`); a toast confirms with the count; free text and ink are skipped (toast says so). Re-importing it with #109 gives the same boxes and links.
112. **Tap undo/redo**: on the tablet, a quick two-finger tap (both fingers down and up within ~300 ms, hardly moved, no zoom applied) undoes one step and a three-finger tap redoes; a small toast says "Undo" / "Redo". A setting in the menu ("Two-finger tap to undo", on by default, remembered) turns it off. Pinch zoom, three-finger pan, pen writing and palm rejection behave exactly as before; nothing fires while the pen is down or near.
113. **Same size**: with 2+ boxes selected, right-click → "Same size" chips (Width / Height / Both), the panel's arrange section and the palette make every selected box take the size of the largest selected box (Both = width and height), keeping each box's centre; connectors follow, labels inside follow; one undo step; locked items untouched.
114. **Boundary**: with items selected, right-click → "Add boundary", the panel and the palette add a dashed, unfilled rounded rectangle around them with padding, sent behind everything, and a label "Boundary" at its top-left that opens for typing on desktop; one undo step. It is an ordinary rectangle and text label (no new kind).
115. **Select connected**: right-click a box → "Select connected" (and the palette) selects the box, every connector touching it and the boxes at their other ends; pressing it again (or Shift variant "Select all linked") grows to everything reachable. No undo entry.
116. **Label along the path**: with the Select tool, dragging a connector label slides it along the connector (stays on the path, 5%-95%), it stays there when the boxes move; one undo step; Esc cancels. Saved as `labelPosition` (0.05..0.95, omitted at 0.5); renderer, sketchy, SVG/PNG/PDF export follow. Old files unchanged.
117. **Library multi-select**: the Library has a "Select" button; in select mode each card shows a checkbox, a bar shows "3 selected · Move… · Delete · Cancel"; Move moves all to one folder (one toast); Delete hides them at once with one "Deleted 3 diagrams · Undo" toast (same deferred delete as round 3). Works with touch and mouse. Esc leaves select mode.
118. **Paper cuts**: Ctrl+K reuses the library list fetched in the last 30 s; the right-click menu fits at 1024x700 with step chips; the open minimap does not sit under the dock at 1440x900; the panel shows small headings "Text size" and "Align" above those buttons.

### Round 5 result (2026-11-25)
All 10 picked items built (#109-#118). Independent Opus review: 4 medium + 10 low findings, 12 fixed in dad0af2 (paste guards, Mermaid cut at 2000 chars, `A-- text -->B` forms, tap undo under an open editor, `End` keyword, NBSP, entity round trip, paste error text, front matter / case-sensitive header, dialog insert failure, `<-->`/`x--x`, label drag per-move routing); 2 were notes (boundary exported as a node; tap/drag behaviour changes to confirm on device). Headless walk fixes: a boundary's interior grabbed the boundary on click/drag (b834e23: unfilled plain rectangles that hold other items are picked by their edge band or label only); long desktop panels squashed their buttons (b828266). Details and checklist: project-context.md, 2026-11-25 entry.

Follow-ups found this round (ideas for the next round):
- Right-click menu with Ungroup + Connected + Step numbers + Size chips is ~709 px: still scrolls slightly at 700 px.
- Mermaid import: subgraphs are skipped (could become boundaries via #114), long labels are not wrapped, `classDef`/`style` ignored; no two-headed connector type (`<-->` imports as a plain line).
- Copy as Mermaid exports a boundary rectangle as a node; could emit it as a `subgraph`.
- Label drag only starts on an already-selected connector (first press selects).
- Tap-undo thresholds (300 ms, 12 px, 150 ms stagger) are untuned guesses: tune on the Galaxy Tab.
- At 1440x900 the zoom control's + button sits under the dock's left end (pre-existing).
- Connector label size buttons in the panel have no "Text size" heading (text labels do).
- Older InkPad builds drop `labelPosition` on save (like earlier round fields): keep the tablet PWA updated.

## Round 6 — 2026-11-26 (branch desktop-20x)

### User journeys walked (friction found, on top of rounds 1-5)
1. LLD study: an AI chat or a README gives a Mermaid `classDiagram` (classes, fields, methods, inheritance/composition); InkPad's Mermaid import (round 5) reads only flowcharts, so every class box is typed by hand. Sequence diagrams (`sequenceDiagram`, the other interview staple) are drawn line by line.
2. HLD from text: flowchart `subgraph` blocks (VPC, region, "Payments") are skipped on import; Copy as Mermaid writes a boundary as a box and class boxes as plain boxes, so the text does not round-trip.
3. Drawing HLD: bidirectional links (WebSocket, replication, sync calls) need two arrows or a plain line; common parts (API gateway, server/VM, object storage, event stream, worker) are still drawn as plain boxes with a typed name.
4. Multi-page diagrams (HLD / LLD / API on separate pages) show only "2 / 5"; the page overview (round 4) has thumbnails but no names.
5. Growing a diagram: renaming a component ("OrderSvc" → "Order service") everywhere means finding and editing each label (Find, round 2, only finds).
6. Writing requirements (functional / non-functional lists on a sticky note): every bullet "- " or "1." is typed by hand on each line.
7. Round 5 paper cuts: label drag only on an already-selected connector; right-click menu with all chips ~709 px at 700 px; connector label sizes have no "Text size" heading; zoom + under the dock's left end at 1440x900.

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 135 | Mermaid `classDiagram` import → typed class boxes + UML relationship connectors | LLD class diagrams from text typed by hand | LLD users, weekly | high | low (ordinary items, insert path) | M | **done** e0f1f45 (+e0af513) |
| 136 | Mermaid flowchart `subgraph` → boundary on import | Grouping lost on import | HLD users from text | medium | low | S | **done** e0f1f45 (+e0af513 membership by mention, 6c923c8 non-members kept out) |
| 137 | Copy as Mermaid: boundary → `subgraph`, class boxes → `classDiagram` | Text export doesn't round-trip groups/classes | developers, weekly | medium | low (pure module) | S-M | **done** 2c0df29 (+e0af513 annotations, names, two-way, dashed) |
| 138 | Mermaid `sequenceDiagram` import → participants, lifelines, message arrows | Sequence diagrams drawn line by line | LLD/interviews, often | medium-high | low (ordinary items) | M | **done** 71195e5 (+e0af513 self-message room) |
| 139 | Two-way arrow connectors (head at both ends; `<-->` import/export) | Bidirectional links need two arrows | HLD users, most diagrams | medium-high | medium (new saved field) | M | **done** 3b82769 |
| 140 | More HLD shapes: API gateway, Server, Object storage, Stream, Worker | Common parts drawn as plain boxes | HLD users, every diagram | high | low-medium (new hldShape values) | M | **done** 16aea15 (+e0af513 symmetric insets) |
| 141 | Page names (rename in page overview, shown in strip/overview/palette) (#119) | Pages are just "2 / 5" | multi-page users, often | medium-high | medium (top-level saved key) | M | **done** 2fe754e |
| 142 | Find & replace (Replace field in the Find bar, Ctrl+H) | Renaming a component everywhere | growing diagrams, often | medium-high | low-medium (text re-fit, per-page undo) | M | **done** eb083b1 (+e0af513 HLD label refit) |
| 143 | List continuation in labels (Enter after "- ", "• ", "1." continues; Enter on an empty bullet ends the list) | Bullets typed on every line | requirements notes, every interview | medium | low (editor only) | S | **done** 7fb9f42 (+e0af513 double-apply guard) |
| 144 | Round 5 paper cuts: label drag on an unselected connector, menu ≤ 700 px, connector "Text size" heading, zoom + vs dock at 1440 | small friction | | low-medium | low | S | **done** 5073cf2, 3093bae (+e0af513 groups, 649dbc6 menu clamp after layout) |
| 145 | Last-used fill / dash for new shapes (Excalidraw) (#120) | restyling every new box | desktop | medium | medium (pen colour interplay, surprise) | M | idea |
| 146 | Snap to grid (#121) | | desktop | low-medium | medium | M | idea |
| 147 | Move folders into folders (#122) | | rare | low | medium (Drive) | M | idea |
| 148 | Curved connectors (#123) | | sometimes | low-medium | medium-high | M-L | idea |
| 149 | Focus mode: fade everything not connected to the selection while presenting | Explaining one flow in an interview | interviews | medium | medium (renderer) | M | idea |
| 150 | Mermaid `classDef`/`style` fill colours on import | colours lost | rare | low | low | S | idea |
| 151 | Alt+Arrow selects the connected neighbour (#125) | | rare | low | low | S | idea |
| 152 | Shape search in More shapes (#127) | | rare | low | low | S | idea |
| 153 | Elbow bend clamp (#126) | | rare | low | medium | S | idea |
| 154 | Library content search (#128) | | sometimes | medium | high | L | idea |
| 155 | Images on the canvas (#129) | | sometimes | medium | high | L | idea |
| 156 | Export PNG scale | | | | | | skipped: 1x / 2x PNG already exist |
| 157 | Zoom presets menu (#130) | | rare | low | low | S | idea |
| 158 | Insert table (rows/cols) for API/DB schema notes | schemas typed as text | LLD sometimes | medium | medium (new kind or many items) | L | idea |
| 159 | ER diagram import (`erDiagram`) | DB schema from text | sometimes | medium | low | M | idea (after 135/138) |
| 160 | Scribble-to-erase / undo toast naming the action / tablet long-press menu (#132-#134) | | | | high | | skipped again (writing path / every history site / touch timing) |

### Acceptance criteria (picked items)
135. **classDiagram import**: pasting `classDiagram` text into "Insert from Mermaid…" (or desktop Ctrl+V) creates one typed class box per class (name; attributes and methods from `class A { ... }` bodies and `A : +field` lines; `<<interface>>` shown in the name line as «interface»), and connectors for `<|--` (inheritance), `<|..` (realization), `*--` (composition), `o--` (aggregation), `-->` (directed association), `..>` (dependency), `--` / `..` (association), with labels after `:`; laid out with the tidy layout; one undo step; toast "Inserted N classes and M links". Unknown lines counted.
136. **Subgraphs**: `subgraph id [Title]` … `end` around flowchart nodes becomes a boundary (dashed rectangle, sent behind, labelled with the title) around those nodes after layout; nested subgraphs become nested boundaries; empty subgraphs are skipped.
137. **Copy as Mermaid**: a boundary rectangle (container per round 5) is written as `subgraph` around the boxes inside it (titled by its label); a page whose boxes are all class boxes is copied as `classDiagram` (members and relationship arrows); re-import gives the same boxes, links and groups.
138. **sequenceDiagram import**: `participant`/`actor` (with `as` aliases) and participants first named in messages become boxes in a row with dashed vertical lifelines; `->>`, `->`, `-->>`, `-->`, `-x`, `--x` messages become horizontal arrows (dashed for `--`) top to bottom with the message text above; `Note over/left of/right of` becomes a sticky-style label; `loop`/`alt`/`opt`/`end`/`activate` lines are counted as ignored; one undo step; toast with counts.
139. **Two-way arrow**: an arrow connector (directed association) can have a head at both ends: the panel's connector section (both modes) and the right-click menu offer "Both ends", saved as `twoWay: true` only on directed associations; renderer, sketchy, SVG/PNG/PDF export draw both heads; Mermaid `<-->` imports as two-way and Copy as Mermaid writes `<-->`. One undo step. Old files unchanged.
140. **More HLD shapes**: API gateway, Server, Object storage, Stream and Worker appear next to the existing HLD shapes (insert tray / HLD tools, both modes) with tooltips; each draws its own outline (canvas, sketchy, SVG), keeps the ink/label area clear of the icon, works with connectors, change shape, templates and export; saved as new `hldShape` values.
141. **Page names**: in the page overview each thumbnail has a name field (placeholder "Page 3"); the page strip shows "2 / 5 · API" and its tooltip; the palette lists "Go to page: API"; names move with Move earlier/later, Duplicate page ("API copy") and delete; saved as top-level `pageNames` only when a page is named; old files unchanged; renaming saves the diagram.
142. **Find & replace**: the Find bar has a "Replace" toggle (desktop Ctrl+H opens it) with a replacement field, "Replace" (current match) and "Replace all" (all pages); text labels, connector labels and class box text are changed case-insensitively; labels re-fit; each changed page gets one undo step; a toast says "Replaced 6 in 4 items"; locked items untouched; code blocks skipped.
143. **Lists**: in a text label or sticky note editor, Enter on a line starting with "- ", "* ", "• " or "1. " / "1) " starts the next line with the same bullet (numbers count up); Enter on a line that is only the bullet removes it and ends the list; Shift+Enter unaffected where it already means something; works with the tablet on-screen keyboard.
144. **Paper cuts**: pressing on the label of an unselected connector with the Select tool and dragging slides the label (one undo step; a plain click still just selects); the right-click menu with all chip rows fits a 1024x700 window without scrolling; connector label sizes have a "Text size" heading; at 1440x900 the zoom + button is not covered by the dock.

### Round 6 result (2026-11-26)
All 10 picked items built (#135-#144). Two agents first built on a stale base (old `main`) and were redone on the round head (only the redo was merged). Independent Opus review: 0 high, 2 medium (Replace did not re-fit labels in HLD shapes; class export lost «annotations» and display names), 8 low; all 10 fixed in e0af513. Headless walk fixes: right-click menu ran 30 px past the bottom at 1024x700 (649dbc6, clamp after layout); subgraph boundaries overlapped non-member boxes (6c923c8). Details and checklist: project-context.md, 2026-11-26 entry.

Follow-ups found this round (ideas for the next round):
- Page names show as "API de…" in the narrow page strip (tooltip has the full name); a wider strip label or a hover card could help.
- Sequence import: participants and lifelines are separate items (moving a participant leaves its lifeline); `loop`/`alt` frames are skipped (could become boundaries); `-x` / `-)` heads drawn as normal arrows.
- classDiagram: `namespace` blocks could become boundaries; notes skipped; cardinalities dropped.
- Change-shape chip row has 14 HLD chips (5 lines in the right-click menu).
- Two-way arrows: no hit-test on the second head (selection uses the line).
- Tablet Insert tray now scrolls at 800 px tall with 14 HLD shapes.
- Find & replace skips a page waiting in the "Page deleted" undo bar.

## Round 7 — 2026-11-26 (branch desktop-20x)

### User journeys walked (friction found, on top of rounds 1-6)
1. LLD class diagrams: multiplicities ("1", "*", "0..1") at each end of an association can only be faked with free text labels that do not follow the boxes; Mermaid `A "1" --> "*" B` drops them; `namespace` blocks and `note for` lines are skipped.
2. DB schema / LLD: `erDiagram` (entities, attributes with PK/FK, crow's-foot relationships) — the other text format AI chats and READMEs produce — is not read at all; state machines (`stateDiagram-v2`, order or payment lifecycles, a common LLD interview question) neither.
3. Sequence diagrams from text: moving a participant leaves its lifeline behind; `loop` / `alt` / `opt` frames (retry, success/failure) are dropped, though they carry the meaning of the flow.
4. Switching tools: diagrams already drawn in Excalidraw (the most common whiteboard in interviews) cannot be brought in; copying shapes from excalidraw.com and pasting does nothing.
5. Drawing HLD: services are usually drawn as rounded boxes; InkPad has only sharp rectangles. Finding "Redis" or "Kafka" among 14 HLD shapes means knowing InkPad's generic names (Cache, Stream); the tablet Insert tray scrolls.
6. Explaining a design in an interview: there is no way to make one component and its links stand out while talking about it (everything else stays at full strength).
7. Round 6 paper cuts: the right-click Change shape row has 14 HLD chips (five lines); page names truncate to "API de…" in the page strip; the second arrowhead of a two-way arrow is not clickable.

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 161 | Connector end labels (multiplicity / cardinality at each end, `startLabel` / `endLabel`) | Multiplicities faked with loose text that does not follow boxes | LLD users, every class/ER diagram | high | medium (new saved fields, renderer) | M | **done** f8975da (+df7b283, c82b651, d4457dc) |
| 162 | Rounded corners for rectangles (`rounded: true`, Sharp / Round) | Service boxes cannot be drawn rounded | HLD users, most diagrams | medium | medium (new saved field, renderer) | S-M | **done** 77b4c44 (+df7b283) |
| 163 | Mermaid `erDiagram` import (entities, attributes, crow's-foot cardinalities as end labels) | DB schema from text typed by hand | LLD users, often | high | low (ordinary items) | M | **done** 294ccb1 (+fc548dd, d1b885c) |
| 164 | Mermaid `stateDiagram` import (states, start/end, transitions with events, composite states as boundaries, choice) | State machines drawn by hand | LLD interviews, sometimes | medium-high | low | M | **done** a4ba5f5 (+fc548dd, d1b885c) |
| 165 | Sequence import: lifeline moves with its participant (grouped); `loop`/`alt`/`opt`/`par`/`critical`/`break` frames as labelled boundaries with `else` dividers | Moving a participant breaks the diagram; frames lost | sequence users, every import | medium-high | low | S-M | **done** 6225ea5 |
| 166 | classDiagram import: cardinalities, `namespace` → boundary, `note for` → sticky; Copy as Mermaid writes cardinalities; Mermaid `(x)` ↔ rounded rectangle | Class text loses parts on import/export | LLD users | medium | low | S-M | **done** 461a2ac (+d1b885c) |
| 167 | Excalidraw import: paste from excalidraw.com (desktop Ctrl+V) and open a `.excalidraw` file (both modes) | Existing Excalidraw diagrams cannot be brought in | people switching tools, interviews | high | low-medium (ordinary items, paste path) | M | **done** 9104635 (+fc548dd) |
| 168 | Shape search with tech names (Redis → Cache, Kafka → Stream, S3 → Object storage…) in More shapes, Insert tray and palette | Finding the right HLD shape among 14 | everyone, every diagram | medium | low | S | **done** 752d5cf (+e478a04) |
| 169 | Focus mode: fade everything not linked to the selection (view only, Esc exits) (#149) | Making one component stand out while explaining | interviews, presenting | medium | medium (renderer cache) | M | **done** 8ba874c (+e478a04) |
| 170 | Round 6 paper cuts: compact HLD change-shape row, page strip names, second arrowhead hit-test | small friction | | low-medium | low | S | **done** e304787 (+598ac28) |
| 171 | Last-used fill / corners for new shapes (#145) | restyling every new box | desktop | medium | medium (tablet colour interplay) | M | idea ("Line style for new shapes" exists; extend later) |
| 172 | Copy as Mermaid for sequence pages | sequence round-trip | sometimes | medium | medium (detect lifelines) | M | idea (needs 165 groups first) |
| 173 | Move selection to another page | splitting a growing diagram | sometimes | medium | medium (per-page undo) | M | idea (cut / paste works) |
| 174 | Snap to grid (#146) | | desktop | low-medium | medium | M | idea |
| 175 | Move folders into folders (#147) | | rare | low | medium (Drive) | M | idea |
| 176 | Curved connectors (#148) | | sometimes | low-medium | medium-high | M-L | idea |
| 177 | Mermaid `classDef` / `style` fills (#150) | colours lost | rare | low | low | S | idea |
| 178 | Alt+Arrow selects the connected neighbour (#151) | | rare | low | low | S | idea |
| 179 | Library content search (#154) | find "the one with Kafka" | sometimes | medium | high (loads every file) | L | idea |
| 180 | Images on the canvas (#155) | screenshots | sometimes | medium | high (new kind, storage, Drive) | L | idea |
| 181 | Insert table for API / DB schema (#158) | | sometimes | medium | medium | L | idea (163 covers schemas) |
| 182 | Excalidraw export (.excalidraw) | share with Excalidraw users | sometimes | medium | low-medium | M | idea (after 167) |
| 183 | Dark UI theme | night study | sometimes | low-medium | medium (all CSS) | L | idea |
| 184 | Sequence `-x` / `-)` arrow heads | | rare | low | low | S | idea |
| 185 | Tidy layout | | | | | | skipped: already built (Tidy selected / Tidy all) |
| 186 | Scribble-to-erase / tablet long-press menu / undo toast naming the action (#160) | | | | high | | skipped again (writing path / touch timing / every history site) |

### Acceptance criteria (picked items)
161. **End labels**: with an attached connector selected, the panel (both modes) has "End labels" with two short fields (start, end; placeholder "1", "*"); typing "1" and "0..*" shows them next to each end, just outside the box and beside the line, in the connector's colour; they follow when boxes move or the connector reroutes (straight and elbow); visible in sketchy mode and SVG/PNG/PDF export; one undo step per committed edit; clearing a field removes it. Saved as `startLabel` / `endLabel` (trimmed, ≤ 24 chars, omitted when empty). Old files unchanged.
162. **Rounded corners**: a plain rectangle (not class, ink or HLD boxes) can be switched Sharp / Round in the panel (both modes), the right-click Style row and the palette; the corners are round on canvas, in sketchy style and in exports; hit-testing unchanged; one undo step; saved as `rounded: true`.
163. **erDiagram**: pasting `erDiagram` text into "Insert from Mermaid…" (or desktop Ctrl+V) creates one class-style box per entity (name; attribute lines like "PK id: int"), relationship connectors labelled with the verb, cardinality end labels from the crow's-foot ends (`||` 1, `|o`/`o|` 0..1, `}|`/`|{` 1..*, `}o`/`o{` 0..*), dashed for `..`; tidy layout; one undo step; toast "Inserted 3 entities and 2 relationships".
164. **stateDiagram**: `stateDiagram` / `stateDiagram-v2` text creates rounded state boxes, a small filled start circle for `[*] -->`, an end circle for `--> [*]`, arrows with the event label, `state "Long" as A`, `state X { … }` as a boundary around its states, `<<choice>>` as a small diamond, notes as sticky notes; tidy layout; one undo step; toast with counts.
165. **Sequence**: after importing, dragging a participant moves its lifeline with it (they are one group); `loop`, `alt`, `opt`, `par`, `critical`, `break` blocks become dashed labelled boundaries ("loop: every 5 s") around their messages, `else` / `and` become a dashed divider with its text; nesting works; toast counts frames.
166. **classDiagram**: `A "1" --> "*" B` imports with end labels; `namespace Billing { class Invoice }` becomes a boundary titled Billing; `note for A "text"` becomes a sticky note near A; Copy as Mermaid writes end labels back as `"1"` / `"*"`; flowchart `A(Text)` imports as a rounded rectangle and a rounded rectangle exports as `(Text)`.
167. **Excalidraw**: copying shapes on excalidraw.com and pressing Ctrl+V in Desktop mode inserts them (rectangles, diamonds, ellipses with fill and dashed/dotted style, round corners, text, text inside containers as centred labels, arrows bound to shapes as attached connectors with their labels, other arrows/lines/freedraw as strokes, frames as boundaries); "Import Excalidraw file…" (More menu both modes, palette) opens a `.excalidraw` file the same way; inserted like a template (centred, selected, one undo step); toast "Imported 12 shapes from Excalidraw (2 skipped)". Images and embeds are skipped and counted.
168. **Shape search**: More shapes (desktop) and the tablet Insert tray have a search field; typing "redis", "kafka", "s3", "nginx", "postgres", "lambda" filters to the matching shape(s) and shows the matched word; Enter inserts the first; the palette lists "Insert shape: Cache" findable by the same words.
169. **Focus**: with items selected, "Focus" (right-click, panel both modes, palette, desktop key) fades every item that is not selected, a connector of a selected box, or the box at its other end, to about 20 %; a "Focused · Exit" chip shows at the top; Esc, the chip, deleting the focused items or a page/diagram switch exits (decision during review: clearing the selection does NOT exit, because drawing on the tablet clears the selection); nothing is saved or added to undo; drawing still works; exports are unaffected.
170. **Paper cuts**: the right-click Change shape row shows the basic shapes plus at most one line of HLD chips with "More…" opening the rest; the page strip shows up to ~12 characters of the page name and the full name on hover/tooltip; clicking the start arrowhead of a two-way arrow selects the connector.

### Round 7 result (2026-11-26)
All 10 picked items built (#161-#170) by seven Sonnet agents in parallel worktrees (all started from 7a0144d; cherry-picked, three small merge conflicts resolved by hand). Independent Opus review: 0 high, 3 medium (end-label input could commit to the wrong connector after a selection change; desktop shape search missed the dock shapes Database/Queue/Service; Excalidraw parser could throw on a >100k-point freedraw and had no size limits), 11 low (focus redraws after eraser runs, rounded class box outline, Excalidraw outline snap / rotation / text cap / Ctrl+V after an in-app copy, wide end labels over the box, selection bounds without end labels, tray Esc reaching App, small input font on iPad, leftover casts); all fixed in df7b283, fc548dd, e478a04 except item 4 (focus exit on empty selection) which was turned into a documented decision. Walk fixes: end labels hidden under composition diamonds / arrowheads (c82b651), importers piling several connectors on one side midpoint (d1b885c), end labels of diagonal lines inside the box (d4457dc), desktop panel running under the zoom control (598ac28, pre-existing). Details and checklist: project-context.md, 2026-11-26 round 7 entry.

Follow-ups found this round (ideas for the next round):
- State diagram layout: transitions to the shared end circle can cross composite states; large state machines fit at 60 % and still run past the screen edge (fit has a lower zoom clamp).
- ER/class end labels on lines leaving a box's right side downwards sit only ~2 units outside the border.
- Sequence import: Copy as Mermaid for sequence pages (#172) is now possible because participants and lifelines are grouped.
- Excalidraw: bent (3+ point) arrows lose their head (InkPad arrow strokes use two points); hachure fills become solid; Excalidraw export (#182).
- Focus mode: the minimap is not faded.
- Change-shape row shows about 3 HLD chips + More… at the menu's width (one line), not 6.

## Round 8 — 2026-11-26 (branch desktop-20x)

### User journeys walked (friction found, on top of rounds 1-7)
1. Tablet, connecting boxes: in Shapes mode a pen-drawn arrow is straightened into a clean arrow, and hold-to-straighten makes clean lines, but both stay loose strokes: moving a box leaves the arrow behind. Only the desktop Arrow tool with a mouse attaches. The tablet user has to switch to the connector toolbox to get arrows that follow.
2. Tablet, flowcharts: a pen-drawn rectangle or circle snaps to a clean shape, a pen-drawn diamond (the decision box of every flowchart) stays ink.
3. Sharing: an interviewer or teammate on excalidraw.com cannot open an InkPad diagram; the round 7 import is one-way. Sequence pages imported from Mermaid cannot be copied back as Mermaid (Copy as Mermaid writes them as a flowchart of boxes).
4. Restyling as the diagram grows: after styling one box (fill, dashed, round corners), every new box must be restyled by hand or with Ctrl+Alt+V.
5. Growing diagrams: moving part of a page to another page (HLD on page 1, the cache detail on page 2) means cut, switch page, paste, and the pasted items land somewhere else.
6. Text-first users: PlantUML (`@startuml`) is the other text format for class and sequence diagrams in books, interview prep sites and AI chats; it is not read.
7. Keyboard users: no way to walk from box to box without the mouse.
8. Round 7 paper cuts: Mermaid `classDef` / `style` / `:::` colours are dropped; bent Excalidraw arrows lose their head; the minimap is not faded in focus mode; two boxes cannot be swapped in place.

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 187 | Pen arrows/lines from box to box become attached connectors (Shapes mode arrow, hold-to-straighten line) | Pen arrows don't follow moved boxes | tablet, every diagram | high | medium (stroke finish path; only recognized shapes change) | M | **done** f5f195b (+16ff70b, 4d64ff3) |
| 188 | Diamond recognition (Shapes mode and hold) | Pen diamonds stay ink | tablet flowcharts, often | medium | low-medium (could steal rectangles; strict test) | S-M | **done** f5f195b |
| 189 | Excalidraw export: `.excalidraw` file + "Copy for Excalidraw" clipboard | Diagrams can't go to Excalidraw users | interviews, sharing, sometimes | medium-high | low (pure module, export only) | M | **done** 99b1d84 (+1be3124) |
| 190 | Copy as Mermaid for sequence pages (#172) | Sequence pages export as a box flowchart | sequence users | medium | medium (lifeline detection) | M | **done** 6a97dbb |
| 191 | "Use as default style for new shapes" (explicit; fill, dash, corners, width) (#171) | Restyling every new box | desktop + tablet, daily | medium-high | medium (all creation paths) | M | **done** f136589 (+16ff70b; quick create keeps cloning its source box, decision) |
| 192 | Move selection to another page (#173) | Splitting a growing diagram | sometimes | medium | medium (per-page undo; toast Undo reverses both) | M | **done** 6f85ec9 (+16ff70b, d974444) |
| 193 | PlantUML import (class + sequence) | Second text format not read | text-first users, sometimes | medium | low (ordinary items, reuse builders) | M | **done** 4c85486 (+1be3124) |
| 194 | Keyboard walk: Tab / Shift+Tab cycle items, Alt+Arrow goes to the linked neighbour (#27, #178) | No keyboard walking | desktop keyboard users | low-medium | low | S | **done** ca9b76b (+1be3124) |
| 195 | Import polish: Mermaid `classDef`/`style`/`:::` fills; Excalidraw bent arrows keep their head | Colours and heads lost on import | importers, sometimes | medium | low | S | **done** bd78821 |
| 196 | Paper cuts: Swap two boxes (connectors follow), focus fades the minimap | small friction | | low-medium | low | S | **done** d94883b |
| 197 | Copy as Mermaid for ER / state pages | round trip of round 7 imports | sometimes | low-medium | medium (detection ambiguity with class pages) | M | idea |
| 198 | Snap to grid (#174) | | desktop | low-medium | medium (all drag paths) | M | idea (smart guides exist) |
| 199 | Curved connectors (#176) | | sometimes | low-medium | medium-high | M-L | idea |
| 200 | Images on the canvas (#180) | screenshots | sometimes | medium | high (new kind, storage, Drive) | L | idea |
| 201 | Dark UI theme (#183) | night study | sometimes | low-medium | medium (all CSS) | L | idea |
| 202 | Move folders into folders (#175) | | rare | low | medium (Drive) | M | idea |
| 203 | Library content search (#179) | | sometimes | medium | high (loads every file) | L | idea |
| 204 | Lines of text to boxes ("Split into boxes") (#103) | quick component lists | sometimes | low-medium | low | M | idea (Mermaid import covers text-first users) |
| 205 | Triangle / star recognition | | rare in diagrams | low | low | S | skipped: not diagram shapes |
| 206 | Handwriting to text (OCR) for pen labels | typed labels on tablet | tablet, often | high | high (no offline recogniser; Web Handwriting API only on ChromeOS) | L | skipped: no reliable browser API |
| 207 | Version history per diagram | undoing yesterday's change | rare | medium | high (storage, Drive) | L | idea |
| 208 | Sequence `-x` / `-)` heads (#184) | | rare | low | low | S | idea |
| 209 | Elbow bend clamp (#153) | | rare | low | medium | S | idea |
| 210 | State layout: transitions to the end circle crossing composites | | sometimes | low | medium (layout) | M | idea |
| 211 | Presentation stepping through pages | | | | | | skipped: present mode (Alt+Z) + Page Up/Down exist |
| 212 | Insert table (#181) | | sometimes | medium | medium | L | idea |
| 213 | Scribble-to-erase (#186) | | | | high (writing path) | | skipped again |

### Acceptance criteria (picked items)
187. **Pen connectors (tablet)**: in Shapes mode, a pen (or finger) arrow that the app already straightens into an arrow, whose tail or tip lies on a plain or HLD box, becomes an attached arrow connector (same as the desktop Arrow tool): moving the box moves the arrow end. A line straightened by hold-to-straighten (any mode) becomes an attached line connector only when BOTH ends lie on two different boxes; otherwise it stays a straight stroke as today. Ordinary writing, Raw mode and unrecognised strokes are unchanged. One undo step. Ink boxes, class boxes and locked items are not attach targets unless the desktop path already accepts them.
188. **Diamond recognition**: a closed pen stroke with four corners near the middles of its bounding box sides becomes a diamond (in Shapes mode, and with hold-to-snap like rectangles); rectangles, circles and ovals are still recognised as before (existing tests unchanged plus new negatives); preview while holding shows the diamond.
189. **Excalidraw export**: Export panel (both modes) and palette have "Download .excalidraw" and (desktop) "Copy for Excalidraw"; the file opens on excalidraw.com with rectangles (rounded), diamonds, ellipses, fills, dash styles, stroke widths, text labels (bound inside their box when centred in it), connectors as arrows bound to their boxes with labels and arrowheads (two-way, elbow), strokes as freedraw, boundaries as rectangles; HLD shapes as labelled rectangles; class boxes as rectangles with their text. Exporting the selection when something is selected, else the page. Importing the result back into InkPad (round 7) gives the same boxes and connectors (round-trip test).
190. **Sequence Copy as Mermaid**: on a page imported from a `sequenceDiagram` (participants grouped with lifelines), Copy as Mermaid writes `sequenceDiagram` with participants (actor for User shapes) in left-to-right order, messages top-to-bottom with `->>` / `-->>` / `->` per style and labels, self messages, notes (`Note over/right of`), and loop/alt/opt/... frames with else; re-importing gives the same diagram (round-trip test). Non-sequence pages export as before.
191. **Default style**: with one shape selected, "Use as default for new shapes" (right-click Style row, panel both modes, palette) stores its fill, line dash, line width and corners (not the outline colour, which keeps following the pen colour); toast "New shapes use this style · Reset". New rectangles/diamonds/ellipses from desktop shape tools, double-click / quick create, More shapes / Insert tray and tablet recognised shapes take it. "Reset default shape style" (palette, the toast, the panel when set) goes back. Saved per device (localStorage), never in the diagram. Existing "Line style for new shapes" keeps working (dash default is shared or the newer one wins consistently).
192. **Move to page**: with items selected, right-click "Move to page…" and the palette ("Move selection to page: 2 — API" / "Move selection to new page") move them to that page at the same coordinates; connectors with both ends in the moved set move with them; connectors left behind that attached to moved boxes keep their current free end point; the app switches to the target page with the moved items selected; toast "Moved 5 items to page 2 · Undo" whose Undo puts everything back on both pages; Ctrl+Z on each page also works (one step per page). Locked items do not move.
193. **PlantUML**: pasting `@startuml … @enduml` text (or without the markers when it starts with class/participant lines) into "Insert from Mermaid…" (renamed or subtitled "Mermaid or PlantUML") or desktop Ctrl+V inserts: class diagrams (class/interface/abstract/enum with `{}` members, relationships `<|--`, `*--`, `o--`, `-->`, `..>`, `..|>`, `--`, labels and `"1" -- "*"` cardinalities) and sequence diagrams (participant/actor/database/queue, `->`, `-->`, `->>`, labels, `activate` ignored, notes, alt/else/loop/opt/group frames). Toast counts; unsupported lines counted. One undo step.
194. **Keyboard walk**: desktop, Select tool, nothing being edited: Tab selects the next item (shapes, text, connectors in reading order: top-to-bottom, left-to-right), Shift+Tab the previous, and the view pans to keep it visible; Alt+Arrow from a selected box selects the box linked to it in that direction (nearest by angle). Listed in ? help and the palette. No undo entry.
195. **Import polish**: Mermaid `classDef name fill:#f9f,stroke:#333,stroke-dasharray`, `class A,B name`, `A:::name` and `style A fill:…` colour the imported boxes (fill, outline, dash); bad values are ignored. Excalidraw arrows with 3+ points keep their arrowhead (on the last segment) and stay one item.
196. **Paper cuts**: with exactly two boxes selected, "Swap positions" (right-click, palette) swaps their centres (sizes kept), their attached connectors and inside labels follow, one undo step; in focus mode the minimap shows faded items like the canvas.

### Round 8 result (2026-11-26)
All 10 picked items built (#187-#196) by seven Sonnet agents in parallel worktrees (all from 57182b6, cherry-picked; three small merge conflicts in mermaidImport.ts imports, the App.tsx palette list and desktopInput.ts menu state resolved by union). Independent Opus review: 1 high (a pen connector switched the tablet user to Select and turned Shapes mode off), 6 medium (pen arrows inside a box or boundary made self-loops / attached to the boundary; move-to-page Undo bar could drop a label typed after the move; default style skipped for hold-to-snap shapes; keyboard walk stuck on groups; Excalidraw elbow arrows likely unbound on excalidraw.com; move-to-page left box labels behind), 5 low (Tab could not leave the canvas; Alt+Left on a focused button navigated Back; bent arrows exported straight; quick create ignores the default style; unmarked TypeScript/Java `interface X {` pasted as a UML box). All fixed in 16ff70b / 1be3124 except quick create, kept as a decision (a quick-created box matches the box it grows from). Walk fixes: a pen line ending deep inside a box attached to its bottom side (4d64ff3, now the side facing the other end); "Moved N items" showed twice (toast + Undo bar) (d974444).

Follow-ups found this round (ideas for the next round):
- Desktop Arrow tool has the same "end inside a box attaches to the nearest side" behaviour that 4d64ff3 fixed for the pen.
- Excalidraw export writes elbow connectors as bound polyline arrows (elbowed false); re-import gives plain connectors. Add `fixedPoint` elbow export once verified against excalidraw.com.
- Mermaid/PlantUML insert at the pointer can overlap existing boxes (pre-existing; consider placing beside the current content).
- PlantUML: participant kinds (database, queue…) all import as plain boxes; `->o` / `o->` arrows not handled; nested packages keep only the innermost.
- Sequence Copy as Mermaid relies on geometry (no saved marker); heavily edited pages may drop messages (counted in the toast).
- Move to page is desktop-only (right-click and palette); a tablet entry (panel / More tray) is an idea.
- PlantUML dialog: an unmarked single `class X {` in the Mermaid/PlantUML dialog now needs `@startuml` (shared detector).

## Round 9 — 2026-11-27 (branch desktop-20x)

### User journeys walked (friction found, on top of rounds 1-8)
1. Growing an HLD: "put a cache between the service and the DB" means deleting the arrow, adding a box and drawing two new arrows (draw.io / Miro let you drop a box onto a line). Happens in every design discussion.
2. Rearranging: a request flow drawn right-to-left, or a tree drawn upside down, has to be rebuilt by hand; Excalidraw / draw.io flip the selection (Shift+H / Shift+V).
3. Neat diagrams on the laptop: smart guides help one box at a time, but a grid snap (Excalidraw Ctrl+', draw.io default) is the quick way to line up a whole HLD.
4. Zoom: the % readout only resets to 100% on the desktop; on the tablet there is no one-tap "fit the whole drawing" or "100%" (pinch only).
5. Finding a diagram: library search matches titles only; "the one with Kafka" cannot be found by its contents.
6. Connecting on the tablet: the desktop shows + buttons beside a selected box (click = connected new box); the tablet has nothing like it, so every connected box is drawn and wired by hand.
7. Desktop Arrow tool: an end dropped deep inside a box attaches to the nearest side, not the side facing the other end (fixed for the pen in round 8, not for the mouse tool).
8. Text import: Mermaid / PlantUML / Excalidraw insert lands at the pointer and can overlap boxes already on the page.
9. Tablet: Move to page (round 8) exists only on the desktop right-click menu and palette.
10. PlantUML / Mermaid sequence text: `database` / `queue` / `actor` participants import as plain boxes; `-x`, `-)`, `->o` arrows are not read.

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 214 | Insert box into a connector (split the arrow at its middle into box + two connectors) | Adding a component between two boxes means delete + redraw | everyone, every growing HLD | high | low-medium (pure split, one undo step) | M | **done** 6561aa1 (+00808f5) |
| 215 | Flip selection horizontal / vertical (Shift+H / Shift+V) | Mirrored layouts are rebuilt by hand | desktop + tablet, sometimes | medium | medium (all item kinds, attachments) | M | **done** 3dc6382 (+00808f5) |
| 216 | Snap to grid toggle (desktop moves, resizes, new shapes) (#198) | Lining up many boxes is fiddly | desktop, often | medium | low-medium (off by default, desktop paths only) | M | **done** 5700d46 (+00808f5) |
| 217 | Zoom menu on the % readout (100%, 50-200%, Fit drawing, Fit selection) in both modes | No one-tap fit / 100% on the tablet; hidden zoom keys on the desktop | both, daily | medium | low | S | **done** ab52054 |
| 218 | Library search inside diagram contents (labels, text) (#203) | "the one with Kafka" not findable | everyone, often | high | low-medium (read-only; no network, cached Drive copies only) | M | **done** 7f7570b (+00808f5; device-folder diagrams not content-searched, decision) |
| 219 | Tablet quick-connect + buttons on the selected box (pen / touch tap) | Tablet users wire every connected box by hand | tablet, every diagram | high | medium (select-mode pointer path on the tablet only) | M | **done** 4392aa3 (+5d384ca, 797f290) |
| 220 | Desktop Arrow tool: end inside a box attaches to the side facing the other end (round 8 follow-up) | Arrow attaches to the wrong side | desktop, often | medium | low | S | **done** 3576bd4 (+797f290) |
| 221 | Imports land in free space beside the content instead of over it (round 8 follow-up) | Inserted diagrams overlap existing boxes | importers, sometimes | medium | low | S | **done** 5614459 |
| 222 | Move to page on the tablet (panel entry) (round 8 follow-up) | Tablet cannot split a page | tablet, sometimes | low-medium | low | S | **done** 22193ce |
| 223 | Sequence import polish: participant kinds as HLD shapes, `-x` / `-)` / `->o` arrows read (#208) | Kinds and arrows lost on import | text-first, sometimes | low-medium | low | S | **done** 3e1a9dd |
| 224 | Copy as Mermaid for ER / state pages (#197) | round trip | sometimes | low-medium | medium (detection vs class pages) | M | idea |
| 225 | Curved connectors (#199) | nicer arrows | sometimes | low-medium | medium-high (render, hit, export, labels) | M-L | idea |
| 226 | Images on the canvas (#200) | screenshots | sometimes | medium | high (new kind, storage, Drive size) | L | idea |
| 227 | Dark UI theme (#201) | night study | sometimes | low-medium | medium (all CSS) | L | idea |
| 228 | Move folders into folders (#202) | | rare | low | medium (Drive) | M | idea |
| 229 | Drag a box onto a connector to insert it (gesture form of #214) | | | medium | medium (drag path, accidental drops) | M | idea (explicit command first; add the drop once #214 is verified) |
| 230 | Shift+resize keeps aspect ratio | | desktop | low | low | S | idea |
| 231 | Version history per diagram (#207) | | rare | medium | high | L | idea |
| 232 | Insert table (#212) | | sometimes | medium | medium | L | idea (class / ER boxes cover schemas) |
| 233 | Numbered request-flow steps on connectors | | | | | | skipped: flow steps exist (src/flowSteps.ts) |
| 234 | Laser pointer for interviews | | | | | | skipped: exists (src/laserPointer.ts) |
| 235 | Tidy / auto layout | | | | | | skipped: exists (src/tidyLayout.ts) |
| 236 | Elbow bend clamp (#209) | | rare | low | medium | S | idea |
| 237 | State layout crossings (#210) | | sometimes | low | medium | M | idea |
| 238 | Scribble-to-erase / handwriting OCR | | | | high (writing path / no API) | | skipped again (#206, #213) |
| 239 | Eyedropper | | | | | | skipped again (style copy covers it) |

### Acceptance criteria (picked items)
214. **Insert box into connector**: with one connector selected (both modes), right-click "Insert box", the context panel button "Insert box" and the palette "Insert box into connector" add a plain rectangle (default new-shape style, same size as a desktop double-click box) centred on the connector's midpoint (path midpoint for elbow / bent connectors); the original connector now ends on the new box and a new connector (same colour, width, dash, routing) runs from the new box to the old end; the start head and start label stay on the first part, the end head and end label move to the second; the middle label stays on the first part. Both parts attach to the sides facing their other ends. One undo step; on the desktop the new box opens for typing. Works for two-way arrows and for connectors with a free end.
215. **Flip**: with two or more items (or one stroke / connector) selected, Shift+H flips horizontally and Shift+V vertically about the selection's centre (desktop), also right-click Position "Flip ↔ / Flip ↕", palette and panel (both modes). Boxes move (they are not mirrored), strokes and free connector points are mirrored, attached connector ends swap left/right (or top/bottom) sides so they stay on the same physical side relative to the layout, text is never mirrored, rotation angles are negated. Locked items stay put (and are not flipped). One undo step; ? help lists the keys.
216. **Snap to grid**: desktop toggle (Ctrl+' , palette "Snap to grid: on/off", ? help, View row of the More tray on the desktop) stored per device; while on, dragging items snaps the selection's top-left to a 20 px grid (the page grid spacing when the page background is a grid), resize handles snap the moved edge, new boxes from desktop tools snap their corners; smart guides are skipped while it is on; a faint dot grid is drawn while dragging when the page background is plain. Off by default; tablet pen and touch paths unchanged. Toast "Snap to grid on" / "off".
217. **Zoom menu**: the % readout (desktop and tablet) opens a small menu: 50%, 100%, 150%, 200%, Fit drawing (Shift+1), Fit selection (Shift+2, disabled without a selection); choosing one closes it; Esc / outside tap closes it. The tablet zoom lock still disables zoom choices. Ctrl+0 still resets to 100%.
218. **Content search**: typing in the Library search also matches diagrams whose labels / text / class members contain the words (case-insensitive), shown after title matches with a short "Contains: …Kafka…" snippet on the card; works for diagrams stored in this browser and Drive diagrams with a cached copy (device-folder diagrams are title-matched only: reading them could prompt for folder permission) (no network requests); results update within a moment of typing; diagrams never opened on this device simply are not content-matched.
219. **Tablet quick connect**: in tablet mode with the Select tool and one plain / HLD box selected, + buttons (bigger hit circle than the desktop's) appear beside its four sides; a pen or finger tap on one adds a connected box in that direction exactly like the desktop click (one undo step), and the new box is selected (no keyboard opens). A drag that starts on a button does nothing (no stroke). Writing with the pen, Raw mode, pinch and pan are unchanged; the buttons never show outside Select mode.
220. **Arrow tool sides**: desktop Arrow / Line tool: an end released deep inside a box attaches to the middle of the side facing the other end (as the pen does since round 8); ends released on the outline keep attaching where they are.
221. **Free-space imports**: Mermaid, PlantUML and Excalidraw inserts (dialog and Ctrl+V) are placed at the pointer / view centre when that area is empty; when they would overlap existing items they move to the nearest free spot to the right of (or below) the existing content, and the view scrolls to show them. One undo step as before.
222. **Tablet Move to page**: in tablet mode with a selection, the context panel shows "Move to page…" with page chips (and + New page) that run the round 8 move (same toast / Undo bar).
223. **Sequence polish**: PlantUML `database` / `queue` / `actor` (and Mermaid `actor`, already a User shape) participants import as Database / Queue / User shapes with their lifelines; Mermaid `-x` / `--x` / `-)` / `--)` and PlantUML `->x` / `->o` / `->>` are read as messages (cross / open ends drawn with the closest existing arrowhead, plain otherwise); counts in the toast stay accurate.

### Round 9 result (2026-11-27)
All 10 picked items built (#214-#223) by seven Sonnet agents in parallel worktrees (all from aabd8cb, cherry-picked; conflicts in App.tsx / desktopInput.ts resolved by union). Independent Opus review: 2 high (item 220 landed on the Connector tool, not the Arrow tool, which converts strokes through `arrowToolConnector`; flip left box labels behind), 4 medium (tablet up quick-connect button overlapped the HLD box move grip; grid-snapped drags were off by half the outline width; the facing-side rule moved ends dropped on the outline; the dot grid never drew at 1080p 100%), 6 low (library search restarted on every render; one-finger pan could not start on a button; device folders not content-searched; class/HLD create top-left not snapped; insert-box new box outside the connector's group; no-op flip recorded an undo step). All fixed in 797f290 / 00808f5; device-folder search kept as a decision (criterion text updated). Decision: both desktop connector tools (Arrow and Connector) use the facing-side rule, with an 8 px inset so drops on the outline stay put. Walk (headless Chromium, desktop 1440x900 and tablet 1280x800 with CDP pen): no new defects.

Follow-ups (ideas for the next round):
- Drag a box onto a connector to insert it (#229), now that the explicit command exists.
- Tablet: a finger tap does not select (pen only), so finger users cannot reach the quick-connect buttons without the pen (pre-existing selection rule).
- Quick-connect left button sits on the arrowhead of the connector that created the box (cosmetic, both modes).
- Insert box: Flip / Insert box are not in the tablet Insert tray (panel only).
- Sequence ends: cross / open / async heads draw as the plain arrow (no head kinds in the model); Copy as Mermaid writes Database / Queue participants as `participant`.
- Grid snap: arrow-key nudges, connector endpoints and rotation are not snapped.

## Round 10 — 2026-11-27 (branch desktop-20x)

### User journeys walked (friction found, on top of rounds 1-9)
1. Drawing an HLD in Excalidraw style: arrows are straight or elbow only; crossing arrows on a busy HLD read better as curves (Excalidraw's default arrow is curved, draw.io / tldraw offer curved). Every busy diagram.
2. Growing an HLD: round 9 added "Insert box" for a selected connector, but the natural move (draw.io) is to drag an existing box onto the arrow.
3. Neat layouts on the laptop: resizing a database or user icon distorts it (no Shift = keep proportions); moving a box straight sideways wobbles (no Shift = lock to an axis); there is no size readout while resizing, so making two boxes "the same size by eye" is guesswork (Same size exists for selections only).
4. Grid snap (round 9) stops at drags: arrow-key nudges move 1 / 10 px off the grid, and free connector ends do not snap.
5. Evenly spaced rows of services: smart guides line up edges and centres but do not show equal gaps (Figma / tldraw show them), so the user nudges by eye.
6. Organising: folders can be created, renamed and deleted but never moved into another folder ("Interview prep" -> "2026" means recreating it and moving every diagram).
7. HLD vocabulary: 14 HLD icons; DNS, search index, serverless function, scheduler / cron, third-party / external service and monitoring are drawn as plain labelled boxes in almost every system-design answer.
8. Text round trip: Copy as Mermaid writes flowcharts, class and sequence pages; an ER page (imported from `erDiagram` or drawn as entities) cannot be copied back to Mermaid for notes.
9. Sequence text: Database / Queue participants are written back as `participant` and Mermaid's typed participants (`participant DB@{ "type": "database" }`) import as plain boxes.
10. Quick-connect (round 9): the left + button sits on the arrowhead of the connector that created the box (cosmetic, both modes).

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 240 | Curved connector routing (#225) | Busy HLDs with crossing straight arrows are hard to read | everyone, busy diagrams | high | medium (routing value is additive; path is a sampled polyline so labels / hit / export follow) | M | **done** 360a33c (+cca104e, 6fea883) |
| 241 | Drop a box onto a connector to insert it (#229) | Adding a component between two boxes needs the menu | desktop, every growing HLD | medium-high | medium (drag drop path; only free single boxes, highlight before drop) | M | **done** f7286f7 (+cca104e) |
| 242 | Shift+resize keeps proportions, Shift+drag locks to an axis (#230) | Icons distort; straight moves wobble | desktop, often | medium | low (desktop modifiers only) | S | **done** 5d81b81 (+cca104e, 6fea883) |
| 243 | Size readout while resizing / drawing a box | Equal sizes by eye | desktop, often | low-medium | low (overlay only) | S | **done** 5d81b81 |
| 244 | Grid snap for arrow-key nudges and free connector ends; Shift keeps a free end at 15° steps | Nudges and arrow ends leave the grid | desktop, with snap on | medium | low | S | **done** 638c2e8 |
| 245 | Equal-gap guides while dragging (desktop) | Even spacing by eye | desktop, often | medium | medium (snapping path; skipped while grid snap is on) | M | **done** 638c2e8 (+cca104e) |
| 246 | Move folders into folders (#228) | Folder hierarchy cannot be reorganised | everyone, sometimes | medium-high | medium (Drive parents; device folders not offered) | M | **done** f3d19f7 (+cca104e, 6fea883) |
| 247 | Six more HLD icons: DNS, Search, Function, Scheduler, External service, Monitoring | Common HLD parts drawn as plain boxes | HLD users, every design | high | low-medium (additive enum value; old builds draw a plain box) | M | **done** 82b7283 |
| 248 | Copy as Mermaid for ER pages (#224, ER half) | ER diagrams cannot go back to text | text-first, sometimes | medium | low (separate builder, only when every box is an entity) | M | **done** d3b6a00 (+cca104e) |
| 249 | Mermaid sequence typed participants both ways (round 9 follow-up) | Database / Queue participants lost in text | text-first, sometimes | low-medium | low | S | **done** d3b6a00 |
| 250 | Quick-connect left button clear of the arrowhead (round 9 follow-up) | Button hides the arrowhead | both, often | low | low | S | **done** f7286f7 |
| 251 | Arrowhead kinds per end (cross / open / circle / bar) | Sequence ends and ER ends | sometimes | medium | medium-high (new head model vs relationship types) | M | idea |
| 252 | Copy as Mermaid for state pages (#224, state half) | | sometimes | low | medium (composites) | M | idea |
| 253 | Images on the canvas (#226) | | sometimes | medium | high (new kind, Drive size) | L | idea |
| 254 | Dark UI theme (#227) | | sometimes | low-medium | medium (all CSS) | L | idea |
| 255 | Version history per diagram (#231) | | rare | medium | high | L | idea |
| 256 | Insert table (#232) | | sometimes | medium | medium | L | idea |
| 257 | Elbow bend clamp (#236) | | rare | low | medium | S | idea |
| 258 | State layout crossings (#237) | | sometimes | low | medium | M | idea |
| 259 | Finger tap selects on the tablet | Finger users cannot reach quick-connect | tablet, sometimes | medium | high (touch is navigation; hard rule) | S | skipped (touch must stay navigation) |
| 260 | Scribble-to-erase | | | | high (writing path) | | skipped again |
| 261 | Multi-waypoint connectors | Long routes around groups | rare | medium | high (handles, routing, export) | L | idea |
| 262 | Flip / Insert box in the tablet Insert tray | | tablet | low | low | S | skipped (the context panel has both) |
| 263 | Rich text (bold / italic) in labels | | sometimes | low-medium | high (text model) | L | idea |
| 264 | Hover pen preview of eraser size (S Pen hover) | | tablet | low | medium (unverifiable here) | S | idea |
| 265 | PNG export scale choice (#131) | | rare | low | low | S | idea (2x covers most) |
| 266 | Alt held while dragging skips guides and grid | Snapping fights a fine placement | desktop, sometimes | low | low | S | idea |
| 267 | Colour themes for a whole diagram (one click restyle by HLD role) | | sometimes | low-medium | medium | M | idea |

### Acceptance criteria (picked items)
240. **Curved connectors**: the line-shape choice (context panel, right-click menu, palette "Curved connector") offers Straight / Elbow / Curved in both modes. A curved connector is drawn as a smooth curve that leaves each attached box at right angles to its side (free ends aim at the other end); the arrowhead points along the curve's end; labels, end labels, flow steps, hit testing, selection bounds, PNG / SVG / PDF / sheet export and Excalidraw export follow the curve. With the Select tool the middle dot of a curved connector can be dragged to bend the curve (one undo step); a click on it makes the connector straight. Switching routing is one undo step. Old files load unchanged; `routing: 'curved'` is additive (the file version stays).
241. **Drop onto a connector**: on the desktop, while dragging one free box (a plain, HLD or sticky box with no connectors attached, not locked), when the box's centre comes over a connector the connector is highlighted; releasing there inserts the box into that connector exactly like the round 9 "Insert box" command (the box keeps its size and position centred on the drop point snapped onto the path; one undo step for move + insert). Moving away removes the highlight; dropping elsewhere is an ordinary move. Holding Alt (duplicate drag) does not insert. **250**: the left quick-connect button moves so it never sits on the arrowhead of a connector ending on that side (both modes).
242. **Shift modifiers**: on the desktop, Shift while dragging a corner resize handle keeps the box's width : height ratio (HLD icons, ellipses, rectangles, multi-item selections); Shift while moving a selection locks the move to the main axis (horizontal or vertical) of the drag. Releasing Shift during the drag returns to free movement. Tablet pen and touch unchanged.
243. **Size readout**: on the desktop, while resizing a box (or a selection) or drawing a new box with a shape tool, a small pill near the pointer shows "W × H" in canvas units (rounded); it disappears on release. Not drawn into exports, not saved.
244. **Grid snap extension**: with Snap to grid on (desktop), Arrow keys move the selection by one grid step (Shift+Arrow by five) and leave its top-left on the grid; dragging a free connector end (endpoint handle, not attached) snaps the end to the grid; Shift while dragging a free connector end keeps its angle to the other end at 15° steps (with or without grid snap). With snap off nudges stay 1 / 10 px.
245. **Equal-gap guides**: on the desktop, while dragging a box (grid snap off), when the gap to a neighbour on one side matches the gap between two other boxes in the same row or column (within the snap tolerance), the box snaps to the equal gap and short measure markers with the gap size are drawn between the boxes. Not drawn when grid snap is on or the drag is Alt-duplicate. View only, nothing saved.
246. **Move folders**: the Library folder menu has "Move to…" listing the top level and every folder that is not the folder itself or inside it; choosing one moves the folder with everything inside; on the desktop a folder can also be dragged onto another folder (or the top level) in the sidebar. A toast says "Moved “A” into “B”" with Undo (moves it back). Works for diagrams stored in this browser and Google Drive; device-folder storage does not show the entry (a short hint explains why). Nothing is deleted or copied; ids stay the same.
247. **More HLD icons**: the More shapes tray, shape search (keywords such as "lambda", "cron", "elasticsearch", "third party", "grafana") and Change shape offer DNS, Search, Function, Scheduler, External service and Monitoring as HLD shapes in both modes, drawn in the same line style as the existing icons (clean and sketchy), with their label below / inside like the others; SVG / PNG / PDF / sheet / Excalidraw / Mermaid export draw or name them like the other HLD shapes. Saved as new `hldShape` values (additive); old files unchanged.
248. **ER to Mermaid**: Copy as Mermaid on a page whose boxes are all entity class boxes (as built by the ER importer or drawn as ER entities) writes `erDiagram` with each entity's attributes and the relationships with their cardinalities (from end labels / relationship ends); importing that text again rebuilds the same entities and links. Other pages are unchanged.
249. **Typed participants**: Copy as Mermaid for sequence pages writes Database / Queue / User participants as `participant X@{ "type": "database" }` / `"queue"` and `actor X`; the Mermaid sequence importer reads `@{ "type": ... }` for database, queue, collections, entity, boundary, control and maps database / queue / actor to the existing HLD shapes (others stay plain participants).

### Round 10 result (2026-11-27)
All 10 picked items built (#240-#249, plus #250 with #241) by seven Sonnet agents in parallel worktrees (cherry-picked onto fecb19b; App.tsx import / ref / overlay conflicts resolved by union). Independent Opus review: 1 high (dropping a box on an elbow connector never triggered: the route detoured around the dragged box), 4 medium (axis-lock helper dropped grid / guide snap on an axis with zero movement even without Shift; equal-gap snap ran on tablet pen drags; methodless class diagrams were copied as erDiagram; labels carried with a dropped box were left behind), 4 low (Shift-resize could pass the workspace edge; Shift on an edge handle turned grid snap off; Tidy turned curved connectors into elbows; same-parent folder move showed a "Moved" toast). All fixed in cca104e (decision: Tidy leaves curved connectors curved). Walk (headless Chromium, desktop 1440x900, tablet 1280x800 with CDP pen events) found 3 more, fixed in 6fea883: Shift held before pressing a corner handle deselected the box instead of resizing (Shift+click toggle won); a free (unattached) curved connector drew as a straight line; the folder Move to… picker stayed open after going to another folder.

Decisions: drop-insert is desktop mouse only and only for a single free box (no attached connectors); Ctrl-drag duplicate never inserts (the brief said Alt; duplicate drag is Ctrl here). Grid snap is skipped while Shift keeps proportions. Shift on a free connector end gives 15° steps and wins over grid snap. Device folders do not offer folder moves (hint: use the file manager). New HLD icons export to Mermaid as plain labelled boxes. Sketchy style draws the new HLD icons with the clean outline, like the other newer icons.

Follow-ups (ideas for the next round):
- Drop-insert for a box in a multi-selection or group, and for the tablet pen drag.
- Mermaid typed participant syntax `participant X@{ "type": "database" } as Label` is not checked against the real Mermaid renderer.
- ER export drops attribute comments (the importer does not keep them).
- Curved connectors: the bend is a single sideways offset (no second control point); Excalidraw export uses 9 points with roundness.
- Size readout does not show while moving (position) or for rotation.


## Round 11 — 2026-11-28 (branch desktop-20x) — canvas focus starts

Kaif's new focus (2026-11-28): the canvas itself. Board styles first (JojoPen-like behaviour and look, no code or assets copied), then the tech logo library, then canvas types. At least half of each round goes to canvas work until this section says it is done.

### The current canvas (recorded before changing it)
- One sheet per page, 2500 units wide, starting 1500 tall and growing downward in 500-unit steps to 3000 (`page.sheetHeight`, viewport.ts). A 5 % workspace margin around it; the grey desk (#dde0e7) shows outside. Not infinite.
- The sheet colour, template marks and shadow are a CSS layer (`.sheet-layer`, `getSheetLayerState` in pageTemplates.ts) behind a transparent canvas, moved with the viewport transform; it is never repainted per stroke.
- Templates: Blank / Lined / Dotted (CSS gradients, 32 units × Narrow 0.8 / Standard 1 / Wide 1.2) and five sheet tints. All saved per diagram in `page` (template, background, spacing); the last choice is also the device default for new diagrams (`inkpad.pageTemplate`, `inkpad.pageBackground`, `inkpad.pageSpacing`).
- Pages: up to 50 per diagram; every page shares the diagram's page settings and height.
- Hand-drawn style: `page.sketchy` per diagram, items carry `seed`.
- Minimap: sheet colour + an overview pattern (`drawPageTemplateOverview`).
- Export: `buildSheetSvg` draws the sheet colour and the template pattern unless Transparent is on; PNG renders that SVG; NotebookLM export uses a blank white sheet; PDF has its own renderer.
- Grid snap (desktop): the page spacing on Dotted / Lined, 20 units on Blank.

### Decisions (Kaif can reverse any of these)
- **Board style is per diagram**, saved as the existing `sketchy` flag plus one new optional page field `board` ('dark' | 'chalk'; missing = light). Clean = plain, Sketch = sketchy, Chalkboard = `board: 'chalk'` (turns sketchy on when picked; it can still be switched off). Clean and Sketch have Light / Dark.
- **Colour rule**: colours the user picked explicitly stay exactly as stored. Only the default inks (#202124 "Ink black", #1e1e1e written by templates and imports, and plain black) and the default white fill follow the board style; text and ink sitting on a light explicit fill (sticky notes, pastel fills) keep the stored ink, resolved at draw time; nothing in the file is rewritten when the style changes. Exports with the board background use the board colours; Transparent and NotebookLM exports (white paper) use the stored colours.
- **Canvas type is per diagram** (like the template, spacing and sketchy style, and the one-page-size-per-diagram rule): HLD/LLD diagrams are one subject across pages, and per-page types would need per-page settings in the file and in every export. New optional page field `canvas` ('grid' | 'isometric' | 'cornell'), written together with the closest existing template (grid / isometric → dotted, Cornell → lined) so older builds show something similar. Unknown `board` / `canvas` words from a newer InkPad are kept in the file and drawn as the default.
- Changing board style or canvas type is not an undo step (like the template and the hand-drawn switch today): picking the old one again restores it exactly, and no item changes.
- Fixed page sizes (A4 / slide) and an infinite canvas are not in this round: the sheet size is tied to workspace bounds, the minimap, page growth and every export (hard rule: keep workspace bounds).

### User journeys walked (friction found)
1. Starting a diagram for interview practice: every board looks the same white paper; there is no dark or chalkboard look for screen sharing or late-night study, and the hand-drawn switch is a desktop-only menu row.
2. Study notes on the tablet: lined paper exists, but no graph paper for LLD tables / class layouts, no Cornell layout for notes, no isometric dots.
3. HLD diagrams: databases, Kafka, Redis, Kubernetes, NGINX are drawn as labelled boxes; there is no brand logo library (JojoPen and Excalidraw libraries have them).
4. Grid snap only knows one spacing; graph paper and isometric dots would need their own snapping.
5. Export: the board look must survive PNG/SVG; a chalkboard export with white ink on a white NotebookLM page would be unreadable.
6. Desktop placement: holding Alt to place freely does not skip snapping; text size needs the panel.

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 268 | Board styles Clean / Sketch / Chalkboard (+ Light / Dark) | One look for every board; no dark or chalk board | everyone, every diagram | high | medium (draw-time colour resolution in every renderer and export) | L | **done** a8f489d, 409ffe9, e3683f8, c7d87a6 |
| 269 | Board-aware pen colours (chalk swatches on dark boards) | Dark inks unreadable on chalkboard | dark-board users, every stroke | high | low | S | **done** 409ffe9, b6839c5 |
| 270 | Canvas types Grid, Isometric, Cornell | Only blank / lined / dotted paper | study notes, LLD tables | high | low-medium (CSS layer, export pattern) | M | **done** 75960f8 |
| 271 | Canvas-aware grid snap (graph lines, isometric lattice) | Snapping ignores the paper | desktop, with snap on | medium | low | S | **done** 75960f8 |
| 272 | Board & canvas picker with preview tiles (desktop menu sheet, tablet menu, palette, empty-page hint) | Paper settings hidden as text segments | everyone | high | low | M | **done** 9330381 |
| 273 | Board background in exports, thumbnails and minimap; Transparent uses stored colours | Exports must look like the board | everyone exporting | high | medium | M | **done** 409ffe9, e3683f8 |
| 274 | Tech logo library (~100 Simple Icons, CC0) with search | HLD parts drawn as text boxes | HLD users, every design | high | medium (new optional field, bundle size) | L | **done** 1450bf2 |
| 275 | Logo colour: flat (follows board ink) or brand | Dark logos vanish on chalk | logo users | medium | low | S | **done** 1450bf2, b6839c5 |
| 276 | Alt held while dragging skips guides, equal gaps and grid snap (#266) | Snapping fights fine placement | desktop, sometimes | medium | low | S | **done** 41e556b |
| 277 | Ctrl+Shift+> / < text size keys (#51) | Text size needs the panel | desktop, often | medium | low | S | **done** a480a9d |
| 278 | Fixed page sizes (A4 / A5 / 16:9) | Printable notes | sometimes | medium | high (sheet size is global) | L | idea |
| 279 | Infinite canvas | Huge boards | sometimes | medium | high (workspace bounds rule) | L | skipped (hard rule) |
| 280 | Swimlane canvas with lane headers boxes snap into | Sequence / flow lanes | LLD, sometimes | medium-high | medium | M | idea (next canvas round) |
| 281 | Per-page canvas type | Mixed notebooks | rare | low | medium (format) | M | skipped (per diagram decided) |
| 282 | Ruled-line handwriting helper (labels sit on lines) | Typed notes drift between lines | lined users | medium | medium | M | idea |
| 283 | Custom sheet and line colours | Personal paper | rare | low | low | S | idea |
| 284 | Chalk texture (grain) on the board | Realism | dark boards | low | low-medium (CSS image) | S | idea |
| 285 | Present mode (pages as slides) | Interviews and talks | sometimes | medium | medium | M | idea |
| 286 | Board templates (requirements / HLD / deep dive boards) | Interview warm-up | sometimes | medium | low | M | idea (templates exist) |
| 287 | Dot grid toggle with snap-to-dots on the tablet pen | Neat pen boxes | tablet | medium | high (pen path) | M | skipped (pen path) |
| 288 | Dark UI chrome to match a dark board | Bright chrome on dark board | dark-board users | medium | medium (all CSS, UI job's area) | L | idea (UI job) |
| 289 | Logo search in the command palette | Fast logo insert | desktop | medium | low | S | idea (picker search first) |
| 290 | Brand colour fill chips for HLD icons | Colour by vendor | rare | low | low | S | idea |
| 291 | Size readout while moving (position) | Placement by eye | desktop | low | low | S | idea |
| 292 | Drop-insert for multi-selection / tablet pen | Growing HLDs | sometimes | medium | medium | M | idea |
| 293 | Obstacle-avoiding connector routing | Busy diagrams | often | high | high | L | idea |
| 294 | Tidy my diagram button (JojoPen) | Messy boards | sometimes | medium | medium (Tidy exists for some) | M | idea |
| 295 | Lasso expands to groups on the tablet | Group selection | tablet | low-medium | low | S | idea |

### Acceptance criteria (picked items)
268. **Board styles**: the user opens the menu, picks Clean, Sketch or Chalkboard (and Light / Dark for Clean and Sketch) and sees the sheet colour, dots / lines, default ink and default box fills change together; a box or stroke drawn with the default "Ink black" comes out chalk-white on the chalkboard without choosing a colour; items with an explicitly picked colour keep it. Reloading shows the same style. Old diagrams open as Clean. Raw stroke mode and writing feel are unchanged (the background stays a CSS layer).
269. **Board pen colours**: on Dark / Chalkboard the pen colour swatches show board-friendly colours (chalk white, chalk yellow, pink, blue, green); the first swatch still stores the default ink so it follows the board.
270. **Canvas types**: the user picks Grid, Isometric or Cornell and sees graph paper (minor lines with a stronger line every fifth), triangle dots, or a Cornell layout (cue column line, header line, summary line, ruled lines) on every page; spacing (Narrow / Standard / Wide) applies; nothing on the page moves.
271. **Canvas snap**: with Snap to grid on (desktop) boxes land on graph lines on Grid and on the triangle dots on Isometric; Blank / Dots / Lined unchanged.
272. **Picker**: the desktop menu sheet has a "Board" section with three style preview tiles, Light / Dark, and canvas preview tiles; the tablet menu has the same with touch-sized tiles; the command palette has "Board: …" and "Canvas: …" entries; the empty-page hint offers "Choose board".
273. **Exports**: PNG / SVG / PDF include the board background and canvas marks by default; Transparent leaves the background out and draws the stored colours; NotebookLM export stays on white with stored colours; library thumbnails and the minimap show the board colour.
274. **Logo library**: in desktop More shapes and the tablet Insert tray the user searches "kafka", "postgres", "redis" and clicks a result; an icon box with that logo and its name as a label lands on the canvas, can be moved, resized, connected, exported and saved; unknown logo ids from newer files draw as a neutral placeholder and are kept. Credits (Simple Icons, CC0, brands belong to their owners) in the help dialog.
275. **Logo colour**: a selected logo can be switched between Flat (default; follows the board ink or the chosen colour) and Brand colour.
276. **Alt skips snapping**: on the desktop, holding Alt while dragging or resizing turns off smart guides, equal-gap guides and grid snap for that drag.
277. **Text size keys**: on the desktop Ctrl+Shift+> / Ctrl+Shift+< make the selected labels (or the text being edited) one step bigger / smaller; one undo step per press; listed in ? help and the palette.

### Round 11 result (2026-11-28)
All 10 picked items built (#268-#277) by five Sonnet agents in parallel worktrees on top of the shared page-field foundation (a8f489d), cherry-picked with union conflict resolution; Opus wired the board colours into the canvas marks (e3683f8). Independent Opus review: 4 medium, 3 low; 6 fixed in b6839c5 (live-stroke cache freeze, fill swatch storing ink, ink on stickies, dark brand logos, editor colour, lossy flag for dropped fields); per-frame copies of dragged items on dark boards accepted. Walk (desktop 1440x900, tablet 1280x800): template / import ink #1e1e1e stayed black on the chalkboard, fixed in c7d87a6. Screenshots of every style and canvas type: docs/ui-shots/.

Decisions: logos include 134 Simple Icons entries; most are CC0, a few (Kafka, Cassandra, Spark, Airflow, Flink, Hadoop, OpenJDK, …) keep their own Apache-2.0 / MIT / BSD artwork licence (stored in `license`, named in the credit line); CC-BY, CC-BY-SA, NC and custom-licence icons are excluded. To go strictly CC0, set PERMISSIVE to CC0-1.0 in scripts/build-tech-logos.mjs and regenerate. Logo boxes are plain rounded rectangles with a separate name label (not HLD shapes); Change shape is not offered for them. The NotebookLM / Drive PDF stays white with stored colours (there is no other PDF export). Board / canvas changes are not undo steps. The palette has both "Larger text" (older) and "Bigger text" (new) for the same command.

Canvas work status: **in progress** (board styles, canvas types and the logo library are in; next canvas items: swimlane canvas #280, ruled-line helper #282, chalk texture #284, fixed page sizes #278, dark UI chrome #288).

Follow-ups:
- Tablet: logo grid scrolling, Board tiles and chalk colours need the device; isometric dot crispness at fractional tile heights.
- "Show name" applies only at insert; a later Name toggle for logo boxes.
- Some wanted logos are not in Simple Icons 16.38.1 (Twilio, Heroku, Oracle, IBM, gRPC, Memcached, DynamoDB, Slack, OpenAI, Argo CD): use generic HLD icons.
- Duplicate palette entries for text size (Larger / Bigger).
- Dragged items on dark boards allocate a resolved copy per frame (cache miss); watch for stutter on big dark pages.

## Round 12 — 2026-11-28 (branch desktop-20x) — canvas focus continues

Canvas work is still **in progress** (round 11 built board styles, Grid / Isometric / Cornell and the logo library). This round: 7 of 10 picks are canvas items.

### User journeys walked (friction found, on top of round 11)
1. LLD sequence / flow practice: there is no lane layout; users draw long dashed lines by hand for each actor or stage and boxes drift across them while the diagram grows.
2. Study notes on the tablet: lined paper has no margin, unlike every paper notebook; typed labels on lined or Cornell paper sit between the lines, so notes look untidy.
3. Screen sharing and projectors: the dots and lines are fine on a laptop but vanish on a projector or a compressed video call; on a bright tablet they can feel too strong. No way to change them.
4. Starting a diagram: the Library "+ New diagram" menu offers only Dot grid / Lined / Blank; the board style and the new canvas types are only reachable after the diagram is open.
5. The chalkboard is a flat green colour; it does not feel like chalk.
6. Interviews: presenting pages one by one means leaving present mode, opening the page strip and zooming each page by hand.
7. Logos: inserting one always opens the logo dialog; the command palette search does not find "kafka". After insert there is no way to hide or bring back the name label except deleting or retyping it. The palette shows both "Larger text" and "Bigger text".

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 296 | Swimlane canvas (rows or columns, 2-8 lanes, header strip, optional lane names) (was #280) | Lanes drawn by hand for flows / sequences | LLD and flow users, often | high | medium (new page field, every renderer) | L | **done** b1be080, 3a40a3d |
| 297 | Boxes stay inside lanes (drop nudge, toggle in lane settings) | Boxes drift across lane borders | lanes users, every move | medium-high | low-medium (move end only) | M | **done** cd21f77 |
| 298 | Notebook canvas: ruled lines with a margin line and a top margin | Lined paper without the notebook margin | tablet note takers, often | medium | low (CSS layer) | S | **done** b1be080 |
| 299 | Ruled-line text helper: new labels sit on the ruled line on Lined / Notebook / Cornell (was #282) | Typed notes float between lines | lined users, every label | medium | medium (text placement) | M | **done** c7ed50b, 3a40a3d |
| 300 | Mark strength Faint / Normal / Bold for dots and lines (per diagram) | Marks vanish on projectors or feel loud on a tablet | screen sharers, sometimes | medium | low | S | **done** b1be080, 3a40a3d |
| 301 | Chalk texture (grain) on the chalkboard (was #284) | The chalkboard looks flat | dark-board users | low-medium | low (cached CSS tile) | S | **done** 9498ca4 |
| 302 | New-diagram menu with canvas and board choice | Canvas and board only after the diagram is open | everyone, every new diagram | high | low | M | **done** d6f39e9, 3a40a3d, f2559c0 |
| 303 | Present pages as slides (arrow keys / buttons step pages, each page fitted) (was #285) | Presenting pages needs the page strip and manual zoom | interviews and talks | medium-high | low-medium (keys in present mode) | M | **done** a6f65bb, 3a40a3d |
| 304 | Logo search in the command palette (was #289) + one "Bigger text" entry | Inserting a logo always opens the dialog | desktop HLD users | medium | low | S | **done** 27896bb, f2559c0 |
| 305 | Logo box name Show / Hide after insert (round 11 follow-up) | Name label can only be deleted or retyped | logo users | medium | low | S | **done** 27896bb, 3a40a3d |
| 306 | Fixed page sizes A4 / 16:9 (was #278) | Printable notes, slides | sometimes | medium | high (sheet size is global: bounds, minimap, export, growth) | L | idea (needs its own round) |
| 307 | Slide frame guides (16:9 outlines on the sheet) | Fit content to a slide | presenters | medium | low | S | idea (after present mode is used) |
| 308 | Per-lane colour tints | Distinguish lanes | lanes users | low-medium | low | S | idea |
| 309 | Lane header editing on the canvas (double-click the header) | Names edited in the menu only | lanes users | medium | medium (new editor target) | M | idea (menu first) |
| 310 | Swimlane-aware Mermaid export (lanes as subgraphs) | Lanes lost in Mermaid | rare | low | medium | M | idea |
| 311 | Dark UI chrome for dark boards (was #288) | Bright chrome on a dark board | dark-board users | medium | medium (UI job's area) | L | idea (UI job) |
| 312 | Custom sheet colour (any colour) (was #283) | Personal paper | rare | low | low | S | idea |
| 313 | Music staff / hex grid papers | — | not our users | low | low | S | skipped (not HLD/LLD) |
| 314 | Infinite canvas (was #279) | Huge boards | sometimes | medium | high | L | skipped (workspace bounds rule) |
| 315 | Cornell "summary" quick label | Writing the summary heading | Cornell users | low | low | S | idea |
| 316 | Snap pen boxes to dots on the tablet (was #287) | Neat pen boxes | tablet | medium | high (pen path) | M | skipped (pen path) |
| 317 | Per-page canvas type (was #281) | Mixed notebooks | rare | low | medium (format) | M | skipped (per diagram decided) |
| 318 | Obstacle-avoiding connectors (was #293) | Busy diagrams | often | high | high | L | idea |
| 319 | Tidy my diagram (was #294) | Messy boards | sometimes | medium | medium | M | idea |
| 320 | Board templates (requirements / HLD / deep dive pages) (was #286) | Interview warm-up | sometimes | medium | low | M | idea |
| 321 | Resolved-colour cache for dragged items on dark boards (round 11 follow-up) | Possible stutter on big dark pages | dark boards, while dragging | low-medium | medium (renderer) | S | idea (no stutter measured) |
| 322 | Brand colour fill chips (was #290) | Colour by vendor | rare | low | low | S | idea |
| 323 | Lane counts beyond 8 / custom lane sizes | Very wide flows | rare | low | low | S | idea |
| 324 | Laser pointer trail in slide mode | Point while presenting | presenters | medium | low (laser exists) | S | idea (check existing laser first) |
| 325 | Export one PNG per page (slides) | Share a deck | sometimes | medium | low-medium | M | idea |

### Decisions (Kaif can reverse any of these)
- **Lanes are per diagram** (like every other canvas setting). New page field `lanes` (only with `canvas: 'lanes'`): `{ dir?: 'columns', count?: 2..8 (default 4), names?: string[] (max 8, 40 chars each), fit?: false }`. Rows lanes split the first 1500 sheet units into `count` bands and repeat as the sheet grows; columns split the 2500 width. Headers are a 180-unit column (rows) or a 120-unit band (columns). Lane names are optional; empty headers stay empty for handwriting. The saved `template` for `lanes` is `blank` so older builds show a plain sheet.
- **Notebook** saves `canvas: 'notebook'` with template `lined` (older builds show plain lined paper).
- **Mark strength** is per diagram: page field `marks: 'faint' | 'bold'` (missing = normal). It changes the colour of dots, lines and lane borders only (blended toward the sheet or toward the ink), in the sheet layer, the minimap and exports.
- **Keep inside lanes** applies when a move or a new box ends (never during the drag and never to pen strokes): a box crossing a lane border moves fully into the lane holding its centre if it fits. Desktop Alt skips it like other snapping. On by default; switch off in the lane settings (`fit: false`).
- **Chalk texture** is screen-only (exports stay flat, so files stay small); it is a cached CSS tile on the sheet layer.
- **Ruled-line text**: only new text labels created with the Text tool snap (their first line's baseline lands on the nearest ruled line); existing labels never move; Alt (desktop) skips it.
- Unknown `lanes` sub-values and `marks` words from newer files are kept and drawn as the defaults.

### Acceptance criteria (picked items)
296. **Swimlane canvas**: in the Board section the user picks "Lanes" and sees 4 horizontal lanes with a header strip on the left and thin borders; can switch Rows / Columns, choose 2-8 lanes and type lane names, which appear in the headers; nothing on the page moves; the minimap, PNG / SVG export and Library thumbnails show the lanes; old files open unchanged.
297. **Keep inside lanes**: on a Lanes canvas, when the user drops a box (or draws a new one) that crosses a lane border, it slides fully into the lane that holds its centre (if it fits), as part of the same undo step; holding Alt on the desktop or switching "Keep boxes inside lanes" off leaves it where it was dropped.
298. **Notebook canvas**: the user picks "Notebook" and sees ruled lines with a margin line near the left edge and a top margin, like a paper notebook, in the sheet, minimap and export.
299. **Ruled-line text**: on Lined, Notebook and Cornell, a new label placed with the Text tool lands so its first line sits on a ruled line; other canvases unchanged; Alt skips it on the desktop.
300. **Mark strength**: in the Board section the user picks Faint / Normal / Bold and the dots / lines / lane borders get lighter or stronger on screen, in the minimap and in exports; reload keeps it.
301. **Chalk texture**: on Chalkboard the sheet shows a subtle chalk grain; writing feels the same (CSS layer only); exports stay flat.
302. **New-diagram menu**: "+ New diagram" in the Library shows the canvas types (with previews) and the board styles; the new diagram opens with the chosen canvas and board; the last choice is preselected next time.
303. **Slides**: in present mode (Alt+Z, or palette "Present pages") → / PageDown / Space go to the next page and ← / PageUp to the previous one, each page zoomed to fit its content; ‹ › buttons and "2 / 5" show on screen for the tablet; Esc leaves present mode.
304. **Logo in palette**: typing "kafka" in Ctrl+K lists "Logo: Apache Kafka"; Enter inserts it with its name; the palette has a single "Bigger text" entry.
305. **Logo name toggle**: with a logo box selected the options panel shows "Name: Show / Hide"; Hide removes its name label, Show adds it back under the box; one undo step each.

### Round 12 result (2026-11-28)
All 10 picked items built (#296-#305). Sonnet agents in parallel worktrees: lanes + notebook + mark strength (foundation), new-diagram chooser, slides, logo palette + name toggle, chalk texture; then lane fitting + ruled text on top. Commits b1be080..f2559c0 (cherry-picked; one conflict in useDocuments blankDocument and one in the sheet-layer JSX, resolved by union). The UI job's round 7 (logo dialog polish) was merged in (f47996f).

Independent Opus review: 0 high, 2 medium (exports / thumbnails cropped the lane headers and names; File panel "New" copied lane names), 7 low (lane names shortened without a lossy flag; `lanes` saved after switching away; Space conflicted with Space-pan in present mode and held keys re-fitted; per-frame marks blending in renderAll; logo name labels matched by group; double-click Text did not snap to the ruled line; "New diagram here" ignored the remembered choice). All fixed in 3a40a3d; Space is no longer a slide key. Not fixed: fractional lane tile sizes (1500/7) may drift a few units on screen on a 3000-unit sheet (device check). Walk (headless Chromium, desktop 1440x900 and tablet 1280x800): palette did not find a logo when typing its own row label; the chooser previews were 20 px (a library icon rule); both fixed in f2559c0. Screenshots: docs/ui-shots/2026-11-28-r12/ (script scripts/round12-shots.cjs).

Decisions added: `lanes` is written only while the canvas is Lanes (or the canvas word is unknown); names stay in memory for the session, so switching back restores them until reload. Notebook keeps ruled lines above its header line (y 96) instead of a blank top margin. Slides respect a locked zoom (no fit). Logo name label = text equal to the brand name whose centre is inside the box.

Canvas work status: **in progress**. Built so far: board styles, Grid / Isometric / Cornell / Lanes / Notebook, mark strength, chalk texture, logo library, new-diagram chooser, lane fitting, ruled text. Next canvas candidates: fixed page sizes #306 (own round), slide frame guides #307, per-lane tints #308, lane header editing on the canvas #309, dark UI chrome #311 (UI job), export one PNG per page #325.

Follow-ups:
- Lane fitting is not applied to quick-create boxes, palette / template inserts, paste or resize.
- Tablet: lane name fields, stepper and the slide ‹ › control need the device; chalk grain at tablet DPR and zoom.
- Ctrl+N / File panel "New" still copy the current page style (not the chooser's remembered choice).

## Round 13 — 2026-11-28 (branch desktop-20x) — pages focus starts

Kaif's new focus: PAGES (page sizes / orientation, vertical scroll layout), a black chalkboard shade, collapsible menu sections and a Drive backup / restore. Pages are a multi-round change. **Round A (this round)**: page size model + picker + sheet-unit scaling + page-size exports + fit page; backup and restore; black chalk; collapsible menu. **Round B (next)**: vertical scroll layout (#337, in progress: design decided below, no code yet).

### The current page model (recorded before changing it)
- One sheet per page, all pages of a diagram share it. Width `SHEET_WIDTH` 2500 (constant, src/viewport.ts); height starts at 1500 (`SHEET_MIN_HEIGHT`) and grows in 500 steps up to 3000 (`nextSheetHeight`, src/sheetGrowth.ts) when ink ends within 200 units of the bottom; saved as `page.sheetHeight` (2000 / 2500 / 3000 only, never shrinks).
- Workspace = sheet + 5% margin on each side (`workspaceBoundsFor`); every pointer point, move, paste, insert and resize is clamped to it (`workspaceBoundsRef` in App.tsx). The desk is the area outside; `clampViewportToSheet` / `rubberBandViewport` keep the sheet reachable with a desk margin in px.
- Pages: up to 50 (`MAX_PAGES`, src/pages.ts), one at a time, page strip (src/app/PageControls.tsx) and page overview (PageOverview.tsx); each page holds its own items and undo history; page names optional.
- Depends on the sheet size: sheet CSS layer (marks, chalk grain; `style={{ width: SHEET_WIDTH, height: sheetHeight }}` in App.tsx), minimap / page overview geometry, history-cache clip, sheet outline, Cornell (cue column 28% of 2500, header y 160, summary y 1200), lanes (rows split the first 1500 units and repeat, columns split 2500), Notebook margin x 160, ruled-line text, lane fitting, grid snap, `getInitialViewport` (top 1500 units), thumbnails / PNG / SVG / Copy as PNG (`getContentBounds(items, { width: SHEET_WIDTH, height })`), NotebookLM / Drive PDF (crop to content on white), Mermaid / Excalidraw (coordinates only), tidy layout bounds.
- Touch: two-finger pinch zoom, three-finger pan, pen draws; no one-finger scroll.

### Decisions (Kaif can reverse any of these)
- **Page size is per diagram** (all pages share it, like the existing one-size-per-diagram rule, the canvas type and the board style). Per-page sizes would complicate the page strip, slides, minimap and the coming vertical scroll layout for little gain; it can be added later as an override.
- **Units**: the current page keeps 2500 × 1500 (growing to 3000). Paper sizes use about 150 units per inch so pen and text sizes stay as they are: A4 1240 × 1754, A5 874 × 1240, US Letter 1275 × 1650, Wide (HLD) 3500 × 2000, Slide 16:9 1920 × 1080, Slide 4:3 1600 × 1200, Tall study page 1400 × 4200, Custom 600-5000 × 600-6000 (steps of 10). Paper sizes have a portrait / landscape choice (A4 / A5 / Letter default portrait, slides and Wide landscape).
- **Only the current (default) page grows**. A chosen size is a fixed sheet, like paper.
- **Never cut content**: when the chosen size is smaller than the content on any page, the sheet is kept large enough to hold the content (per axis, rounded up) and the picker says so ("Content is outside A4 — the page stays larger until you move it"). Nothing moves; coordinates are never rebased.
- **Saved format** (additive, version unchanged): page `size` (word: 'a4' | 'a5' | 'letter' | 'wide' | 'slide' | 'slide43' | 'tall' | 'custom'; missing = today's page), page `orient` ('portrait' | 'landscape', written only when it differs from the size's default), page `width` / `height` (numbers, only with `size: 'custom'`). Unknown size words are kept and drawn as today's page; invalid values mark the parse lossy.
- **Vertical scroll layout (round B)**: pages stacked in one column with a gap and a page-break line, each page keeping its own coordinates and items (a per-page y offset at draw and hit-test time only), rather than one tall growing sheet, because a stack keeps the page model, page strip, undo per page, slides and exports unchanged and a tall sheet would break the 3000 max height and the one-history-per-page model. Scrolling: mouse wheel / trackpad on the desktop; on the tablet three-finger pan as today (no one-finger scroll so the pen is never fought). Not built this round.
- **Backup file**: `InkPad-backup-<date>.inkpadbackup`, a plain zip (stored, no compression; reader also accepts deflate where the browser has DecompressionStream) holding `manifest.json` (format 'inkpad-backup', version 1, date, source storage, counts, folder tree, per diagram: path, title, stars, updatedAt, original raw text kept) and one `.inkpad` file per diagram under its folder path. Readable by a person (rename to .zip), by older InkPad (the .inkpad files import one by one) and by newer InkPad (unknown manifest keys ignored).

### User journeys walked (friction found)
1. Interview prep on A4 notes: the page is a wide 2500 × 1500 board; printing or exporting for A4 crops or shrinks oddly; there is no portrait page.
2. Presenting: a slide-shaped page is not possible, so present-mode pages do not match a 16:9 screen; content spills off the slide.
3. Big HLD on the laptop: the page is too narrow for a wide system map; the page only grows down.
4. Long study notes on the tablet: the page stops at 3000; the next page is a separate one (vertical scroll is round B).
5. Switching tablet ↔ laptop: the page size has to look the same on both; the picker has to be on both.
6. Starting a diagram: the new-diagram chooser has board and canvas but no page size.
7. Exporting a multi-page diagram for print: the PDF is cropped to content, not page-sized.
8. Chalkboard fans: only the green board; a black board is the classroom look Kaif asked for.
9. The hamburger menu Board section is always fully open and pushes other rows off screen, especially on the tablet.
10. Data safety: Drive data deleted or damaged = gone; no backup of the whole library and no way to rebuild it.

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 326 | Page size model: per diagram size word, dynamic sheet width/height, bounds, minimap, sheet layer, exports, thumbnails (was #306) | Only one page shape | everyone printing / presenting, often | high | high (sheet size was global) | L | **picked** |
| 327 | Page size picker with previews (menu Page section, tablet menu, palette, new-diagram chooser) | Size has no UI | everyone | high | low | M | **picked** |
| 328 | Sheet-unit features scale with the page size (Cornell, lanes, notebook, ruled text, lane fit, marks in minimap / SVG) | Marks would sit in the wrong place on A4 | canvas-type users | high (correctness) | medium | M | **picked** (with #326) |
| 329 | Never cut content when shrinking the page (keep larger + notice) | Fear of losing drawings | anyone switching size | high (safety) | low | S | **picked** (with #326) |
| 330 | Fit page to screen (Shift+3 / palette / zoom menu) and slides fit the whole page on slide sizes | Finding the page edges, slides off-screen | everyone, often | medium-high | low | S | **picked** |
| 331 | Page-sized PDF export (each page one PDF page at its paper size, full sheet, board or white) | Printing on A4 | print users, sometimes | medium-high | medium | M | **picked** |
| 332 | Black chalkboard shade (Green / Black swatches inside Chalkboard) | Only a green board | Kaif, dark-board users | medium | low | S | **picked** |
| 333 | Collapsible menu sections (Board, Page, Preferences) with summary, remembered per device | Menu too long | everyone, every menu open | medium | low | S-M | **picked** |
| 334 | Back up library (zip + manifest, or folder on this device), progress, verify, report | Drive loss is unrecoverable | everyone with important diagrams | very high (safety) | low (read-only on source) | M | **picked** |
| 335 | Restore from backup (preview, target storage, conflict rules, idempotent, report) | Rebuild lost data | rare but critical | very high | medium (writes) | M | **picked** |
| 336 | Last backup reminder in the Storage panel | Forgetting to back up | everyone | medium | low | S | **picked** (with #334) |
| 337 | Vertical scroll layout (stacked pages, wheel scroll, page breaks, culling) | Long notes split into pages | tablet note takers | high | high (render, hit test, viewport) | L | **in progress** (round B; design decided above) |
| 338 | Page numbers and names on the page breaks (scroll view) | Orientation in long scroll | scroll users | medium | low | S | idea (round B) |
| 339 | Export one PNG per page (zip) (was #325) | Share a deck | sometimes | medium | low (zip writer from #334) | S | idea (next; zip writer now exists) |
| 340 | Slide frame guides on the default page (was #307) | Fit content to a slide | presenters | medium | low | S | idea (Slide size covers most of it) |
| 341 | Templates per page size (A4 study sheet, slide title page) | Blank start | sometimes | low-medium | low | M | idea |
| 342 | Move selection to another page (exists: moveToPage.ts) — page-size aware drop | Content off a smaller page | sometimes | low | low | S | idea |
| 343 | Per-page size override | Mixed notebooks | rare | low | high (format, strip, scroll) | L | skipped (per diagram decided) |
| 344 | Horizontal page scroll (pages side by side) | Like Samsung Notes horizontal | rare for diagrams | low | high | L | skipped (vertical first) |
| 345 | Infinite board mode (was #314) | Huge boards | sometimes | medium | high | L | skipped (workspace bounds rule; Wide size covers it) |
| 346 | Print dialog (window.print with page CSS) | Printing | rare | low | medium (browser differences) | M | skipped (page PDF does it) |
| 347 | Slate blue chalk shade | More choice | rare | low | low | S | skipped (green + black is enough; contrast checks first) |
| 348 | Automatic scheduled backup to a device folder | Forgetting | everyone | medium | medium (permissions, background) | M | idea (reminder first; no server upload ever) |
| 349 | Backup a single folder | Partial backup | sometimes | low-medium | low | S | idea |
| 350 | Restore preview diff per diagram (thumbnails) | Choosing what to restore | rare | low | medium | M | idea |
| 351 | Ctrl+N / File panel "New" use the remembered new-diagram choice (round 12 follow-up) | New diagram inconsistent | desktop | medium | low | S | idea |
| 352 | Lane fitting for quick-create, inserts, paste, resize (round 12 follow-up) | Boxes drift | lanes users | low-medium | low | S | idea |
| 353 | Paper margins guide (printable area) on A4 / Letter | Print cut-off | print users | low | low | S | idea |
| 354 | Page size in Library cards (A4 / Slide badge) | Finding slide decks | sometimes | low | low | S | idea |
| 355 | Custom sheet colour (was #312) | Personal paper | rare | low | low | S | idea |

### Acceptance criteria (picked items)
326. **Page sizes**: the user can give a diagram an A4, A5, Letter, Wide, Slide 16:9, Slide 4:3, Tall or Custom page and sees the sheet take that shape on screen, in the minimap, page overview, Library thumbnail and PNG / SVG export; all pages of the diagram share it; drawing, shapes, connectors, text, code blocks, snapping, selection, undo and the workspace margin work as before; a diagram with no size opens and re-saves unchanged; reload keeps the size; writing feels the same (benchmark recorded).
327. **Picker**: in the menu (desktop sheet and tablet menu) a Page section shows preview tiles for each size, a Portrait / Landscape switch (paper sizes), and Custom width / height fields; the command palette lists "Page size: A4" etc.; the new-diagram chooser offers the page size; the current size is marked.
328. **Scaling**: on every size, Cornell's cue column stays at 28% of the width, its summary line 300 units above the bottom of the first page height, lanes split the page's width / height, notebook margin and ruled text line up, lane fitting and grid snap use the page's sheet; minimap and SVG marks match the screen.
329. **No cut-off**: switching to a size smaller than the content keeps everything visible and editable (the sheet stays larger on that axis) and the picker shows a short notice; nothing moves.
330. **Fit page**: Shift+3 (desktop), the zoom menu and the palette "Fit page" show the whole page; in present mode on a Slide page each page is fitted whole (not to its content).
331. **Page PDF**: in the export dialog "PDF (pages)" saves one PDF with one page per diagram page at the page's shape (A4 pages are A4), the whole sheet with its board background (or white).
332. **Black chalk**: in Board → Chalkboard the user sees Green / Black shade swatches; Black gives a near-black board with the same chalk ink and grain; the palette lists "Board: Chalkboard black"; exports, minimap, thumbnails, pen swatches and logos work; old green chalk files are unchanged.
333. **Collapsible sections**: Board, Page and Preferences sections have a header row with a chevron; tapping / Enter / Space folds them; a folded section shows a summary ("Chalkboard · Grid"); the state is remembered on the device; Board is open the first time; menu search finds and opens items in folded sections; 44 px headers on the tablet.
334. **Backup**: Storage panel (and palette) "Back up library" saves `InkPad-backup-<date>.inkpadbackup` with every folder and diagram of the current storage, showing "n of N"; the result says how many diagrams and folders were saved and lists any that failed; the backup is read back and checked before success is shown; "Back up to a folder on this device" writes the same tree as .inkpad files where the browser allows; nothing in the source storage changes; the panel shows when the last backup was made.
335. **Restore**: "Restore from backup" picks a backup file (or folder), shows how many folders and diagrams it holds and which already exist, lets the user pick the target storage and Skip existing / Keep both / Overwrite if newer, then restores with progress and a final report; running it twice with Skip adds nothing; nothing is deleted; diagrams from a newer InkPad are refused with a clear message and stay in the backup.

### Round 13 result (2026-11-28, recorded by round 14)
Round 13 ended without writing this section; recorded from the commits (6bb2c97..48f6d45) and the project-context entries.
- Done: #326 page sizes (212208b, 96964ab), #327 picker (fe31d11), #328 sheet-unit scaling, #329 never cut content, #330 Fit page (Shift+3), #331 page-sized PDF (bbdab12), #332 black chalk (f14be09), #333 collapsible sections (fe31d11), #334 / #335 / #336 backup, restore, last-backup text (0abd83a, data-safety review fixes 4034778).
- In progress: #337 vertical scroll layout (design decided, no code) → round 14.
- Checks recorded by round 13: npm test 2139 / 0 fail after the picker; 2186 / 0 at the round 14 baseline (48f6d45); build ok. Not verified: real Drive, real folder pickers, tablet touch, S Pen.

## Round 14 — 2026-11-29 (branch desktop-20x) — pages focus, part B (vertical scroll)

### User journeys walked (friction found, on top of round 13)
1. Long study notes on the tablet (Tall / A4 pages): every page is its own screen; reading back means tapping the strip page by page, and the previous page is never visible while writing the next one.
2. Laptop review of a 6-page LLD: the wheel stops at the page bottom; PageDown jumps but loses the sense of where you are.
3. Printing A4 notes: ink drawn to the very edge is cut by the printer; there is no hint of the printable area.
4. Sharing a slide deck page by page (chat, slides tool): only one PNG at a time, or a PDF.
5. Library: an A4 notebook, a 16:9 deck and a wide HLD look the same in the list until opened.
6. Reading a scroll of pages zoomed to the page width: Fit page fits the whole page (too small on a tall page); there is no "fit width".
7. Desktop: Ctrl+N / File "New" ignore the board / canvas / page chosen in the new-diagram chooser (round 12 follow-up).
8. Data safety: backing up one folder (an interview-prep folder before a cleanup) means backing up everything.
9. Lanes: pasted boxes, inserted shapes and quick-create boxes can still sit across a lane border (round 12 follow-up #352).

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 337 | Vertical scroll layout (pages stacked in one column, wheel / three-finger scroll, pen or click on another page makes it active) | Long notes split into separate screens | tablet note takers, laptop reviewers, often | high | high (render, viewport) | L | **picked** (design below) |
| 356 | Layout picker: Separate pages / Vertical scroll in both menus' Page section, palette, new-diagram chooser (remembered) | The layout needs a place | everyone using it | high (discoverability) | low | S | **picked** |
| 338 | Page breaks with page number + name in the scroll view; a short "Page 3 of 7" pill while the page changes by scrolling | Where am I in a long scroll | scroll users | medium | low | S | **picked** |
| 357 | Fit width (Shift+4, zoom menu, palette): page width fills the window, top of the view kept | Reading / writing a scroll at full width | everyone, often | medium | low | S | **picked** |
| 339 | Export one PNG per page (zip of page-1.png ...) in the export dialog | Sharing a deck page by page | presenters, sometimes | medium | low (zip writer exists) | S | **picked** |
| 354 | Page size / layout badge on Library cards ("A4", "Slide 16:9", "Scroll") | Finding decks and notebooks | sometimes | low-medium | low | S | **picked** |
| 353 | Print margin guide on paper sizes (A4 / A5 / Letter): faint dashed inset 0.5 in (75 units), screen only, switch per device | Ink cut off when printed | print users | low-medium | low | S | **picked** |
| 351 | Ctrl+N / File panel "New" use the remembered new-diagram choice | New diagrams start inconsistently | desktop | medium | low | S | **picked** |
| 349 | Back up one folder (zip of the folder subtree, same format) | Partial backup before a cleanup | sometimes | medium (safety) | low (read-only) | S | **picked** |
| 352 | Lane fitting for paste, inserts and quick-create boxes | Boxes across lane borders | lanes users | low-medium | low | S | **picked** |
| 358 | Tall single growing sheet instead of a stack | Continuous notes | — | — | high (3000 max height, one history per page) | L | skipped (stack chosen in round 13) |
| 359 | One-finger scroll on the tablet in scroll layout | Scrolling by finger | tablet | medium | high (fights the pen, palm) | M | skipped: three-finger pan stays; the existing "One-finger pan" switch still works |
| 360 | Draw across a page break (one stroke on two pages) | Writing over the gap | rare | low | high (items belong to one page) | M | skipped: a stroke stays on the page it started on |
| 361 | Connectors between pages | Linking pages | rare | low | high (format) | L | skipped |
| 362 | Minimap of the whole stack | Overview of all pages | scroll users | medium | medium | M | idea (page overview already shows all pages) |
| 363 | Horizontal page scroll | Samsung Notes style | rare | low | high | L | skipped (#344) |
| 364 | Insert page before this one | Adding a cover page | sometimes | low | low | S | idea |
| 365 | Scroll layout in present mode (continuous) | Presenting a scroll | rare | low | medium | M | skipped: present mode shows one page at a time in both layouts |
| 366 | Export the whole scroll as one tall PNG | Sharing notes as one image | sometimes | medium | medium (huge canvas) | M | idea |
| 367 | Page number footer in the page PDF | Printed notes | sometimes | low | low | S | idea |
| 368 | Selection moved across a page break goes to that page | Moving content between pages | sometimes | medium | high (drag clamp, history of two pages) | M | idea (Move to page exists) |
| 369 | Scroll to the page of a find match in scroll layout | Find in long notes | sometimes | medium | low | S | covered by #337 (goToPage keeps the view, so the match page scrolls in) |
| 370 | Slide frame guides on the standard page (#340) | Fit to a slide | presenters | low | low | S | idea (Slide size covers it) |
| 371 | Per-page tint / sheet colour | Section colours | rare | low | medium | M | idea |
| 372 | Backup reminder after N days (badge on the menu) | Forgetting backups | everyone | medium | low | S | idea (panel text exists) |
| 373 | Templates per page size (#341) | Blank start | sometimes | low | low | M | idea |
| 374 | Tablet pen gestures: scribble to erase | Faster erase | tablet | medium | high (pen code) | M | idea (pen code untouched this round) |

### Decisions (Kaif can reverse any of these)
- **Vertical scroll = active page + neighbour pages drawn around it.** Every page keeps its own coordinates, items and undo history. The live coordinate system is the active page's; page j is drawn at y offset (j - active) × stride, stride = sheet height + gap, gap = the workspace's top and bottom margins + 48 units (so drawable margins of neighbours never overlap). Only pages that intersect the view are drawn (culling), and they are drawn into the same saved page picture as the active page, so a pen stroke costs exactly what it costs today.
- **Which page is active**: when a scroll / pinch / pan settles (wheel, three-finger pan, keys, zoom buttons), the page under the centre of the view becomes active; the view is shifted by the stride so nothing moves on screen. A pen or mouse press on another page makes that page active first and then the press works normally (the stroke is not lost). Becoming active ends a selection on the old page, like changing pages today.
- **Unchanged**: hit testing, selection, eraser, connectors and snapping work on the active page only; a stroke started on a page is clamped to that page's workspace; minimap shows the active page; present mode shows one page at a time; exports are per page as today; page strip / overview / PageUp / PageDown jump to a page at the same place in it (in scroll layout that reads as scrolling to it).
- **Saved format**: page `layout: 'scroll'` (missing = separate pages). Unknown layout words are kept and treated as separate pages; a non-string value marks the parse lossy. Version stays 1. Layout is per diagram (like page size), not an undo step, autosaved.
- **Print margin guide** and per-device switches are not saved in the diagram.

### Acceptance criteria (picked items)
337. **Vertical scroll**: with Layout → Vertical scroll the user sees the diagram's pages one under another with a desk gap; the mouse wheel / trackpad (desktop) and three-finger pan (tablet) scroll through them; writing with the pen on any visible page writes on that page; pinch zoom, Raw mode and writing feel unchanged (benchmark recorded); undo / redo affect the page last written on; add / duplicate / delete / reorder pages update the stack; reload keeps the layout; a file without `layout` opens and re-saves unchanged.
356. **Layout picker**: the Page section (desktop menu sheet and tablet menu) has a Separate pages / Vertical scroll switch with the current one marked; the folded Page section summary shows it ("A4 portrait · Scroll"); the palette lists "Page layout: Vertical scroll" / "Page layout: Separate pages"; the new-diagram chooser offers it and remembers it.
338. **Page breaks**: in scroll layout each page shows "Page n" (and its name) just above it; when scrolling makes another page active, a short "Page 3 of 7" pill appears and fades.
357. **Fit width**: Shift+4 (desktop), the zoom menu and the palette "Fit width" make the page width fill the window and keep the top of the current view.
339. **PNG per page**: the export dialog has "PNG (each page)" that saves one zip with page-1.png … page-N.png (board background, scale and Transparent options as PNG), named after the diagram.
354. **Library badges**: cards / rows of diagrams with a page size other than the standard one show a small badge with the size ("A4", "Slide 16:9"), and "Scroll" for the scroll layout; the standard page shows none.
353. **Print margins**: on A4, A5 and Letter pages the user can turn on "Print margins" (Page section, palette) and sees a faint dashed rectangle 0.5 in inside the page edge; screen only (not in exports or thumbnails); remembered on the device.
351. **New from keys**: Ctrl+N (desktop) and the File panel "New" create a diagram with the board, theme, canvas, page size and layout last chosen in the new-diagram chooser.
349. **Back up a folder**: the Library folder menu (and the Storage panel backup block when a folder is open) offers "Back up this folder", which saves the same `.inkpadbackup` format holding that folder and its subfolders only; restore works on it like on a full backup.
352. **Lane fit everywhere**: on a Lanes canvas with "Keep boxes inside lanes" on, pasted boxes, inserted shapes / logos and quick-create boxes slide into the lane holding their centre (same undo step); Alt (desktop) skips for paste.

### Round 14 result (2026-11-29)
- Done: #337 vertical scroll layout (5bba2f7, review fixes e1fe1c2, walk fix 46b89c7), #356 layout picker (5bba2f7), #338 page breaks + page pill (5bba2f7), #357 Fit width (794c27e, cover-limit floor e1fe1c2), #339 PNG per page zip (232d463), #354 Library badges (a731578), #353 print margins (022c66a), #351 Ctrl+N / File New remembered choice (5ee671b), #349 back up one folder (c24f484), #352 lane fit for paste / inserts / quick-create (1b36abf).
- Pages focus: the round 13 / 14 page plan is complete (sizes, picker, scaling, page PDF, scroll layout). Remaining page ideas stay "idea": #362 stack minimap, #364 insert page before, #366 whole scroll as one PNG, #367 page numbers in the page PDF, #368 drag across a page break.
- Decisions taken while building: the active page copy of the sheet also sits in the stack layer (no gap during a switch); a pen / mouse press pins the pressed page until the next real view change (palm-on-glass retries must not move undo to another page); Fit width may zoom below the standard page's cover limit until the next zoom-in reaches it; lane fit also applies to Ctrl+D duplicate, templates and Mermaid / Excalidraw imports (they share the paste path); a folder backup keeps full folder paths and does not update "Last backup"; a backup now flushes the open diagram first and lists diagrams with changes not yet on Drive as failed.
- Known / not done: right-click does not switch pages in scroll layout (context menu acts on the active page); neighbour pages that scroll into view stay blank until the gesture settles (same as the active page's edges today); badges appear after a diagram's next save; Alt cannot be held with keyboard Ctrl+V (Ctrl+Alt+V is paste style), so the paste Alt-skip works from the right-click Paste.

## Round 15 — 2026-11-29 (branch desktop-20x) — back to the normal mix, page follow-ups first

The round 13 / 14 page plan is done (sizes, picker, scaling, page PDF, vertical scroll), so this round returns to the normal mix as the round prompt says. Page follow-ups still lead because they finish journeys the scroll layout opened (round 14 known issues and idea rows).

### User journeys walked (friction found, on top of round 14)
1. Adding a cover or a "Requirements" page in front of an existing page: only "add after" exists; the new page then has to be dragged in the overview.
2. A 12-page study notebook: getting to page 9 means the strip arrows or the overview; the palette cannot jump to a page by number or name.
3. Scroll layout on the laptop: right-clicking a box on the page below opens the context menu for the active page (round 14 known issue), so "Duplicate" or "Delete" acts on nothing or on the wrong page.
4. Scroll layout: renaming a page means opening the overview; the page label above each page is right there.
5. Printing A4 notes as the page PDF: the printed pages have no page numbers, so a dropped stack cannot be put back in order.
6. Sharing scroll notes in a chat: PNG (each page) gives a zip; most chat apps want one image.
7. Lanes canvas: four lanes look alike at a glance; the lane borders are thin; renaming a lane means opening the menu.
8. Data safety: the last-backup line is inside the Storage panel, which nobody opens unless something is wrong; a library that has never been backed up shows nothing anywhere.
9. Interview prep on the tablet: every mock interview starts on a blank page and the user writes the same four page headings (Requirements, API and data, High-level design, Deep dive) by hand; the single-page "Interview board" template exists but puts everything on one page.
10. Checked and already covered (no work): Alt while dragging skips guides and grid (desktopInput snappingSuspended), size readout while resizing (sizeReadoutRef), laser pointer exists.

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 375 | Insert page before this one (was #364): palette, page overview, desktop right-click on the page chip | Cover / first pages need drag | note takers, sometimes | medium | low | S | **picked** |
| 376 | Go to page: palette rows "Go to page n · name" for every page, numbers and names searchable | Jumping in long notebooks | everyone with many pages, often | medium | low | S | **picked** |
| 377 | Right-click / long-press context menu on another visible page in scroll layout switches to that page first (round 14 known issue) | Context menu acts on the wrong page | scroll users on desktop, often | medium (correctness) | low-medium (pointer path) | S | **picked** |
| 378 | Page numbers (and diagram title) footer option in the page PDF (was #367) | Printed stacks lose order | print users | medium | low | S | **picked** |
| 379 | Export the whole diagram as one tall PNG, pages stacked with a gap (was #366) | One image for chat | scroll users, sometimes | medium | medium (huge canvas: cap and scale down) | M | **picked** |
| 380 | Backup reminder in the hamburger menu: line + dot when the last backup of this storage is older than 14 days or missing, "Back up now" / "Later" (7-day snooze) (was #372) | Backups are forgotten | everyone with Drive data | high (safety) | low | S | **picked** |
| 381 | Per-lane tints (was #308): optional alternating faint lane bands, board-aware, saved as lanes `tint` | Lanes look alike | lanes users | low-medium | medium (new saved field) | S-M | **picked** |
| 382 | Rename by double-click on the canvas (desktop): page labels in scroll layout and lane headers (was #309) | Renaming hides in menus | desktop, sometimes | medium | low (DOM labels, desktop only) | S | **picked** |
| 383 | Interview notebook starter: the new-diagram chooser can start a 4-page diagram with named pages (Requirements, API and data, High-level design, Deep dive) and a heading on each | Same headings written every mock interview | interview prep, often | medium-high | low (ordinary items, named pages) | M | **picked** |
| 384 | Study notebook starter (A4 portrait, scroll layout, Lined, page 1 named "Contents") | Starting long notes | students | low-medium | low | S | **picked** (with #383, same chooser row) |
| 385 | Minimap of the whole stack (was #362) | Overview of all pages in scroll | scroll users | medium | medium (minimap geometry) | M | idea (overview + go-to-page cover it) |
| 386 | Drag a selection across a page break moves it to that page (was #368) | Moving content between pages | sometimes | medium | high | M | idea |
| 387 | Neighbour pages drawn during a pan, not only after it settles | Blank strips while panning in scroll | tablet scroll users | medium | high (pen frame cost) | M | skipped this round: pen performance rule; needs the saved-picture-margin experiment first |
| 388 | Arrowhead kinds per end (was #251) | Sequence / ER ends | LLD users, sometimes | medium | medium-high | M | idea (next mix round) |
| 389 | Obstacle-avoiding connector routing (#318) | Busy diagrams | often | high | high | L | idea |
| 390 | Tidy my diagram (#319) | Messy boards | sometimes | medium | medium | M | idea |
| 391 | Custom sheet colour (#355) | Personal paper | rare | low | low | S | idea |
| 392 | Restore preview with thumbnails (#350) | Choosing what to restore | rare | low | medium | M | idea |
| 393 | Automatic backup to a device folder (#348) | Forgetting | everyone | medium | medium | M | idea (reminder first, this round) |
| 394 | Library badge computed on open, not only after the next save (round 14 known issue) | Old diagrams show no badge | sometimes | low | low | S | idea |
| 395 | Scribble to erase (#374) | Faster erase | tablet | medium | high (pen code) | M | idea |
| 396 | Insert table (#256) | Comparison tables in design notes | sometimes | medium | medium-high | L | idea |
| 397 | Images on the canvas (#253) | Screenshots in notes | sometimes | medium | high (new kind, Drive size) | L | idea |
| 398 | Version history per diagram (#255) | Undo after closing | rare | medium | high | L | idea |
| 399 | Page number in the PNG (each page) file names already; stamp a footer too | Ordered images | rare | low | low | S | skipped: file names carry the number |
| 400 | Present mode continuous scroll (#365) | Presenting a scroll | rare | low | medium | M | skipped (one page at a time stays) |
| 401 | Lane header editing on the tablet by pen tap | Renaming on tablet | tablet lanes users | low | medium (pen taps over the header would fight writing) | S | skipped: tablet keeps the menu field |
| 402 | Per-page sheet tint (#371) | Section colours | rare | low | medium | M | idea |

### Decisions (Kaif can reverse any of these)
- Go to page lives in the command palette (one row per page) rather than a new dialog; the page strip and overview stay the other ways.
- Rename on the canvas is desktop (mouse double-click) only; on the tablet a pen tap on a label must never take a stroke away, so the overview / menu stay the tablet way.
- The tall PNG is capped (longest side 16384 px and 16 million pixels, lowered from 40 million after review: iPad Safari canvas limit; one retry at half size); past the cap it is scaled down and the dialog says so.
- The backup reminder never uploads or backs up by itself: it only offers the existing backup action. Snooze is per device and per storage (localStorage, try/catch).
- Lane tints are saved as an optional lanes field `tint: true` (missing = no tint, as today); a non-boolean value marks the parse lossy and is dropped on write like other invalid lane fields. Tints are drawn on the cheap sheet CSS layer, not per stroke.
- Notebook starters create ordinary named pages and ordinary text items (no new item kind); a starter is one row in the new-diagram chooser and is not remembered as the default choice.

### Acceptance criteria (picked items)
375. The user can add a page in front of the current one from the palette ("Insert page before this one"), from the page overview and (desktop) from the page chip's right-click menu, and sees the new blank page shown, the old page now numbered one higher, names and undo histories kept; it is disabled at 50 pages.
376. Typing "page 7" or a page's name in the palette lists "Go to page 7 · Name"; choosing it shows that page (in scroll layout it scrolls there).
377. In scroll layout, right-clicking (or long-pressing with a finger, if that opens the menu today) on an item on another visible page makes that page active first, then the menu acts on what was pressed; the view does not jump.
378. The export dialog's "PDF (pages)" has a "Page numbers" switch (remembered on the device); on, each PDF page has "n / N" (and the diagram title) small in the bottom margin, in the board's ink colour or grey on white; off, the PDF is as before.
379. For a diagram with two or more pages the export dialog offers "PNG (all pages, one image)": pages stacked top to bottom with a gap, board background (or Transparent), the same scale choices; very large results are scaled down and the dialog says "scaled to fit".
380. When this storage has diagrams and the last backup is older than 14 days (or there is none), the hamburger menu (desktop sheet and tablet menu) shows a small notice "Last backup 15 days ago" / "Never backed up" with "Back up now" (opens the existing backup) and "Later" (hides it for 7 days on this device), and the menu button shows a dot; nothing is uploaded or backed up by itself.
381. On a Lanes canvas the Lanes controls have a "Tint lanes" switch; on, every other lane gets a faint band that reads on light, dark and both chalk boards, also in the minimap and PNG / SVG exports; old lanes diagrams look as before; reload keeps it.
382. Desktop: double-clicking the "Page n · name" label in scroll layout, or a lane header on a Lanes canvas, opens a small inline name field; Enter saves, Escape cancels; the name autosaves; tablet behaviour unchanged.
383. The new-diagram chooser has a "Notebook" row with "Interview (4 pages)" and "Study notes (A4, scroll)"; choosing one creates a diagram with the named pages and a heading on each, using the chosen board; it is not remembered as the default for Ctrl+N.
384. (with 383) "Study notes" creates an A4 portrait, Lined, vertical scroll diagram whose first page is named "Contents".

### Round 15 result (2026-11-29)
- Done: #375 insert page before (64e8ec2), #376 go to page rows (64e8ec2), #377 scroll-layout right-click switches page (64e8ec2, pin fix a1020a7), #382 desktop double-click rename of page labels and lane headers (64e8ec2), #378 PDF page numbers (817cfe7), #379 PNG all pages one image (817cfe7, cap / retry / gap fill a1020a7), #381 lane tints (ebfc29c), #380 backup reminder (efb9e60, works before the library is opened e429da8), #383 / #384 notebook starters (efb9e60, open at the page top e429da8).
- Decisions taken while building: insert-before keeps addPage's rule (nothing happens on a blank page, two blank pages in a row are pointless); the desktop page chip right-click opens a one-row menu "Insert page before this one" (no new always-visible button); go-to-page rows replace the old rows that existed only for named pages; the page labels stay pointer-events none (pen untouched) and the double-click is hit-tested in the desktop canvas double-click handler; the PDF footer is drawn into each page picture (the PDF only embeds images), grey on white / board ink on dark boards; the tall PNG keeps blank pages so numbers match, and fills the gaps with the board colour (transparent when Transparent is on); lane tints are the board ink at 5% (light ink 7%) on every other lane, header included; a `tint: false` from a file is dropped quietly (no InkPad wrote it); the reminder counts the open diagram when the library list is not loaded; the Study notes starter forces A4 portrait + Lined + scroll and keeps the chosen board; starters open at Fit width with the page top.
- Known / not done: in the tall PNG the pages are not separated visually on a board background (gap = board colour); a starter on the tablet opens at Fit width, small text until zooming; lane-header rename is desktop only (tablet keeps the menu field); multi-page export tiles are now enabled from a blank page, but single-page PNG / SVG still follow the current page.

## Round 16 — 2026-11-29 (branch desktop-20x) — normal mix: data safety, page follow-ups, desktop flow

The page plan (rounds 13-15) is done, so this round keeps the normal mix. Data safety leads (two items), then page follow-ups that finish journeys rounds 14-15 opened, then desktop flow. Opus planned; Sonnet agents build in parallel worktrees.

### User journeys walked (friction found, on top of round 15)
1. Erased half a diagram by mistake yesterday; it autosaved and undo history is gone after closing. Only a library backup (if one exists) can bring it back, and that restores everything or nothing.
2. Lost one diagram in Drive and wants it back from last week's backup: the restore preview lists counts and conflicts but restores the whole library; there is no way to pick just one diagram or one folder.
3. Laptop: dragging a box to a spot just off screen means drop, pan, pick up again; the same for resizing a big lane box or dragging a connector end to a box out of view, and for a marquee bigger than the view.
4. A4 notes / a slide page: centring a title or a diagram on the page is done by eye (align works only between selected items).
5. Printing pages 3-5 of a 12-page A4 notebook: the page PDF always prints all pages; PNG (each page) zips all.
6. The tall "all pages" PNG on a dark or chalk board: page boundaries disappear (gap = board colour, round 15 known issue).
7. Study notes starter has a "Contents" page, but filling it means typing every page name by hand and keeping it in order.
8. Reusing the Requirements page of one interview in a new diagram: copy all items, make a new diagram, set the same page size / board / canvas, paste.
9. Presenting a design: the chooser has notebook starters but no slide deck starter; every deck starts with a blank 16:9 page and the same five headings.
10. Library: an older diagram that is A4 or Scroll shows no badge until it is saved again (round 14 known issue).
11. Checked and already covered (no work): arrowheads per end (exists), tidy layout (exists), two-finger tap undo (exists), group expansion (exists), find across pages (exists), Open rows in the palette (exist), move to page (exists on both devices).

### Candidates (problem · who/how often · benefit · risk · size · decision)
| # | Idea | User problem | Who / how often | Benefit | Risk | Size | Decision |
|---|---|---|---|---|---|---|---|
| 403 | Edge auto-pan while dragging (move, resize, connector end, marquee) with mouse or pen | Targets just off screen need drop-pan-repick | desktop, often; tablet selection moves sometimes | high | medium (drag paths; never while inking) | M | **picked** |
| 404 | Selective restore: tick folders / diagrams in the restore preview, filter by name | Restoring one lost diagram restores everything | anyone recovering data | high (safety) | medium (restore plan) | M | **picked** |
| 405 | Local version history per diagram: snapshots on this device, "Versions" dialog, Open as a copy (never overwrites) | Autosaved mistakes cannot be undone after closing | everyone, rarely but painfully | high (safety) | medium-high (IndexedDB quota, save path) | M-L | **picked** |
| 406 | Page range for multi-page exports (PDF pages, PNG each page, PNG all pages): All / Current / "2-4, 7" | Printing a few pages | print users, sometimes | medium | low | S-M | **picked** |
| 407 | Insert page list (contents): a text item listing "1. Name" for every page | Typing a contents page by hand | study notes, sometimes | medium | low (ordinary text item) | S | **picked** |
| 408 | Copy this page to a new diagram (same size, board, canvas type, layout) | Reusing a page elsewhere | interview prep, sometimes | medium | medium (new diagram save path) | S-M | **picked** |
| 409 | Page edges in the tall PNG (thin sheet-border line around each page) | Page boundaries vanish on dark boards | scroll users exporting | low-medium | low | S | **picked** |
| 410 | Library badge computed on open, not only after the next save (#394) | Old A4 / scroll diagrams show no badge | sometimes | low | low | S | **picked** |
| 411 | Center on page: selection centred horizontally / vertically / both on the sheet | Centring by eye on A4 / slides | slide and A4 users, often | medium | low | S | **picked** |
| 412 | Slide deck starter (16:9, 5 named pages with headings) in the chooser's Notebook row | Every deck starts blank | presenters, sometimes | medium | low (ordinary items, named pages) | S | **picked** |
| 413 | Minimap of the whole stack (#385) | Scroll overview | scroll users | medium | medium (minimap geometry, redraw cost) | M | idea (overview + go-to-page cover it) |
| 414 | Drag a selection across a page break (#386) | Moving between pages | sometimes | medium | high | M | idea |
| 415 | Automatic backup to a device folder (#393) | Forgetting | everyone | medium | medium (permission prompts each session) | M | idea (reminder exists; versions cover the single-diagram case) |
| 416 | Restore preview with thumbnails (#392) | Choosing what to restore | rare | low | medium | M | idea (selective restore first) |
| 417 | Swimlane-aware Mermaid export (#310) | Lanes lost in Mermaid | rare | low | medium | M | idea |
| 418 | Slide frame guides on the standard page (#370) | Fit to a slide | presenters | low | low | S | idea (Slide size + center on page cover it) |
| 419 | Custom sheet colour (#391) | Personal paper | rare | low | low | S | idea |
| 420 | Per-page sheet tint (#402) | Section colours | rare | low | medium | M | idea |
| 421 | Scribble to erase (#395) | Faster erase | tablet | medium | high (pen code) | M | skipped: pen path untouched this round |
| 422 | Insert table (#396) | Tables in design notes | sometimes | medium | medium-high | L | idea |
| 423 | Images on the canvas (#397) | Screenshots in notes | sometimes | medium | high (new kind, Drive size) | L | idea |
| 424 | Obstacle-avoiding connector routing (#389) | Busy diagrams | often | high | high | L | idea (needs its own round) |
| 425 | Contents list that updates itself when pages change | Stale contents | study notes | low | medium (derived item would break "no derived items") | M | skipped: AGENTS.md forbids derived render artifacts as items; #407 inserts a plain list the user can re-insert |
| 426 | Starters on the tablet open at a readable zoom | Small text at Fit width | tablet | low | low | S | idea (needs the tablet to judge) |
| 427 | Cornell summary quick label (#315) | Writing the summary heading | Cornell users | low | low | S | idea |
| 428 | Move pages between diagrams (cut, not copy) | Splitting a notebook | rare | low | medium-high (deletes from source) | M | skipped: copy (#408) + delete page is safer |

### Decisions (Kaif can reverse any of these)
- Edge auto-pan runs only during edit drags (move, resize, connector end / bend, marquee) with a mouse or a pen; never while drawing ink, erasing or lassoing, and never for touch (touch is pinch / pan). It starts after the pointer has been within 32 px of the canvas edge for 150 ms, speed grows toward the edge (max about 18 px per frame), and it stops when the pointer leaves the band or the drag ends. Workspace bounds still clamp everything.
- Versions are kept only in this browser (IndexedDB), never uploaded. A snapshot is taken when a diagram is opened (its state before this session's edits) and then on save at most every 10 minutes when the content changed; at most 30 versions and 20 MB per diagram, 150 MB in all, oldest dropped first. Restoring never overwrites: "Open as a copy" saves a new diagram "<title> (version <date time>)" next to the original. Versions are keyed by storage kind + document id.
- Selective restore keeps every existing conflict rule; unticked diagrams are reported as "not selected", never touched. Ticking a folder ticks its subtree; a ticked diagram brings its folder path along.
- Page range: one text field ("All" by default) shared by the three multi-page exports; invalid or out-of-range text disables the export with a reason; remembered per session only.
- Insert page list is a plain text item (no live link); it is placed at the view centre of the current page with the default text style.
- Copy page to a new diagram creates the new diagram in the same folder and storage, keeps the page's items, name, size, board, canvas type, lanes settings and layout; the original is untouched; a toast offers "Open".
- Center on page uses the effective sheet of the current page; locked items do not move; it is one undo step.

### Acceptance criteria (picked items)
403. Desktop: dragging a selected box (or a resize handle, a connector end, or a marquee) to the canvas edge and holding there scrolls the view toward that edge; the item keeps following the pointer; releasing drops it where the pointer is; drawing a stroke at the edge never scrolls. Tablet: the same with the pen while moving a selection; fingers unchanged.
404. In the restore preview the user sees the backup's folders and diagrams as a tree with ticks (all ticked), a name filter and All / None; "Restore" brings back only the ticked diagrams (with their folders), the report counts the rest as not selected, and running it twice with Skip makes no duplicates.
405. The user opens "Versions…" (hamburger menu, palette, both devices) and sees this diagram's saved versions newest first (time, pages, items); "Open as a copy" opens a new diagram with that content next to the original, and the original is unchanged.
406. In the export dialog the user types "2-4" in Pages and PDF (pages) gives a 3-page PDF; "Current" gives only the shown page; "9" on a 5-page diagram shows "Pages 1-5 only" and disables the button.
407. The user chooses "Insert page list" (palette, Page section of both menus) and a text item "1. Contents / 2. Requirements / …" appears in view, one line per page, unnamed pages as "Page n".
408. The user chooses "Copy page to a new diagram" (palette, page overview, desktop page chip menu) and sees a toast "Copied to <title> · Open"; the new diagram has the page with the same look; the original diagram is unchanged.
409. The tall PNG on Dark / Chalk boards shows a thin edge around each page; on Clean the edge is the existing sheet border colour; Transparent unchanged.
410. Opening the library after opening an older A4 / scroll diagram shows its badge without saving it again (badge computed from the loaded document, cached).
411. With a selection, "Center on page" (desktop context menu Align, tablet context panel, palette; horizontal, vertical, both) moves it so its bounding box centre is the sheet centre; one Ctrl+Z puts it back.
412. The new-diagram chooser's Notebook row offers "Slide deck (16:9, 5 pages)": Title, Problem, Architecture, Trade-offs, Questions, each with a heading; the chosen board is kept; not remembered for Ctrl+N.

### Round 16 result (2026-11-29)
- Done: #404 selective restore (fdc0b55; pairing fix 678ed83), #405 local version history (ae2cec1; hard cap, quota, rekey, raw lossy text 678ed83), #406 page range (be9e6e0; fail-closed + reset per diagram ef5922c), #409 tall PNG page edges (c8d2195), #412 slide deck starter (a144d1c), #407 insert page list (891ca2e), #410 badge on open (034c743; keyed per storage ef5922c), #408 copy page to a new diagram (8d5faac; folder lookup 678ed83), #403 edge auto-pan (4e43314; arms only after the drag has started, one redraw per frame, stops at the page edge in scroll layout ef5922c), #411 center on page (8e40053).
- Decisions taken while building: edge auto-pan dispatches a synthetic pointermove so the existing drag code runs unchanged; it uses the strict clamp (no rubber band) and blocks the scroll-layout page switch while it runs; the band is the canvas rect (the desktop rail overlaps the right band, fine because the desk is there). Versions skip saves within 10 minutes, ignore `updatedAt` for change detection, are kept when a diagram is deleted (they count toward the hard 150 MB cap and go first), and are skipped when the browser reports storage above 80%; the open diagram's versions are never pruned. Selective restore pairs same-named diagrams over the whole backup, so ticking only some rows never changes which existing diagram a row matches. Page range: empty = All, original page numbers kept in PDF footers and zip names, reset to All when another diagram opens. Copy page title "<title> – <page name or page n>". The deck starter forces Slide 16:9 + separate pages and keeps the board / canvas. Center on page buttons on the panel read "Left–right / Top–bottom / Both" (walk fix).
- Known / not done: edge auto-pan feel with a real mouse and S Pen is unverified (headless only); the versions IndexedDB path, quota behaviour and estimate() were not exercised in a real browser profile beyond the headless walk; the restore preview paragraph counts the whole backup, the summary line counts the selection; a snapshot already being written during a rename can still land under the old key (healed by the next open / save).
