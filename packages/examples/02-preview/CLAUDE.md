# `02-preview` — atom.forms, as vainavicz.dev shows it

A small host page that opens a demo form in the report editor -- the citation, the crash report or the warning --
built to be framed by another site: vainavicz.dev shows it, in an iframe, as atom.forms' preview, and runs a
visitor's edit of its `main.tsx` in it. It is a **host**, like the [sandbox](../01-forms/CLAUDE.md), but the least one
can be: the three demo forms, a record each, no router, no demos.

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
| [index.html](index.html) | The page: `#root`, a flex column the height of the frame, which the report editor fills, and `src/start.ts`, its script. |
| [src/start.ts](src/start.ts) | The page's entry: it imports `main.tsx`, unless the page is a sandbox (see *The sandbox* below), when it runs the code the framing page sends instead. |
| [src/main.tsx](src/main.tsx) | The app's startup: `setupReportEditor` with the three demo forms, the theme followed from the framing page, and one `ReportEditor` as the author. `form` names the form it opens (`"Demo Citation"`, which a comment says can be `"Demo Crash Report"` or `"Demo Warning"`), and `settings` spells out every one of `IReportEditorSettings` and every built-in option's `optionRules` entry, in the options bar's order, each with a comment, so a visitor can turn any of them on or off; the day/night option is off. **vainavicz.dev shows this file beside the preview, and visitors can edit it there**, so keep it readable, its comments short enough not to wrap in half a screen; a change here is a change to what the portfolio shows. **An import added here needs a line in `modules.ts`**, so an edit of it can import it too; a test checks they match. **An option the report editor adds needs a line in `optionRules`**, or the list stops being every one. |
| [src/modules.ts](src/modules.ts) | `modules`: what code run in `main.tsx`'s place may import, by the name it is imported under, each a loader of the module the page bundles. Exactly `main.tsx`'s imports, and `react/jsx-runtime`, which its JSX compiles to. |
| [src/sandbox.ts](src/sandbox.ts) | `isSandbox()` and `runSandbox(modules)`: see *The sandbox* below. |
| [src/demo-data.ts](src/demo-data.ts) | `createDemoDataManager(form)`, a host keeping nothing past the page, for the `DemoForm` named: its `record` store's `read("open")` answers that form's record written today (`createDemoCitation`, `createDemoCrash` or `createDemoWarning`), `read("new")` nothing (a blank report), and `write` takes a save without keeping it, which is what offers Save; `assignNumber` deals the form's numbers from one on: `DC-<year>-0001`, `<yy>00001` or `W<yy>00001`. A name it doesn't hold throws, naming the three, since it comes from code a visitor may have edited. Its `audit` store hands the report's audit records to the framing page (see *The audit history* below). `officer` is who is writing. |
| [src/parent-audit.ts](src/parent-audit.ts) | `createParentAuditStore()` and `IAuditMessage`: see *The audit history* below. |
| [src/parent-theme.ts](src/parent-theme.ts) | `followParentTheme(themeService)`: see *The theme* below. |

## The records

Each is the sandbox's `full` record of its form, dated from the day it opens, so it never goes stale:

- `createDemoCitation(today)`: both charges on that day, and the court date six weeks later, so it never trips "Court
  Date should be after today".
- `createDemoCrash(today)`: Rev. 10/2026's contract (the edition a name without a version opens), the collision on that
  day; two units and their drivers, a passenger in the first, and the charge on the second, whose driver the narrative
  says ran the light.
- `createDemoWarning(today)`: the stop on that day.

None carries **the numbers the host deals** (the citation's per charge, the crash's report number, the warning's
number): a report never saved has the numbers it came with cleared, and the data manager's `assignNumber` deals them,
and one for each page added. Everything in them is made up.

**Only the demo forms ship.** The page is public wherever it is framed, so it sets up no state form; a form added
to `setupReportEditor` is a form put on the portfolio, and needs a record in `demo-data.ts`'s `demoForms`.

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

