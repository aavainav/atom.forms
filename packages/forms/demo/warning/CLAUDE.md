# `@forms/demo-warning`

A small warning form that exists to **try new functionality on before it goes into a real form**. Build a cross-form
feature here first, see it working and tested, then bring it to the state warnings (SC 432). Keep it current with core:
a demo that lags core is no longer a fair place to try things.

It is deliberately small, but it carries every feature a warning family has once:

| Feature | Where |
| --- | --- |
| One fixed page, every section titled, so each is a wizard step | `warning-page`: header, person, vehicle, stop, reason, officer |
| A warning number dealt by the host and closed | `headerWarningNumber` (`numberedBy: "host"`), drawn at the top by `HeaderSection`; the sandbox's `assignNumber` deals one for a new warning (`W2600001`). `getReportNumber()` answers it and `getReportNumberTerm()` calls it a "warning number" |
| `warningWorkflow`: Issue stamps when, and closes the form | `setIssuedDate` / `setIssuedTime` stamp the officer section's Issued Date and Time, which `initialize` locks from the start (`"form"`), since nobody types them |
| A "check at least one" group, and an Other that owes its text | `reason-section`; `RequiredSelectionRule` reported against Speeding, the Specify box opened by Other |
| Person and vehicle drop zones | `models/warning-page/dropzones/`, applied by `DemoWarningService` after it resolves the state, make and model |
| National and own value lists, a dependent make/model pair | `value-lists.ts` (sex), `ValueListId` for states, makes and models |
| Boxes that follow another answer (core's *Behaviors*) | `models/demo-warning-behaviors.ts`: the model closed until a make is picked and emptied by a new one, and Specify closed until Other is ticked |
| A print copy | `module.ts` (`person`) |
| Started from a crash's person (`IReportPrefill`) | `DemoWarningFormModel.applyPrefill`: the person, vehicle and the stop's date, time and place, through `populate`; codes looked up by name then code and left blank when not held; a date or time it can't read is left blank and open; the reason and officer are left to the officer; the source links back. The sandbox offers it as the demo crash's second child form |

Layout: the page is drawn like the demo citation's, each row `height={44}` with one box that fills the rest.

The sandbox renders it at `/demo-forms/warning` (`?record=full` or `?record=minimal`). The sandbox loads form packages
from `dist/`, so rebuild (`yarn build`) to see a change there.

## Tests

`yarn test`, `yarn test-types`. Every component has a test file. Sections use
[test/fixtures/section.ts](test/fixtures/section.ts): `mountSection` draws one over a real form through a real form
controller, and `expectEveryBoxWritesItsField` fills in each box and checks it changed its own field and no other.
Sections are drawn over the real service with stand-in lists (`createStandInLists` in
[test/fixtures/service.ts](test/fixtures/service.ts)): each list answers the codes 1 and 2, described by its own id, and
`expectEveryBoxWritesItsField` takes `lists` and checks each coded box draws from the list named. A closed box (the
warning number, the issued date and time) is listed in `closed`. [test/value-lists.test.ts](test/value-lists.test.ts)
checks the lists themselves and which list each `get…Options` answers. The mapper is tested by a round trip over a
`Required<>` fixture.
