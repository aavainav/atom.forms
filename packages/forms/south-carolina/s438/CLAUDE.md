# `@forms/s438` — SC S438 Uniform Traffic Ticket

Catalog identity: **name `"S438 Citation"`, version `"1.0"`**. Sandbox route `sc/s438`, which the host owns. Module name `s438-citation-form`.
Form type `"citation"` (extends `CitationForm`).

The simplest of the citation packages: three page types, six value lists of its own. Reach for this one as the template for
putting the violation selector on a form — it is where that pattern was worked out first.

## Structure

```
front-page   9 sections: header, violator, vehicle, owner, court, violation,
                         violation-location, arresting-officer, footer
             repeats: one front page per violation, on a court citation
trial-page   10 sections: header (void, notes), violator, vehicle, owner, court, violation,
                          violation-location, arresting-officer (+ bail received), court-information, footer
             repeats: one trial page per violation, on a trial citation
notice-page  0 sections (static printed notice text)
```

**A citation is a court citation or a trial citation, never both.** A court citation is written on the front pages,
a trial citation on the trial pages, and either way the notice page follows. The copy a citation is not on has **no
pages**: an empty page collection draws no tab and none of its rules run, so the other copy can never block issuing.
There is no stored flag -- `getCitationType()` answers `"trial"` when there are no front pages. `setCitationType(type)`
empties the other copy and, when the chosen copy had no page, creates one and stamps the date and time of violation on
it. `initialize()` ends as the default variant, Court (flagged `isDefault`); `getVariant()` answers with the citation type. The form declares `variants` Court and Trial, which the report viewer
lists under "Blank forms" when a new form is started; `applyVariant` is `setCitationType`. The pages are declared
front, trial, notice, so whichever copy is present comes before the notice page.

**The trial page holds its own copy of everything.** Its top half mirrors the front page's sections, but as separate
`trial-*` definitions, models, components and `trial*` data-contract fields. "Same as Original" is a checkbox only;
it does not fill in the charge convicted of.

