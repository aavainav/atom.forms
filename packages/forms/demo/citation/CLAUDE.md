# `@forms/demo-citation`

A small citation form that exists to **try new functionality on before it goes into a real form**. Build a cross-form
feature here first, see it working and tested, then bring it to the state citations (S438, OK traffic, GA UTC). Keep it
current with core: a demo that lags core is no longer a fair place to try things.

It is deliberately small, but it carries every feature a citation family has once:

| Feature | Where |
| --- | --- |
| A page per violation, with shared sections (`isShared`) | `citation-page`: violator, vehicle and officer shared; charge per page |
| Date and time of violation stamped on start (`CitationForm`) | `DemoCitationFormModel.setDateOfViolation` (closed) / `setTimeOfViolation` (open) |
| A citation number for each charge, dealt by the host and closed | `chargeCitationNumber` (`numberedBy: "host"`) in the charge section, drawn at the top of the page by `CitationHeader`; the sandbox data manager's `assignNumber` deals one for a new citation and for each charge added, and `releaseNumber` hears of a removed one |
| Person, vehicle and violation drop zones | `models/citation-page/dropzones/`, applied by `DemoCitationService` |
| A violation list through `@forms/violations` | `violations.ts` (inline), `applyViolations` adds a page per violation and locks its charge |
| National and own value lists, a dependent make/model pair | `value-lists.ts` (sex), `ValueListId` for states, makes and models; the model closed until a make is picked and emptied by a new one, in `models/demo-citation-behaviors.ts` (core's *Behaviors*) |
| Rules of every common kind, incl. per page and across a shared and a per-page field | `models/demo-citation-rules.ts` |
| Two print copies | `module.ts` (`violator`, `court`) |
| `citationWorkflow` | `DemoCitationFormModel.workflow` |
| Started from a crash's person (`IReportPrefill`) | `DemoCitationFormModel.applyPrefill`: the violator, vehicle and first charge's date, time and place, through `populate`; codes looked up by name then code and left blank when not held; the crash's date replaces the stamp and stays closed, one it can't read is cleared and opened, and an unreadable time is cleared; each of the crash's charges is looked up with `findViolation` in the citation's violation list and written as the list words it, locked, a page each with the crash's date, time and place, and one the list doesn't hold is left for the officer; the source links back |

Layout: the citation page is 640px wide and about 588px inside, so each row has one box that fills the rest
(`<div className="w-100"><FTextField height={44} ... /></div>`) and the others fixed; every row is `height={44}`.

The sandbox renders it at `/demo-forms/citation` (`?record=full` or `?record=minimal`). The sandbox loads form packages
from `dist/`, so rebuild (`yarn build`) to see a change there.

## Tests

`yarn test`, `yarn test-types`. Every component has a test file. Sections use
[test/fixtures/section.ts](test/fixtures/section.ts): `mountSection` draws one over a real form through a real form
controller, and `expectEveryBoxWritesItsField` fills in each box and checks it changed its own field and no other.
Sections are drawn over the real service with stand-in lists (`createStandInLists` in
[test/fixtures/service.ts](test/fixtures/service.ts)): each list answers the codes 1 and 2, described by its own id, and
`expectEveryBoxWritesItsField` takes `lists` and checks each coded box draws from the list named; every coded box must
be named. [test/value-lists.test.ts](test/value-lists.test.ts) checks the lists themselves and which list each
`get…Options` answers. A
closed box (a stamped date) must be listed in `closed`; the fixture refuses to fill a disabled box, since jsdom would
let the events through where a browser would not. The mapper is tested by a round trip over a `Required<>` fixture.
