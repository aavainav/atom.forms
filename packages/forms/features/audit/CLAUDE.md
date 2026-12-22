# `@forms/audit`

Records what happens to a form: opened, edited, status changed, moved along its workflow, validated, printed, saved. Owns the record types, the controller
that produces them and holds the history of the report, the service a host subscribes to, and the hook that
connects the two. Depends on `@forms/core`.

Module dependencies: none.

**This package sits below whatever renders a form, and reaches nothing upward.** It registers nothing with the
report viewer; `@forms/report-viewer` calls `useAuditRecorder` itself. There is no bootstrapper — a host
gets auditing by rendering a report. A form package never depends on it.

**Records name fields, never values.** A form is full of names, dates of birth and licence numbers. A record carries
the form's identity, the time, and the *paths* of what changed, so a host that wants a value has the form to read it
from. Carrying values would mean changing `getChangedPaths` and the record types, deliberately. The one exception is
the report's own number (`form.reportNumber`), which names the report rather than describing anyone, as
`number-released`'s number does.

## What it records

| `kind` | Raised when | Detected from |
| --- | --- | --- |
| `form-loaded` | A form is shown having been **read from a record the host held**: `{ status, mode, auditRecords, comments, transitions }`, the counts of what came with the record, never its values. The audit history and comments themselves are loaded beside it | `start()`, or the manager announcing a new form, with the arrival the report viewer set; see "How the form arrived" below |
| `form-started` | A form is shown having **begun without a record**: `{ status, mode, reason, template? }`, where `reason` is `open` for a form with nothing to load and `new` when the user started a new form -- even when the host gave it defaults to start from. `template` is the id of the host's template a new form was started from, and is **absent** (not empty) when it began from the form's own default | Same as `form-loaded` |
| `form-restored` | A page the browser restored from its back/forward cache is shown again, as `{ status, mode }`. The same form, so what was loaded for it stays | The manager's `onOpened` |
| `form-opened` | A form is shown and **nothing said how it arrived**, as `{ status, mode }`. The report viewer always says, so this is what a controller-only host, or a form loaded straight into a manager, gets | `start()` or the manager announcing a new form, with no arrival for that form |
| `fields-edited` | Edits settle for `editQuietPeriod` (1.5s) | Form controller changes, diffed |
| `external-edited` | A third-party editor changed an external field (a diagram): `{ vendor, fields }` | An `update()` naming it, from the section that writes the content -- same as `dropped`. Declared by core |
| `report-migrated` | A report was brought forward one edition as it opened: `{ from, to }`, one record per step | Reported by core's `MigrationController` as the report viewer loads the migration result |
| `dropped` | A drag-and-drop populated fields, as `{ type, fields }` | An `update()` naming what it was, comparing before/after -- see below. Declared by core |
| `form-closed` | A form stops being shown, as `{ status, mode, isDirty }` -- `isDirty` says whether it still held changes that were never saved. Once for each form opened | The manager closing (the viewer unmounting, or `pagehide`), or another form replacing it in the same manager; see "Closing" below |
| `page-focused` | **Diagnostic.** A different page comes into view, in any mode: `{ page, pageOrdinal }`. The first page shown is not recorded, since the form's opening record says it, and neither is a page returning after a print, nor the first page of another form loaded into the same manager | Reported by core's `NavigationController` through the manager's `onActivity` |
| `layout-changed` | **Diagnostic.** The officer switched between the paper form and the wizard: `{ from, to }`. The layout the host opened the report in is not recorded | Reported by core's `LayoutController` |
| `step-focused` | **Diagnostic.** A different wizard step comes into view: `{ step, entry?, entryStep? }`, by title. Not the step a switch to the wizard opens on, nor a collection's row | Reported by core's `LayoutController` |
| `page-added` / `page-removed` | A page was added to, or removed from, a set of pages: `{ page, pageOrdinal, fields }`, the page definition's name and where the page sits, counting from zero | Same as `dropped`, from `FormController.addPage` / `removePage`. Declared by core |
| `number-released` | A number the host gave a page was released as the page was removed: `{ number, page, pageOrdinal }`. The number is kept, unlike a field's value, since it names the report rather than describing anyone | Reported by core's `FormController.removePage` through the manager's `onActivity` |
| `violations-added` | Violations were added from the panel, as `{ codes, fields }` | Same as `dropped`. Declared by `@forms/violations` |
| `status-changed` | The form's `status` changes while it is open, as `{ from, to }`, **and no transition accounts for it** | Form controller changes, comparing `status` |
| `workflow-transition` | The form makes a transition of its workflow: `{ transition, title?, from, to, note? }`, `title` being what the form's workflow calls it ("Submit for review"), which the History panel shows; left out when the workflow names no such transition | Form controller changes, comparing `form.history` |
| `validated` | The form is validated: `{ issueCount, fields }`, the failing fields each once | Reported by core's `RulesController` through the manager's `onActivity`; setting the rules changes the controller but is not a validation |
| `print-started` / `print-ended` | The form enters and leaves its print layout; `print-ended` is **diagnostic** | Print controller's `state` |
| `saved` / `save-failed` | A save finishes | **Pushed** by the caller; see below |
| `session-restored` | A session the host kept was resumed over the report: `{ takenAt, fields }`, when it was kept and the paths it changed | An `update()` naming `session-restored` (declared by the report viewer), its fields from the diff |
| `setting-skipped` | **Diagnostic.** The form left out one of the host's settings: `{ key, reason }` (`ISkippedFormSetting` from core), `unknown` when it has no such setting, `invalid` when the value is the wrong kind. **One record for each**, straight after the form's opening record | **Pushed** by the report viewer as the report opens, through `recordSettingsSkipped(skipped)` |
| `session-discarded` | A session the host kept was discarded: `{ takenAt, reason }` (`SessionDiscardReason`), `declined` by the user, `expired` past the host's `maxAge`, or `stale` because the record moved on | **Pushed** by the report viewer, through `recordSessionDiscarded(takenAt, reason)` |
| `report-data-viewed` / `report-data-copied` | The report data dialog opens or moves to another tab, or a tab of it is copied: `{ tab }`, the id of the tab (`data`, `audit`, `comments`, `workflow` or `all`), never what it holds. A copy the browser refuses is not recorded | **Pushed** by the report viewer's report data option, through `recordDataViewed(tab)` / `recordDataCopied(tab)` |
| `preset-applied` | A preset was applied to the report: `{ preset, fields }`, the preset's id and the paths it changed, never what they hold. It is a form activity like `violations-added`, so `fields` is worked out from the diff -- a preset that changed nothing raises nothing. Declared by `@forms/report-viewer` | Same as `dropped` |
| `preset-skipped` | A preset left a field alone: `{ preset, field, reason }`, where `reason` is `locked` (the host closed the field) or `answered` (the report already held an answer and the preset was not told to overwrite). **One record for each field**, straight after `preset-applied` | **Pushed** by the report viewer's presets panel, through `recordPresetSkipped(preset, skipped)` |
| `preset-saved` / `preset-deleted` | An officer saved a preset from the report, or deleted one: `{ preset, fields }` -- the paths it was saved from, never what they held -- and `{ preset }` | **Pushed** by the presets panel, through `recordPresetSaved(preset, fields)` / `recordPresetDeleted(preset)` |
| `report-created` | Another report was created for one of this report's people, such as a citation for a crash's driver: `{ page, reportForm }`, the lasting id of their page (never who they are) and the form the new report is on; titled "Created a S438 Citation" | **Pushed** by the report viewer's `createReport`, through `recordReportCreated(page, reportForm)`, once the host has taken it |
| `comment-added` / `comment-resolved` / `comment-reopened` | A reviewer comments on the report, or a comment is resolved or reopened: `{ commentId, target }`, the comment's id and where it is, never what it says. The assistant's suggestions raise no `comment-added`; dismissing or restoring one is a resolve or reopen | Reported by `@forms/review`, through the manager's `onActivity` |
| `cross-check-run` | The host's assistant read a submitted report for the supervisor: `{ suggestionCount }`, never what it suggested. Its `form.revision` is what keeps the report from being read again at that revision | Reported by `@forms/report-viewer`'s assistant controller, through the manager's `onActivity` |
| Whatever a package reports | A controller calls `emitActivity({ kind, ... })` | The manager's `onActivity`; the package declares the kind by merging into core's `IControllerActivityMap` |

