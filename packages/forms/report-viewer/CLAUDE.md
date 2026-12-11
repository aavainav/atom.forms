# `@forms/report-viewer`

**The top of the stack and the only part of it a host app renders.** A host names a form and hands over its data;
this package resolves the catalog item, builds the form model, populates it, mounts the options and panels the form
offers, and renders it. Depends on `@forms/audit`, `@forms/catalog`, `@forms/core`, `@forms/value-lists`,
`@forms/violations`, `@forms/printing`, `@forms/review`, `@forms/workflow`.

Module dependencies: `AuditModule`, `FormCatalogModule`, `ValueListsModule`, `ViolationsModule`, `PrintingModule`,
`WorkflowModule`.

It depends on every package whose capability it offers rather than letting them register into it. That direction is
the point: a form package, a violation list and a print copy all exist without a viewer, while a viewer is not much
without them. **Nothing anywhere depends on this package except a host** — no form package, no plugin package, not
even the sandbox's app shell.

```
                report-viewer          ← what a host app renders
                 ↙   ↓   ↓   ↘   ↘   ↘
      catalog  value-lists  violations  printing  audit  review  workflow
```

## The whole API

```tsx
<ReportViewer setup={setup} identity={{ name: "S438 Citation", version: "1.0" }} dataManager={…} role="author" settings={{ showOptions: true }} />
```

Six props, nothing else:

| Prop | |
| --- | --- |
| `setup` | **Required.** The `IReportViewerSetup` that `setupReportViewer` answered with (see *Setting up*). The report is loaded through it, and everything inside the viewer is given its services. |
| `identity` | `IFormIdentity`. The catalog resolves it, answering with the latest version when none is named. |
| `dataManager` | `IReportViewerDataManager` — where the record is read from and written back to. Optional: without one the form renders blank and unsaveable. |
| `role` | **Required.** `ReportRole` (`"author" | "reviewer" | "viewer"`): how the user stands to the report. It decides which options are offered, and every audit record and workflow entry carries it. A top-level prop rather than a setting, because `settings` is optional and the host must always say. |
| `settings` | `IReportViewerSettings` — `layout?` (`FormLayout`, paper by default and always paper in review), `mode?` (`FormMode`, defaults `"editable"`), `optionRules?` (see *The options bar*), `showOptions?`, `showStatusBar?` (on unless turned off) and `user?` (an `IActor`: who is using the report, which its audit records and review comments are attributed to). How the report renders, as opposed to which one. |
| `template` | Optional. The id of one of the host's templates: the report starts **new** from it in place of opening one, so `read` is called with `"new"` and the id, and the audit says `form-started` with the template rather than `form-loaded`. It is how a host's own launcher starts a report from a template. |

There is deliberately **no `controllers` prop**. A host needing shared controllers or a mutation of the loaded model
takes the advanced path instead: `setup.get(IReportViewerService).loadForm(identity, dataManager)` then
`<ReportViewerWorkbench setup={setup} />`,
which is exactly what `ReportViewer` itself does. The sandbox's dropzone and events demos sit on that path.

