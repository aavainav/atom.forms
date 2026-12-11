# New form checklist

Everything a new state form needs, in the order it is usually built. Each item names where the pattern already lives, so
copy from there rather than starting blank. Tick through it per form; anything skipped on purpose is said in the
package's `CLAUDE.md`.

## 0. Before writing code

- [ ] **Source material in hand:** the printed form (PDF or scan, every page and copy), the state's data dictionary or
      field spec, its code lists, and how a report moves (draft → issued, review and approval, what locks when).
- [ ] **Family picked:** citation, crash or warning — decides the base model (`CitationForm`, `CrashForm`,
      `WarningForm`), the workflow preset, and which demo it follows.
- [ ] **Package to copy picked:** [s438](south-carolina/s438/) for fixed or charge pages, [tr310](south-carolina/tr310/)
      for repeating persons/units, [ga-utc](georgia/utc/) for rows of checkboxes, [public-contact-or-warning](south-carolina/public-contact-or-warning/)
      for a single-page record.
- [ ] **Questions for the user listed before building**, and answered: anything the paper leaves open (which pages repeat
      and how many, which numbers the host deals, what locks after issue, which print copies exist, which boxes are coded
      versus written in).

## 1. Package scaffold

- [ ] Folder `packages/forms/<jurisdiction>/<form>/` (the workspace glob `packages/forms/*/**` picks it up; run `yarn install`).
- [ ] `package.json`: `@forms/<form>`, `private`, `type: module`, `main`/`module`/`typings` on `dist`, scripts `build`,
      `build-ts`, `clean`, `test`, `test-types`, `test-watch` (and `generate` with value lists). Dependencies:
      `@forms/catalog`, `@forms/core`, plus `@forms/value-lists`, `@forms/violations`,
      `@forms/printing` as used; `@forms/workflow` and `@common/testing` for tests. **Never `@forms/report-viewer`.**
- [ ] `tsconfig.json` (extends `../../tsconfig.base.json`, `rootDir: src`, `include: ["src", "types"]`), `test/tsconfig.json`,
      one-line `vitest.config.ts`, `types/vite-env.d.ts`.
- [ ] The package's own `CLAUDE.md` (file map, decisions, anything skipped on purpose).

## 2. Identity and wiring

- [ ] `CATALOG_IDENTITY` (`name`, `description`, `version`) declared once, beside the form model or in `module.ts`;
      never written as a literal anywhere else.
- [ ] `module.ts`: registers the catalog item (`type`, `load` importing form, schema, components, value lists,
      violations), registers value lists, violations (`registerList`, `registerViolations`) and print profiles
      (`registerProfiles`) as the form has them; registers the form's service.
- [ ] `options.ts`, `form-package.ts` (the `IFormPackage` handle, with `test/form-package.test.ts`), `index.ts` (exports
      the handle, the data contract type, the value list ids).

## 3. Schema (`src/models/<form>-form-schema.ts`)

- [ ] Every page: `DefinitionFactory.page(name, form, Model, { isRepeating?, maxPages?, title? })`. A page the officer
      adds more of is `isRepeating`; give `maxPages` if the form caps it; give `title` when the page repeats (it names
      wizard list entries, "Person 2").
- [ ] Every section: `{ title, isShared?, dictationName? }`. **`title` always** (it heads the wizard step and review card).
      `isShared` for a section that reads the same on every repeated page (violator, vehicle, officer).
- [ ] Section collections (rows): `count`, `{ title, itemTitle, dictationName? }` (`itemTitle` is one row: "Passenger").
- [ ] Every field: a real `label` (the review, validation panel and wizard all show it; never `""`), `ctor`, and as
      needed `numberedBy` (`"form"` for a number the form works out, `"host"` for one the host deals, such as a ticket number), `dictationNames`, `dictationLabel`. Hidden fields (`HiddenFieldModel`) for links and ids.
- [ ] No section property named `name`, `id`, `revision` or `definition`.
- [ ] Crash forms: `pageLinks` (person → unit, `isPaired`), the unit page stamping its id.

## 4. Models

