# `@forms/tr310` — SC TR-310 Traffic Collision Report

Catalog identity: **name `"SC TR-310 - Traffic Collision Report"`, version `"1.0"`**. Sandbox route `sc/tr310`, which the host owns. Module name
`tr310-crash-form`. Form type `"crash"` (extends `CrashForm`). Form factory version string `"v2024"`.
SC TR-310 (Rev. 7/2024).

The **largest and most complete** form package: four pages, **two of which repeat**, 55 value lists, an
**asynchronous** mapper, and shared code-box components. Reach for this one as the template for any form with
repeating pages, and read its mapper before writing one that has to create pages.

## Structure

| Page | Cardinality | Sections |
| --- | --- | --- |
| `collision-page` | once | 14: header, collision, route, base-intersection, second-intersection, coordinates, trafficway, barrier, conditions, harmful-event, junction, work-zone, witness (a 3-row section collection), collision-officer. The CRASH INFORMATION band is `CrashInformationSection`, drawing the collision section's Pictures Taken box |
| `person-page` | **one per person involved** | 11: person-header, person, driver-license, driver-actions, occupant, non-motorist, injury, safety-equipment, alcohol-drugs, passengers (a 4-row section collection), person-officer |
| `unit-page` | **one per unit involved** | 11: unit-header, vehicle, insurance, owner, travel, damage, unit-type, events, roadway, violations, unit-officer |
| `narrative-page` | once | 5: narrative-header, narrative, diagram (an `ExternalFieldModel`, drawn in a third-party editor the host registers), additional-passengers (a 4-row section collection), narrative-officer |

A form opens with one of each. The four groups render as **one continuous tab strip** in printed order, the person
and unit groups **woven into pairs** by `personUnitLink` -- each person, then their unit -- on screen and in print; a
person linked to no unit comes after the pairs. The person and unit groups carry the add/delete affordances.

Dropzones: `PersonPagePersonDropzone` (person page); `UnitPageVehicleDropzone`, `UnitPageOwnerDropzone` (unit page).
A drop is looked up before it applies: the pages await `resolvePersonDropzone` (the state, as a code or a name) and
`resolveVehicleDropzone` (the make and model names), and a value the lists don't know is cleared.

## Files

