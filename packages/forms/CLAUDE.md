# `packages/forms` — map

Read this before opening files under `packages/forms`. Each package has its own `CLAUDE.md` with a file map and
task recipes; open that one rather than reading the package's source to orient.

## The packages

| Package | Name | What it owns |
| --- | --- | --- |
| [core/](core/) | `@forms/core` | Form model/definition/entity tree, field models, validation rules, controllers, `F*` React components. No shrub module. |
| [catalog/](catalog/) | `@forms/catalog` | Registry of forms by name+version — the source of truth for a form's identity, definition, mapper and the shared lists it draws on. Holds no data boundary. |
| [value-lists/](value-lists/) | `@forms/value-lists` | Value-list registry + service, the code generator, and the national (jurisdiction-free) lists. |
| [violations/](violations/) | `@forms/violations` | Registry of the violations a citation is written for, plus the selector that puts them on a form. Citations only; bundles no lists of its own. |
| [report-viewer/](report-viewer/) | `@forms/report-viewer` | **The host-facing entry point.** `<ReportViewer identity dataManager role settings />` resolves the catalog item, builds and populates the form, and mounts whatever options and panels it offers. Owns modals, notifications, validation and the review wiring; no routing. |
| [printing/](printing/) | `@forms/printing` | Printing a form as one of the copies it publishes. Owns the print copies, the print dialog and the `@page` rules; no PDF library. |
| [audit/](audit/) | `@forms/audit` | Records what happens to a form (opened, edited, validated, printed, saved) as typed records a host subscribes to. Field paths and identity only, never values. |
| [review/](review/) | `@forms/review` | A reviewer's comments on a report -- on the form, a page, a section or a field -- and where in a form each belongs. A controller and its types, plus the markers, thread modal and panel that show them, which the report viewer mounts. |
| [workflow/](workflow/) | `@forms/workflow` | Interprets a form's `workflow`: which transitions it can make now, and what making one changes (validating, applying an effect, appending history, applying the lock its new status carries). One `WorkflowService`, no controller -- everything is a pure function of the form it is given. The workflow *data* (`IWorkflow`, `defineWorkflow`, the family presets) stays in `@forms/core`; this package is only the logic that interprets it. |
| [demo/citation/](demo/citation/) | `@forms/demo-citation` | A small citation carrying every citation feature once -- where new citation functionality is tried first. |
| [demo/crash/](demo/crash/) | `@forms/demo-crash` | A small crash report carrying every crash feature once -- where new crash functionality is tried first. |
| [demo/warning/](demo/warning/) | `@forms/demo-warning` | A small warning carrying every warning feature once -- where new warning functionality is tried first. |
| [south-carolina/s438/](south-carolina/s438/) | `@forms/s438` | SC S438 UTT citation form. |
| [south-carolina/public-contact-or-warning/](south-carolina/public-contact-or-warning/) | `@forms/public-contact-or-warning` | SC Form 432 public contact / warning. |
| [south-carolina/tr310/](south-carolina/tr310/) | `@forms/tr310` | SC TR-310 traffic collision report. The largest form. |
| [oklahoma/parking/](oklahoma/parking/) | `@forms/ok-parking` | OKC parking violation. |
| [oklahoma/traffic/](oklahoma/traffic/) | `@forms/ok-traffic` | OKC traffic citation and complaint. |
| [georgia/utc/](georgia/utc/) | `@forms/ga-utc` | GA uniform traffic citation, summons, and accusation (Atlanta). The checkbox-heavy form. |

Dependency direction (nothing points back up). **The report viewer is the top** — it is what a host app renders,
and nothing in this repo depends on it except a host:

```
                       report-viewer
                    ↙   ↓      ↓    ↘      ↘      ↘
          catalog  value-lists  violations  printing  audit  review  workflow
              ↑         ↑           ↑          ↑                        ↑
              └─────────┴───────────┴──────────┴────────────────────────┴─ form packages (south-carolina/*, oklahoma/*, georgia/*)
                                  ↓
                                core                        workbench → (react, react-router) only
```

`printing` and `violations` sit **below** the report viewer: each exports a button (and, for violations, a panel)
that the report viewer imports and mounts itself, rather than registering one upward. A form package depends on one
only to declare what it contributes — the copies it can be printed as, or the violation list it draws on and how a
chosen violation lands on its fields — and declares `violationListId` on its catalog item, which is the gate the
viewer actually reads.

`audit` is the same shape and depends on core alone: it exports a hook the report viewer calls, and a
controller that registers itself with core. No form package depends on it.

`review` is the same again, but exports components rather than a hook: the markers over a form and the panel beside
it, which the report viewer mounts. Like `audit`, it depends on core alone and no form package depends on it.

