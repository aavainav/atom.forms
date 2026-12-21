# `02-preview` — atom.forms, as vainavicz.dev shows it

A small host page that opens the demo citation in the report editor, built to be framed by another site:
vainavicz.dev shows it, in an iframe, as atom.forms' preview. It is a **host**, like the
[sandbox](../01-forms/CLAUDE.md), but the least one can be: one form, one record, no router, no demos.

Nothing depends on this package.

## Commands

The page loads every `@forms/*` package from its `dist/`, so build them first (`yarn build` at the root).

| Command | What it does |
| --- | --- |
| `yarn dev-preview` (root) / `yarn dev` | Serves the page on port 3005 (`strictPort`). |
| `yarn build-preview` (root and here) | `tsc -b && vite build`: the page as static files in `dist/`, every path relative (`base: "./"`), so it works from whatever folder it is copied to. vainavicz.dev copies it to `previews/atom-forms/`. |
| `yarn preview` | Serves the built `dist/` on port 3005. |
| `yarn test` / `yarn test-types` | The tests, on the forms packages' shared vitest config, and their type check. |

## Files

| Path | Contents |
| --- | --- |
| [index.html](index.html) | The page: `#root`, a flex column the height of the frame, which the report editor fills. |
| [src/main.tsx](src/main.tsx) | The app's startup: `setupReportEditor` with the demo citation alone, the theme followed from the framing page, and one `ReportEditor` as the author, with the options bar and without the day/night option. **vainavicz.dev shows this file beside the preview**, so keep it short and readable; a change here is a change to what the portfolio shows. |
| [src/demo-data.ts](src/demo-data.ts) | `createDemoDataManager()`, a host keeping nothing past the page: its `record` store's `read("open")` answers `createDemoCitation(today)`, `read("new")` nothing (a blank citation), and `write` takes a save without keeping it, which is what offers Save; `assignNumber` deals `DC-<year>-0001` on. `officer` is who is writing. |
| [src/parent-theme.ts](src/parent-theme.ts) | `followParentTheme(themeService)`: see *The theme* below. |

## The record

`createDemoCitation(today)` is the sandbox's `full` demo citation, dated from the day it opens: both charges on that
day, and the court date six weeks later, so it never goes stale or trips "Court Date should be after today". It carries
**no citation numbers**: a report never saved has the numbers it came with cleared, and the data manager's
`assignNumber` deals one for each charge, and for each one added. Everything in it is made up.

**Only the demo citation ships.** The page is public wherever it is framed, so it sets up no state form; a form added
to `setupReportEditor` is a form put on the portfolio.

## The theme

Day or night is the framing page's to choose, so the report editor's own day/night option is turned off
(`optionRules: { "day-night-mode": { enabled: false } }`) and `followParentTheme` sets the report editor's
`IThemeService` instead:

- **As it opens**, from its address: `index.html?theme=dark` or `?theme=light`. Anything else is passed over, and the
  page stays light.
- **As the framing page's theme changes**, from a message it posts to the frame:
  `frame.contentWindow.postMessage({ type: "theme", theme: "dark" }, "*")`. Only a message from `window.parent` counts,
  and only one matching the schema; anything else is passed over.
- **Once it listens**, it tells the framing page so: `window.parent.postMessage({ type: "ready" }, "*")`. The page
  listens only after `setupReportEditor`'s top-level await, so a theme sent while it loads goes unheard; the framing
  page answers `ready` with its theme. Unframed, the page is its own parent, and passes the message over as it does
  anything that isn't a theme.

Both are checked with zod, since they come from outside the page. It answers a function that stops listening.

## Tests

`yarn test` runs under jsdom on the forms packages' base config ([vitest.config.base.mts](../../forms/vitest.config.base.mts)),
against the packages' source.

- `demo-data.test.ts`, with the clock pinned: the citation it opens on, a new one blank, numbers dealt in turn and
  each manager counting from one, the charges' and court dates, and no citation numbers in the record.
- `parent-theme.test.ts`, over a real `ThemeService`: the theme the address names, an address naming no theme there
  is, each theme the framing page sends, messages that aren't a theme or come from another page, telling the framing
  page it is ready, and stopping.

The page itself is checked in a browser: `yarn build-preview`, then `yarn preview`, with and without `?theme=dark`.
