# InkPad

A web app for pen-first note taking and system-design diagrams (HLD and LLD), like Samsung Notes plus Excalidraw. Built for software developers drawing diagrams for study, design and interviews on a tablet with a stylus (Galaxy Tab with S Pen, Apple Pencil) and on a laptop with mouse and keyboard.

React 18, TypeScript, Vite, plain HTML canvas. No server of our own: diagrams are stored in the browser, in a folder on the device, or in the user's own Google Drive.

Live: https://ink-pad.kaifk468.workers.dev (Cloudflare Workers, static `dist/`).

## Run it

```
npm ci
npm run dev        # development server
npm test           # unit and wiring tests (slow: 5-15 minutes)
npm run build      # type-check and production build
npm run preview    # serve the production build
```

Node 22. See `docs/HANDOFF.md` section 2 for running single tests and the headless browser walk scripts.

## Working on it (humans and AI tools)

Start with **`docs/HANDOFF.md`**: architecture, branches, rules, how rounds of work were organised, what is unverified and what to do next. Then `AGENTS.md` (coding rules), the top of `project-context.md` (latest status) and `docs/feature-backlog.md` (every idea with its status).

Branch note: development happens on `desktop-20x` (identical to `ui-polish`); `main` is far behind. See HANDOFF section 3.

## Documents

| File | What |
|---|---|
| `docs/HANDOFF.md` | Read first |
| `AGENTS.md` | Rules for any coding agent |
| `project-context.md` | Status and dated history of every change |
| `docs/feature-backlog.md` | Ideas, decisions, acceptance criteria per round |
| `docs/ui-design-brief.md` | Visual rules |
| `docs/code-map.md` | File-by-file map |
| `docs/progress/` | UI round reports |
| `PERFORMANCE_BENCHMARK.md` | Synthetic render benchmark |