| Path | Contents |
| --- | --- |
| [src/models/tr310-form-schema.ts](src/models/tr310-form-schema.ts) | **~957 lines.** The whole definition tree. Grep for `readonly <name>Fields` to find a section's field block rather than reading it through. |
| [src/models/tr310-rules.ts](src/models/tr310-rules.ts) | `createRuleCollection(schema)`, from SCDPS's crash data dictionary. See *Rules worth knowing*. |
| [src/models/tr310-behaviors.ts](src/models/tr310-behaviors.ts) | `createBehaviorCollection(schema)` (core's *Behaviors*), added in `initialize()` before the rules: each unit's Model is closed until a make is picked and emptied by a new make, and the work zone's four details are closed until Work Zone Related is Yes (`1`). |
| [src/models/tr310-formats.ts](src/models/tr310-formats.ts) | The masks the report types through, each on core's `FTextField`: `tr310TimeMask` (`HHmm`) for Collision Time and the header's three times, `tr310DateMask` (`MM/dd/yyyy`) for the header's three dates, and `tr310LatitudeMask` / `tr310LongitudeMask` for the coordinates -- South Carolina's two degrees and 5 to 7 decimals (`isLengthRange`, `minSlots: 7` counting digits only), the point and the longitude's minus sign written in. |
| [src/models/tr310-form.ts](src/models/tr310-form.ts) | `TR310FormModel extends CrashForm`. Page accessors, `getCrashData()`, and the date/time stamping. |
| [src/models/<page>/](src/models/) | Page model + one file per section + `dropzones/`. |
| [src/components/passenger-rows.tsx](src/components/passenger-rows.tsx) | `IPassengerRowFields` + the renderer. The person page and narrative page print the same row shape under different section models and share this, one `ISectionBinding` per row. A passenger's name and address are kept in parts, as a person's and a witness's are -- `firstName`, `middleInitial`, `lastName`, `address`, `city`, `state` (the state list), `zipCode` -- drawn on two lines inside the paper's one 260px Name & Address column, so each row is 88px high and the header labels the parts once, over their boxes. |
| [src/components/<page>/](src/components/) | One `.tsx` per section, mirroring the models tree. |
| [src/mapping/tr310-data.ts](src/mapping/tr310-data.ts) | ~505 lines. `ITR310PassengerData` (one row), `ITR310WitnessData` (one row), `ITR310PersonData`, `ITR310UnitData`, and `ITR310Data` (the flat collision+narrative fields plus `persons?`, `units?`, `witnesses?` and `additionalPassengers?` arrays). Every doc comment names the printed box label and its section. |
| [src/mapping/tr310-mapper.ts](src/mapping/tr310-mapper.ts) | ~1,108 lines. `populate` is **async**. |
| [src/services/tr310.ts](src/services/tr310.ts) | ~467 lines: 3 `apply*Dropzone` plus a `get*Options` per value list. |
| [src/value-lists.ts](src/value-lists.ts) | `TR310ValueListId` (55 entries) + `tr310ValueLists`. |
| [src/generated/](src/generated/) · [data/](data/) | 55 generated modules + 55 source JSON files + `lists.json`. |
| [src/module.ts](src/module.ts) · [form-package.ts](src/form-package.ts) · [options.ts](src/options.ts) | Wiring: `module.ts` registers the catalog item, its `load` building the schema. `options.ts` is currently empty. |

## Repeating pages — the part that differs from the other forms

**`TR310Mapper.populate` returns a `Promise`.** It adds pages with core's `form.ensurePageCount(pageDefinition, count)`,
which awaits `pageDefinition.createPage().initialize()` until the collection holds at least `count` pages --
`initialize()` is what creates a page's sections and registers its dropzones, so it must be awaited.

Pages **beyond** the end of `data.persons` / `data.units` are **left alone, not removed**, so data mentioning fewer
units than the form holds never silently discards a page an officer added.

Read side: `data.persons = form.getPersonPages().map(page => this.extractPersonRecord(page))`.

## Section collections — a fixed set of rows, not a page

Three sections print as a small fixed block of identical rows rather than one row each: the person page's
`passengersSection` (4 rows), the narrative page's `additionalPassengersSection` (4 rows, for passengers past the
first four), and the collision page's `witnessSection` (3 rows). Each is a `SectionCollectionDefinition<...>`
(`@forms/core`) with a `count`, not a `SectionDefinition`. Unlike a repeating *page*, a section collection has no
add/remove: going past four passengers on a person means using the narrative page's own four additional-passenger
rows, not growing the collection past what the form prints.

The section model (`PassengersSectionModel`, `AdditionalPassengersSectionModel`, `WitnessSectionModel`) declares its
columns once (`personNumber`, `unitNumber`, ... / `type`, `firstName`, ...); the collection creates `count`
independent instances of that one model, so field names never carry a `one`/`two`/`three`/`four` prefix. Passengers
and additional passengers share one `ITR310PassengerData` shape in the contract, since both rows print the same
columns; witnesses have their own `ITR310WitnessData`. The mapper's `extract*`/`populate*` pair for each maps
`getSections()`/`replace(index, ...)` instead of reading/writing numbered fields directly -- always reporting every
row on extract (blank or not), and on populate dropping a record past the last row while leaving a row the records
don't reach untouched, the same rule `populatePersonPages` already uses for pages.

On the component side, `binding.getSectionCollection(page.xSection)` returns an `ISectionCollectionBinding`;
`.getSection(index)` hands back an ordinary `ISectionBinding` for that one row. `passenger-rows.tsx`'s `PassengerRows`
takes one such binding per row and reads its section's own field definitions directly (`section.personNumber`, not a
per-row-prefixed one) -- the witness section renders its three rows the same way, inline in its own component rather
than through a shared renderer, since witness is only used in one place.

## Value lists

55 lists, all owned by this report, ids prefixed `sc-tr310:` — the TR-310 prints a code legend beside nearly every
box it carries. `data/` and `src/generated/` are 1:1 with `TR310ValueListId`.

Also drawn from `@forms/value-lists`: `ValueListId.state`, `vehicleMake`, `vehicleModel`.

