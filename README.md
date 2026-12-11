# atom.forms

A form engine for law-enforcement paper forms, and the forms themselves.

A citation or a collision report is a printed document with a fixed layout, a defined set of boxes, and rules
about what may go in them. This repository models that directly: a **definition** tree describes the shape of a
form, an **entity** tree holds its values, and a form package renders the result to look like the paper it stands
in for — so what an officer fills in on screen is recognisably the form they would otherwise fill in by hand.

Six forms across three states are implemented today, plus three small demo forms (a citation, a crash report and a
warning) where new features are tried first, along with the engine, the registries they draw on, and a sandbox app
to run them in.

## License

This project is licensed under the [MIT License](LICENSE).

## Quick start

```bash
yarn bootstrap     # install (yarn workspaces)
yarn build         # tsc -b across every package
yarn dev-forms     # the sandbox app on http://localhost:3002
```

The sandbox home page lists every registered form. Open one and you get the real thing: the form rendered, a
floating options bar to validate, review, manage violations and presets, view the data, print, and toggle the theme, and workflow actions above the form to save and transition between statuses.

### Sandbox demo — https://atom-forms.netlify.app/

The forms sandbox is deployed live at **https://atom-forms.netlify.app/** and updates on every merge to `main`.

### Routes

| Route | Form | What it is |
| --- | --- | --- |
| `/` | Home | Lists all available forms and routes. Disabled forms (under construction) are noted. |
| `/sc/s438` | S438 Citation Form | South Carolina uniform traffic citation with support for court and trial variants. |
| `/sc/tr310` | SC TR-310 | South Carolina traffic collision report — the largest form in the catalog. |
| `/sc/432` | SC Form 432 | South Carolina public contact or warning form. |
| `/demo-forms/citation` · `/demo-forms/crash` · `/demo-forms/warning` | Demo forms | One small form per family, carrying each of its features once. |
| `/demo/*` | Demo pages | Fifteen pages showing one feature each beside the form: audit, review, workflow, presets, snapshots, migration, the assistant and more. The home page lists them. |

The following forms are registered in the catalog but deliberately not routed (under construction):

- GA Uniform Traffic Citation (`/ga/utc`)
- OKC Parking Violation (`/ok/parking`)
- OKC Traffic Citation (`/ok/traffic`)

## Layout

A yarn-workspaces monorepo of 25 packages, with lerna as the task runner. Nothing is published; every package is
`private`.

| Package | What it owns |
| --- | --- |
| [`@forms/core`](packages/forms/core/) | The engine. Definition/entity trees, field models, validation, behaviors, the controllers that hold mutable state, and the `F*` React components. |
| [`@forms/catalog`](packages/forms/catalog/) | The registry of forms, keyed by name and version. Resolves an identity to the form's code; holds no data. |
| [`@forms/report-viewer`](packages/forms/report-viewer/) | **What a host renders.** Loads a catalog form, populates it from host data, renders it, saves it back. Owns the options, panels, modals, notifications, validation and review wiring. No routing. |
| [`@forms/value-lists`](packages/forms/value-lists/) | The registry and code generator for the lists behind option fields, plus the national ones. |
| [`@forms/violations`](packages/forms/violations/) | The registry of violations a citation is written for, plus the selector that puts them on a form. |
| [`@forms/printing`](packages/forms/printing/) | The copies a form publishes, the print dialog and the `@page` rules. No PDF library — a print stylesheet and `window.print()`. |
| [`@forms/audit`](packages/forms/audit/) | Records what happens to a form (opened, edited, validated, printed, saved) as typed records a host subscribes to. Field paths and identity only, never values. |
| [`@forms/review`](packages/forms/review/) | A reviewer's comments on a report, and the assistant's suggestions: the controller, the markers on the form and the panel. |
| [`@forms/workflow`](packages/forms/workflow/) | Interprets a form's workflow: which transitions it can make now, and what making one changes. |
| `packages/forms/demo/*` | The demo citation, crash report and warning. |
| `packages/forms/<state>/<form>/` | One package per state form. Six of them. |
| `packages/common/*` | `@common/crypto`, `@common/event-emitter`, `@common/react`, `@common/react-router`, `@common/testing` (shared test support), `@common/zod`. |
| [`packages/examples/01-forms`](packages/examples/01-forms/) | The sandbox app, a plain React host: the `setupReportViewer` call naming every form, its routes, mock data and demo pages. |

Dependencies point one way and nothing points back up. The report viewer is the top, and nothing depends on it but a
host:

```
                       report-viewer
                    ↙   ↓      ↓    ↘      ↘      ↘
          catalog  value-lists  violations  printing  audit  review  workflow
              ↑         ↑           ↑          ↑                        ↑
              └─────────┴───────────┴──────────┴────────────────────────┴─ form packages
                                  ↓
                                core
```

