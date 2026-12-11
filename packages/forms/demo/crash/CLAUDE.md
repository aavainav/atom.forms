# `@forms/demo-crash`

A small crash report that exists to **try new functionality on before it goes into a real form**. Build a cross-form
feature here first, see it working and tested, then bring it to the state crash reports (TR-310). Keep it current with
core: a demo that lags core is no longer a fair place to try things.

It is deliberately small, but it carries every feature a crash family has once:

| Feature | Where |
| --- | --- |
| Person and unit pages paired by a page link (hidden ids) | `personUnitLink` in the schema; `personHeaderUnitId` → `unitHeaderUnitId`, stamped as a unit page initializes; `linkFirstPerson` on start |
| Paired pages woven in the tab strip and print, added and removed together | `components/demo-crash-form.tsx` (core's `FPageCollection` does the weaving) |
| A report number dealt by the host and closed | `headerReportNumber` (`numberedBy: "host"`) in the collision header; the sandbox's `assignNumber` deals one for a new report, written like TR-310's (`2600001`). `getReportNumber()` answers it and `getReportNumberTerm()` calls it a "crash report number" |
| Auto-numbered Person # and Unit #, passengers numbered as persons | `numberedBy: "form"` field specs; `DemoCrashFormModel.numberPages` |
| A section collection (passenger rows) with per-row rules | `passengersSection` (3 rows), rules gated on `SectionFilledCondition` |
| Charges against a unit's driver, a statute and charge per row | `violationsSection` on the unit page (2 rows, both editions); `ViolationsMapper` maps the rows for every edition's `UnitPageMapper` |
| Dictation names: a repeated label told apart by section, and a row reached by its number | `dictationName` "person" and "passenger": "person first name", "passenger 2 first name" (or "passenger two") |
| Link rules, and a rule reading across pages | `LinkedPageRule.linked/unique`; date of birth vs the collision date |
| Date and time of the crash stamped on start (`CrashForm`) | `setDateOfCrash` (closed) / `setTimeOfCrash` (open) |
| An external field (a diagram drawn in a third-party editor) | `narrative-page/diagram-section` |
| Person and vehicle drop zones, own and national value lists | `models/*/dropzones/`, `value-lists.ts` |
| A print copy, `crashWorkflow`, and the common `getCrashData` export | `module.ts`, `DemoCrashFormModel` |
| A box following another answer (core's *Behaviors*) | `models/demo-crash-behaviors.ts`: each unit's model closed until a make is picked and emptied by a new one; it takes `IDemoCrashBehaviorSchema`, only the fields it reads, so both editions share it as they share the rules |
| A citation started from a person: who can be cited, and what the citation starts with | `getPrefillCandidates` / `getPrefill` on `DemoCrashFormBase`, each person page named by its lasting `personHeaderPersonId` (stamped as the page initializes); each edition's `getPrefillVehicle` gives its vehicle (Rev. 10/2026 has no plate state to give), and `getPrefillViolations` the unit's filled violation rows, since every person page is its unit's driver. The sandbox offers the demo citation and the demo warning as its child forms, and `/demo/child-reports` shows what is created |

Layout: the crash page is 1024px wide and about 974px inside; each row has one box that fills the rest and every row
is `height={44}`.

**Editions.** `src/` is Rev. 07/2024, version `2024-07`, the base a later edition reuses. Its behaviour lives in the
abstract `DemoCrashFormBase<TData>`; `DemoCrashFormModel` adds only the version and mapper. The mapper is a shell over
a page mapper per page (`mapping/pages/`, each a core `FieldMapper`), so an edition swaps only the page whose contract
changed, and the contract is split the same way (`IDemoCrashCollisionData`, `IDemoCrashNarrativeData`). The rules take
`IDemoCrashRuleSchema`, only the fields they read, so an edition's schema passes as long as it keeps those.

**Rev. 10/2026** (`src/revisions/2026-10/`, version `2026-10`) is the first revision, and holds only what changed: Plate
State is gone and Plate Type (its own list) is added. Its files are the contract overlay (`Omit` over the base's), the
`PlateTypeMigration` step, its value lists, its schema (the one file written out whole: definitions belong to their form,
so it repeats the base's tree with the base's page and section models and its own vehicle section), its vehicle section
model, a form on `DemoCrashFormBase`, a mapper shell with its own `UnitPageMapper`, its vehicle section component, and
the unit page and form components, copied only because each imports its child. Its file names and class names match
the base's. `module.ts` registers one catalog item per edition through `registerEdition`; the latest is `2026-10`, since
`yyyy-MM` sorts as text. Tests for it sit under `test/revisions/2026-10/`, and the section fixture mounts either edition.

The sandbox renders Rev. 10/2026 at `/demo-forms/crash` (`?record=full` or `?record=minimal`). The sandbox loads form packages
from `dist/`, so rebuild (`yarn build`) to see a change there.

## Tests

`yarn test`, `yarn test-types`. Every component has a test file. Sections use
[test/fixtures/section.ts](test/fixtures/section.ts) (`mountSection`, `mountRows` for the passenger rows, `mountPage`),
with `expectEveryBoxWritesItsField` checking each box writes its own field and no other; a closed box goes in
`closed`. Sections are drawn over the real service with stand-in lists (`createStandInLists` in
[test/fixtures/service.ts](test/fixtures/service.ts)), each list answering the codes 1 and 2 described by its id, and
`expectEveryBoxWritesItsField` takes `lists` and checks each coded box draws from the list named. A test needing the
real data passes `createValueLists()`. [test/value-lists.test.ts](test/value-lists.test.ts) checks the lists themselves
and which list each `get…Options` answers. Numbering is checked through `FormModel.populate` or the form controller, since the mapper's own `populate`
does not number. The full-value records live in [test/fixtures/data.ts](test/fixtures/data.ts), carrying the numbers
the form would give; the mapper round trip uses the whole report, and each page mapper's test its own slice.