`workflow` depends on core alone too, but is reached from two directions rather than one: `report-viewer` depends on
it for real, calling `WorkflowService` to interpret whatever `IWorkflow` a loaded form carries, while every
citation/crash/warning form package depends on it only in its own tests, to exercise its `workflow` constant
(`citationWorkflow`, `crashWorkflow`, `warningWorkflow` -- all `@forms/core` data) through the real service rather
than each test file reimplementing transition logic. No form package's `src/` reaches for it: a form only declares
*which* workflow it carries (`readonly workflow: IWorkflow = citationWorkflow;`, say), never how to interpret one.

`workbench` is off to the side: it hosts a react app, owns the router and the root/not-found routes, and knows
nothing about forms at all. A host that already has a router skips it and renders `<ReportViewer />` directly.

## The five layers of a form package

Every form package is the same five layers. Naming and file placement are consistent across all three, so a change
in one is a change in all three in the same places.

1. **Schema** (`src/models/<form>-form-schema.ts`) — one class extending `Schema`. Declares the whole
   Form → Page → Section → Field definition tree via `DefinitionFactory` and `defineFields`. Constructed once in
   `module.ts`; self-registers with `FormModel`. Beside the tree it holds `ruleCollection` (from `<form>-rules.ts`) and,
   for a form with boxes that follow another answer, `behaviorCollection` (from `<form>-behaviors.ts`; see core's
   *Behaviors*), both added by the form in `initialize()`.
2. **Models** (`src/models/<page>/…`) — a `PageModel` per page and a `SectionModel` per section, each pulling its
   definitions off the schema and exposing typed `getX()` accessors. Immutable.
3. **Components** (`src/components/<page>/…`) — one `.tsx` per section model, mirroring the models tree file for
   file. A section is `memo(function Name(...))` and reads with `useSection<XSectionModel>(binding)` (`useSectionCollection<…>` for a
   collection), so an edit redraws only the section it is in; it writes via `binding.setValue()`. A page reads only
   definitions and dropzones (`binding.get()`), and the form root follows only the form's id
   (`useControllerState<IFormController, string | undefined>(IFormController, formController => formController.form.id)`). Every form
   package is converted.
4. **Mapping** (`src/mapping/`) — the form's own data contract (`I<Form>Data`) and its hand-written `FormMapper`.
5. **Wiring** (`src/module.ts`, `src/services/`, `src/value-lists.ts`, `src/form-package.ts`).

## Conventions that hold everywhere

- **Everything is immutable.** `FormModel`, `PageModel`, `SectionModel`, `FieldModel`, `PageCollection`,
  `RuleCollection`, `RuleIssueCollection`, `Dropzone` all return a new instance from every setter. `withChanges`
  (`core/src/utils/clone.ts`) is the clone helper. A setter whose result you discard did nothing.
- **Class and interface members are alphabetical** within a group (properties, then public methods; abstract and
  `private`/`protected` helpers last). Insert new members at their alphabetical position.
- **Each form owns its data contract and hand-writes its mapper.** No shared cross-form data model, no generic
  mapping. A mapper's `extract`/`populate` pair for a section sit adjacent so a missed field shows in one diff.
- **A form package's own rules and lists are prefixed with the form** (`sc-s438:speeding-rule`, `sc-s438:violation`),
  since each registry is one namespace shared by every package, and registering under a taken name either replaces
  what held it (lists) or throws (rules).
- **A form's identity is declared once, as a `CATALOG_IDENTITY` constant beside its form model**, and the model
  assigns it to its own `name`/`description`/`version`. `module.ts` registers the catalog item (mapper inline) from
  that same constant — so the identity `extractData` stamps a saved report with is the same one the catalog resolves
  it by. Never write a form's name or version as a literal anywhere else.
- **A form's `workflow` is declared directly on the concrete model**, not inherited from `CitationForm`/`CrashForm`/
  `WarningForm` — those family base classes contribute behavior (`setDateOfViolation` and the like) and a `type`,
  but not a workflow. Assign the family preset (`citationWorkflow`, `crashWorkflow`, `warningWorkflow`, all from
  `@forms/core`) as-is, or `.with({...})` it for a jurisdiction that closes differently, the way `S438FormModel`
  does. Interpreting a workflow — which transitions it offers now, what making one changes — is
  [`@forms/workflow`](workflow/)'s job, not the model's.
- **A form package registers a catalog item and nothing else.** No route, no loader component, no data
  reader/writer. Routing is the host's, and so is the record: the host renders
  `<ReportViewer identity={…} dataManager={…} />` from whatever route it likes.