Every record is `{ at, by?, form: { id, name, reportNumber?, revision, version }, id, isDiagnostic, kind, role, … }` (`AuditRecord`). `form.reportNumber`
is the number the report goes by (`getReportNumber()`: a crash report's number, a citation's first), refreshed with
`revision` and left out until the report has one, so a host can name the report in what it sends on (a team's channel,
say) without a lookup of its own. `id` is a uuid stamped
when the record is raised, so a host handed one twice can tell. **`isDiagnostic`** marks a record kept for
troubleshooting a session -- where the officer was, how the report was laid out -- rather than read as the report's
history: `layout-changed`, `page-focused`, `print-ended`, `setting-skipped` and `step-focused`, listed once in the controller's
`diagnosticKinds`. The History panel leaves them out; a host can keep them for a shorter time or leave them out of an
export. They still have descriptions, so a host's own log of them reads. `by` is the `IActor` the manager was told is using
the report (`manager.setUser`), and is absent when the host did not say. `role` is how they stand to the report
(`manager.role`, set with `setRole`), and is always there: `"viewer"` when the host did not say. It is read when a record is raised, so the
manager is told **before the form is loaded** for the opening record, which is raised as the load creates this
controller, to carry it. `form.revision` is whatever the report's own
revision was at that moment -- it moves independently of `id`, so it is refreshed on every observed change, not just
when a different form replaces the watched one.