**The viewer fills the room the host gives it.** Placed in a flex column with a set height -- the sandbox's
`AppLayout` is `d-flex flex-column min-vh-100`, and a host with a header of its own does the same around both -- it
takes what is left: the toolbar at its top, the status bar at its bottom and the form the rest, so a short form does not
scroll. Anywhere else it takes only the height it needs. It is `ReportViewerWorkbench`'s own `f-report-viewer` wrapper that
fills (`ReportViewer`'s `#report-viewer` grows to pass the room through), so the advanced path fills the same way.

`ReportViewer` keys its inner `FAsyncLoader` on `` `${identity.name}@${identity.version}` ``. That key is
**load-bearing**: `FAsyncLoader` runs its `op` once on mount, so without it a changed `identity` prop would leave
the previously loaded form on screen.

**A report that can't be opened says why in its place.** `loadForm` can still reject -- the host's `read` failing, a
form or edition the catalog doesn't hold, a saved edition with no migration step -- and since notifications are
mounted with the form, `ReportViewer` hands the loader an `error` slot: a danger `FBanner`, "The report could not be
opened." with the error's own message (or "Something went wrong while it was loading."), and **Try again**, which
reloads.

## Setting up (`setupReportViewer`)

A host sets the viewer up once, before it renders one, and never touches shrub's modules or settings:

```ts
const setup = await setupReportViewer({
    forms: [S438Citation, TR310Crash],   // each form package's IFormPackage handle
    editors: [easyStreetDraw],           // optional: IExternalEditor
    options: [myOption],                 // optional: the host's own IReportViewerOption, after the built-ins
    printing: { paper: "letter" },       // optional: IPrintingOptions, the defaults a copy names none of its own
    recognizer,                          // optional: ISpeechRecognizer; dictation is offered only with one
    assistant                            // optional: IReportAssistant; a supervisor gets suggestions only with one
});
```

1. Each form's `load()` is awaited first, since `ModuleLoader.load` takes module constructors, not lazy imports.
2. `ModuleLoader.load({ modules: [ReportViewerModule, ...forms], settings: { printing } })` loads everything; the
   built-in options register while it does.
3. The host's options, editors, recognizer and assistant are registered. One that fails (a repeated option id) disposes what was
   loaded and rejects.

It answers with `services` (what a viewer is rendered with), `get(service)` for code outside a viewer (the audit, the
theme) and `dispose()`. `printing` is a startup default, not one of the form settings a viewer is given after login.
`ReportViewer` and `ReportViewerWorkbench` take it as their required `setup` prop. The workbench provides its services
(`ServicesContext`) to everything it renders -- its options, panels and modals, and a host's own option calling
`useService` -- so a host renders no provider of its own, and code above a viewer reads services with `setup.get`.

## Files

| Path | Contents |
| --- | --- |
| [src/module.ts](src/module.ts) | `ReportViewerModule`. Registers the services, then the built-in options in `configure` (see *The options bar*). |
| [src/setup.ts](src/setup.ts) | `setupReportViewer`, `IReportViewerSetupOptions`, `IReportViewerSetup`: how a host loads the viewer and its forms without knowing shrub. See *Setting up* below. |
| [src/services/report-viewer.ts](src/services/report-viewer.ts) | The heart: `IReportViewerDataManager`/`IReadDataResult`, `IInitialForm`, `IReportViewerService`, `IReportViewerOption(Props)`, `IReportViewerPanelProps`, and **the built-in option table**. |
| [src/services/external-editor.ts](src/services/external-editor.ts) + [components/external-editor/](src/components/external-editor/) | `IExternalEditorService`: the host's third-party editors (`IExternalEditor`, `registerEditor`) and `open`, which `ReportViewerWorkbench` installs as core's `OpenExternalEditor`. `EditorPicker` is the body of the "Draw with" modal and `ExternalEditorSurface` the element a vendor mounts into. See *External editors* below. |
| [src/services/modal.ts](src/services/modal.ts) | `IModalService`: `showModal`, `showConfirmModal`, `showSaveChangesModal`. Max 3 concurrent. Re-exports core's modal types, `IModalOptions` included. |
| [src/services/notification.ts](src/services/notification.ts) | `INotificationService.showNotification` and `clearNotifications` — events only; the UI listens. A notification may name a `duration` (ms; `0` keeps it up until closed), otherwise its type's default applies. |
| [src/services/theme.ts](src/services/theme.ts) | `IThemeService`: `theme`, `setTheme`, `toggleTheme`, `onThemeChanged`. Holds the current theme rather than only raising an event, since the option button renders a different icon per theme. |
| [src/services/review.ts](src/services/review.ts) | `IReviewService.togglePanel` — event only, same shape as validation; `PanelManager` listens. |
| [src/services/validation.ts](src/services/validation.ts) | `IValidationService`: `showIssues` (event only, same shape as notification; `PanelManager` listens), `validate(controllers)`, which runs the rules, shows what they found, marks the failing fields on the form and answers with the `RuleIssueCollection`, and `describePlace(form, section, pageOrdinal?, sectionOrdinal?)`, the words for where a section sits ("Unit 2 · Vehicle", "Person 1 · Passengers, Row 2"), which the validation panel's headings and the assistant's transcript share. The Validate button and the workflow option both go through it. |
| [src/services/assistant.ts](src/services/assistant.ts) · [controllers/assistant-controller.ts](src/controllers/assistant-controller.ts) · [components/review/assistant-notice.tsx](src/components/review/assistant-notice.tsx) | The host's assistant, which reads a submitted crash report for the supervisor: `IReportAssistant`, the transcript it is sent, `IAssistantService` and `assistantActor`; `AssistantController` (`IAssistantController`), where the reading stands; and `AssistantNotice`, which says so at the top of the review panel. See *The assistant* below. |
| [src/components/report-viewer.tsx](src/components/report-viewer.tsx) | `ReportViewer` and `IReportViewerSettings`. Also the one `import "@forms/core/theme/_main.scss"` in the graph. |
| [src/components/report-viewer-workbench.tsx](src/components/report-viewer-workbench.tsx) | Owns the `ControllerManager`, wires `useFormController`, applies the form's mode, sets the delete-page confirmation, builds the `onError` the plugin components report through, calls `useAuditRecorder`, and renders `WorkflowActions` above the form, all inside the `f-report-viewer` column that fills the room the host gives it. |
| [src/components/report-viewer-options.tsx](src/components/report-viewer-options.tsx) + [options/](src/components/options/) | The floating bottom-left column: it renders whatever `getOptions` answers with, stacked vertically, under a suspense boundary, and draws again only when the options showing change, selecting them with `useControllers` over `getOptionDependencies()` -- the form, and whatever each option's `dependencies` names (a `canShow` can turn on more than the form). `options/` holds this package's own. |
| [src/components/workflow/workflow-actions.tsx](src/components/workflow/workflow-actions.tsx) | `WorkflowActions` — **not** an options-bar entry; see *Workflow* below. |
| [src/components/options/report-data-option.tsx](src/components/options/report-data-option.tsx) + [report-data-dialog.tsx](src/components/options/report-data-dialog.tsx) | The `#report-data-button`, and the modal showing the bundle on tabs -- Report data, Audit history, Comments, Workflow (the record's `workflow` stamp, only when the form has one), and All data (the whole bundle, as `writeBundle` receives it) -- as formatted JSON, with a Copy action that copies the tab showing. Opening the dialog, moving to a tab and copying one are each recorded by the audit (`report-data-viewed`, `report-data-copied`), naming the tab and never its contents; a copy the browser refuses is not. The dialog is the **body** only — the chrome belongs to `IModalService`. |
| [src/hooks/use-audit-writer.ts](src/hooks/use-audit-writer.ts) | `useAuditWriter`: hands the audit controller's session records to the data manager's `writeAudit`, only the ones it has not yet handed over. |
| [src/components/modal/manager.tsx](src/components/modal/manager.tsx) · [notification/manager.tsx](src/components/notification/manager.tsx) | Subscribe to their service's events and render `FModal` / `FNotification`. A modal action that fails (a save the host refuses) shows its reason as a danger notification, and the modal stays up. New Form clears the notifications once the new report is in (`clearNotifications`), since they were of the last one; the manager follows no controller, because a form loaded while the viewer renders would update it mid-render. |
| [src/components/notification/notification-items.ts](src/components/notification/notification-items.ts) | What `NotificationManager` shows and how: `addNotification` merges a raised notification into the list. Owns `maxNotifications` (3) and `defaultDurations` (danger 10s, warning 8s, info/success 5s). |
| [src/components/panel/manager.tsx](src/components/panel/manager.tsx) | The report viewer's **one side panel**: a single `FOffCanvas` on the end edge, the id of the panel open, and only that panel's contents. See *The panel seam* below. |
| [src/components/panel/presets-contents.tsx](src/components/panel/presets-contents.tsx) + [preset-list.tsx](src/components/panel/preset-list.tsx) · [preset-preview.tsx](src/components/panel/preset-preview.tsx) · [preset-save-form.tsx](src/components/panel/preset-save-form.tsx) | `PresetsContents`, what the presets panel shows (its header, body and footers), and its three parts: the searchable list, the preview of what applying the chosen preset would do, and the step a preset is saved from -- a controlled form whose state the panel holds, so that Save can sit in the panel's footer. See *Presets* below. |
| [src/services/preset.ts](src/services/preset.ts) · [preset-selector.ts](src/services/preset-selector.ts) | `IPresetService` -- the logic the presets panel is built on: `plan` (what applying a preset comes to), `getSavableGroups` / `getPageLists` / `toPresetData` (what a preset could be saved from, and building one from what was ticked), and the two rules they share, `isAnswered` and `humanize` -- and `IPresetSelectorService`, the event that opens the panel. Two services, two files: one is stateless logic and the other holds a listener. |
| [src/components/options/new-form-option.tsx](src/components/options/new-form-option.tsx) + [template-picker.tsx](src/components/options/template-picker.tsx) | The `#new-form-button`. A host that offers templates (`readTemplates`) has the user pick one first, in a modal: `TemplatePicker` is the **body** only, listing the form's own default as "Blank" (unless the host flags a default of its own, which replaces it) and then the host's templates, under their `group` headings. Only one thing to start from means no question asked, and cancelling the picker leaves the form as it is, without asking about its unsaved changes. See *Templates* below. |
| [src/components/review/manager.tsx](src/components/review/manager.tsx) · [options/review-option.tsx](src/components/options/review-option.tsx) | `ReviewManager` mounts `@forms/review`'s markers (`ReviewLayer`), writes the comments back through the data manager, and has the assistant read a submitted report; `ReviewOption` is the button that toggles the review panel, which the panel manager holds. See *Review* and *The assistant* below. |
| [src/controllers/panel-controller.ts](src/controllers/panel-controller.ts) | `PanelController` (`IPanelController`, its token): which of the report viewer's panels is open for the form -- `show`, `toggle`, `close` -- kept in a session snapshot (all but validation). The panels are named by `SidePanel`. A new report closes the validation panel, whose issues were the last report's check; any other stays open and follows the new report. |
| [src/controllers/save-controller.ts](src/controllers/save-controller.ts) | `SaveController` (`ISaveController`, its token): runs the report's writes one at a time (`run(write: WriteReport)`, a second caller sharing the write under way) and says `isSaving` meanwhile, which the Save button reads. `save` and `transition` write through it. |
| [src/hooks/use-session-snapshots.ts](src/hooks/use-session-snapshots.ts) | `useSessionSnapshots`: offers to resume a snapshot the host kept, then seals and keeps the report while it is unsaved. See *Session snapshots* below. |
| [src/components/status-bar/status-bar.tsx](src/components/status-bar/status-bar.tsx) · [report-status.ts](src/components/status-bar/report-status.ts) | `StatusBar`, the line along the bottom of the viewer (`settings.showStatusBar`, on by default): the form's name, its status as a coloured badge (`statusVariants`), its edition and report number, then what dictation heard, when it was last saved (`formatWhen`, from the audit history), the last check's issue count (a button that validates), the open comments (a button that opens review), and buttons for dictation help and report details. |
| [src/components/numbers-banner/numbers-banner.tsx](src/components/numbers-banner/numbers-banner.tsx) | `NumbersBanner`: the `FBanner` above the form while a box the host numbers is still blank, with **Try again**. See the data manager's `assignNumber` below. |
| [src/components/options/details-option.tsx](src/components/options/details-option.tsx) + [panel/details-contents.tsx](src/components/panel/details-contents.tsx) | The Report details option and panel (`details`): what the report is, what has been done to it (with a link to the full history), how it was brought forward, its linked reports and how it stands. |
| [src/components/options/audit-option.tsx](src/components/options/audit-option.tsx) | The History option, which opens the `audit` panel holding `@forms/audit`'s `AuditContents`. |
| [src/components/options/dictation-option.tsx](src/components/options/dictation-option.tsx) · [dictation/dictation-contents.tsx](src/components/dictation/dictation-contents.tsx) · [services/dictation.ts](src/services/dictation.ts) | Dictation: the option that starts and stops listening (red while it listens), the `dictation` panel's help (how to fill boxes, the commands, the box names on the page showing), and `IDictationService`, which holds the host's `recognizer` from `setupReportViewer` for each report's dictation controller. |
| [src/components/options/layout-option.tsx](src/components/options/layout-option.tsx) | Switches between the paper form and the wizard (see *The options bar*). |
| [src/components/panel/create-report-contents.tsx](src/components/panel/create-report-contents.tsx) | `CreateReportContents`, the "Report for a person" panel (`create-report`); see the data manager's `createReport` below. |
| [src/components/validation/](src/components/validation/) | `ValidationContents`, what the validation panel shows: the list of `IRuleIssue`s the panel manager last heard. Issues are grouped under one `FListGroupHeading` per page and section, with a count (a repeating page is numbered, "Front Page 2 · Violation Section", and a row of a section collection named, "Person Page 1 · Passengers Section, Row 2"), under a summary line ("2 errors · 1 warning"). Each entry is an `FListGroupItem`: the severity is said by its icon alone, the label bold (the field name spelled out when it has none) and the full rule message muted beneath it, each kept to one line (`FGrid.Column truncate`). Clicking one takes the form to its field and **leaves the panel open**, so the next issue is a click away. |

## `IReportViewerDataManager` — the host's side of the data

```ts
interface IReportViewerDataManager<TData extends object = IReportData> {
    assignNumber?(identity, page): Promise<string>;                         // the next number for a box the host numbers
    createReport?(report: IReportData, link: IReportReference): Promise<void>;   // keeps a report built for one of this report's people, and the link to it
    deletePreset?(id: string): Promise<void>;                               // a preset the user saved; see *Presets*
    read(reason: ReadReason, template?: string): Promise<IReadDataResult<TData> | undefined>;   // one object in
    readFormSettings?(form: IForm): Promise<IFormSettingsOverrides>;        // the agency's and state's settings for the form, merged by the host
    readPresets?(): Promise<ReadonlyArray<IReportPreset<TData>>>;           // what can be applied to the report being written
    readTemplates?(): Promise<ReadonlyArray<IReportTemplate>>;               // what a new report can start from
    releaseNumber?(identity, number, page): Promise<void>;                  // a number whose page the user removed
    write?(data: IReportData): Promise<IWriteResult | void>;                 // the record, on Save; errors for one not kept
    writeAudit?(records: ReadonlyArray<AuditRecord>): Promise<void>;         // the audit records not yet handed over
    writeBundle?(bundle: IReportBundle): Promise<IWriteResult | void>;       // everything, on Save, in place of write
    writeComments?(comments: ReadonlyArray<IReviewComment>): Promise<void>;  // all the comments, on every change
    writePreset?(preset: IReportPreset<TData>): Promise<void>;              // a preset the user saved from the report
    readonly childForms?: ReadonlyArray<IChildForm>;                        // { identity, read?() }: the forms a report can be started on for one of its people
    readonly preferences?: IUserPreferencesStore;                           // { read(), write(preferences) }: the user's own settings
    readonly snapshots?: ISessionSnapshotStore;                             // { maxAge, read(), write(text), clear(), getKey() }: the report as the user left it, encrypted
}

interface IReadDataResult<TData extends object = IReportData> extends IPopulateData<TData> {
    readonly audit?: ReadonlyArray<AuditRecord>;        // the report's audit history, shown and carried on from
    readonly comments?: ReadonlyArray<IReviewComment>;  // the review comments made on it    // and, from IPopulateData: data, readOnlyFields?, status?, workflow?
}

interface IWriteResult {
    readonly errors?: ReadonlyArray<WriteError>;        // why the host didn't keep the report; none when it did
}

type WriteError =                                       // each carries the message the officer is told
    | { kind: "numbers-in-use"; message: string; numbers: ReadonlyArray<string> }   // INumbersInUseError
    | { kind: "host"; message: string };                                            // IHostWriteError
```

- **A host that didn't keep the report answers `errors`; it rejects only when the write itself failed.** Either way
  nothing moves on: the revision isn't advanced, a workflow move isn't made, the snapshot isn't cleared, and the audit
  records `save-failed`. `save` and `transition` reject with a `ReportNotKeptError` holding the host's errors (its
  message is theirs joined), and the toolbar shows each message as the host worded it. For `numbers-in-use` the viewer
  first clears those numbers (`clearAssignedNumbers(numbers)`) and asks for fresh ones (`fillNumbers`), so the officer
  sees the new number before trying again; the banner takes over if none comes. A host checks a number is unused when
  it keeps the report, and says so this way -- the viewer never asks whether a number is fresh.

- **Form settings are the host's overrides of the form's defaults** (core's *Form settings*). `readFormSettings(form)`
  is asked as each report is built -- `loadForm` (opened, or started new) and `createReport` (a report for a person) --
  and the answer goes on with `form.applySettings` **before `initialize()`**, so building the form, its record and its
  workflow lock all go by them. The host merges its state's and agency's settings itself; the viewer takes one set per
  form, and the form's `type` and `name` say which. A rejection fails the load, as `read`'s does, so a report never
  opens on settings the agency didn't choose. What the form leaves out travels as `IInitialForm.skippedSettings` and is
  recorded as diagnostic `setting-skipped` audit records after the opening one: by the workbench for the first form
  (once per `initialForm`, StrictMode or not) and by `openForm` for a new one. A report built for a person drops its
  list, since every open applies the settings again. Settings are never saved with the report. The sandbox's
  `/demo/form-settings` is the worked example: a host answering from a switch per setting, as JSON.

- **The host stores everything; the viewer stores nothing in the browser.** Records, comments, audit, presets and the
  user's preferences all go through the data manager. `preferences` is one object with both methods, so a host has
  both or neither: the viewer reads them as the form opens and writes every change back, all of them each time, except
  what it has just read. Without it they start empty and last as long as the report is open. A failed read or write
  is reported through the viewer's notifications, and the handle's `onPreferencesChanged` still raises each change.
- **Numbers the host deals come through `assignNumber`, never through `read`.** A box marked `numberedBy: "host"` (a
  charge's ticket number) is numbered for a **new** report by `loadForm`, after populating, and for each page the user
  adds, by the form controller, through the policy `ReportViewerWorkbench` installs. A number the host can't give leaves its
  box blank: the report still opens, and the page is still added, with the officer told "A number could not be assigned
  to the new page." A number dealt to a report that is never saved -- closed, refreshed untouched, lost to a crash -- is
  not released; one that never shows up in a saved report is the host's to void. A preset adding pages has them numbered the same way, once it is applied. While any such box is
  blank on an editable report of a host with `assignNumber`, `NumbersBanner` shows an `FBanner` above the form ("This
  report has no ticket number yet...") with **Try again**. The blanks are asked for again -- `FormController.fillNumbers`
  -- from Try again, on every save (a refusal doesn't stop the save), and before any workflow move, which doesn't go
  ahead without them.
  A report saved before brings its numbers with it and is never numbered on open. `releaseNumber` is told each number a
  removed page held, with the page it was on, once the page is gone; voiding or returning it is the host's. A host
  template must not carry a number; the viewer clears any a never-saved report comes with all the same.
- **`read(reason, template?)` takes only why it is being called** -- `"open"` or `"new"` -- and, for a new one, the
  template the user picked. The host owns its own routing, so a manager closes over whichever record it was built for
  rather than being handed a context to guess from.
- **There is no separate notion of defaults.** A host with no record yet answers with the values a new one should
  start with; resolving `undefined` loads a blank form. One path, not two. A template is the same path with a name:
  the host answers `read("new", id)` with the finished record, and the report viewer never sees how it was put together.
- **`readOnlyFields` mirrors the shape of `data` itself**, marking whichever fields -- at any depth -- should come
  back locked rather than editable, e.g. `{ agencyName: true }`. `ReadOnlyFields<TData>` (from `@forms/core`) is
  typed against the contract, so a misspelled key is a compile error rather than a lock that silently does nothing.
  `IReadDataResult` and `data`/`readOnlyFields` travel together as one `IPopulateData<TData>` object all the way
  down to `FormModel.populate`, rather than being split into separate parameters partway through. A field the
  mapper has not wired up for locking (see `FormMapper.write` in `@forms/core`) stays editable regardless of being
  marked.
- **`status` and `workflow` come back with the record too, and take effect after the form is populated.** `status` is
  the status the record was stored with and `workflow` its `{ id, version, history }` stamp -- both are already in
  what `write` was given (`extractData` stamps them), so a host that stores the whole record can hand `saved.status`
  and `saved.workflow` straight back. `FormModel.populate` no longer restores them itself -- see *Workflow* below --
  `loadForm` calls `IWorkflowService.restoreWorkflow(form, result.status, result.workflow)` right after populating,
  so the lock the status carries (an issued citation's, a submitted crash report's) is applied again on load, and a
  status a form cannot have rejects the load. Without them the form keeps the status it was built with, `draft`.
- **A report starts another for one of its people itself, and hands it to the host finished** -- today a crash's
  citations and warnings. The host names the forms it may be written on (`childForms`, each an `IChildForm`: its identity and an
  optional `read()` answering where a new one starts, such as its default template), and keeps it (`createReport`).
  The "Start a report for a person" option (a person icon) opens the `create-report` panel (`CreateReportContents`,
  titled "Report for a person"): a pick of form when the host
  offers more than one, the report's people (`FormModel.getPrefillCandidates`), starting on the one whose page is
  showing, and what the chosen one's report would start with (`getPrefill`), read-only and grouped as Person, Vehicle,
  Owner and Incident. It is held back, and says why, until the report has been saved once, since only a saved report's
  id lasts. Create asks first ("Create a S438 Citation for DANA WHITFIELD?"), then
  `IReportViewerService.createReport` builds the new report out of sight and the officer stays on this one.
- **`createReport` builds, numbers and hands over the new report.** It resolves the child form from the catalog,
  populates where the host starts one, applies the person's answers over it -- `FormModel.applyPrefill(prefill,
  findOption)`, so this report's answers win over the template's -- clears any numbers the template carried, and asks
  `assignNumber` for the child form's own. `findOption` is the service's own over `IValueListService`: an answer is
  looked up by its name (`findByDescription`), since forms' lists don't share codes, then by its code
  (`findByValueOrDescription`), and left blank when the list holds neither. The host is handed the report as saved
  (revision 1, so it opens on the numbers it was given) and the `IReportReference` this report names it by, its
  `reportNumber` the child's `getReportNumber()`; the host adds that link to this report's record too, since a report
  closed to editing can't save it. Taken, the link goes into `linkedReports` straight away, the audit records
  `report-created` with the person page's lasting id and the child form, and the panel says "A S438 Citation for DANA
  WHITFIELD was created with ticket number #…" -- the form's name, and what its number is called
  (`FormModel.getReportNumberTerm()`), left out for a form with none. A box still waiting for its number ("A number
  could not be assigned to the report.") or the host's refusal leaves nothing kept: any number dealt is handed back
  through `releaseNumber`, quietly, and the panel stays with the reason shown.
- **A report carries the reports written from it in its data**, as `linkedReports` (any form: a crash's citations
  and warnings today), the way it carries its `source`: `FormModel.extractData` writes them, only once
  there is one, and `populate` takes them back. The host adds each one to the saved record as it creates the report,
  since adding it on screen doesn't make the form unsaved and one closed to editing can't be saved at all; a later save
  writes the same list. Presets never save it. A citation's number is not in its link yet: it is dealt as the citation
  opens, after the link is made. Report details lists them under "Linked reports", each as "Written", by form and
  number ("not numbered yet" without one), on a crash with the person it is for ("A person no longer on the report"
  once their page is gone), and the report's own `source` as "Written from".
- **A report written from another carries `source` in its data** (an `IReportReference`: a citation's crash and
  person), unlike `status` and `workflow`, which travel beside it. It goes out with `write` and comes back with the
  record, so a host has nothing to hand back separately. Presets never save or write it.
- **The audit history and the comments come in with the record, in the one `read()` object, and go out through
  separate writes.** They are the host's to keep beside the record and never part of `write`'s data, and each changes
  on its own clock: the record on Save, the comments on every change, the audit as records are raised. So each has its
  own optional write, and `writeBundle` is the one call that takes everything at once. Without a write, the comments
  and the history last only as long as the form is on screen. `IReviewComment`, `ReviewTarget`, `AuditRecord` and
  `IActor` are re-exported from this package, so a host need not depend on the packages they come from.
- **`writeAudit` is append-only and gets only what is new**, one write at a time after each settled batch of records;
  the host adds them by `id`. **`writeComments` gets all of them** each time, since a comment can be resolved as well
  as added. **`writeBundle` is what Save calls when the host has one**, in place of `write`: a host that keeps a report
  as one document gets an atomic snapshot of `{ version, data, audit, comments, exportedAt }` (`IReportBundle`). A host
  that has both `write` and `writeBundle` is given the bundle only.
- **`write` doesn't depend on `TData`.** It always takes the full `IReportData` -- `FormModel.extractData()` stamps
  `name`/`status`/`type`/`version` on top of whatever the mapper narrowly produces, so what comes back out is never
  just the contract that went in. That's why the props, the options bar and `save` all type their `dataManager`
  as `IReportViewerDataManager<any>` rather than being made generic over a `TData` they never call `read()` with:
  `any` erases only the part of the type they don't use, and `IReportViewerDataManager<IS438Data>` (say) is freely
  assignable to it either way, which a concrete default like `IReportViewerDataManager<IReportData>` is not --
  `IS438Data` doesn't itself carry `name`/`status`/`type`/`version`, so it isn't assignable to `IReportData`.

## Load and save

`loadForm(identity, dataManager?)`:
1. `await dataManager?.read(reason, template)` first, since the record decides the edition. `resolveEdition` asks
   `formCatalogService.get(identity)` -- resolved and cached, its `load()` called once per identity once it has loaded, and again after one that failed -- and
   **a finished report stays on the edition it was saved on**: when the record names another edition and its status
   carries a workflow lock (`form.workflow?.locks?.[status]`), that edition is resolved instead. Anything else opens on
   the edition asked for -- the latest when the identity names no version.
2. `let form = await new catalogItem.ctor().initialize()` — builds the form and every one of its pages; then, for a
   new form started as one of the form's `variants`, `form = await form.applyVariant(variant)`.
3. If the read answered, the form brings the record up to its edition first, `migration = await form.migrate(record)`, so
   the mapper only ever sees its own contract, and the result travels on `IInitialForm.migration`; then
   `form = await form.populate({ ...result, data: migration.data })` -- the form's own `populate`
   decides for itself whether it has a mapper to run (awaited either way, since a repeating-page mapper must create
   pages, which is async; a form with no mapper just returns itself unchanged) -- then
   `form = workflowService.restoreWorkflow(form, result.status, result.workflow)`, the explicit second step that
   restores the record's status and workflow history and applies the lock its status carries. Safe to call
   unconditionally, even for a form with no workflow: see [`@forms/workflow`](../workflow/CLAUDE.md#restoreworkflow--the-two-step-load).
4. **A new report** -- `form.getIsNew()`, one never saved, so with no revision -- has any numbers it came with (a
   template's, a fixture's) cleared. The snapshot the host kept is read (`snapshot`, or `"unreadable"`), and a new
   report is numbered unless that snapshot may be resumed, in which case its numbers wait for the answer (see *Session
   snapshots*).
5. → `IInitialForm { audit?, catalogItem, comments?, form, reason, snapshot?, template?, variant?, Component }`: the audit
   history and the comments the read returned ride along, and `ReportViewerWorkbench` loads them onto the controllers.
   `getArrival(initialForm)` turns it into the `FormArrival` the audit reports: **loaded** for a report saved before (it
   has a revision), with the counts of what came with the record, or **started** for one never saved -- naming the
   reason, and the template and the variant when there was one, and only then. A new form is started even when the
   host gave it defaults or a template, or it is a new report read again on a refresh.

**The form is self-describing -- its own `mapper`, `valueListIds` and `violationListId` travel with it.** Nothing
here reaches into the catalog item to decide what the form can do; it asks the constructed `form` instead.

`ReportViewerService.extractData(form)` delegates to `form.extractData()`: `form.mapper?.extract(form)` (or `{}`),
then **stamps the whole of `IForm` -- `name`, `description`, `status`, `type`, `version` -- from the form model
itself**, which declares the identity it is registered under and assigns it to itself. Without the stamp the saved
data could not be resolved back to a form. Persists nothing.

**Writing is `save` and `transition`, and nothing else is public**: the Save button, the workflow buttons,
`NewFormOption`'s save and the handle's `save()` all go through them, which keeps the ordering the audit needs in one place. What they write is
`extractData(form)` handed to `dataManager?.write?.(data)` -- or, when the data manager has a `writeBundle`, the whole
`getBundle(form, controllers)` in one `writeBundle` call instead. `getBundle` gathers the data, the audit history and the
comments into one object and persists nothing; the ref's `getBundle()` returns the same. The extract-and-stamp lives on
the form alone so that **what a preview shows and what a save sends cannot drift** — the report-data option renders
exactly this payload without touching the writer.

Like the preset service's `apply` they take the controllers rather than holding any, **reject** with what went wrong
(a reason of their own when the host gives none), and leave the report as it was when they do. The write itself is a
private step they share, so a caller cannot write a report and leave the audit blind to it.

- **One write at a time.** Both run their write through the report's `SaveController` (`ISaveController.run`), which
  says `isSaving` while it is under way. A `save` asked for meanwhile shares the write already under way; a
  `transition` is refused ("The report is still being saved"), since a save isn't the move it was asked for.
- **`save(controllers, dataManager?)`** writes the form a revision on, puts the **live** form back in the controllers
  a revision on and cleaned against what was written (`clean(written)`), and only then records `saved`, so the record
  carries the revision it saved. It rejects without writing when the host cannot write (`canSaveForm`).
- **`transition(controllers, id, by, issues, dataManager?)`** builds the candidate with `IWorkflowService.transition`
  (reading the open comments off the review controller, and the role off `controllers.role` for the history entry), saves it when the host can write, and only then replaces the
  form with it and records `saved`. With nothing to write to it moves the report in memory and records no save.
- **A write that fails records `save-failed`** and rejects; nothing else is recorded and the form is left alone.
- **The two differ on what was typed while the write was under way.** `save` keeps the live form, and since it is
  cleaned against what was written, anything typed during the write still reads unsaved: Save stays on, the
  unsaved-changes guard warns, and the snapshot hook keeps it. The Save button says so ("Report saved. Changes made
  while saving aren't saved yet."). `transition` replaces the form with the candidate built before the write, so what
  was typed is lost -- the move usually locks the form, so it can't simply be laid back on.

`canExtractData(form)` is `!!form.mapper`. `canSaveForm(form, dataManager?)` is that *plus* `write` or `writeBundle`.
They are different gates on purpose: a form with a mapper but nowhere to write still produces perfectly good
outgoing data, so the report-data option is offered where save is not. Both exist only as `ReportViewerService`
instance methods now -- not free functions -- so `ReportViewerModule.configure` reaches the singleton through
`services.get<IReportViewerService>(IReportViewerService)` to pass them as `canShow` closures.

## External editors

A form's external fields (core's `ExternalFieldModel` / `FExternalField`) hold what a third-party editor made -- the
TR-310's collision diagram, from Easy Street Draw or Crash Designer. The host registers each editor it has, at startup:

```ts
services.get<IExternalEditorService>(IExternalEditorService).registerEditor({
    kind: "diagram", title: "Easy Street Draw", vendor: "easy-street-draw",
    mount: async (container, current) => { /* load the vendor's editor into container, opening current?.source */ return { save, dispose }; }
});
```

- **All vendor code is the host's adapter.** `mount` draws the editor into the element it is given and answers with a
  session: `save()` exports `IExternalContent` (`image` -- a data URL or a URL the host serves -- the vendor's own
  `source`, and its `vendor`), `dispose()` tears it down. `IExternalContent` is re-exported from this package.
- **`ReportViewerWorkbench` installs the opener** on the external editor controller, with the registered editors, as it
  does the delete and drop confirmations, and clears it on unmount. With none registered, an external field shows its
  picture only.
- **`open` picks the editor**: a drawing reopens in the vendor that made it, since its `source` opens nowhere else;
  a new one opens the only editor of its kind straight away, or asks which ("Draw with") when there are several.
- **The editor opens full screen, in a modal at the viewer's root.** Done waits for the mount, then saves; a save that
  fails keeps the modal open with a notification, so the drawing isn't lost. Done and Cancel both close it, and the
  surface disposes the session as it unmounts -- one teardown path, which also catches an editor that finished
  mounting after the modal closed.
- **The audit** records `external-edited` with the `vendor`, raised by the section that writes the content.
- **Desktop editors are not handled yet.** An Electron host will launch them over IPC; their result arrives later,
  which needs a "pending, pushed in" path that has not been built.

## Session snapshots

A host with `dataManager.snapshots` (`ISessionSnapshotStore`: `maxAge`, `read`, `write`, `clear` and `getKey`, one per record) gets the report
kept **as the user left it**, to resume after a crash or a closed tab. `useSessionSnapshots`, called by
`ReportViewerWorkbench`, does all of it:

- **What is kept** (`ISessionSnapshot`): the unsaved data as `write` would receive it (so the record's id and revision
  travel with it), the variant, the field with focus as an `IFieldLocation`, and what each controller keeps
  (`manager.takeSnapshot()`): the comments, the session's audit records, the page showing and the panel open
  (`PanelController`, all but validation, whose issues are found again by validating).
- **Encrypted, always.** The host never sees a snapshot: the viewer seals it with `@common/crypto` (AES-GCM, a fresh IV
  every time) under the key the host's `getKey` gives, and the store only ever holds that text. The key should come from
  the agency's server after sign-in and be held in memory, never kept beside the snapshot; prefer keeping snapshots on
  the server at all, and clear them on sign-out. Text sealed under another key, or altered, reads as nothing to resume.
  A key the host cannot give makes the read "unreadable" ("could not be read"), and every write after it fails too,
  since sealing asks for the key, so what was kept is never written over until the key comes back.
- **When:** sealed `snapshotSealDelay` (300ms) after the last **change to the form** and written `snapshotQuietPeriod`
  (2s) after it, only while the form is dirty. Only an edit schedules one: a change of the form controller that brings a
  different form, since setting a policy on it changes the controller and not the form. Focus, pages, panels and
  validating change often -- tabbing through boxes would write one per box -- and a snapshot is there for unsaved edits. What the other controllers keep (the focused field, the page, the panel) still goes in, as it stood when the
  last edit was sealed. On `pagehide` what is already sealed is written at once, since sealing is
  async and a page going away will not wait for it -- only the last 300ms of typing can be lost. **A save clears it at
  once**: `save` and `transition` clear `snapshots` as soon as the write succeeds, so a host that leaves straight after
  saving is not offered it back. A clear that fails does not fail the save; the hook clears it again once it sees the
  form clean, as it does for a form edited back to what was loaded.
- **Read as the form loads, offered once it is shown, always asked.** `loadForm` reads and opens the snapshot and hands it
  on `IInitialForm.snapshot` (`"unreadable"` when it can't be opened, which the hook says as "could not be read"); the hook
  never reads the store itself. A persistent modal asks "Resume where you left off?", with Discard and Resume. **Nothing
  is kept until it is answered**, or the fresh, clean form would clear the snapshot being offered. **A new report's
  numbers wait for the answer**: Resume brings back the numbers the snapshot holds, and Discard asks the host for them
  (`fillNumbers`), so no number is dealt only to be thrown away. `getSnapshotMatch(snapshot, form, maxAge)` decides
  whether to offer it at all, in this order:
  - `other` -- another form or version, another record, or a new report against a saved one (a saved report has a
    revision, a new one never does): discarded with an "another report" notice and **no audit record**, since it was
    never this report's.
  - `expired` -- older than the store's `maxAge`: discarded with an "expired" notice and `session-discarded` (`expired`).
  - `stale` -- the same record, since saved again: discarded with an "out of date" notice and `session-discarded`.
  - `same` -- the same form and version, the same record (a new report's id is new every load, so only a record's is
    compared) and the revision loaded: offered. A new report refreshed after something was typed is offered back too.

  **New Form clears the snapshot** before it loads the new report, since the report on screen is being thrown away and a
  new report's snapshot would otherwise hold the new one's numbers with no prompt to answer.
- **How long is the host's to choose: `maxAge` is required.** Retention is agency policy -- CJIS, records retention --
  and the viewer cannot know it: a silent "forever" keeps PII nobody chose to keep, and a silent day throws away an
  officer's work over a long weekend. `Infinity` keeps one until it is resumed or cleared, and says so in the host's
  code. What we recommend:
  - **About 72 hours**, enough to cover days off between shifts. A snapshot only bridges the gap between the last save
    and an interrupted session, so it never needs to last as long as the report takes to write.
  - **Clear snapshots on sign-out**, and keep them on the agency's server where that can be done; a shared MDT keeps
    one for the next officer's session otherwise, encrypted or not.
  - **Save drafts for a long report** -- a crash report written over days or weeks -- rather than relying on the
    snapshot: every save clears it, and a saved draft is the host's record, kept by its own rules.

  `maxAge` is checked only as a snapshot is **read**: one never opened again stays wherever the host keeps it.
  Deleting PII at rest is the host's -- a TTL on a server-side store, and the clear on sign-out.
- **Resuming** (`resumeSnapshot`) applies the variant, populates the data over the loaded record in **one** update with
  `reason: { kind: "session-restored", takenAt }` -- left dirty, so the unsaved-changes guard still warns -- then
  `restoreSnapshot`, then navigates to the field. Status and workflow history are not restored: a snapshot exists only
  while the form is unsaved, and a status changes only with a save.
- **The audit** records `session-restored` (with the fields it changed) and `session-discarded` (`declined`, `expired` or `stale`).
- The data manager is read through a ref, so a host rebuilding it on every render is not offered the snapshot twice.
  "Start a new report" writes over the record's snapshot in the same store; the unsaved-changes guard has asked by then.
- **A deliberate discard is the host's to say.** Its own unsaved-changes prompt is the only place a user chooses to
  throw changes away, so a host calls the handle's `discardChanges()` on that answer: the writer stops first, so a
  write already due cannot put the snapshot back, then the store is cleared, and nothing more of the report is kept
  while it is shown. A reload, a close or a crash never calls it, and keeps the snapshot -- the page cannot tell them
  apart. The audit's `form-closed` (`isDirty: true`) already says the user left with unsaved changes.
- **A save is the handle's `save()`.** A host's prompt that offers to save calls it rather than writing through its own
  data manager: it is `IReportViewerService.save`, so the save is audited, a revision on, and clears the snapshot, as
  the Save button's is. It rejects with the reason when the report cannot be saved. With `discardChanges`, the two
  members of the handle that are not pure reads.

## Templates

A **template** is a named starting point for a new report. The host offers them with the optional
`readTemplates(): Promise<ReadonlyArray<IReportTemplate>>` -- `{ id, title, description?, group?, isDefault? }`, and
**no data**: the data comes with `read("new", id)` when one is chosen, which is where a host learns that a new report
began (the sandbox clears what it kept for the last one and stamps the url there). So a host with a server lists the
templates cheaply and fetches the one chosen.

- **The form's own default is built in.** What a form makes of itself when it initializes -- today's date, a ticket
  number, closed to editing -- is the default every new report starts from, and needs nothing from the host. It is
  listed in the picker as "Blank", never by a host. Only what is true of every agency using the form belongs to it.
- **`isDefault` replaces it.** A host that flags one of its templates as the default has it start every new report
  that is not started from another, and the form's own is then *not offered*, so that an officer cannot pick it to
  skip whatever the agency locks (a court name, an agency name). At most one is flagged.
- **Only one thing to start from means no question is asked.** No `readTemplates`, or an empty list, is exactly the
  flow before templates: `read("new")`. A single template flagged as the default starts straight away. Two or more
  choices open the picker, which has the default selected, or Blank when the host names none.
- **The pick comes before the unsaved-changes guard**, so cancelling the picker never asks whether to discard
  anything. The chosen id is held in a variable the Start action reads, as the report-data dialog holds its active
  tab: a modal's actions are fixed when it opens and cannot see the dialog's state.
- **Composition is the host's.** A template built from several pieces of data -- a preset for the agency, another for
  the road conditions -- is put together by the host, which answers `read` with one finished record. The report
  viewer has no notion of a template's parts; see `createExampleDataManager` in the sandbox for one way to do it.
- **A form can have blank forms of its own.** A form that comes in more than one shape declares `variants`
  (`IFormVariant`: `{ id, title, description? }`), and the picker lists them first, under a "Blank forms" heading,
  in place of "Blank" -- the picker then always opens, with the variant flagged `isDefault` selected. A variant only decides the
  form's shape: the host's default template is laid under whichever is picked (`read("new", defaultId)`), and is not
  listed on its own; the host's other templates are listed after, and start the form's first shape. `loadForm`'s
  `variant` argument calls `form.applyVariant(variant)` after `initialize()` and **before** populate, so a record
  naming its own shape still wins. The host is not told the variant. S438 (Court / Trial) is the example.
- **A host's own launcher starts one with the `template` prop** on `ReportViewer`, which loads with `"new"` and the id
  in place of `"open"`, so the audit says `form-started` from that template rather than a load.

## Presets

A **preset** is a named piece of data an officer applies to the report they are already writing; a template
(above) starts a new one. The host offers them with `readPresets(): Promise<ReadonlyArray<IReportPreset<TData>>>` --
the data comes with them, since applying is done here and the preview needs it -- and lets the officer keep their
own with `writePreset(preset)` and `deletePreset(id)`, which the panel offers only when the host has them. A preset's
`data` is in the form's own contract, so it can set a field on the report and, in a list of pages such as `persons`
or `units`, a field on each page: the lists are **paired with the report's by position**, and one longer than the
report's adds pages. The mapper adds them, from the array's length; it never removes one.

**A preset never carries or changes a number the host gave.** Saving one reads the report with its assigned numbers
cleared (`clearAssignedNumbers`), so no number is offered or kept; applying one clears whatever the preset wrote into a
number box and lays each page's own numbers back (`copyAssignedNumbers`, by page id), and a page it adds is numbered by
the host afterwards (`fillNumbers`).

- **The logic is a service, and only the panel calls it.** `IPresetService` is registered by the module and public, with
  the types of what it answers (`IPresetPlan`, `ISavableGroup`, `IPageList` and the rest). The panel is the one
  component that resolves it and hands the results **down as props**, so `PresetSaveForm` and `PresetPreview` stay
  presentational: what they show is already worded. A result carries its display strings -- `ISavableGroup.title`
  ("Persons, page 2"), `ISavableField.label` and `.path`, `IPageList.label`, `IPagesAdded.label`, and
  `IPresetPlan.groups` (the paths it sets, sorted under their page) -- and `humanize` is what words them. The two rules
  are **override seams**: `plan` and the save step reach `isAnswered` and `humanize` through the service, so a service
  that changes one (a host that counts a zero as an answer, or words a key from its own field labels) changes what is
  planned, offered and shown alike. `IPresetSelectorService` is separate on purpose: it holds a listener and nothing
  else, and the option only ever needs it.
- **`apply` is the service's too**; it takes the controllers rather than holding any, as `ReportViewerService.save`
  does, so a host can apply a preset from its own launcher and get the audit records with it. It **rejects** with
  what went wrong -- the panel turns an error into `onError` -- and answers with the plan.
- **Saving and deleting are the panel's**: each is one host call (`writePreset`, `deletePreset`) and its audit record,
  as creating a citation is. The panel builds the preset (`toPresetData`, a new id, `isPersonal`, the form's variant)
  and records only once the host has kept or deleted it.
- **`IPresetService.plan(preset, current, locked, overwrite)` decides what is written**, before `populate` is asked:
  - a field the host **locked** is never written, whatever the mode, and is `locked`;
  - a field the report **answers** is not written unless told to overwrite, and is `answered`. Blank text, an
    unchecked box, nothing, an empty list, **a zero and an option box with nothing chosen** are unanswered: a report
    holds a box left alone as false, a number left alone as 0 and an option left alone as a blank `{ value: "",
    description: "" }`, which cannot be told from an answer, and counting them as answers would leave every such
    field forever "answered" on a real form;
  - a field already holding what the preset sets is neither written nor skipped;
  - a report-level field the report **does not carry at all** is left out, neither written nor skipped (`onForm`): a
    form reports every field it has, answered or not, so a missing key is a field it does not have -- the other
    copy's, on S438, whose court and trial citations each report only their own. A list of pages is exempt, since a
    report can lack a list it can still be given pages of. Test reports carry every field the fake form has
    (`blankFields` in `test/fixtures/preset-form.ts`) for the same reason;
  - a preset is for the variants it names in `variants`, or the form's default variant when it names none; `fitsVariant(preset, form)`
    says whether it is for the one the form is in (always, on a form with no variants). The panel lists a preset for another
    variant **greyed out**, with "For the Trial form" in the row -- a disabled row takes no pointer, so not a tooltip -- and it
    cannot be chosen; `apply` refuses one too, for a host applying it from its own launcher. A preset saved from the report
    is stamped with the variant it was saved from, since it holds only that variant's fields. `variant` is identity, not a
    savable field;
  - an option box's `{ value, description }` is one field, and is named as itself (`isFieldGroup` in `@forms/core`), and so
    is an editor's content -- which is never offered to save, since a drawing belongs to one collision;
  - a mark on a whole list, or a whole page, locks everything on it; a page is found in the marks by position.
  It answers with the data left to write, the paths it sets, the pages it adds (`pages`), the preset's own locks cut
  down to what was written, and what it skipped -- each as a path (`persons[1].nonMotoristUnitType`) with why.
- **Which fields are locked is what the form remembers.** `FormModel.populate` keeps the `readOnlyFields` it was given
  (`FormModel.readOnlyFields`), merged with those it already had, so the panel reads them off the form and needs no
  registry of its own. It knows only the locks the host declared: a form's own stamps, a workflow's locked sections
  and a field its own rules disable are not in it. Fill-empty mode still leaves an answered one alone; **overwrite
  mode does not**, and would write over one of those.
- **A host preset's own locks are applied with it**, for what it wrote, so it can settle a field for the rest of the
  report. A preset an officer saved never has any.
- **One change, one undo.** `apply` populates the form as it stands, checks it was not edited while it waited (a
  form that adds pages is async) and, if it was, applies nothing and rejects. A preset that would do nothing is a
  no-op: no populate, no update, nothing recorded. Otherwise it makes **one** update, with
  `reason: { kind: "preset-applied", preset }` -- the same seam as `violations-added` -- so the audit names the fields
  it changed from the diff. What it skipped is recorded after, one `preset-skipped` for each field.
- **Saving keeps what was ticked, grouped by where it sits.** `IPresetService.getSavableGroups` offers the report's own single
  fields, then each page of each list, leaving out what is unanswered, what the host locked, and the report's identity;
  `getPageLists` offers to keep the number of pages of a list, blank; `toPresetData` builds the data from the paths
  ticked and holds a page's place with an empty record for each page before it. **Nothing is ticked to begin with**:
  a person page holds names and licence numbers, and the officer chooses. The host may refuse in `writePreset` by
  throwing, and the panel shows why. A nested record inside a page is not offered.
- **Save and Cancel are in the panel's footer, not beneath the list, and say what is missing.** A preset needs a
  name *and* something ticked; on a full report the list runs to dozens of rows, so with the actions beneath it an
  officer could tick everything and be left with a disabled Save and no sight of the name box, far above. The
  footer is an `FOffCanvas.Footer`, pinned as Apply's is, and its line beside Save says why it is disabled (`getSaveBlocker`: "Name the
  preset to save it.", then "Tick what to keep.") and otherwise counts what will be kept. `PresetSaveForm` is
  **controlled** for that reason -- the panel holds the draft, and starts it empty each time the step opens -- and
  puts the cursor in the name box.
- **The audit is told each of the three**: `preset-applied` and `preset-skipped` by the service (above), `preset-saved` (the paths
  ticked) and `preset-deleted` by the panel, never a value.
- **`ReadOnlyFields` types an optional list as a plain `boolean`**, so a contract's `persons?: ReadonlyArray<...>`
  cannot be locked page by page in a typed way today. `plan` and the save step understand a `true` on a whole
  list, and marks by position where a host builds them.

## The options bar — rules, then the form instance

The options are registered through `IReportViewerOptionRegistrationService.registerOption` in
[src/module.ts](src/module.ts)'s `configure`, in the order the bar renders them. A host adds its own through the same
seam, after the built-ins (the sandbox's `load-test-data` is the example). Whether an option shows is decided in two
steps:

1. **`rules`** (`IReportViewerOptionRules`), all optional, each narrowing who sees it: `enabled` (`false` keeps it
   off until a host turns it on), `formTypes`, `roles` and `statuses`. A list left out allows everything.
2. **`canShow(context)`**, asked only once the rules allow the option, for what a rule cannot say. The context
   (`IReportViewerOptionContext`) is `{ controllers, dataManager?, form, role }`, built by `getOptionContext`.

**A `canShow` that reads a controller other than the form names it in `dependencies`** (`review` names
`IReviewController`, `dictation` `IDictationController`). The bar asks again only when the form or one of those
changes -- `getOptionDependencies()` gathers them -- so an option reading an undeclared controller shows late. An answer
from outside the controllers (the sandbox's `load-test-data` reads its own storage) is asked again only as one of them
changes.

| id | rules | `canShow` |
| --- | --- | --- |
| `validate` | draft | |
| `review` | crash; author, reviewer | `canReview`, and then a reviewer always (to make the first comment) and an author only once there is a comment to read |
| `violations` | citation; draft | `!!form.violationListId` |
| `presets` | author; draft | an `"editable"` form, and a data manager with `readPresets` |
| `dictation` | draft | an `"editable"` form whose dictation controller `canDictate` (the host registered a `recognizer`) |
| `new-form` | author | |
| `create-report` | crash; author | a data manager with `createReport` and at least one of `childForms`, and a form naming someone another report can be written for (`getPrefillCandidates()`); any status, since the new report is one of its own. In the `report` group, registered right after `new-form` so the two ways to start a report sit together |
| `report-data` | `enabled: false` | `!!form.mapper` |
| `details` | | |
| `audit` | | (titled History) |
| `print` | | |
| `layout` | citation, warning (crash reports have no wizard yet) | not while `"reviewable"`, since review is always on paper; flips the layout controller between paper and the wizard, starting from the host's `settings.layout` and not remembered |
| `day-night-mode` | | |

**A host overrides the rules per option** with `optionRules` (`ReportViewerOptionRuleOverrides`, on
`IReportViewerSettings` and `ReportViewerWorkbench`): each key it gives replaces the option's own, and the rest are
kept, so `{ "report-data": { enabled: true } }` turns the data view on and `{ presets: { roles: ["author", "reviewer"] } }`
widens presets while keeping them draft-only. `canShow` cannot be overridden.

`getOptions(context, overrides?)` answers with the complete, ordered, filtered list, so **what a form offers can be
asked without rendering any of it**. `isOptionShown(id, context, overrides?)` asks for one, and an id never
registered is not shown. `PanelManager` uses it, so **a panel is offered exactly where its option is**; validation has
no option and opens only when Validate finds something.

The role is the host's: `ReportViewer`'s required `role` prop goes to `ReportViewerWorkbench`, which calls
`controllers.setRole` before the form loads. `ControllerManager.role` defaults to `"viewer"` for a manager no host
has told.

Two of the components are imported from packages *below* this one (`ViolationsOption` from `@forms/violations`,
`PrintOption` from `@forms/printing`) rather than being handed up. All of them go through `React.lazy`, so the bar
renders under a suspense boundary. Every one is rendered with `IReportViewerOptionProps`, which is a **superset** of
what any one option takes — a component declaring fewer props is assignable, so no adapters are needed.

**`showModal` and `onError` are props, not services.** The two components from below cannot resolve this package's
services, so the bar hands down a `showModal` bound to `IModalService` and an `onError` bound to
`INotificationService`. The modal in particular has to be opened at the viewer's root: the bar is `position-fixed`
and therefore a stacking context, and a modal opened inside one is painted under the backdrop appended to the body.

### Where a per-form gate should live

A gate reads the form instance, so it can use anything the form self-describes: its identity, `type`, declared
`violationListId`/`valueListIds`, and the form family via `form instanceof CitationForm`. Prefer a declaration on
the form over an inferred one — the violations gate is `!!form.violationListId` precisely because that is the form
saying so, rather than the viewer working it out from what happened to be registered elsewhere. A gate that needs
something before the form is even constructed (the catalog listing, say) only has the cheap, registered
`IFormCatalogItem` to work with -- `type` is there for exactly that; nothing else about the form's own behavior is
knowable without loading and constructing it.

## Workflow, and the action bar above the form

**Not an options-bar entry.** `ReportViewerWorkbench` renders `WorkflowActions` unconditionally, right before
`initialForm.Component`, regardless of `showOptions`. It used to be two separate options-bar entries --
`WorkflowOption` and `SaveOption`, floating icons alongside Print and the day/night toggle -- but both are primary
"do something to this report" actions rather than utilities, and hiding them behind `showOptions={false}` meant a
host could suppress the one affordance a report actually needs. They are now one header above the form: its title,
its status, a Save button, and a button for each transition it can make now. The component renders nothing for a
form that has neither a workflow nor anything to save.

The split follows the dependency graph: `@forms/core` depends on nothing above it, so the presentational half lives
there and the orchestration -- including Save's -- stays here.

- **`FFormHeader`** (`@forms/core`) is a plain, prop-driven header -- `title`, `subtitle?`, `borderVisibility?`,
  and `children` as an actions slot. No workflow or save knowledge at all.
- **`FWorkflowActions`** (`@forms/core`) is an icon button (no text -- see *Icons, not text* below) for each
  `IAvailableTransition` it is given, disabled and tooltipped off a blocker computed from `openComments` and `user`
  (both plain props -- core can reach neither a review controller nor a service). A click just calls
  `onSelect(transition, user)`; it validates, confirms, saves and applies nothing itself.
- **`WorkflowActions`** (here, `src/components/workflow/`) is what `ReportViewerWorkbench` actually renders. It reads
  the live form (`useForm(formController)`) and the review controller's open-comment count, and renders
  `<FFormHeader title={form.name} subtitle={FormModel.describeStatus(form.status)}>` around a Save button (own markup, gated on
  `reportViewerService.canSaveForm(form, dataManager)`, independent of `form.workflow`) and
  `<FWorkflowActions ... />` (gated on `form.workflow`, its `transitions` prop from `IWorkflowService.getTransitions`,
  and supplied `onSelect` with the orchestration below). `IValidationService`, `IModalService`, `INotificationService`,
  `IWorkflowService` (`@forms/workflow`) and `@forms/audit`/`@forms/review` all stay here, one level above core.

**Save is the author's, and only while there is something to save.** It is shown when `controllers.role` is
`"author"`, the form is `"editable"` and the host can save (`canSaveForm`); a status that closes the report needs no
rule of its own, since its workflow's lock sets the form viewable (`inReview`, `approved`, a generic `issued`), while one
that leaves it open keeps Save (a rejected crash report, an issued S438). Reviewers and viewers never see it -- a
reviewer's comments are written as they change. It is enabled when the form is dirty, or has never been saved: it
arrived `started` (`controllers.arrival`, naming this form) and has no `revision` yet, so a report started from a
template can be saved untouched. It is disabled while a write is under way (`ISaveController.isSaving`), saying
"Saving...". Disabled, it says why ("No changes to save", "Saving...") through a tooltip on a wrapper, keyed on its
text, as the workflow buttons do.

### Icons, not text

Every button in the header -- Save and every transition -- is icon-only, tooltipped with its label since it carries
no visible text (`FWorkflowActions` always wraps its button in an `FTooltip`, not only while disabled). A transition
names its icon on itself: `IWorkflowTransition.icon` (`@forms/core`) is a required bootstrap icon name, so a
workflow that adds a transition has to pick one rather than the button silently falling back to something generic.
Save keeps the `"floppy"` icon it always had.

### Making a transition

`FWorkflowActions` follows the form as it moves (`workflowService.getTransitions(form)`: its status and its mode
both match). **Who acts is the host's to say, through the mode** -- the officer's session is `"editable"`, the reviewer's
`"reviewable"`; the role decides the options and Save, not the transitions -- and `WorkflowActions` is handed `settings.user` as `user`, which is who a change is attributed to.
A report reaches the viewer in one status and leaves in another, **moved once**: a report that takes several people
is opened again for each, and the host keeps it between times. After a move the form usually closes (its lock), so
the buttons go and the next person loads it.

Clicking one, in order:

1. **validate**, through `IValidationService.validate` -- an error stops it with a notification and the issues panel open;
   a warning does not.
2. **confirm** in a modal saying where the status is going.
3. **build the candidate**, `workflowService.transition(form, id, user, { issues, openComments })`, which is pure.
   It throws if the transition cannot be made; that is shown as a notification and nothing is saved.
4. **save the candidate**, when the form can be saved at all. A failure records `save-failed`,
   notifies, and leaves the form on screen untouched.
5. **apply it**, `update(() => candidate.clean())`, and only then record `saved`.

The component does the first two and reports the outcome; **steps 3 to 5 are `IReportViewerService.transition`**, which
reads the open comments off the review controller itself and rejects with what went wrong.

**Saved before it is applied**, so a failed save cannot leave a transition in the audit history that was never kept:
the audit raises `workflow-transition` from the form's history as the form is replaced (see `@forms/audit`). The catch
is that a bundle-only host's bundle does not hold this transition's audit record until its next save -- the same as
`saved` today -- though `data.workflow.history` has the transition in it.

A guard the transition names is checked in the button before it can be clicked: `hasOpenComments` disables it, with a
tooltip saying to add a comment, until the review controller counts one open (a reviewer's -- the assistant's
suggestions never count); `noOpenComments` (crash's `submit`, once
rejected, and its `approve`) disables it until every comment is resolved. Both follow the count through `useReviewComments`. Without a
`user` every button is disabled, and says why, the way commenting is. The tooltip
sits on a wrapper because a disabled button raises no mouse events, and is keyed on its reason, since bootstrap reads a
title once.

## The panel seam — where an off canvas goes

`PanelManager` mounts the report viewer's **one** side panel at its root, beside `ModalManager` and `NotificationManager`:
a single `FOffCanvas` on the end edge, the id of the panel open (`SidePanel`: `audit`, `create-report`, `details`, `dictation`, `presets`, `review`, `validation` or `violations`), and
only that panel's contents. Each package declares what its panel shows -- `PresetsContents` and `ValidationContents`
here, `ReviewContents` in `@forms/review`, `ViolationsContents` in `@forms/violations` -- as the off-canvas's header,
body and optional footer, closing through the `onClose` it is given. So:

- **Opening a panel replaces the one showing**, instantly: there is one id, so two can never be open. The id is the
  form's own, held by `PanelController` (`IPanelController`), so a session snapshot can keep it; the manager reads it
  with `useControllerState`.
- **A panel starts afresh each time it opens.** The others are unmounted, so a closed or replaced panel's half-made
  selection or save step goes with it, with no clean-up code anywhere.
- **The option buttons are unchanged.** They raise the services they always did (`IPresetSelectorService`,
  `IReviewService.togglePanel`, `IViolationSelectorService`, `IValidationService.showIssues`), and the panel manager
  turns each into the panel to show. A panel is offered exactly where its option is (`isOptionShown`, so its rules and
  `canShow` decide), and a request for one the form does not offer opens nothing. Validation has no option: it opens
  only when Validate finds something.
- **The violations and presets contents are lazy**, loaded the first time their panel opens; the panel's `Suspense`
  shows `FLoadingIndicator` ("Loading violations...", "Loading presets...") meanwhile. Each then shows the same spinner
  under its header while its list loads: `ViolationsContents` through `FAsyncLoader` (its load catches a failure, reports
  it, and answers an empty list), `PresetsContents` through a first-load flag, since it re-reads after a save or delete
  and `FAsyncLoader`'s `reload` would unmount what it holds.

**A panel cannot be rendered from the option that opens it.** The options bar is `position-fixed` and therefore a
stacking context, which ranks anything fixed inside it only against the bar's own contents however high its
z-index — the same trap that put the print dialog behind `IModalService`. The panel manager is mounted for as long as
the form is, which is what lets each option be a plain button raising an event on a service.

## Review

`ReportViewerWorkbench` mounts `ReviewManager` when `reportViewerService.canReview(form, dataManager)` -- a `"reviewable"`
form always, an `"editable"` one only when the host can keep comments for the officer to resolve, a `"viewable"` one
never. The `review` option asks the same, after its rules (crash reports; authors and reviewers) and, for an author,
only once there is a comment to read.

**`ReportViewerWorkbench` does the setting up, before anything below subscribes:** during render it hands the user
(`settings.user`) and the role to the manager, and how the form arrived (`getArrival`) -- **before the form is loaded**, since the
audit records `form-loaded` or `form-started` as the load creates it and reads both then. It also has
`IReportViewerService.restoreHistory` load what the host held -- `initialForm.audit` into the audit controller,
`initialForm.migration` into the migration controller (after the history, so the audit lists the `report-migrated`
steps after it), and `initialForm.comments` into the review controller, a field comment moved to where its field lives
now and one on a field a step dropped left as made -- once for each form it is given, in a **layout effect**. A report
that was migrated also tells the officer, once, in an `info` notification listing the `changes`. That is
not during render, because a mounted component subscribed to the comments (the workflow actions count the open ones)
would be updated while `ReportViewerWorkbench` renders, which React warns about whenever a viewer is handed a different form.
It is not in an ordinary effect either: the manager's writer subscribes in an effect that runs *before* the parent's,
so loading there would be written straight back, and a layout effect runs before every such effect. Without a user, or
once the report is out of review, a `"reviewable"` form shows its comments but cannot add any.

**`NewFormOption` does none of this itself.** It loads the new form (`loadForm`, from the template the user picked, if
they did) and has `IReportViewerService.openForm` swap it into the same manager: `controllers.reset()` first, so each
controller clears what it held of the last report (its issues, the wizard's step), then the arrival, then the form,
then `restoreHistory`, so the history the host held for it replaces the last report's. That can run straight away,
unlike above, since a click handler is not a render. The service does not touch the user, which stays as it was.

The manager, beside the other managers at the viewer's root:

- **saves on every change.** Every add, resolve or reopen calls `writeComments` with the full list -- one write at a
  time, a change landing mid-write costing one more write of the latest. The data manager is read through a ref, so a
  host that rebuilds it on every render does not restart the writer. A failure goes to `onError`.
- **renders the layer**, giving it a `showModal` bound to `IModalService`, so the thread modal opens at the viewer's
  root and not inside a report.

The review panel is the panel manager's, like every other: `ReviewOption` raises `IReviewService.togglePanel`, the
panel manager toggles `review` on the `PanelController`, and it shows `ReviewContents`, with `AssistantNotice` as its
`notice`. The button badges itself with how many comments are open (an `FBadge`, gone at zero), following the count
through `useReviewComments`; for a reviewer the assistant's open suggestions are counted in too, since nothing else on
the button says they arrived. The details panel's "N open of M" counts reviewers' comments only.

## The assistant

A host that passes `assistant` (an `IReportAssistant`) to `setupReportViewer` has a submitted crash report read for the
supervisor reviewing it, and what it finds added as **suggestions**: review comments with `source: "assistant"`
(`@forms/review`'s `suggest`). It is the supervisor's tool on purpose -- officers write in the field without reliable
internet, and a supervisor is connected -- so nothing of it reaches the officer. The library never holds an SDK or a
key: `crossCheck` is the host's, calling a model on its own server.

- **What is sent is a transcript, never the record.** `IAssistantService.transcribe(form)` writes the report out box by
  box in form order as the officer reads it (`IReportTranscript`: each field's label, its place from `describePlace`,
  and its value from core's `FieldModel.describeValue()`, `""` when blank), keyed `f1`, `f2`, ... A hidden field is
  left out, and a shared section is written once. The key-to-field map (`ITranscribedReport.fieldIds`) stays here.
- **When:** `ReviewManager` calls `crossCheck(controllers)` in an effect, so as the supervisor opens the report.
  `canCrossCheck(form)` is an assistant, a crash report, `"reviewable"` and `"inReview"`. It reads **once per saved
  revision**: not while a reading is under way or done in this session (which also keeps `StrictMode`'s second effect
  from sending it twice), and not when the audit history holds a `cross-check-run` for this revision -- so a second
  supervisor, or the same one coming back, doesn't pay for another. A host without `writeAudit` keeps no history, and
  the report is read again on each open. The workbench loads the history in a layout effect, which runs before
  `ReviewManager`'s.
- **What comes back** is `ICrossCheckFinding`s: a message and the keys of the boxes it is about, the main one first. Each
  becomes an `ISuggestion` on the first key the transcript knows (`review.locateField`), or on the report when it names
  none; a made-up key is ignored. They are added in one `suggest`, by `assistantActor` ("Report assistant"), which
  replaces the last reading's open suggestions. A report approved or rejected while it was read takes none, and the
  reading starts over.
- **`AssistantController`** holds where it stands (`CrossCheckStatus`: `idle`, `checking`, `done`, `failed`) and how many
  suggestions it made, and reports `cross-check-run` (`{ suggestionCount }`, never what they say) as it finishes, which
  the module describes as "The assistant read the report" under `review`. Its `by` is the supervisor, in whose session
  it ran. It resets for the next report.
- **`AssistantNotice`** says "The assistant is reading the report..." meanwhile, "The assistant couldn't read the report."
  with **Try again** (`#assistant-retry`) when it failed, and "The assistant found nothing to suggest." when it found
  none; once there are suggestions it says nothing, since they are listed beneath it.
- **Suggestions hold nothing up.** They are not in the review controller's `openCount`, which is what `transition` and
  the workflow buttons are told, so Approve needs no suggestion dismissed and Reject still needs a comment of the
  supervisor's own -- the officer always gets a person's instruction. Only a reviewer sees them.
- **Whether they are kept is the host's.** They go out with the comments (`writeComments`, the bundle), so the comment
  store holds model-written text, dismissed ones included; an agency's records policy decides whether that is welcome.

## Day/night mode

Bootstrap 5.3 resolves its color mode from a `data-bs-theme` attribute and the compiled theme already carries the
whole dark palette, so `ThemeService.setTheme` stamps the attribute on `document.documentElement` and nothing else
is needed. It goes on the document rather than on an element the viewer renders because the viewer never owns the
document, and the host's own chrome should follow the toggle too.

**The page follows the mode too**, so at night an officer is not looking at a block of white: core's form colour tokens
(`--f-page-bg`, `--f-page-text`, `--f-border-color` and the palette; see core's `CLAUDE.md`) switch with the attribute, and the page, its lines, its
labels and its title bands draw from them. Only the **print layout** is pinned to `data-bs-theme="light"` -- Bootstrap
supports nesting color modes -- so a report printed at night still comes out as white paper.

The theme is **not persisted** — it survives in-app navigation, since the service is a singleton living as long as
the app's runtime, but a reload starts light again.

## Auditing

`ReportViewerWorkbench` calls `useAuditRecorder` from `@forms/audit`, which forwards what the form's audit controller
records to `IAuditService`, and `useAuditWriter` hands the same records to the data manager's `writeAudit`. Both
attach to the controller manager and let go when the viewer really goes, which `useFormController` tells it, so the
`form-closed` the audit raises then is still forwarded and written. A page put away (`pagehide`) closes the manager
without letting go, so one the browser restores from its cache carries on and records a `form-restored`. A host that
wants them live subscribes once, at startup, and never renders anything:

```ts
services.get<IAuditService>(IAuditService).onRecord(record => send(record));
```

`IAuditService`, `AuditRecord` and `IAuditFormIdentity` are re-exported from this package. Records carry field paths
and identity, never values, and `by` -- the `settings.user` -- when there is one; see [`@forms/audit`](../audit/) for
what is recorded and how. The history a host handed back through `read()` is loaded onto the audit controller, so the
report data dialog and the bundle show it ahead of this session's records. **The viewer never writes the loaded
history back**: `writeAudit` is given only the session's records, for the host to append by `id`.

**Saving is the one thing the audit cannot observe**, so `IReportViewerService.save` and `.transition` -- behind the Save
button, the workflow buttons and the save path of `NewFormOption` -- tell it (`controllers.getController<IAuditController>(IAuditController).recordSaved()`
/ `recordSaveFailed()`). A dirty→clean transition is ambiguous, since starting a new form calls `clean()` too. Anything
new that saves must go through them, or do the same.

## Routing — there is none

This package registers no routes, owns no navigation service, and does not depend on react-router at all. A route is
the host's, and the root layout plus the `*` not-found live in the sandbox's [`src/app/`](../../examples/01-forms/src/app/). `ReportViewer`
is a component; mount it wherever the host's router puts it.

## Gotchas

- `IReportViewerOptionProps.user` is `settings.user`, threaded `ReportViewerWorkbench` → `ReportViewerOptions` → each option,
  though no built-in option reads it today. `WorkflowActions` -- not an option -- is handed `user` the same way, since
  it is what acts in the user's name now.
- `ReportViewerWorkbench` creates its own `ControllerManager` unless one is passed in. **Pass one in** when something
  outside the form (a panel of draggable items) needs the same controllers.
- `ReportViewerWorkbench` **provides the manager** through core's `ControllerManagerContext`, and the setup's services
  through `ServicesContext`: it is split into the outer component, which provides both (the manager passed in or
  owned), and `ReportViewerContents`, which reads
  it with `useControllerManager()` like everything below. So no component, panel or option takes `controllers` as a
  prop: `IReportViewerPanelProps` and `IReportViewerOptionProps` carry none, and a form's root component takes no props.
  Services and `canShow` (`IReportViewerOptionContext`) still take the manager, since they are not components. Only
  the hooks `ReportViewerContents` calls with it -- `useFormController`, `useAuditRecorder`, `useAuditWriter`,
  `useSessionSnapshots` -- still take it as an argument. A test mounts a component inside
  `createElement(ControllerManagerContext.Provider, { value: controllers }, ...)`.
- Any mode but `"editable"` is applied by `form.setMode(mode)` (closes every field for the mode, keeping each field's own lock apart, and stamps `mode` on the model).
  Everything downstream — add/delete page, drop handlers, the watermark, placeholders — reads `form.mode` (or
  `binding.mode`) off the model itself rather than taking a separate prop; see [`@forms/core`](../core/CLAUDE.md)'s
  `FPageCollection`. It is a **per-instance** setting, not an app-wide one: an issued citation versus a draft is a
  per-record decision.
- The delete-page confirmation is installed here (`controller.setConfirmDeletePage`) and removed on unmount, so it
  cannot be skipped by a form that forgets to supply one. It says when a paired page's partner goes too.
- The save button reads `controllers.getFormController().form` **at click time** — the controller replaces the model
  on every edit, so a captured form would be stale.
- `ModalService` throws past three concurrent modals.
- **The theme import lives on `report-viewer.tsx`.** It is the only one in the graph; move it and a host renders
  unstyled.
- Since this package depends on violations, printing, audit, review and workflow, **every host ships them**. The list *data* is still
  dynamically imported by its own definitions, which is where the real weight is.