**On both copies, every section but `violation` and `footer` is `{ isShared: true }`.** The S438 prints one charge per
ticket, so a stop producing three charges produces three pages, and the violator, vehicle, owner, court, location and
officer boxes read the same on all of them — a write to any of those fans out to every page. Only the violation section
and the footer's ticket number differ. The violation *location* is shared: one stop happens in one place. Both pages are
titled "Violation", which names the wizard's list of them ("Violation 1"), since two sections differ per page. As a
`CitationForm` it locks its additional pages (core's `lockAdditionalPages` setting, on unless the host turns it off):
on paper, page 2 and later draw the violator, vehicle, owner, court, location and officer boxes closed, and their
dropzones, so the stop is edited on the first page; each page's violation and footer stay open.

**Each violation is a ticket with its own number, dealt by the host.** Both footers' ticket number boxes are
`numberedBy: "host"` and locked as core builds them, so core asks the data manager's `assignNumber` for one per page -- on a new
citation, and again for each violation added -- and tells `releaseNumber` of a removed one. In the data each is its
violation's: `violationTicketNumber` (or `trialViolationTicketNumber`), flat for the first and in each
`additionalViolations` (or `additionalTrialViolations`) entry for the rest. The schema keeps its `footerTicketNumber`
and `trialFooterTicketNumber` names.

8 dropzones: violator (person), owner (person), vehicle and violation on the front page, and the same four on the
trial page. Both violation dropzones lock the boxes they fill, as a chosen violation's are.

## Files

| Path | Contents |
| --- | --- |
| [src/module.ts](src/module.ts) | `S438CitationModule` and its exported `CATALOG_IDENTITY`. `configure` registers the catalog item with a `load()` that dynamically imports the model, schema, components and violations, registers the mapper and violations, and constructs `new S438FormSchema()` -- none of it runs until a host actually opens this form. |
| [src/form-package.ts](src/form-package.ts) · [src/options.ts](src/options.ts) · [src/index.ts](src/index.ts) | Wiring. `options.ts` is currently empty. |
| [src/models/s438-form-schema.ts](src/models/s438-form-schema.ts) | **The one file to read first.** The whole definition tree plus an inline `ruleCollection`. |
| [src/models/s438-form.ts](src/models/s438-form.ts) | `S438FormModel extends CitationForm`. `variants`, `getCitationType`/`setCitationType`. |
| [src/models/front-page/](src/models/front-page/) | `front-page.ts` + one file per section + `dropzones/`. |
| [src/models/notice-page/notice-page.ts](src/models/notice-page/notice-page.ts) | Sectionless page model. |
| [src/models/trial-page/](src/models/trial-page/) | `trial-page.ts` + one file per section + `dropzones/`. Class names are `Trial`-prefixed; file names mirror `front-page/`. |
| [src/components/](src/components/) | `s438-citation-form.tsx` (root) and `front-page/`, `notice-page/` and `trial-page/` mirroring the models tree. Both pages' sections use core's `FTextField`/`FNumberField`/`FCheckboxField` wrappers and size every box with a pixel `width` -- each row adds up to 588px, the 640px citation page less its padding and border. |
| [src/mapping/s438-data.ts](src/mapping/s438-data.ts) | `IS438Data` — flat, every field optional, plus `variant` and `additionalViolations`/`additionalTrialViolations` for the charges beyond the first. `IS438ViolationData`/`IS438TrialViolationData` are the per-page halves. |
| [src/mapping/s438-mapper.ts](src/mapping/s438-mapper.ts) | `S438Mapper extends FormMapper<S438FormModel, IS438Data>`. Reads and writes only the copy the citation is on. `populate` is **async**, since the pages repeat and creating one means awaiting `initialize`. |
| [src/services/s438-citation.ts](src/services/s438-citation.ts) | `IS438CitationService` — four `apply*Dropzone` methods for the front page, four `applyTrial*Dropzone` for the trial page, plus `applyViolations`/`getAppliedViolations`, which work on whichever copy the citation is on; a `get*Options` per list; and `resolvePersonDropzone`/`resolveVehicleDropzone`, which the pages await before applying a drop. |
| [src/value-lists.ts](src/value-lists.ts) · [data/value-lists/](data/value-lists/) | `S438ValueListId` + `s438ValueLists`: `sc-s438:county` and `sc-s438:race` (copies of the SC 432's, the race list in its source order, which a lookup by name relies on), `sc-s438:hair-color`, `sc-s438:eye-color` and `sc-s438:license-class`, each generated from its file in `data/value-lists/`, and `sc-s438:gender` (written out). In a folder of their own, since `data/lists.json` is the violation generator's; `yarn generate` runs both. |
| [src/violations.ts](src/violations.ts) · [data/](data/) · [src/generated/](src/generated/) | The `sc-s438:violation` list. |

## Notable specifics

- **Its dates, times and ZIP codes are masked** as they are typed: every date box takes `s438DateMask`
  (`mm/dd/yyyy`) and every time box `s438TimeMask` (military `hhmm`, no colon), both from
  [src/models/s438-formats.ts](src/models/s438-formats.ts), so the front-page and trial copies cannot drift apart, and
  every ZIP box core's `zipCodeMask`. The SCCJA officer number takes `s438SccjaNumberMask`, eight digits written
  `1234-5678`, and its rule checks the same. The coordinates take `s438LatitudeMask` (`##.#####`) and
  `s438LongitudeMask` (`-##.#####`, the minus written in): South Carolina's two degrees and exactly 5 decimals, the 8
  and 9 characters the boxes hold, which `coordinatePattern` checks too. They match what its rules check and what it stamps on itself; the record holds
  what the box shows.
- **Rules live in [src/models/s438-rules.ts](src/models/s438-rules.ts)** (`createRuleCollection(schema)`, like the other
  forms), taken from the agency's business-rules sheet. One `createTicketRules` builds the rules for a copy of the
  ticket from its fields, and is called for the front page and again for the trial copy's own fields; the court's
  disposition rules are separate. Behaviours (CDL auto-set, the none boxes, Same as Driver) are still to do. The coded
  boxes carry no length rules, since a picked code always fits, and the court's state is `FieldConditionRule.oneOf`
  `SC`, as a pattern rule reads an option box as text.
- **One-answer Yes/No pairs are radios**, still drawn as square boxes: the CDL answer on both violator sections
  (`selectCommercialDriverLicense`) and the court appearance on the trial violation section
  (`selectCourtAppearanceRequired`). Picking one ticks it and clears the other in one update; the data keeps its two
  booleans. The front page's court appearance pair is not drawn at all.
  - **[src/models/speeding-rule.ts](src/models/speeding-rule.ts)** is S438's own rule (core exports `Rule` and
    `RegisterRule` for this), registered as `sc-s438:speeding-rule`. `speedingStatutes` maps each speeding statute, as the violation list writes it, to how
    far over the limit it covers -- 56-5-1520(G)(1)-(4) in their bands, 56-5-1570(A) just over. The issue goes on the
    section number. The two speed boxes (`violationSpeed`/`violationSpeedLimit`, per charge) are required for any of
    those statutes, by an ordinary required rule gated on the same table. Matching is exact, so a statute typed
    unpadded (`56-5-1520(G)(1)`) is not recognised as speeding.
  - Comb. needs two other vehicle types (`RequiredSelectionRule.atLeast`), trial copy only like the other type rules.
  - Birth date is `notInFuture`; date of trial is `inFuture` (after today). On the trial copy the trial date is held to
    the future only until a disposition date is entered, since the court disposes of the case after the trial.
  - The front page does not draw race, sex or the vehicle types, so their rules apply to the trial copy only
    (`ITicketOptions`); a rule on a box that is never drawn could never be satisfied.
  - The violation section pattern checks only the statute's numbers up front (`xx-xx(x)-xxx(x)`, or `ORD.…`) and
    leaves the subsection suffix alone, since the violation list writes those every which way. A test holds every
    statute in the list to it.
  - "Case before" is required only once the court has entered a disposition date.
  - Dates are `mm/dd/yyyy` and times military `hhmm`, by pattern. `DateRangeFieldRule` reads `mm/dd/yyyy` as well as
    `YYYY-MM-DD`.
- **Form self-stamping.** `CitationForm.initialize()` chains `setDateOfViolation().setTimeOfViolation().setTicketNumber()`. Every
  `ICitationForm` setter returns `this` and threads its change back through the page collection via the private
  `setFirstPageValue(pageDefinition, sectionDefinition, fieldDefinition, value, isEnabled)` helper, onto the first
  page of whichever copy the citation is on — the same shape as
  `TR310FormModel.setCollisionValue`. A setter returning `void` here would have its work silently discarded, since
  the model is immutable.
  - `setDateOfViolation` stamps `MM/DD/YYYY` (`formatUsDate`, from `@forms/core`) and **disables** the box.
  - `setTimeOfViolation` stamps military `hhmm` (`formatMilitaryTime`, from `@forms/core`) and leaves it editable, matching the time rule. The base `initialize()` calls it, so a new form starts with it.
  - `setIssuedDate` / `setIssuedTime` return the form unchanged — the citation has no boxes for them distinct from
    the arrest date and time of violation.
- **Started from a crash's person** (`IReportPrefill`, from the TR-310): `applyPrefill` reads the prefill into
  `IS438PrefillValues` once, then writes it under the keys of whichever copy the citation is on (`toCourtData` /
  `toTrialData`) through `populate`: the person as the violator with their licence, the vehicle, the owner, and the
  crash's place, date and time as the first charge's. Codes are looked up by name then code -- the states and make in
  the national lists, the county, race, sex and licence class in the ticket's own -- and left blank when not held. Dates
  are rewritten `mm/dd/yyyy`, coordinates rounded to the boxes' 5 decimals, ZIP codes cut to 5 digits. The owner is left
  off when it is the violator by name, since the owner boxes are for an owner who is not. The crash's date replaces the
  stamp and stays closed; one it can't read is cleared and opened (`clearDateOfViolation`), and an unreadable time is
  cleared. The citation has no model box, so the vehicle's model is not carried. Each of the crash's charges is looked up
  with `findViolation` in the ticket's violation list (the statute decides; offenses sharing a statute need the list's
  exact wording) and written as the list words it, section number, description, points and court appearance locked as a
  pick is (`lockCharges`): the first flat, the rest a page each with the crash's date and time. One the list doesn't hold
  is left for the officer.