`yarn generate` regenerates `src/generated/` from `data/lists.json`. **Never statically import from
`src/generated/`** — with fifty-odd code sets there is a great deal to keep out of the entry chunk, and a static
import (including a type-only one a later edit turns into a value import) silently defeats the split.

[test/value-lists.test.ts](test/value-lists.test.ts) checks each list holds what its `data/` file says, each code once,
and which list each `get…Options` answers. Its two tables are typed over every list and method, so a new one fails
`yarn test-types` until it is added.

## The code box pattern

The printed form pairs a numbered box with a legend of the codes it accepts. Each is built where it sits, from core's
components only, so every box and legend can be laid out as its own spot on the form needs:

- **The box** is core's `FSelectField` with `format="valueOnly"` -- the code alone, as the paper form shows it, while the
  open menu shows code and description -- `showLabel={false}` unless it prints a label of its own, and 44px wide
  for the two-digit codes unless the layout says otherwise. It loads its own list.
- **The legend** is written out line by line: an `FGrid` whose columns hold one `FLabel` per code. It is **not** read
  from the value list, so a code's wording lives in two places -- the list in `data/` and the legend -- and a change to
  one is a change to both. The legends began as a copy of the lists.
- **The heading** above a box and its legend is an `FLabel`, inside an `FBorder`; a column header over rows of boxes
  is an `FLabel` in an `FBorder` with `border="hidden"` and a `width`.

```tsx
<FBorder borderEdges={["top", "left"]}>
    <FLabel textAlignment="center"><span className="fw-bold">Light Condition</span></FLabel>
    <FFormStackPanel direction="horizontal">
        <FSelectField field={section.getLight()} format="valueOnly" load={loadLightOptions} showLabel={false} width={44} borderEdges={["top", "right"]} onChange={(value) => binding.setValue(section.light, value)} />
        <FGrid type="fluid" gutters={false}>
            <FGrid.Row>
                <FGrid.Column>
                    <FLabel><span className="fw-bold">01</span> DAYLIGHT</FLabel>
                    <FLabel><span className="fw-bold">02</span> DAWN</FLabel>
                </FGrid.Column>
                <FGrid.Column>
                    <FLabel><span className="fw-bold">88</span> OTHER</FLabel>
                    <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
                </FGrid.Column>
            </FGrid.Row>
        </FGrid>
    </FFormStackPanel>
</FBorder>
```

## Form self-stamping — the pattern to copy

Unlike the S438, `TR310FormModel`'s setters **return `this`** and thread the change back through the page
collection (`setCollisionValue`), so `initialize()` can chain
`setDateOfCrash().setTimeOfCrash().setCrashNumber().setVersion().addRuleCollection(...)`. This is the correct shape for an
immutable model.

- `setDateOfCrash` stamps `YYYY-MM-DD` (`formatIsoDate`, from `@forms/core`) and **disables** the box. The order
  matters: `DateRangeFieldRule` parses only it and `MM/DD/YYYY`, and an unparseable value silently skips date validation.
- `setTimeOfCrash` stamps military `HHmm` (`formatMilitaryTime`) but leaves it editable, matching the time rule.
- `setCrashNumber` **returns the form unchanged** — the SCDPS Crash Report Number is the host's to deal:
  `headerCrashReportNumber` is `numberedBy: "host"`, so a new report asks for it through the data manager's
  `assignNumber`, once, for the collision page. `getReportNumber()` answers it, which the status bar shows, and
  `getReportNumberTerm()` calls it a "crash report number".
- `setVersion` stamps Ver **1**, as every new report starts. A saved record brings its own; the host raises it once the
  report has been exported to the state, so the form never counts saves (a save advances the revision, drafts too,
  and any Ver but 1 reads as an amendment to the rules). How a version past 1 comes about is still to be settled.

The collision header's boxes for these, and its Page #, Of and # of Units, are locked in the model: a `numberedBy`
field as core builds it, and Ver as `setVersion` stamps it.

**Each unit's FR-10 # is the host's too** (`unitHeaderFr10Number`, `numberedBy: "host"`, closed): core asks for it
whenever a unit page is created -- the first unit of a new report as it is numbered, and the unit of each pair added
-- naming the page (`{ page: "unit-page", pageOrdinal }`), so a host tells it from the crash report number by its page.
A removed pair hands it back through `releaseNumber`. The person page takes no number.