## How the form arrived

A form is opened as it arrives, and the audit says how instead of a plain opening. The report viewer knows -- it asked
the host for a record -- and the audit cannot see that, so the viewer tells the manager (`manager.setArrival`) **before
it hands the form over**, the same way it tells it the user, and the audit reads `manager.arrival` when it opens the
form. `FormArrival` (from `@forms/core`) is either `loaded`, with the counts of the audit records, comments and
workflow entries that came with the record, or `started`, with why, and the template it began from if it began from
one. It names the form it is about (`formId`), and the
audit **uses it only for that form**: a form that arrives some other way, or a stale arrival left from an earlier one,
gets a plain `form-opened`. Because the record is raised as the form opens, it is raised once for each opening -- no
matter how many times React sets an effect up.

Two paths open a form in the report viewer, and both set the arrival first: `ReportViewerWorkbench` on mount, and
`NewFormOption`, through `IReportViewerService.openForm`, which swaps a new form into the same manager (`form-closed` for the old one, then `form-started` with
`reason: "new"`). A page restored from the browser's cache reads nothing, so it is `form-restored`, not a load. A
failed load has no form, so it records nothing.

## Files

| Path | Contents |
| --- | --- |
| [src/controllers/audit-controller.ts](src/controllers/audit-controller.ts) | **The heart.** `IAuditController` (its token as well as its interface), `AuditController`, `editQuietPeriod`. |
| [src/models/audit-record.ts](src/models/audit-record.ts) | `AuditRecord` and its pieces. `IAuditRecordMap` is the one place a kind is declared; the rest is derived from it. |
| [src/models/audit-description.ts](src/models/audit-description.ts) · [src/services/audit-description.ts](src/services/audit-description.ts) | `IAuditRecordDescription` (a record in words: `category`, `title`, `detail?`, `fields?`, `note?`, `tone?`), `AuditDescriber`, and `IAuditDescriptionService`: `describe(record)`, and `register(kind, describe)` for a kind a package adds. The audit's own and core's kinds are registered as it is built; a kind nobody describes is named in words, as activity. |
| [src/components/audit-contents.tsx](src/components/audit-contents.tsx) | `AuditContents`, what the History panel shows: the controller's `history` without its diagnostic records, worded by the description service, newest first by day and filtered by category. The report viewer's panel manager holds it. |
| [src/utils/changed-paths.ts](src/utils/changed-paths.ts) | `getChangedPaths(before, after)`, the diff over two contract extracts. |
| [src/services/audit.ts](src/services/audit.ts) | `IAuditService` (`onRecord`, `record`) and the `AuditService` singleton. Event only, like the notification service. |
| [src/hooks/use-audit-recorder.ts](src/hooks/use-audit-recorder.ts) | `useAuditRecorder`: forwards the controller's records to the service, unchanged. |
| [src/module.ts](src/module.ts) | `AuditModule`. Registers the audit and description services and nothing else. |

