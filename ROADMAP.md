# InkPad roadmap

**Status note (2026-11-29, handoff):** this file was written in the first weeks of the project and is now mostly history. The live backlog with sizes, risks, decisions and acceptance criteria is `docs/feature-backlog.md`; the current state and open decisions are in `docs/HANDOFF.md` section 12. This file keeps the original numbered list with its present status so nothing from it is lost.

Tablet first: the Galaxy Tab S9 FE+ with S Pen is the main target. Desktop mode (mouse and keyboard) has existed since 2026-11-19.

## Original items and where they stand

| # | Item | Status 2026-11-29 |
|---|---|---|
| 1 | Loading indicator when switching to a diagram that is not cached (Drive) | Open. No indicator found in the code. |
| 2 | Privacy policy page (Google sign-in limited to about 100 test users until it exists) | Open. Needed before wider sharing. |
| 3 | Verify built features on the tablet and with a real Google account | Open, and the list has grown: see HANDOFF section 11 and the manual checklists in `project-context.md`. |
| 4 | HLD shapes (database, queue, service) | Done, and extended (user, browser, cache, load balancer, CDN, gateway and more). Tech logo library added in round 11. |
| 5 | HLD and LLD documents | Partly: diagram templates, notebook starters (Interview, Study notes, Slide deck), user templates. No separate document type. |
| 6 | Duplicate and delete | Done (desktop keys, context menu, tablet buttons). Re-check on the tablet. |
| 7 | Copy and paste | Done, including system paste and style paste. |
| 8 | Box fill colour | Done. |
| 9 | Resize a text label's font, four fonts | Done. SVG export embeds fonts (`fontEmbed.ts`). |
| 10 | Hold-to-straighten for circles and ellipses | Done. Needs S Pen check; tilt not kept. |
| 11 | Move a folder into another folder | Done (`moveFolder`). |
| 12 | Real search | Done: library search, find and replace across pages, palette. |
| 13 | Multiple sheets per diagram and page sizes | Done: up to 50 pages, per-diagram page sizes (A4, A5, Letter, 16:9, 4:3, wide, tall, custom), Vertical scroll layout (rounds 13-15). |
| 14 | PDF export | Done: page-sized PDF with optional page numbers; NotebookLM PDF. |
| 15 | Mermaid and PlantUML export | Mermaid export (flowchart, sequence, ER) and Mermaid/PlantUML import done. PlantUML export not built. |
| 16 | Sketch-to-object recognition | Lines, rectangles, ovals, circles, arrows recognised. Further shapes are ideas. |
| 17 | Pinch and pan polish (soft picture mid-gesture) | Open, parked experiment: saved picture larger than the screen (see the Watch list at the top of `project-context.md`). |
| 18 | Dotted template frame spikes | Unconfirmed; recheck on the tablet. |
| 19 | One-button pen replay test | Not built. |
| 20 | Link the avatar to Storage | Done. |

## What to do next
See `docs/HANDOFF.md` section 12 (owner decisions, product backlog) and the `idea` rows in `docs/feature-backlog.md`.