- **The workflow is South Carolina's own.** `S438FormModel.workflow` is `citationWorkflow.with({ id: "sc-citation", locks })`:
  the transitions are the citation family's (one, `issue`), and only the lock differs. In SC an officer may correct an
  issued citation until the court takes it, so issuing closes just what the citation *charges* -- the violation section,
  the violation-location section, and the set of pages (so no page can be added or removed, which is how a
  violation would otherwise be moved), on the front and trial copies alike. Everything else, the trial copy's
  court-information block included, stays editable and the form stays in `editable` mode. "The court has taken it" is
  the host's to say, by loading the record `viewable`. `FDropzone` asks
  `binding.isSectionLocked` of every zone's section as well as the mode, so the violation zones close with the lock, and the same lock is applied again when
  an issued record is loaded. Georgia and Oklahoma keep the family's whole-form lock.
- `setTicketNumber` returns the form unchanged -- the host deals each violation's ticket number as its page is added.
- `getReportNumber` is the first violation's ticket number on whichever copy the citation is on, once the host has
  dealt one; the status bar, Report details and a crash's link to the citation show it. `getReportNumberTerm` calls it
  a "ticket number", as a crash's "A S438 Citation for ... was created with ticket number #..." says.
- **Coded boxes, on both copies**: every state (the violator's, the license's, the plate's, the owner's and the court's)
  and the vehicle make draw from the national lists, showing the code; the violation county from `sc-s438:county`,
  showing the name; the license class, hair and eyes from `sc-s438:license-class`, `sc-s438:hair-color` and
  `sc-s438:eye-color`, showing the code; and the trial copy's race and sex from `sc-s438:race` and `sc-s438:gender`. City
  stays text, as there is no list for it; the citation has no model box. A class A, B or C, or AM, BM or CM (the same with
  motorcycles), asks for CDL Yes.
- **A drop is looked up before it applies.** The vehicle dropzones hold the dropped make as a name
  (`{ value: "", description }`), and core's `PersonDropzone` the dropped state as its code (`{ value, description: "" }`);
  `resolveVehicleDropzone` / `resolvePersonDropzone` turn them into the list's own option -- a state by its code, else
  its name -- or clear one the list doesn't know, and the pages await them before applying.
- `IS438Data` says which copy it is on in `variant` (the default variant, a court citation, when omitted), and `populate` reshapes the form to it first; a record naming none, such as a host template,
  keeps the copy the form was started as. It keeps the first charge, with its ticket number, in its **flat** `violation*` (or
  `trialViolation*`) fields and carries the rest in `additionalViolations` (or `additionalTrialViolations`), each with
  its own ticket number. `extract` reads the shared sections from the first page only; `populate` adds its pages with
  `ensurePageCount`, writes the shared sections onto the first page and spreads them onto the rest
  (`spreadSharedSections`), since a page it creates goes through `createPage` rather than the form controller and so is
  not seeded for it. Pages beyond the end of `additionalViolations` are left alone, not removed.

## The violation selector

The list is `sc-s438:violation`, generated from [data/violations.json](data/violations.json) — a **starter set**,
not an authoritative one: the SCDPS publishes no machine-readable code list with the S438, so the point values and
court-appearance flags need checking against the current Code. An agency serving its own list registers over the
id, which replaces this outright.

`S438CitationService.applyViolations` is what the selector calls. It:

It works on the front pages of a court citation and the trial pages of a trial one, the same way:

1. finds the first page with **no charge on it** — no section number and no description — and starts there,
   so picking again adds to the citation rather than rewriting it, while the first pick still fills the page the
   form opened with;
2. `await`s `controller.addPage` for each violation beyond that, which seeds the new page's shared sections;
3. writes each violation's statute, description, points and court-appearance answer into that page's violation
   section **and disables those boxes**, so a charge that came from the code list is not quietly typed over;
4. **carries the date and time of violation across from the first page**, leaving both editable. Those two sit
   inside the violation section rather than a shared one, so the shared-section copy does not move them, and one
   stop produces one date and time however many charges come out of it.

`getAppliedViolations` is the read side, over the same copy, and is what keeps a charge already on the citation ticked and locked in
the selector. It matches on the **violation section number**, which is where this citation prints the statute; a
violation carrying no statute of its own was written under its code. `applyViolationDropzone` and `applyTrialViolationDropzone` lock the same boxes,
so a dragged violation is on the citation exactly as a chosen one is.

## Tests

`yarn test`, `yarn test-types`. Every component has a test file. Sections use
[test/fixtures/section.ts](test/fixtures/section.ts): `mountSection(frontPage | trialPage, ...)` draws one over a real
form through a real form controller (the trial page on a trial citation, since a court citation has none) and the real
service over stand-in lists ([test/fixtures/service.ts](test/fixtures/service.ts): each list answers the codes 1 and 2,
described by its own id), and `expectEveryBoxWritesItsField` fills in each box and checks it changed its own field and
no other. The stamped date of violation goes in `closed`, a Yes/No radio pair in `oneOf`, every coded box in `lists`
with the list it draws from, and a field the section declares but does not draw yet (the front page's race, sex,
vehicle types and court appearance) in `notDrawn`. `mounted.type(field, text)` types exactly what it is given, for the
masks. [test/value-lists.test.ts](test/value-lists.test.ts) checks each generated list against its data file, each code
once, and which list each `get…Options` answers.

## Recipes

**Add a field**: `defineFields` block in the schema → `IS438FormSchema` interface → the section model
(`readonly x` definition + `getX()`) → the section component → `IS438Data` → the mapper's matching `extractX`/
`populateX` pair (adjacent in the file, keep them in step) → a rule in `s438-rules.ts` if needed (for a top-half field,
in both the front page's and the trial copy's mapping passed to `createTicketRules`).

**Add a section**: schema `DefinitionFactory.section` + `defineFields` → `src/models/front-page/<name>-section.ts` →
`FrontPageModel` (`readonly xSection` + `getXSection()`) → `src/components/front-page/<name>-section.tsx` → render it
in `front-page.tsx` → an `extract`/`populate` pair in the mapper.

**Add a dropzone**: subclass `PersonDropzone`/`VehicleDropzone` in `src/models/front-page/dropzones/`, register it in
`FrontPageModel.initialize()`, add an `apply*Dropzone` method to `S438CitationService`, and wrap the section
component in `<FDropzone>` in `front-page.tsx`.
