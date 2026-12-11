# `@forms/public-contact-or-warning` — SC Form 432 (Public Contact / Warning)

Catalog identity: **name `"SC Form 432 - Public Contact / Warning"`, version `"1.0"`**. Sandbox route `sc/432`, which the host owns. Module name
`public-contact-or-warning`. Form type **`"warning"`** (extends `WarningForm` — it is neither a citation nor a
crash). Form factory version string `"v2025"`.

The record completed when a stop results in no citation and no arrest, per SC Code 56-5-6560(A). It carries the base
`warningWorkflow` unmodified (id `"warning"`): the one `issue` transition stamps the issued date and time and closes
the whole form (`setMode("viewable")`), unlike S438's citation workflow which only closes what it charges.

**The warning's number is the host's, kept but not drawn.** The printed form has no box for one, so the agency
section's `agencyWarningNumber` (published as `warningNumber`) is a hidden field with `numberedBy: "host"`: dealt by the
data manager's `assignNumber` as a new warning starts, and what `getReportNumber()` answers; `getReportNumberTerm()`
calls it a "warning number". `setTicketNumber()` is a no-op.

**It can be started from a crash's person** (`applyPrefill`, the TR-310's second child form in the sandbox): the
person, their licence and vehicle, and the crash's county, date, time and coordinates as the stop's. Codes are looked
up in its own lists by name, then code (race by its code, since the TR-310 types one), and left blank when not held;
dates are written `mm/dd/yyyy` as S438 writes them, coordinates to five decimals, the middle initial from the middle
name, and a date or time it can't read is left blank. The prefill names no route on its own, so the route, the reasons,
the agency and the officer are left to the officer. The source links back.

The **middle-sized** form package: one page, fixed (no repeating pages), a synchronous mapper, but with option
fields and its own value lists. Reach for this one as the template for a single-page form with code lists.

## Structure

```
record-page  9 sections: agency, person, route, stop, vehicle, officer,
                         nature-of-contact, primary-reason, searches
```

11 section components for 9 sections — `person-race-section.tsx` and `latitude-longitude-section.tsx` both bind to
the **person** section, splitting it visually to match the printed form. Every box is drawn with the core field
wrappers (`FTextField`, `FNumberField`, `FSelectField`, `FCheckboxField`) at pixel widths. Component tests live in
`test/components/record-page/`, one per section. [test/fixtures/section.ts](test/fixtures/section.ts)'s `mountSection`
draws one over a real form through a real form controller and the real service, over stand-in lists (`createStandInLists`
in [test/fixtures/service.ts](test/fixtures/service.ts): each list answers the codes 1 and 2, described by its own id).
`expectEveryBoxWritesItsField` fills in each box and checks it changed its own field and no other; every coded box is
named in `lists` with the list it draws from, the person section's other parts go in `drawnElsewhere` (it is drawn in
three), and a set of radios answering one question in `oneOf`. The record page's own test draws it whole (`mountPage`)
and checks every field has a box (`getPageFieldIds`), which catches a field none of the person section's parts draws.
[test/value-lists.test.ts](test/value-lists.test.ts) checks each list has codes, each once, the two generated ones against
their `data/` files, and which list each `get…Options` answers.

2 dropzones: `RecordPagePersonDropzone`, `RecordPageVehicleDropzone`.

## Files

| Path | Contents |
| --- | --- |
| [src/models/public-contact-or-warning-form-schema.ts](src/models/public-contact-or-warning-form-schema.ts) | **Read first** (~271 lines). The whole definition tree; `ruleCollection` delegates to `createRuleCollection(this)`. |
| [src/models/public-contact-or-warning-formats.ts](src/models/public-contact-or-warning-formats.ts) | The masks of this form's own: `publicContactOrWarningSccjaNumberMask`, the officer's SCCJA number as eight digits, `1234-5678`, which its rule checks too. |
| [src/models/public-contact-or-warning-rules.ts](src/models/public-contact-or-warning-rules.ts) | `createRuleCollection(schema)` — ~166 lines, grouped by section with the `natureOptions` / `primaryReasonOptions` checkbox arrays declared at the top. |
| [src/models/public-contact-or-warning-behaviors.ts](src/models/public-contact-or-warning-behaviors.ts) | `createBehaviorCollection(schema)`: the boxes that close and clear as other answers change. See *Boxes that follow another answer*. |
| [src/models/public-contact-or-warning-form.ts](src/models/public-contact-or-warning-form.ts) | `PublicContactOrWarningFormModel`. Adds the behavior and rule collections in `initialize()`; `getRecordPageCollection()`. |
| [src/models/record-page/](src/models/record-page/) | `record-page.ts` + one file per section + `dropzones/`. |
| [src/components/](src/components/) | Root form, route loader, and `record-page/` mirroring the models tree. |
| [src/mapping/public-contact-or-warning-data.ts](src/mapping/public-contact-or-warning-data.ts) | `IPublicContactOrWarningData` — **flat**, ~70 optional fields. Option fields are typed `IOptionValue`. |
| [src/mapping/public-contact-or-warning-mapper.ts](src/mapping/public-contact-or-warning-mapper.ts) | `populate` is **synchronous**; one `extract`/`populate` pair per section, adjacent. Every section method threads `readOnlyFields`, so any field a host's `IReportViewerDataManager.read` marks `true` comes back locked — the agency section is simply the one the sandbox demonstrates it on (`/sc/432?record=new`), locking the agency name while leaving city and county editable. |
| [src/services/public-contact-or-warning.ts](src/services/public-contact-or-warning.ts) | `IPublicContactOrWarningService` — 2 `apply*Dropzone`, 6 `get*Options`, and `resolveVehicleDropzone`. |
| [src/value-lists.ts](src/value-lists.ts) | `PublicContactOrWarningValueListId` + `publicContactOrWarningValueLists`. |
| [src/generated/](src/generated/) · [data/](data/) | 2 generated lists (counties, race-ethnicities) + their source JSON and `lists.json`. |
| [src/module.ts](src/module.ts) · [form-package.ts](src/form-package.ts) · [options.ts](src/options.ts) | Wiring: `module.ts` registers the catalog item, its `load` building the schema. `options.ts` is currently empty. |