## How it works

`AuditController` is `@RegisterController(IAuditController, { eager: true })`, so `ControllerManager.loadForm` creates it
during render, after the form controller. `start()` opens the form and subscribes to the manager's
`onControllerChanged`, then reacts by controller `key`.

- **Edits** are found by diffing `form.mapper.extract(form)` against a **baseline** taken when the form was opened or
  the last edits were recorded. Each form change resets a quiet-period timer; when it fires, `getChangedPaths` names
  the paths whose values differ, and the baseline moves up. Paths are the form's own data-contract paths
  (`violatorSex`, `additionalViolations[1].violationDescription`). An option box's `{ value, description }` pair is one
  field, an array of plain values is one value, and an array of records compares by position -- unless its length
  changed, when a record was added or removed and which of the others moved cannot be told from an edit, so only the
  positions past the shorter side are reported (`list[2]`, not the records that shifted).
- **Order is causal.** Validating, printing and saving all `flush()` first, so the edits come before what followed them.
- **Records raised while nothing listens are held** for the next listener, the latest `maxPendingRecords` (100). The
  controller starts during render and `useAuditRecorder` subscribes in an effect, so a form's opening record is always
  raised too early to be heard live. A host that reuses one manager remounts the hook for each form, and a form loaded in
  between is heard by the next one.
- **A different form is announced by the form controller.** Seeding it (`load`, which `loadForm` calls for a form new to
  the manager) and `setForm` both raise its `onChanged`, which the manager relays. The audit sees the id change, flushes the old
  form's edits under the old identity, and opens the new one from the state it arrived in. Without the announcement
  it would take the first edit to the new form as its baseline and swallow it.
- **Everything a package reports arrives through one channel, the manager's `onActivity`**, and the audit has no code of
  its own per kind: `IAuditRecordMap` extends core's `IControllerActivityMap` and `IFormActivityMap`, so it takes on
  every kind a package declares by merging into them. It flushes pending edits, stamps `at`, `by`, `form` and `id`, and
  appends. Two ways in, one handler (`observeActivity`):
  - **A controller reports something itself**, with core's protected `emitActivity` (`comment-added` and the rest from
    `@forms/review`). The record is the activity as reported.
  - **An update names what it was**, with `reason` on `update()` -- a dropzone's `onDrop` passes `dropped`, a
    violations service's `apply` passes `violations-added`. The manager relays it with the form the update produced,
    which survives the form controller itself being replaced (`onControllerChanged` alone would not). It is one atomic
    change, not a burst to coalesce, so it skips the quiet period: the audit diffs the form against its baseline and
    raises the record now, with `fields` added, and `fields-edited` finds nothing left to report for it. An update with
    no `reason` sends nothing here; it is found through `onControllerChanged` like any edit.

## Getting the records out

`useAuditRecorder` attaches to the controller's manager in an effect and calls `IAuditService.record`. A host subscribes to the
service once, at startup, before any form renders:

```ts
services.get<IAuditService>(IAuditService).onRecord(record => send(record));
```