## `personHeaderPersonId` / `unitHeaderUnitId` — a hidden id that survives a save

Every person and unit page needed an id of its own that outlives a reload, so the *same* person keeps the *same* id
after every save instead of getting a fresh random one each time. Rather than reach into `Entity.id`, each carries an
ordinary hidden field: `HiddenFieldModel` (`@forms/core`), a field type that behaves exactly like a string field --
the distinct type is what marks it as one no component should ever bind to, so it can't be wired into the UI by
accident. `PersonPageModel`/`UnitPageModel.initialize()` stamp it with `crypto.randomUUID()` the moment the page is
created, the same way the form's own `initialize()` self-stamps its date, time and ticket number. From there it's an
ordinary field: `extractPersonHeader`/`extractUnitHeader` read it, `populatePersonHeader`/`populateUnitHeader` write
it, through the same `this.read`/`this.write` every other field goes through. A record saved before this field
existed carries none, so the standard "a field the data omits keeps its current value" rule leaves the page's freshly
stamped id alone -- nothing breaks, there's just nothing yet to restore.

**A person names its unit by the unit's id.** `personHeaderUnitId`, a third hidden field on the person page, holds its
unit page's `unitHeaderUnitId` -- one reference, on the person's side only, so the two can never disagree. The schema
builds the link once as `personUnitLink` (`isPaired`: every person has a unit), the form declares it in `pageLinks`, and
the rules follow it from either side through core's `getLinkedPages` (see core's *Page links*). `initialize()` links the
first person to the first unit, as a new report opens with one of each. Adding a person adds their unit, linked, and
deleting either removes both; only the person page offers Add Page. A person page added from data with no link is
unlinked, and the rule says so.

**Person # and Unit # are numbered by the form** (`TR310FormModel.numberPages`, core's hook), and their boxes are
closed. Each person page takes the next person number, then its filled passenger rows do (a row counts once it holds
an answer outside the fields the form numbers), all in that page's unit: driver 1 in unit 1, their passengers 2, 3 and
4, then the next person 5 in unit 2. A unit takes its pair's place, in person order, so the numbers rise along the woven tabs even for a
record that lists its units out of step; a unit linked to no one comes after the pairs. The narrative page's additional
passengers are numbered after everyone, and their Unit # stays the officer's to type (it is not `numberedBy`, so it is
not locked), since their unit can't be told from where they sit. That typed Unit # is an answer, so a row
holding only it is filled and numbered, and the numbering never blanks it. Every field the form numbers is flagged
`numberedBy: "form"` in the schema -- both numbers on a person page's row and in the page headers, only the Person # on an
additional passenger's -- and core's `getIsFilled` and `SectionFilledCondition` both leave flagged fields out, so the
numbering and the rules always agree on whether a row holds anyone.
Deleting a pair closes the gap.

**The headers are filled by `numberPages` too.** The collision page is always page 1, so its Page # is 1 and its Of is
every page in the report (4 for a new one, 2 more for each pair), and its # of Units is the number of unit pages: each
person's unit, pedestrians included, and any unit linked to no one. The person, unit and narrative headers each repeat
the collision header's crash report number, copied there (`numberedBy: "form"`, closed), so the host deals one number
per report rather than one per page.

## Start a report for a person — who can be cited or warned, and what the report starts with