## Value lists

Owned by this form, ids prefixed `sc-432:` (see [`@forms/value-lists`](../../value-lists/CLAUDE.md) for why):

| Id | Source |
| --- | --- |
| `sc-432:county` | generated from `data/counties.json` |
| `sc-432:race-ethnicity` | generated from `data/race-ethnicities.json` (the legacy codes this record was built against) |
| `sc-432:gender` | **hand-written inline** — three values, no code list to generate from, but still goes through the registry so there is one way a list is reached |

Also drawn from `@forms/value-lists`: `ValueListId.state`, `vehicleMake`, `vehicleModel` (national code sets).

`yarn generate` regenerates `src/generated/` from `data/lists.json`. Never statically import from `src/generated/`.

## The vehicle make/model dependency

The one dependent select on this form:

- **UI** ([components/record-page/vehicle-section.tsx](src/components/record-page/vehicle-section.tsx)): the model
  `FSelectField` gets `parentValue={makeCode}`, which reaches the loader as its argument and joins the
  cache key. No field carries any notion of another field.
- **Closing and clearing** are behaviors (core's *Behaviors*), in
  [public-contact-or-warning-behaviors.ts](src/models/public-contact-or-warning-behaviors.ts): the model is closed until
  a make is picked and emptied by a new make, in the same publish as the make, so the record is never momentarily
  holding a model belonging to a make it no longer has. The make is written with a plain `binding.setValue`.

## Boxes that follow another answer

All in `createBehaviorCollection` ([public-contact-or-warning-behaviors.ts](src/models/public-contact-or-warning-behaviors.ts)),
which the schema holds as `behaviorCollection` and the form adds in `initialize()`:

- the vehicle's model, above;
- each Specify box (nature of contact, primary reason, basis of search) is closed until its Other is ticked;
- each consent Yes/No pair is closed until its box (Consent Search Requested, Consent Given) is ticked, and emptied as it
  is unticked; a loaded record keeps what it holds. Which of a pair is ticked stays the section's
  (`selectConsentRequested` / `selectConsentGiven`), since that is one edit choosing between two boxes.

[test/models/public-contact-or-warning-behaviors.test.ts](test/models/public-contact-or-warning-behaviors.test.ts) drives
each through a real form controller.

**Dropped vehicles need resolving before applying.** A drop carries make/model as *names* with no codes, so
`record-page.tsx` calls `service.resolveVehicleDropzone(dropzone)` (async, consults the value lists) and only then
`applyVehicleDropzone` inside the update. The make resolves first — a model name only identifies a model underneath
a make. An unrecognized name is **cleared** rather than carried onto the form.

## Rules worth knowing

- `RequiredSelectionRule` on the nature-of-contact group (21 options) and the primary-reason group — reported once
  against an anchor field so an unanswered group doesn't mark the whole section in error.
- The primary-reason group's requirement is gated:
  `.when(new FieldValueCondition(primaryReason.primaryReasonOtherSpecify, ComparisonOperator.isEmpty))`.
- "Other" checkboxes require their explanatory text via
  `.when(new FieldValueCondition(nature.natureOther, ComparisonOperator.equals, true))`.
- Coordinates use `coordinatePattern = /^-?\d+\.\d{5}$/` — **exactly five** decimal digits — plus a
  `NumberRangeFieldRule` for the ±90 / ±180 bounds.
- `CompositeRule.and(field, f => [...])` is used to stack length + alphanumeric on the CAD call number.

## Recipes

**Add a field**: schema `defineFields` → `IPublicContactOrWarningFormSchema` interface → section model → section
component → `IPublicContactOrWarningData` → the mapper's `extract`/`populate` pair → a rule in
`createRuleCollection` if needed.

**Add an option field backed by a new list**: drop the JSON in `data/`, add it to `data/lists.json`, `yarn generate`,
add the id to `PublicContactOrWarningValueListId` and a dynamic-`load` definition to
`publicContactOrWarningValueLists`, add a `get*Options` method to the service, then use `FFieldSelect` with
`options={loadXOptions}` (wrapped in `useCallback`).

**Add a checkbox to a mutually-exclusive group**: add it to `defineFields`, the section model, the component, the
data contract, the mapper, **and** the corresponding options array at the top of
`public-contact-or-warning-rules.ts` — the `RequiredSelectionRule` will not see it otherwise.