`IAuditService`, `AuditRecord` and `IAuditFormIdentity` are re-exported from `@forms/report-viewer`, so a host needs
only that package. Whatever is still waiting out the quiet period is recorded when the viewer goes and on `pagehide`,
followed by the form's `form-closed`.

## Closing

`recordClosed()` flushes pending edits and then raises `form-closed`, **once for each form opened** (`open` clears the
flag), so a `pagehide` followed by an unmount records one close. Two things call it: the controller itself when its
manager closes, and `observeForm` when a different form replaces the watched one -- recorded under the *old* form's
identity, just before the new form's opening record.

The manager closes when the viewer really goes, or on `pagehide`; core's `useFormController` holds it while mounted
(see `retain`, `release`, `close`, `reopen` and `attach` in [`@forms/core`](../core/)). The controller subscribes to
`onClosed` in `start()`, so the close is raised while the recorder and the writer are still attached, and they let go
only when the viewer really goes. That is why they attach to the manager rather than tear down with their component:
React's development `StrictMode` (which the sandbox uses) sets an effect up, tears it down and sets it up again
at once, and a close raised from a teardown would log a fake `form-closed` after every opening. The manager waits
a microtask before it takes a release for the end, and `attach` ignores a key it already holds, so the remount changes
nothing. `useAuditWriter` in `@forms/report-viewer` is attached the same way, and needs no particular order among the
hooks.

They last as long as the manager, not as long as the component that called them, and **`pagehide` does not detach
them**: a page the browser restores from its back/forward cache is not mounted again, so `pageshow` reopens the manager
instead, and the controller (subscribed to `onOpened`) records a `form-restored` for the same form. The history
that was loaded for the report stays, and the next close is recorded again. If a different form was opened in between,
nothing is added.

To watch it live, open the sandbox's `/demo/audit` (`yarn dev-forms`), which lists each record beside a form.

## The history: loading it back, and getting it out whole

The stream above hands each record over and forgets it. The controller **also keeps them**, so a report's history can
be carried from one session to the next:

- `session` is every record raised since the controller started, for whichever form -- what is written back to the
  host. `history` is what is shown and exported: the records `load`ed for the report, then the session's records for
  the form now on screen. Each is the same array until a record is added, so either can be a snapshot; the controller
  raises `onChanged` when a record is added or history is loaded.
- `load(records)` takes the history the host held. The report viewer calls it with what the host's `read()` returned
  as `audit`, and again for a new form, since a new form is a new report. A different form replacing the watched one
  drops what was loaded, but leaves the old form's records in the session, so a write in flight still finds them.

The report viewer writes the session back through the data manager's `writeAudit`, **only the records not yet given**,
so the host is appended to. A host **merges by `id`** and never overwrites what it holds with what arrives: the history
is assembled on the client, and the ids exist so that taking a record twice is harmless. The whole history is also in
the bundle the viewer can hand over (`getBundle`, `writeBundle`). None of this changes the stream.

## Transitions are inferred, from the form's history

A form's `history` only grows, so on each change to the form the controller takes what is past the length it had and
raises a `workflow-transition` for each entry -- in order, after the edits that came before them. That is inferred
rather than pushed like a save, because the model itself says a transition happened; nothing about it is ambiguous.
The record names the transition by its id and, when the form's workflow names it, its `title`, carries both statuses
and the `note`, and is attributed to the controller's user like every other record. It carries the form's identity as
it stood before the move, as it does the revision; the report viewer fills any blank numbers in an update of its own
before a move, so the report's number is there by then.

**One happening is one record.** A transition changes the status, so the controller works out the status the entries
account for -- the last one's `to` -- and raises `status-changed` only if the form's status is something else. A status
set on the model directly still records as `status-changed`. A form that arrives with a history (a loaded report)
records none of it, since it only compares what came after it was opened.

## Session snapshots