`printing` and `violations` sit below the report viewer: each exports a button (and, for violations, a panel) that
the report viewer imports and mounts itself. A form package depends on one only to declare what it contributes --
the copies it prints as, or the violation list it draws on -- and declares `violationListId` on its form model,
which is what the viewer reads.

`audit` and `review` depend on core alone: the report viewer mounts their recorder, markers and panels, and no form
package depends on either. Form packages reach `workflow` only in their tests. See
[`packages/forms/CLAUDE.md`](packages/forms/CLAUDE.md) for the full map.

## How a form is put together

Every form package is the same five layers, in the same places, so a change in one is a change in all of them in
the same file:

1. **Schema** — one class declaring the whole Form → Page → Section → Field tree.
2. **Models** — a page model per page and a section model per section, each exposing typed accessors.
3. **Components** — one `.tsx` per section model, mirroring the models tree file for file.
4. **Mapping** — the form's own data contract and a hand-written mapper. There is no shared cross-form data model.
5. **Wiring** — the module, the form package handle, the services and the value lists.

Two ideas carry most of the weight. **Everything is immutable**: every setter on a form, page, section or field
returns a new instance, so a setter whose result you discard did nothing. And **each form owns its own data
contract**, hand-mapped — the alternative, a generic shape every form is squeezed into, loses exactly the detail
that makes a printed form what it is.

## Dependency injection

Modules and services come from [`@shrub/core`](https://github.com/jjvainav/shrub) (an external dependency, not a
workspace). A module declares its dependencies, registers services in `configureServices`, and contributes to other
modules through their configuration seams in `configure`. Load order is dependencies first, which is what lets a
module register a default that a later one replaces — how a host serves its own value list, or its own violation
codes, in place of a bundled one.

A host never sees shrub: it calls `setupReportViewer({ forms, ... })` once, which loads the modules, and hands the
result to each `<ReportViewer />` as its `setup` prop.

## Scripts

| Command | What it does |
| --- | --- |
| `yarn bootstrap` | `yarn install` |
| `yarn build` | `tsc -b` in every package |
| `yarn build-forms` | Builds every package, then bundles the sandbox app with vite |
| `yarn dev-forms` | The sandbox dev server on port 3002 |
| `yarn preview` | Serves the bundled sandbox |
| `yarn test` | Every package's vitest suite, two packages at a time |
| `yarn test-types` | Typechecks every package's tests (vitest strips types without checking them) |
| `yarn clean` | Removes `dist/` and build info everywhere |

Packages owning generated value or violation lists also have `yarn generate`, which regenerates `src/generated/`
from that package's `data/`. Those emitted modules are committed and must never be edited or statically imported —
each is reached through a dynamic `import()` so its data stays out of the entry chunk.

Tests use vitest and live in each package's `test/` directory, running against the packages' source rather than
their builds. See [`packages/forms/CLAUDE.md`](packages/forms/CLAUDE.md) for how they are set up.

## Using the ReportViewer component

`<ReportViewer />` is the top-level component a host app renders to display and edit a form. It resolves the form from the catalog, builds the model, populates it with data, and mounts all available toolbars and editors.

### Basic usage

```tsx
import { ReportViewer, IReportViewerDataManager, setupReportViewer } from "@forms/report-viewer";
import { S438Citation } from "@forms/s438";

// once, at startup: the forms the host ships, and optionally its own options, editors, recognizer and assistant
const setup = await setupReportViewer({ forms: [S438Citation] });

const dataManager: IReportViewerDataManager = {
  read: async (reason, template) => {
    // reason: "open" (load a saved record) or "new" (start a new one)
    if (reason === "open") {
      return {
        data: await fetchSavedRecord(),
        audit: await fetchAuditHistory(),
        comments: await fetchReviewComments(),
      };
    }
    return { data: template ? await fetchTemplate(template) : {} };
  },
  write: async (data) => {
    // Called when the user clicks Save
    await saveToDB(data);
  },
};

<ReportViewer
  setup={setup}
  identity={{ name: "S438 Citation", version: "1.0" }}
  dataManager={dataManager}
  role="author"
  settings={{ showOptions: true, user: { id: "officer-1", name: "Officer Smith" } }}
/>
```

### Props

- **`setup`** (`IReportViewerSetup`, required) — What `setupReportViewer` answered with. The viewer gets its services from it.
- **`identity`** (`IFormIdentity`) — The form to load, by name and optionally version. The catalog resolves the latest version when none is named.
- **`role`** (`ReportRole`, required) — How the user stands to the report: `"author"`, `"reviewer"` or `"viewer"`. It decides which options are offered, and every audit record and workflow entry carries it.
- **`dataManager`** (`IReportViewerDataManager`, optional) — Where the record is read from and written back to. Without one, the form renders blank and unsaveable.
- **`settings`** (`IReportViewerSettings`, optional) — How the report renders:
  - `mode?` — Form mode: `"editable"` (default), `"reviewable"` or `"viewable"`.
  - `layout?` — `"paper"` (default) or `"wizard"`, a section at a time; always paper in review.
  - `optionRules?` — Per-option overrides of who sees which option.
  - `showOptions?` — Show the floating options bar (default: true).
  - `showStatusBar?` — Show the status bar along the bottom (default: true).
  - `user?` — Who is using the report (an `IActor`: `{ id, name }`, optionally `badgeId`, `rank`, `agency`) — attributed to audit records and review comments.