`getPrefillCandidates()` offers every person page, named "Person 3: DANA WHITFIELD" (or "Person 3" before a name), by
its lasting `personHeaderPersonId`. `getPrefill(pageId)` hands the S438 or SC 432 the person (names, address, date of
birth, sex, state, and the licence's number, state and class), and, **for a driver only**, their linked unit's vehicle
(make, model, plate, plate state, VIN, year) and owner; a pedestrian's unit is themselves, so they get neither. Every
person page also gets its unit's violation rows with anything written (statute and charge), since a person page is the
unit's driver or a non-motorist who is the unit; passengers are rows and are never offered. Race and
licence class are text boxes here, so they travel as a code (`{ value, description: "" }`) for the child form to look up.
The incident is the collision as written: date, time, city, county, coordinates, and the location as the On Route's name
**AT** the Base Intersection's. The sandbox names the S438 and the SC 432 warning as the forms a person on it can have a
report started on (`childForms`), so Start a report for a person offers a choice between them.

## `getCrashData()` vs `ITR310Data`

Two different contracts, don't confuse them:

- **`getCrashData(): ICrash`** — the common summary every crash form publishes (`@forms/core`). Lossy by design:
  boxes the TR-310 has no equivalent for are left blank rather than invented, and per-unit `passengers` is always
  `[]` because the report records passengers per person page.
- **`ITR310Data`** — the complete, round-trippable contract the mapper deals in. This is what the report viewer
  populates from and saves to.

Local helpers `text(field)` / `count(field)` in `tr310-form.ts` collapse the array case of a string/number field;
no box on the TR-310 is a list, so an array means something outside the report wrote to it, and joining beats
dropping.

## Rules worth knowing

The rules follow **SCDPS's Crash Data Dictionary (Approved V1.1, 2023-09-13)**: its "Must fix" is an error and its
"Warning" a `RuleIssueSeverity.warning`, which does not stop a submit. Almost every rule there opens "IF Pending
Investigation = 'N'"; the report has no such field, so that clause is left out and the rest kept.

**Passenger and witness rows are checked row by row** (core's row rules), each gated on the row holding anyone
(`SectionFilledCondition`, which leaves out the fields flagged `numberedBy`), so an empty row
raises nothing, and an additional passenger row holding only its typed Unit # is held to the passenger rules. A passenger is the
dictionary's person type 2: `passengerRules` holds a person page's rows and the narrative page's additional passengers
to the same rules -- an injury status, air bag and ejection always, a name and date of birth once injured, the address
parts as warnings -- and only the person page's rows follow the person's unit (hit and run drops who they are; a
motorcycle refuses seat belts and asks for a head injury). An additional passenger rides in no unit the report can
tell, so those rules apply regardless and its Unit # is required. A passenger's date of birth, when given, is held to
the person page's three date checks (not before 01/01/1900, not in the future, not after the Date of Collision). These
need no gate, since only a date that is there is checked. A filled witness row needs its type (W or P, either
case) and a last name.

`tr310-rules.ts` opens with the code constants the conditions compare against — `yes = "1"`, `no = "2"`,
`driver = "1"`, `nonMotorist = "3"`, and `motorVehicleTypes` (unit types 01-30) — plus the patterns, the ones worth
testing exported: `agencyCodePattern`, `coordinatePattern` (two degrees and 5 to 7 decimals, as the masks take them), `interstatePattern`, `laneNumberPattern`, `postedSpeedPattern`,
`alcoholResultPattern` and `streetFirstPattern`. Collision Time is checked against core's `militaryTimePattern`
(`HHmm`, what `setTimeOfCrash` stamps). Then the named conditions most rules are gated on:

- `isRoadway` -- Private Property is not Yes. A blank or Unknown answer counts as a roadway; the private property
  box is itself required. The dictionary asks much less of a private property collision.
- `isDriver` / `isNonMotorist` -- the person page's type. The list has only these two: passengers are rows on a
  person page, not pages of their own, so the dictionary's passenger rules are not here yet.
- `isIdentifiableMotorVehicle` / `isIdentifiableOtherUnit` -- a unit that did not hit and run, of a type in or out of
  01-30: the first owes its year, make, model and body type as errors, the second only as warnings.
- `isNotParked` -- a parked vehicle has no direction, speed, speed limit or occupants to give.
- `onTheUnit(condition)` -- a `LinkedPageCondition` on `personUnitLink`, reading the condition on the person's **own**
  unit: `isUnitNotHitAndRun` (a hit-and-run unit's people owe no name, birth date, address, gender or race),
  `isUnitInTransport` (only then does a driver owe a licence), and the motorcycle checks (head injury, helmet, no seat
  belts, air bag `7`). A person linked to no unit satisfies none of them, so those rules stay quiet while
  `LinkedPageRule` reports the broken link against the Unit # box.

"One of these codes" is `ComparisonOperator.in` / `notIn`. Fields are pulled into short locals per section at the top
of `createRuleCollection`, so a new rule usually needs no new import. A box's `maxlength` matches its rule's length,
so the officer can neither be stopped short of what the rule allows nor type past it.

Codes that must agree use core's `FieldConditionRule` -- `oneOf` / `noneOf` / `blank` on the box, gated with `.when`
(towed as disabled when the damage is disabling, Weather 2 blank after a clear Weather 1, no head injury without an
injury) -- since a pattern rule reads `String(value)`, which is no use on a dropdown. Boxes that must not repeat a code
use `DistinctFieldsRule` (weather, contributing factors, traffic control devices, damage areas, driver actions,
non-motorist actions), and the date of birth is `DateComparisonRule.notAfter` the collision date, read across pages.

**The header's Officer Notified, Officer Arrived and Roadway Cleared** are each a date over a time, two fields
(`headerOfficerNotifiedDate` / `headerOfficerNotifiedTime`, ...): each is required, a date not in the future and a time
military `HHmm`. On paper the pair is one box: the date keeps the label, the time below it has no label or top border,
and their placeholders (`MM/DD/YYYY`, `HHMM`) and the time rule's hint ("Notified time, military HHMM") say which is which.

**Not yet covered**, and why: putting the header's three dates and times in order (core has no rule comparing a date
and time pair), and the amended/corrected dates (format to settle); collision-wide counts (school bus, one-vehicle collisions); passenger and witness rows; Most Harmful Event
being one of the Sequence of Events; and the dictionary's fields the report lacks.

## Recipes

**Add a field**: schema `defineFields` → `ITR310FormSchema` interface → section model → section component (core's
`FTextField`, or `FSelectField` with its legend written out -- see *The code box pattern*) → `ITR310Data` (or `ITR310PersonData`/`ITR310UnitData` for a repeating page) → the
mapper's `extract`/`populate` pair → a rule if needed.

**Add a value list**: JSON in `data/` → entry in `data/lists.json` → `yarn generate` → id in `TR310ValueListId` →
dynamic-`load` definition in `tr310ValueLists` → `get*Options` on `ITR310Service` and `TR310Service` → use it in an
`FSelectField`, and write its codes into the legend beside it.

**Add a section**: schema section + fields → `src/models/<page>/<name>-section.ts` → the page model
(`readonly xSection` + `getXSection()`) → `src/components/<page>/<name>-section.tsx` → render it in the page
component → an `extract`/`populate` pair in the mapper's per-page block → a component test.

**Test a section component** with [test/fixtures/section.ts](test/fixtures/section.ts): `mountSection` (or
`mountRows` for a collection, `mountPage` for a page) draws it over a real form through a real form controller and the real service, over stand-in lists
(`createStandInLists` in [test/fixtures/mount.ts](test/fixtures/mount.ts)): each list answers the codes 1 and 2,
described by its own id, so a box gated on a "1" opens as it would. `expectEveryBoxWritesItsField` then fills in each
box in field order and checks it changed its own field and no other, so a box wired to the wrong field fails; a number
box the form writes goes in `closed`, and every coded box is named in `lists` with the list it draws from, so a box
wired to the wrong list fails too. A section drawn in parts -- the collision section across Collision, Collision
Details, Collision Location and Crash Information; the route across Route and Route Details; the vehicle and its Extent
of Damage -- names each part's fields in `only`, one test per part. Add a test of its own only for behavior beyond the boxes, such
as a box shut until another is answered. The fixture raises the test timeout, since a whole section re-renders for
every box.

**Add a page type**: page model + its sections → `DefinitionFactory.page` in the schema → `TR310FormModel`
(`readonly xPage`, `getXPageCollection()`, and `getXPages()` if it repeats) → a group in `tr310-form.tsx` → for a
repeating page, an `ITR310XData` array on the contract plus an `ensurePageCount` call in `populate`.

**Add a fixed-count repeating section** (like passengers or witnesses): `DefinitionFactory.sectionCollection` in
place of `.section` in the schema, with a `count` → the section model's own field properties drop their
`one`/`two`/`three`/`four` prefix, since the collection instantiates one independent copy per row → the page model's
accessor returns `SectionCollection<TSection>` instead of the section model directly → the page component binds it
with `binding.getSectionCollection(page.xSection)` and hands each row's own `.getSection(index)` binding down → the
contract carries it as one array field (`ReadonlyArray<...>`, sized to `count` on extract) → the mapper's
`extract`/`populate` pair loops `getSections()`/`replace(index, ...)` instead of reading/writing numbered fields
directly.