The controller keeps the session's records in a session snapshot (`IControllerSnapshotMap["audit"]`). Restoring them
carries them on from the history the host handed back, leaving out any it already holds by id; they join the loaded
history, so a host with `writeAudit` is not handed again a record that was raised but never written before the session
was lost -- the writer hands records over straight away, so that window is small. `session-restored` is a reasoned form
update (`IFormActivityMap`, declared by the report viewer), so its `fields` come from the diff as `preset-applied`'s do;
`session-discarded` is pushed with `recordSessionDiscarded(takenAt, reason)`, `declined`, `expired` or `stale`.

## Saves are pushed, not inferred

The save flow lives in the report viewer, above this package, and a dirty→clean transition is ambiguous: starting a
new form calls `clean()` too. So the report viewer's `IReportViewerService.save` and `.transition` (behind its Save
button, the workflow buttons and the save path of `NewFormOption`) call `controllers.getController<IAuditController>(IAuditController).recordSaved()`
/ `recordSaveFailed()`. **Anything else that saves must go through them, or do the same.** `recordSaved` is called
**after** the form controller holds the saved form: a record's `form.revision` is read off the form the audit is
watching, so recording first would stamp the save with the revision from before it.

## Gotchas

- **Adding a kind is one entry in a map.** In `IAuditRecordMap` for one this package detects itself, or in core's
  `IControllerActivityMap` / `IFormActivityMap` (by declaration merging, from the package that reports it) for one a
  package reports. The union and `AuditRecordDetailKind` follow from it. To word it in the History panel, register a
  describer with `IAuditDescriptionService.register`; without one it is named in words, as activity.
- **One action can raise several records, on purpose.** Choosing several violations records a `page-added` for each
  extra page, then one `violations-added`. Each is true and each is kept: the log is meant to hold every detail, not
  a summary of what happened.
- **`mode` is stamped by the controller itself**, straight off `form.mode`, the same way `status` is -- unlike the
  old `isReadOnly` field this replaced, which only the host knew and had to be added downstream by the recorder.
- **`status-changed` and `workflow-transition` only fire for a change made through the form controller.** A status set on the model before it
  is loaded is part of what the opening record reports.
- **A form with no mapper has its edits unrecorded**: there is nothing to diff. Every shipped form has one.
- **A hard crash loses up to `editQuietPeriod` of edits.** Unmount and `pagehide` flush; nothing else can.
- **`pagehide` records the close whether or not the page comes back.** A tab restored from the browser's
  back/forward cache records a `form-restored`, so its log reads opened, closed, restored -- the close is real, and the
  restore is a second opening.
- **A manager that is let go and then held again does not re-attach the recorder or the writer** unless their effects
  run again, and the audit records no second opening or `form-closed` for it.
- **A save the host performs itself is not audited.** On the plain `<ReportViewer />` path a host has no controller to
  call `recordSaved` on, so only the report viewer's own save paths produce `saved` / `save-failed` -- the handle's
  `save()` among them, which is how a host's own prompt saves.
- **Printing begins twice per print** (the second adds the measured scale), so only the change between not printing and
  printing is recorded.
- **The controller registers when its module loads.** `src/index.ts` exports it so importing the package is enough;
  giving this package `"sideEffects": false` would silently break that.
- **`getController<IAuditController>(IAuditController)` throws if no form is loaded**, because `start()` reads the form controller.
- **`useAuditRecorder` attaches under a fixed key**, so calling it more than once for a manager forwards each record once.
- **`by` is only as good as what the host says.** The viewer stamps it from `settings.user` on the client, so a host that
  needs it trusted must check it on the way in.

## Tests

`yarn test` runs under `jsdom`, since the controller extends core's `Controller` and so loads the barrel. The
controller tests use a real `ControllerManager` with **fake forms** ([test/fixtures/fake-form.ts](test/fixtures/fake-form.ts)):
the audit reads only a form's identity, its status, its `history` and what its mapper extracts. Timers are faked, and the hook's test mounts a
small harness component that calls it, with `@common/testing`'s `mount`.