- **`template?`** (`string`) — Start a new report from a template id instead of opening one.

### The data manager — where your data lives

The `IReportViewerDataManager` is your contract with the form:

```ts
interface IReportViewerDataManager<TData extends object = IReportData> {
  read(reason: ReadReason, template?: string): Promise<IReadDataResult<TData> | undefined>;
  write?(data: IReportData): Promise<IWriteResult | void>;
  writeBundle?(bundle: IReportBundle): Promise<IWriteResult | void>;
  writeAudit?(records: ReadonlyArray<AuditRecord>): Promise<void>;
  writeComments?(comments: ReadonlyArray<IReviewComment>): Promise<void>;
  readTemplates?(): Promise<ReadonlyArray<IReportTemplate>>;
  readPresets?(): Promise<ReadonlyArray<IReportPreset<TData>>>;
  writePreset?(preset: IReportPreset<TData>): Promise<void>;
  deletePreset?(id: string): Promise<void>;
  readFormSettings?(form: IForm): Promise<IFormSettingsOverrides>;
  assignNumber?(identity, page): Promise<string>;
  releaseNumber?(identity, number, page): Promise<void>;
  createReport?(report: IReportData, link: IReportReference): Promise<void>;
  readonly childForms?: ReadonlyArray<IChildForm>;
  readonly preferences?: IUserPreferencesStore;
  readonly snapshots?: ISessionSnapshotStore;
}
```

- **`read(reason, template?)`** — Load or start a record. Return the data, optional audit history, review comments, status and workflow history. Return `undefined` to load a blank form.
- **`write(data)`** — Save the form's data when the user clicks Save. Answer `errors` for a report the host didn't keep; reject only when the write itself failed. **`writeBundle`** takes everything in one call instead.
- **`writeAudit(records)`** — Append-only: receive only the new audit records (form opened, field edited, validated, saved, etc.).
- **`writeComments(comments)`** — Called when a review comment is added, resolved, or reopened. You get the full list each time.
- **`readTemplates()`**, **`readPresets()`**, **`writePreset()`**, **`deletePreset()`** — Optional. Offer templates for starting new reports and let officers save and reuse field groups.
- **`readFormSettings(form)`** — Optional. The agency's overrides of the form's settings, applied as each report is built.
- **`assignNumber()`** / **`releaseNumber()`** — Optional. Deal the numbers a form leaves to the host (a ticket number), and hear of one whose page was removed.
- **`createReport()`** and **`childForms`** — Optional. Let a crash report start a citation or warning for one of its people.
- **`preferences`** and **`snapshots`** — Optional. Keep the user's preferences, and the report as the user left it (encrypted) to resume after a crash.

### What the form offers

The viewer renders:

- **Workflow Actions** (header, always) — Form title, status, Save button, and transition buttons to move between statuses.
- **Status bar** (footer) — What the report is, when it was last saved, the last check's issues and the open comments.
- **Validate** — Run the form's rules and show errors and warnings.
- **Review** — Add comments on the form, pages, sections, or fields (crash reports, when the form is reviewable and comments can be saved). A supervisor also gets the host assistant's suggestions, when the host registers one.
- **Violations** — Select and apply violations to the citation (citation forms only).
- **Presets** — Save and apply groups of field values (when the host offers presets).
- **Dictation** — Fill boxes by voice (when the host registers a speech recognizer).
- **New form** and **Start a report for a person** — Start another report, from a template or for someone on a crash report.
- **Report details** and **History** — The report's identity, links and status, and its audit history.
- **Report Data** — View the record's data, audit history, comments, and workflow state as JSON (off unless the host turns it on).
- **Print** — Print the form as one of its defined print copies.
- **Layout** — Switch between the paper form and the wizard (citations and warnings).
- **Day/Night Mode** — Toggle the theme.

See [`packages/forms/report-viewer/CLAUDE.md`](packages/forms/report-viewer/CLAUDE.md) for the complete API and implementation details.

## Documentation

**The real documentation is the `CLAUDE.md` file in each package.** Each carries a file map, the decisions behind
the code and the recipes for common changes, and they are kept current with the source. Read the one for the
package you are working in before opening its files:

- [`packages/forms/CLAUDE.md`](packages/forms/CLAUDE.md) — the map of all the form packages and the conventions
  that hold across them. **Start here.**
- [`packages/forms/report-viewer/CLAUDE.md`](packages/forms/report-viewer/CLAUDE.md) — the ReportViewer component and its API.
- Then the `CLAUDE.md` of whichever package you are in.
