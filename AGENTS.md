# Coding Rules

This file is the tool-neutral rule set for any AI agent or human working on InkPad. Read `docs/HANDOFF.md` first (architecture, branches, commands, gotchas, open work). `CLAUDE.md` only adds Claude Code specifics (sub-agent routing) and can be ignored by other tools.

Commands: `npm ci`, `npm test` (slow, 5-15 min; use `node --test tests/<file>.test.mjs` while developing), `npm run build` (type-checks), `npm run dev`.
Branches: develop on `desktop-20x` (see HANDOFF section 3 for the current state of `main`). Never force-push.

## Project Context Maintenance

- Before starting any task, read `AGENTS.md`, `docs/HANDOFF.md` and the Current Status (newest entries at the top) of `project-context.md`; check `docs/feature-backlog.md` so you never rebuild something marked done.
- Significant tasks include feature additions, bug fixes, behavior changes, and architectural changes. After each, verify the outcome against the code, update the concise Current Status in `project-context.md`, append a dated history entry there (newest first, directly under the "Current Status" heading), and update the status of the matching row in `docs/feature-backlog.md`. Regenerate `docs/code-map.md` (`node scripts/gen-code-map.mjs`) when files are added or renamed. Preserve existing history.
- Record only implemented behavior and actual checks run with their results. Note known issues, device-only verification still needed, and concrete next steps. Do not infer success from intent or a passing build alone.
- Keep this lightweight: read context before work; write updates after significant work. Trivial formatting-only edits do not require a history entry.

- Keep changes focused and follow the existing React, TypeScript, Canvas, and test patterns.
- Inspect the existing implementation and relevant docs before changing behavior; prefer the smallest compatible change.
- Preserve stored canvas coordinates and saved diagram compatibility; do not rebase or migrate drawing data without explicit need.
- Preserve S Pen input, touch navigation, pointer cancellation/capture, workspace bounds, connectors, selection, minimap, and snapshot undo/redo unless the task explicitly changes them.
- Keep drawing gestures separate from viewport gestures. Two-finger touch is pinch zoom; three-finger touch pans; S Pen draws or edits according to the active tool.
- Reuse existing canvas item and history models. Do not add derived render artifacts as independent canvas items.
- Add or update regression tests for behavior changes. Run `npm test` and `npm run build`; report actual results and any device-only checks that remain.
- Automated tests do not substitute for S Pen/tablet verification; distinguish verified code behavior from unverified device behavior in reports.
- Do not change application behavior, dimensions, or persisted data as part of documentation-only tasks.

## Commits
- Commit to git whenever a fix is finished or a milestone is reached (after tests and the build pass), with a short message that says what changed. Do not commit unfinished or failing work. Never commit `node_modules`, `dist`, `_to_delete`, or local tool settings (for example `.claude/settings*.json`).


## Saved format checklist (every new field)
Type in `canvasModel`/document type; parse and write in `documentFormat` with lossy tracking; draw in the canvas renderer and the sketchy renderer; include in `sheetExport`; include in `sameSignature` so edits autosave; reset in the load and new-diagram paths so state never leaks between diagrams; add a round-trip test (old file loads and re-saves unchanged). File version stays 1.

## Tests
Pure logic goes in `src/*.ts` modules with `node --test` tests in `tests/`. Wiring that needs a browser is guarded by regex tests over source text; they are order-sensitive, read what a failing one asserts before changing it (details in HANDOFF section 2). Any change to the sheet, viewport, scrolling or pointer handlers needs a before/after performance check (HANDOFF section 9).