- **State is per form instance**, held by `ControllerManager`/`FormController` in the React layer — never attached
  to the immutable `FormModel`.
- **Anything stateful or registrable is created behind a class — a service or a manager — never as bare module-scope
  state.** A registry, a cache, or anything else that accumulates or is added to over the app's lifetime does not
  live as a top-level `const`/`let`/`Map` in a file, however tempting for something small and closed. It goes behind
  a `@Singleton` service when other packages need to reach it through `@shrub/core` DI (`FormCatalogService`,
  `ViolationService`), or a plain manager class a service owns and delegates to when the state is private to that
  service (the same shape `ControllerManager` gives a form's controllers). A pure, stateless helper function is fine
  as a bare export either way — this is about state, not every function needing a home in a class.
- **A section declared `{ isShared: true }` holds the same values on every instance of its page.** Every citation
  page repeats once per violation, and the violator, vehicle and officer sections are shared so that only the
  charge differs between pages. A write through a shared section's binding fans out to every page, `addPage` seeds
  a new page from the first, and a rule reading only shared sections is evaluated once rather than once per page.
  Nothing in a section component changes — the flag is on the *definition*.
- **Prefer `@common/event-emitter` over React Context** for cross-component broadcast, and model-owned state plus
  explicit props over Context for things like enabled/read-only.
- **Doc comments are JSDoc `/** */`**, not `//`. Trivial single-field getters are one-liners with no doc comment.
- **A generic call spells out its type argument**, even where TypeScript could infer it: `useService<IFooService>(IFooService)`,
  `useSection<XSectionModel>(binding)`, `controllers.getController<ILayoutController>(ILayoutController)`,
  `useControllerState<ILayoutController, FormLayout>(...)`. The type is then visible at the call.
- **Keep new dependencies to a minimum.**
- **Tests live in a package's `test/` directory, not beside the source.** Every package's `tsconfig.json` sets
  `include: ["src"]` and `rootDir: "src"`, so a colocated test would be compiled into `dist/` — the build output
  every other package consumes.
- **A section property cannot be called `name`, `id`, `revision` or `definition`** — `SectionModel` and `Entity`
  already declare those, and a field definition shadowing one is a compile error that cascades through every file
  touching the section. Prefix instead: `officerName`, `witnessName`, `licenseIdentifier`.
- **Where a printed form takes a code but no authoritative code list exists, model it as a text field.** Do not
  invent codes into a `data/*.json` that reads as generated-from-source. Turning it into a coded box later is an
  entry in the form's `value-lists.ts`, a `get*Options` on its service, and a change of constructor in the schema.

## Trying new functionality on the demos first

A feature more than one form will use is built on the matching demo form first -- [demo/citation](demo/citation/),
[demo/crash](demo/crash/) or [demo/warning](demo/warning/) -- reviewed and tested there, and only then brought to the state forms, in a step of its own.
The demos carry every feature of their family once, so most changes have something to land on; keep them current
with core as features are added. Each is an ordinary form package and follows everything below.

## Adding a whole new form — the checklist

**The full checklist is [NEW-FORM-CHECKLIST.md](NEW-FORM-CHECKLIST.md)**, everything from source material to the
wizard and the sandbox; tick through it per form. The outline:

1. New package under `packages/forms/<jurisdiction>/<form>/` (copy [s438](south-carolina/s438/) for a
   fixed-page form, [tr310](south-carolina/tr310/) for one with repeating pages,
   [ga-utc](georgia/utc/) for one whose answers are printed rows of checkboxes rather than coded boxes).
2. `package.json` deps: `@forms/catalog`, `@forms/core`, plus `@forms/value-lists` if it has option fields and `@forms/violations`/`@forms/printing` if it
   contributes to either. **Never `@forms/report-viewer`** — that points the wrong way and fails `tsc -b` as a
   cycle. `tsconfig.json` extends `../../tsconfig.base.json`.
3. Schema → form model and its `CATALOG_IDENTITY` → page/section models → section components → data contract →
   mapper → rules. A page the officer adds more of (a charge page, a person or unit) is declared `{ isRepeating: true }`,
   or it offers no Add Page; give it `maxPages` if the form caps it.
4. `services/`, `options.ts`, `module.ts` (the catalog item, whose `load` builds the schema), `form-package.ts`
   (the form's `IFormPackage` handle, e.g. `S438Citation`), `index.ts`.
5. Add the handle to `forms` in `packages/examples/01-forms/src/report-viewer-setup.ts`. The sandbox home page lists every catalog
   form automatically; add the form's route to the `formRoutes` table in `src/form-routes.ts` so it is registered
   and lists as reachable rather than routeless.

## Build

`yarn build-forms` from the repo root (lerna, `tsc -b` per package). Per package: `yarn build`, `yarn clean`.
Value-list packages also have `yarn generate`.

## Test

`yarn test` and `yarn test-types` from the repo root (lerna, one run per package). The root `yarn test` runs two
packages at a time (`--concurrency 2`): each package's vitest already uses every core, so lerna's default of a
package per core oversubscribed the machine and pushed TR-310's whole-form tests past their timeout, for no gain in
total time. Per package: `yarn test`,
`yarn test-watch`, `yarn test-types` — Vitest strips types without checking them, so the typecheck is a separate
script, and it is the one that enforces the mapper fixtures described below.

Every package shares [vitest.config.base.mts](vitest.config.base.mts), so a package's own `vitest.config.ts` is one
line. The base resolves every workspace package to its **source** rather than its built `dist/`, so a suite runs on
a fresh clone without `yarn build` first, and it pins `experimentalDecorators` for the `@RegisterRule` and
`@Singleton` classes, whose decorators reference the class being decorated.

It runs the suites on `pool: "vmThreads"`. Building the environment is the dearest thing a suite does -- over half of
the time in most packages, the tests themselves about 2% -- and vitest builds one per file by default. `vmThreads`
builds jsdom once per worker while still running each file in a context of its own, so a static registry starts empty
in every file exactly as it did before. **Do not switch it to `isolate: false`** to go faster still: that shares the
module graph and the document between files, which the registries (see [core/](core/)'s Tests section) and any test
that leaves the DOM dirty would not survive. The five `@common/*` packages carry the same setting in their own configs.

**A spy or a stubbed global is put back before every test** (`restoreMocks` and `unstubGlobals`, in the base config and
every `@common/*` one), so a test never restores its own `vi.spyOn` or `vi.stubGlobal`. Fake timers are not covered:
a file that calls `vi.useFakeTimers` switches back in an `afterEach`. A test reading today's date pins the clock
(`vi.setSystemTime`) rather than comparing against `new Date()`, which a run crossing midnight would fail.

Its default environment is `jsdom`, because importing the `@forms/core` barrel loads `@popperjs/core`, which reads
`document` as it is imported — and a form package reaches core through the barrel in every file. [core/](core/),
[value-lists/](value-lists/) and [violations/](violations/) override it to `node`: they import deep source paths and
reach core only for types, so nothing pulls the barrel in. Prefer `node` where a package can manage it; the suite
is roughly five times quicker without a DOM.

A new package adopts tests by copying a one-line `vitest.config.ts`, a `test/tsconfig.json`, and the three scripts.

**Shared test support is [`@common/testing`](../common/testing/CLAUDE.md)**: `createServices`, `fake`, `mount`, `renderHook`,
`settle` and `waitFor`. **A test registers the real service** with `createServices`, spying (`vi.spyOn`) on the calls it
watches or that can't run in a test, such as the browser's print dialog. **A form package's section fixture draws over
the real service with stand-in lists**: each real list definition answers the codes 1 and 2, described by its own id,
and `expectEveryBoxWritesItsField`'s `lists` names the list each coded box draws from. The real data is checked once,
without a DOM, by the package's `test/value-lists.test.ts`: each list against its `data/` file, each code once, and
which list each `get…Options` answers. **A fake form is built with `fake(FormModel, {...})`**, on the real prototype, never as a plain
object cast to one: a plain object lacks every member it was not given, so each new `FormModel` member the controllers
call breaks it. Each package keeps one fake-form fixture. The base config runs its setup file, which tells React it is under test and takes down whatever a test
mounted, so a test file never does either itself. List it in a package's `devDependencies` once its tests import it.
See [core/CLAUDE.md](core/CLAUDE.md) for the rules a test has to follow to stay clear of the global registries.

**A form package's mapper is tested by a round trip.** `extract(populate(form, { data }))` must equal `data`, over a
fixture holding a value for **every** field the contract publishes. The fixture is typed `Required<IFormData>`, so
a field added to the contract and forgotten in the fixture fails `yarn test-types` — which is what keeps the round
trip covering the whole contract rather than slowly falling behind it. Every value is distinct and derived from its
own field name, so a mapper writing one field into a neighbouring box fails rather than passes. `FormMapper.read`
reports every field regardless of emptiness, so the fixture no longer needs to dodge `""`/`0`/`false` the way it
once did — it stays non-empty here mainly so a swapped pair of values is still visible as a mismatch. TR-310's
fixture carries 347 fields and was generated from its contract rather than typed by hand.