- [ ] Form model extends the family base; assigns `CATALOG_IDENTITY`; declares its `workflow` directly (preset, or
      `.with({...})` for the state's locks — what is editable after issue, e.g. S438 locks its charge pages).
- [ ] `initialize()` stamps what the form fills itself (date, time), locking what nobody types, and adds the behavior and
      rule collections (`addBehaviorCollection`, then `addRuleCollection`).
- [ ] `<form>-behaviors.ts` for boxes that follow another answer: `createBehaviorCollection(schema)` with a
      `CloseFieldBehavior` (a model until its make, a Specify box until its Other) and a `ClearFieldBehavior` where a
      change empties a box; the schema holds it as `behaviorCollection` (core's *Behaviors*). Components take no `disabled`.
- [ ] `numberPages()` for forms that number people and units; `variants`/`applyVariant` for forms with more than one shape.
- [ ] A `PageModel` per page and a `SectionModel` per section with typed `getX()` accessors.
- [ ] A formats file (`<form>-formats.ts`) for the form's own masks.

## 5. Components

- [ ] Form component: `FForm` + `FPageCollection` with a group per page definition, in printed order.
- [ ] A component per page and **one per section**, mirroring the models tree. A section is wrapped in `memo` (a named
      function) and reads with `useSection<XSectionModel>(binding)` (`useSectionCollection<…>` for a collection); write with
      `binding.setValue()`. A page reads only definitions and dropzones, and the form root follows only `form.id`.
- [ ] Fields through the bound `F*` boxes (`FTextField`, `FTextAreaField` for narratives, `FNumberField`,
      `FSelectField`, `FCheckboxField`, `FExternalField`), masks from core or the formats file.
- [ ] Bands as `FBorder background="black"` + `FLabel textColor="white"`; colours from the form palette, not Bootstrap
      classes. BEM class names (`f-block__element`).
- [ ] Dropzones (`PersonDropzone`, `VehicleDropzone`, `ViolationDropzone`) where the form takes records, registered on the page model.
- [ ] **Wizard ready:**
  - [ ] every section's `FSection` gets `binding={binding}` (a section drawn by several components marks each part);
  - [ ] section headings and bands that the step title replaces wrapped in `<FShowIn layout="paper">`;
  - [ ] each row of a section collection wrapped in `<FSectionRow index={index}>`; boxes the form numbers itself paper-only;
  - [ ] labels the paper draws as separate boxes still exist as the fields' own labels.

## 6. Value lists

- [ ] Code lists as JSON in `data/`, `yarn generate` into `src/generated/`, registered in `value-lists.ts` with
      form-prefixed ids (`sc-s438:...`), served through the form service's `get*Options`.
- [ ] No invented codes: a box with no authoritative list is a text field.

## 7. Mapping

- [ ] The data contract `I<Form>Data` (the form's own; no shared cross-form model).
- [ ] The hand-written `FormMapper`: `extract`/`populate` per section side by side, `read`/`write` mirrored, threading
      `readOnlyFields` where the host can lock values. Repeating pages: add pages in `populate` (`ensurePageCount`,
      `mapPages`), write shared sections onto the first page and `spreadSharedSections`.
- [ ] Crash forms only: the common export (`getCrashData()`, MMUCC) — export only.

## 8. Rules

- [ ] `<form>-rules.ts`: required fields, lengths, ranges, patterns, conditions; names prefixed with the form.
- [ ] Row rules gated with `SectionFilledCondition`; linked-page rules (`LinkedPageRule`, `LinkedPageCondition`) on crash forms.
- [ ] Messages that name their box ("Location is required"), since the review shows the message alone when it does.

## 9. Integrations the form may need

- [ ] **Violations** (citations): `violationListId` on the form model, the violation list, `registerViolations` with
      `apply`/`getApplied` in the form service; the wizard's Add opens the panel automatically.
- [ ] **Printing**: print profiles (copies and their page names) through `registerProfiles`.
- [ ] **External fields** (diagrams): `ExternalFieldModel` + `FExternalField`.
- [ ] **Revisions**: a new edition as `revisions/<edition>/` with its migrations (see the demo crash's `2026-10`).
- [ ] **Dictation**: `dictationName`s for sections whose labels repeat, `dictationNames`/`dictationLabel` for awkward labels.

## 10. Sandbox (`packages/examples/01-forms`)

- [ ] Dependency in its `package.json`.
- [ ] Handle added to `forms` in `src/report-viewer-setup.ts` (alphabetical).
- [ ] Route in `src/form-routes.ts`.
- [ ] Fixtures in `src/example-data.ts` through `defineForm<IFormData>`: `records` (a `mock-<form>-data.ts` with at
      least `new`, `full`), and as the form needs `presets`, `templates`, `assign` (numbers the host deals, locked) and `held`.

## 11. Tests (each package keeps its own fixtures)

- [ ] `test/fixtures/form.ts` and a mount helper.
- [ ] Every component its own test file: each box writes its own field; page tests draw every section.
- [ ] Mapper round trip over a `Required<IFormData>` fixture, a distinct value per field.
- [ ] Rules, workflow through the real `WorkflowService`, dropzones, dictation names.
- [ ] Wizard: the step list (titles, lists, review) and every section marked, with the right headings left to paper.

## 12. Verify, then hand over

- [ ] `yarn test`, `yarn test-types`, `yarn build` (package dists the dev server uses) and `yarn build-forms` (the sandbox).
- [ ] In the browser on the user's server (never start or stop it): paper, the wizard, print, review mode, a saved and
      reopened record, the night theme, a phone width.
- [ ] Docs: the package's `CLAUDE.md`, and the package table in [CLAUDE.md](CLAUDE.md).
- [ ] Report what was skipped on purpose and any open questions.