## The audit history

A host keeps a report's audit records on its server; the preview has none, so **the page framing it keeps them**.
`createDemoDataManager`'s `audit` store is `createParentAuditStore()`, which keeps nothing itself:

- **Each batch the report editor hands over** goes to the framing page as `{ type: "audit", records }`
  (`IAuditMessage`), the records in the order they were raised, each once. They carry field paths and identity --
  the form's name and version, the report's id, revision and number -- never a field's value.
- **Only to the page's own origin**, as the sandbox's messages are: records go to vainavicz.dev, which serves the
  page, and to no site elsewhere framing it.
- **Unframed, nothing hears them**: the page is its own parent, and nothing on it listens for them.

On vainavicz.dev, the records bot reads them, as a host's server would, and posts what a workflow transition says to
a pretend channel. A visitor's edit of `main.tsx` that still calls `createDemoDataManager` sends them too.

## The sandbox

vainavicz.dev lets a visitor edit `main.tsx` beside the preview, and runs their edit here. **Opened as
`index.html?sandbox`, the page runs code the framing page sends in place of `main.tsx`**; opened any other way, it
runs `main.tsx` as built, as it always has.

- **Once it listens**, it tells the framing page `{ type: "waiting" }`.
- **The framing page sends `{ type: "run", code }`**: the edit, compiled there (vainavicz.dev uses sucrase) to plain
  JavaScript that loads what it imports with `require`. The page runs only the first `run`, and only one from
  `window.parent` on **the page's own origin**: vainavicz.dev serves the page from its own origin, so a site elsewhere
  framing it could otherwise run what it liked there. Checked with zod.
- **It loads what the code imports, then runs it.** Each name in a `require` is looked up in `modules`; one it has
  nothing for stops the run, naming what it has. A module is loaded only if the code imports it, so an edit that drops
  the `preview-theme.scss` import drops the restyle too. Each comes back marked `__esModule`, so a default import
  gets the module's default export. The code runs as the body of an async function, so it may await at its top
  level, as `main.tsx` does.
- **It tells the framing page how it went**: `{ type: "ran" }` once the code has run to its end, or
  `{ type: "error", message }` with what stopped it, including an error after it ran (a component that throws as it
  draws). Messages go only to the page's own origin.

Each run is meant to start from a fresh page: the framing page loads the frame again for each edit, so nothing the
last run drew or listened to is left behind. `runSandbox` answers a function that stops listening, for the tests.

## Tests

`yarn test` runs under jsdom on the forms packages' base config ([vitest.config.base.mts](../../forms/vitest.config.base.mts)),
against the packages' source.

- `demo-data.test.ts`, with the clock pinned, for each form: the record it opens on, a new one blank, and its numbers
  dealt in turn, each manager counting from one; its audit records handed to the framing page; a form it doesn't hold
  refused by name; and each record's dates, with no numbers in it.
- `parent-audit.test.ts`: a batch of records handed to the framing page as `{ type: "audit", records }`, on the
  page's own origin only.
- `parent-theme.test.ts`, over a real `ThemeService`: the theme the address names, an address naming no theme there
  is, each theme the framing page sends, messages that aren't a theme or come from another page, telling the framing
  page it is ready, and stopping.
- `sandbox.test.ts`, with code written as sucrase compiles it and a `./record` module the code reports through: a
  sandbox only by its address, telling the framing page it is waiting, running the code with what it imports and
  saying it ran, a top-level await, a default import, an import it has nothing for, what the code throws and an error
  after it ran, messages from another window or origin or that aren't code passed over, only the first code run, and
  nothing run once stopped.
- `modules.test.ts`: `modules` holds exactly `main.tsx`'s imports (read as `?raw`) and `react/jsx-runtime`.

The page itself is checked in a browser: `yarn build-preview`, then `yarn preview`, with and without `?theme=dark`.
Its sandbox is checked framed, from vainavicz.dev.
