# `01-forms` — the forms sandbox

The standalone app the forms stack is developed against. It is a **host**, not a library, and it supplies the three
things the stack leaves to whoever embeds it: one `setupReportViewer` call naming the forms it ships, a **route** per
form, and an `IReportViewerDataManager` per record. It knows nothing of shrub, as a host shouldn't. It adds a home page and fifteen demo routes of its own.

Nothing depends on this package. It is the top of the graph, so anything here can be changed freely.

Run it with `yarn dev-forms` from the repo root (vite, port 3002, `strictPort`). Build with `yarn build-forms`, which
runs `tsc -b && vite build` here after lerna has built every package it depends on.

## Files

| Path | Contents |
| --- | --- |
| [index.html](index.html) | The vite entry document. Its `<script src>` must match the entry file's name. |
| [src/main.ts](src/main.ts) | The app's startup: the React root, `StrictMode` and the router built from `routes`. |
| [src/report-viewer-setup.ts](src/report-viewer-setup.ts) | `setup`: the one `setupReportViewer` call, naming every form handle, the host's assistant (see *The assistant* below), the "Load test data" option, the sketch pad editors and the speech recognizer. **The file every new form is registered in.** Every page that renders a viewer, or reads a service, imports it. |
| [src/app/](src/app/) | The app shell: `routes` (every route, in [routes.ts](src/app/routes.ts)) and the `AppLayout`/`AppLoading`/`NotFound` components. See *The app shell* below. |
| [src/form-routes.ts](src/form-routes.ts) | `formRoutes` — identity → path for every catalog form this app routes to. Read twice: to register the routes, and by the home page to build its menu. `disabledForms` marks a form deliberately left out, with why. |
| [src/forms/](src/forms/) | `form-route-page.tsx`, which every `formRoutes` entry routes to — **the one route component every catalog form is rendered by** — and the host's own pieces `report-viewer-setup.ts` registers: the sandbox's report assistant (`SandboxReportAssistant`, switching between the fake and Claude), the "Load test data" option, the sketch pad editor and the web speech recognizer. |
| [server/cross-check-plugin.ts](server/cross-check-plugin.ts) | `crossCheckPlugin()`: a vite plugin serving `POST /api/cross-check` on the dev server, which asks Claude to read a report's transcript with `@anthropic-ai/sdk`. The SDK and the credentials live only here. Dev server only; a build has no endpoint. Not type-checked by `tsc -b`, like `vite.config.ts`. |
| [.env.development](.env.development) · [src/vite-env.d.ts](src/vite-env.d.ts) | `VITE_SANDBOX_ASSISTANT`, `fake` by default, and its type. Overridden in a `.env.development.local`, which git ignores. |
| [src/example-data.ts](src/example-data.ts) | The host data boundary: `createExampleDataManager(identity, searchParams, setSearchParams, keepsHistory, navigate?)`, the fixture-per-identity table, and the sessionStorage round trip -- the record, the audit and comments, presets, the user's preferences and the encrypted session snapshot. A plain function, not a module or a service. |
| [src/example-held-reports.ts](src/example-held-reports.ts) · [example-actors.ts](src/example-actors.ts) | The report each form holds for `?record=held`: its own id, status, workflow history, audit history and comments, told for one person or another. And the Futurama actors (Fry the officer, Hermes the reviewer, Judge Whitey) the stories, the sandbox pages and the workflow demo share. |
| [src/home/](src/home/) | The index route at `/`, rendered by `home-page.tsx`. |
| [src/mock-citation-data.ts](src/mock-citation-data.ts) · [mock-ga-utc-data.ts](src/mock-ga-utc-data.ts) · [mock-public-contact-or-warning-data.ts](src/mock-public-contact-or-warning-data.ts) · [mock-tr310-data.ts](src/mock-tr310-data.ts) | The fixtures, each written in its own form's published data contract. Each exports a `Record<string, T>` keyed by scenario: `full` and `minimal`. |
| [src/demos/assistant/](src/demos/assistant/) | `/demo/assistant` — the demo crash, submitted and opened by Hermes the reviewer, beside each time the assistant read it: what it suggested and what the host sent it. See *The assistant is a fake unless asked for Claude* below. |
| [src/demos/audit/](src/demos/audit/) | `/demo/audit` — the S438 form beside a live log of what `@forms/audit` records as it is worked on. |
| [src/demos/child-reports/](src/demos/child-reports/) | `/demo/child-reports` — the demo crash beside what `createReport` was handed for each report started for one of its people: the link and the new report's data. |
| [src/demos/dropzone/](src/demos/dropzone/) | `/demo/dropzone` — puts mock person, vehicle and violation records onto the S438's dropzones, by dragging or with each record's apply button. |
| [src/demos/events/](src/demos/events/) | `/demo/events` — every hook and event the report viewer offers a host, logged as each is raised: the data manager's calls (`log-data-manager.ts`), the handle's `onPreferencesChanged`, the controllers' events, and the services'. Turns on the report-data option. |
| [src/demos/form-mode/](src/demos/form-mode/) | `/demo/form-mode` — how a form's `FormMode` changes what's on screen: fields disabling, placeholders disappearing, and the watermark each `FormStatus` stamps. |
| [src/demos/form-settings/](src/demos/form-settings/) | `/demo/form-settings` — the host's `readFormSettings`, playing the agency: a switch for each on/off setting a demo form has, laid over its defaults as the report opens, with every time the viewer asked. See *The form settings demo* below. |
| [src/demos/host-failures/](src/demos/host-failures/) | `/demo/host-failures` — the demo citation with a host the page can make fail, in every way the viewer handles: opening, numbers, saving, background writes and presets. See *The host failures demo* below. |
| [src/demos/layout/](src/demos/layout/) | `/demo/layout` — the demo citation on paper or as a wizard, switched in place. |
| [src/demos/migration/](src/demos/migration/) | `/demo/migration` — demo crash reports saved on Rev. 07/2024 opened on Rev. 10/2026: one in progress, brought forward with a notice; one approved, kept on its own edition; one already current. The page keeps its own store (the sandbox's example data holds 2026-10 records), and a panel shows the record as held beside what the viewer opened, and where each comment went. |
| [src/demos/preferences/](src/demos/preferences/) | `/demo/preferences` — `onPreferencesChanged`: star a violation in the S438's selector and the new preferences appear in the log beside it. |
| [src/demos/presets/](src/demos/presets/) | `/demo/presets` — a form opened in a chosen state beside the presets the host gives for it and a live audit log narrowed to what a preset raises. See *The presets demo* below. |
| [src/demos/workflow/](src/demos/workflow/) | `/demo/workflow` — a crash report (TR-310) moved from draft to approved by an officer and then a reviewer, and a citation (S438) from draft to issued. See *The workflow demo* below. |
| [src/demos/snapshots/](src/demos/snapshots/) | `/demo/snapshots` — session snapshots on the S438 the host holds: the store's state and calls beside the form, and a control for each case. See *The snapshots demo* below. |
| [src/demos/review/](src/demos/review/) | `/demo/review` — a reviewer comments on the public contact/warning form and an officer resolves the comments, both working from the same comments and audit history, held in memory the way a host's database would hold them. |
| [vite.config.ts](vite.config.ts) | Port 3002, the react and cross-check plugins, and the Sass deprecation categories silenced for Bootstrap 5.3. |
| [vitest.config.ts](vitest.config.ts) · [test/](test/) | The forms packages' shared vitest config (`defineFormsConfig`), and the app shell's tests, laid out as `src/` is. `yarn test` and `yarn test-types` here. |

## Routes

| Path | Rendered by | Registered in |
| --- | --- | --- |
| `/` | `HomePage` — the index route | [src/app/routes.ts](src/app/routes.ts) |
| `/demo-forms/citation` · `/demo-forms/crash` · `/demo-forms/warning` · `/sc/432` · `/sc/s438` · `/sc/tr310` | **one** `FormRoutePage`, resolving its identity from the matched path | [src/app/routes.ts](src/app/routes.ts), one per `formRoutes` entry. GA UTC and the two OK forms have none: they are in `disabledForms` ("Under construction") |
| `/demo/assistant` · `/demo/audit` · `/demo/child-reports` · `/demo/dropzone` · `/demo/events` · `/demo/form-mode` · `/demo/form-settings` · `/demo/host-failures` · `/demo/layout` · `/demo/migration` · `/demo/preferences` · `/demo/presets` · `/demo/review` · `/demo/snapshots` · `/demo/workflow` | the demo pages | [src/app/routes.ts](src/app/routes.ts) |
| `*` | `NotFound` | [src/app/routes.ts](src/app/routes.ts) |

Every page route is a **child** of the root layout route at `/`, each loading its page lazily from its folder's
barrel; the `*` catch-all sits beside the root.

**Six form loaders became one route component.** A form package registers nothing but its catalog item now, so
there is no such thing as a form-specific loader: the report viewer takes an identity and a data manager as props
and does the resolving, building and populating itself. All `FormRoutePage` does is look its path up in
`formRoutes` and render:

```tsx
<ReportViewer key={searchParams.get("load") ?? undefined} setup={setup} ref={reportViewerRef} identity={route.identity} dataManager={dataManager} role="author" settings={{ showOptions: true, user: fry }} template={searchParams.get("template") ?? undefined} />
```

The user is **Fry, the officer**, as an `author`, so the workflow buttons, the author's options and the audit's `by` are live on every form page. The
`key` is the nonce "Load test data" sets, since the viewer only reads its record as it mounts (see below).

**It shows a host both ways of asking before unsaved changes are left**, for a host to follow:

- **Leaving within the app** (a link, Back): the router's `useBlocker`, when the form is dirty and the path changes,
  or Back/Forward changes the `load` that keys the viewer (any other query string change keeps the report shown), opens
  our own prompt -- save / discard / cancel, or "Leave this form?" for a form that cannot be saved. "Load test data"
  pushes its own `load` and is not asked: it has cleared the saved record by then. Saving calls the handle's `save()`,
  and stays with a notice if it fails; discarding, or leaving, calls `discardChanges()`. Either way the report as it
  was left is not offered back.
- **Leaving the page itself** (a reload, a close, a typed address): the router never sees it, so a `beforeunload`
  handler asks the browser to, while the form is dirty. The browser words the prompt itself, and only after the user
  has interacted with the page; the snapshot is kept, since the page is not told the answer. In Firefox a page with
  a `beforeunload` handler is not kept in the back/forward cache, so `form-restored` does not happen on the form
  routes there.

## The app shell (`src/app/`)

The sandbox is a plain React app, set up the way a host would set one up:

- [src/main.ts](src/main.ts) creates the root and renders `<StrictMode><RouterProvider router={createBrowserRouter(routes)} /></StrictMode>`.
  No provider sits above the router: a viewer provides its own services, from its `setup`.
- [src/app/routes.ts](src/app/routes.ts) lists every route by hand. `AppLoading` is the root route's
  `HydrateFallback`, imported from its own file rather than the lazily loaded `components` barrel, since it has to be
  there before that loads.
- [src/report-viewer-setup.ts](src/report-viewer-setup.ts) exports `setup`, awaited at its top level. The first page
  to need it loads it, so the forms' modules load behind the root's spinner. A page hands it to each `ReportViewer` as
  `setup={setup}`, and reads a service outside a viewer with `setup.get(...)` (the home page's catalog, the audit
  log, the form page's leave prompt).

## The home page

`/` lists every catalog form and demo as a link into its route. It reads `IFormCatalogService.getLatestVersions()`
for the title, description and version and joins each against [src/form-routes.ts](src/form-routes.ts). A catalog
form with no entry there is still listed, greyed out and marked "no route registered", so adding a form's
handle without adding a route shows up as a visible gap rather than a silently missing row. A form left out
on purpose -- one still under construction -- is listed in `disabledForms` there instead, which swaps that generic
label for its own reason (e.g. "Under construction"), so a deliberate absence doesn't read as an accidental one.

Beneath each form it lists the templates the host offers for starting one, indented, as links to `?template=<id>`
(asked of the same data manager the form's route uses, through `readTemplates`). The form's own row starts the default
template, or, for a form with none, `?record=new`; a default is therefore not listed a second time.

**It does not preview a form's options.** `getLatestVersions()` deliberately never constructs a form or calls its
catalog item's `load()`, so nothing about a form's `mapper`/`violationListId` — which the options bar's gates now
read off the constructed form instance, not the catalog item — is knowable from this listing alone. Answering that
here would mean either loading every registered form's code just to render badges, or reintroducing a catalog-level
declaration the rest of the stack deliberately moved away from; the home page just lists what's registered instead.

Rows are real anchors (`href` set) whose plain click is intercepted and routed with react-router's `useNavigate`, so
the url shows on hover and ctrl/cmd/shift-click still open a new tab, while a plain click routes without reloading.

## The host data boundary — what this package exists to demonstrate

[example-data.ts](src/example-data.ts) is the reference `IReportViewerDataManager`:

```ts
createExampleDataManager(identity, searchParams): IReportViewerDataManager | undefined
//   read():  looks `identity` up in the `forms` fixture table, prefers a saved record, stamps the identity
//   write(): puts the extracted data in sessionStorage
```

It is a **plain function**, not a module and not a service: the manager is built where the record is opened (the
route component) and handed to `<ReportViewer />` as a prop, so there is nothing to register and no ordering to get
right. The round trip works with no server:

- the **writer** puts the extracted data in `sessionStorage` under `` `example-data:${name}@${version}` `` — keyed
  by identity, so a record saved for one form is never read back into another;
- the **reader** prefers a saved record over the fixture, so load → edit → save → reload shows the edit. It hands the
  saved `status` and `workflow` back beside the record, so a form saved after it was issued reloads locked, with its history.

Query string controls: `?record=full` / `?record=minimal` picks the scenario (`?citation=` is accepted as an alias),
`?record=new` starts a new report from the form's default template (below), `?template=<id>` starts one from a named
template, `?record=held` is the report the host has been keeping (below), and `?reset=1` clears the saved record for
that form first.

**A held report is a report with a past.** Each form has one to tell in [example-held-reports.ts](src/example-held-reports.ts):
the full fixture under its own `id` and `revision`, the status it stands at, the workflow history that got it there, the
audit history of the people who worked on it and, where the status allows, their comments. The report viewer is
handed all of it in the one `read()`, so opening it says the form was **loaded** -- with how much came with it --
shows the history in the report data dialog, and restores the status and its lock. Each form tells the story its
workflow can:

| Form | Held as | What it carries |
| --- | --- | --- |
| TR-310 | `rejected` | Fry wrote and submitted it, Hermes rejected it with a comment that is still open: 13 audit records, 2 workflow entries, 1 comment |
| S438 | `draft` | Fry wrote, saved and validated it, and has not issued it: 5 audit records |
| GA UTC | `draft` | Started and saved: 4 audit records |
| SC 432 | `draft` | Started and saved: 4 audit records |

**Comments only belong to a report in review or sent back**, so only the crash report has any: a draft never has
comments, and a citation or a warning goes from draft to issued without being reviewed.

With `keepsHistory` (the form route page asks for it) the manager also has `writeAudit` and `writeComments`, which
store the history and the comments in `sessionStorage` beside the record, so a report the host has held shows them and
what is done to it is added to them. A host that can keep comments makes the review option appear on an editable form,
which is how the officer reads and resolves a reviewer's comment. The other demos leave it off.

**Start a report for a person keeps the new report and stays on the crash.** A crash's entry in the table names its `childForms` (the
demo crash the demo citation and the demo warning, TR-310 the S438 and SC 432), and the manager offers each with a `read()` answering that form's
default template. The viewer builds and numbers the citation itself, through the same `assignNumber`, and hands it to
`createReport`, which keeps it as the citation form's saved record and adds the link to the crash's saved record
(`linkedReports`); opening the citation's route then shows it, numbered. The sandbox holds one saved record per form, so
each citation created replaces the one before while the crash lists them all -- it is only a demo.
[demos/child-reports/](src/demos/child-reports/) (`/demo/child-reports`) shows the demo crash with what `createReport`
was handed, the link and the citation's data, listed beside it.

**"Load test data" is a real reload.** It clears what was saved for the form, then sets `?record=held` and a `load`
nonce; the route page keys the viewer on the nonce so it mounts again and reads the record the way it always does. It
cannot fill the open form in place, because the audit would record that as edits and infer the loaded workflow
history as transitions made now. It offers itself only on a form route, since a demo page does not key on the nonce.

**There is no separate "defaults" path; there are templates.** A new report starts from a **template** the host
offers, through the same `read()` and the same shape as any record. The table's entries each carry `presets` -- reusable
pieces of data -- and `templates`, and a template is the presets it names, laid down in order, and then its own data
on top. `resolveTemplate` puts one together, and the report viewer is handed only the finished record: composing
is the host's business, so this file is the reference for how a host might, not a thing the viewer does for it.

- **The one flagged `isDefault` replaces the form's own default**, and is what `?record=new` and the New Form option
  start from. It is where a settled value is locked for every report. The three demo forms have one that only fills
  in (a court name, an officer); two state forms have one that locks, which is what shows that locking follows the
  keys a host names rather than being wired up per form:

  | | default template | pre-filled | locked |
  | --- | --- | --- | --- |
  | SC 432 (`/sc/432?record=new&reset=1`) | Public contact, from the `columbia-pd` preset | agency name, agency city | agency name |
  | S438 (`/sc/s438?record=new&reset=1`) | Citation, from the `columbia-court` preset | court name, city, state | court name |

- **A host deals the numbers a form leaves to it** through the data manager's `assignNumber`, from a sequence it keeps in
  `sessionStorage` (a reset of the record does not rewind it). The demo citation's and S438's ticket numbers come this
  way -- one per violation, and again for each violation added -- and the form draws them closed, since an officer
  cannot correct a number that was issued. TR-310's numbers come the same way: its crash report number once per
  report, and each unit's FR-10 # as its unit page is created. A form's entry can name a format per page
  (`numberFormats`), and each page so named counts on its own: TR-310's collision page is the year's last two digits and
  five more (`2600001`), its unit pages `XX-` and six digits (`XX-000001`). Any other page takes the year and ten
  digits, from the form's one sequence.
- **A form with no default template starts as the form makes it** -- today's date and time -- which is the
  form's own default, built in and needing nothing from a host. TR-310 and GA UTC are like that.
- **The other templates are what the officer chooses between.** S438 has Speeding, 15 over and Failure to stop at a stop
  sign; SC 432 has Speeding stop and Motorist assistance; TR-310 has a rear-end collision and one in the rain, each
  **built wholly from presets** to show a template needing no data of its own; GA UTC has one built from data alone, to
  show composition is optional. `readTemplates` lists them without their data, which comes with `read("new", id)`.
- **They are reached three ways:** the home page lists each form's templates beneath it, as links to `?template=<id>`,
  which the route page hands `ReportViewer` as its `template` prop; the New Form option opens the picker whenever a form
  has more than one thing to start from; and a URL is stamped with `?record=new&template=<id>` when a new form is
  started, so a refresh starts from the same one. "Load test data" drops the `template` param, since a viewer given one
  starts a new report from it instead of opening the held one.

**The same presets are what an officer applies to a report already under way**, from the Presets button in the options
bar (`readPresets` lists the officer's own first, then the form's). Applying one fills in what the report has not
answered, and it never touches a field the host locked -- so applying `columbia-pd` to a report whose agency name is
locked changes the city and leaves the name. TR-310 has a preset that sets **more than one page**: `mv-and-pedestrian`
gives the vehicle its unit page and its driver and a pedestrian their person pages, each list paired with the report's
by position (the pedestrian is a person page, as the fixtures have it). The template of the same name is that preset
and nothing else.

**An officer can save a preset from the report**, on any form with a manager, through `writePreset` and `deletePreset`.
They are kept in `sessionStorage` under a key of their own (`example-data:<name>@<version>:presets`) that
`clearExampleData` never touches, since they belong to the officer and not to the report: "Start over" and "Load test
data" leave them be. Each is marked `isPersonal` as it is kept, which is what lists it under "My presets".

**The report as the officer left it** is kept encrypted, under `example-data:<name>@<version>:snapshot`, so a reload
offers to resume it; `clearExampleData` clears it too. The key is a stand-in: fixed bytes in `example-data.ts`, imported
with `@common/crypto`'s `importKey`, where a real host would fetch one from its server after sign-in and hold it in
memory. A real key never sits in code. Its `maxAge` is 12 hours (`snapshotMaxAge`), so a demo session never trips it;
the report viewer recommends about 72 hours for an agency.

`readOnlyFields` is **typed against each form's own contract** — the table's entries go through a `defineForm<TData>`
helper for exactly that, so a misspelled key is a compile error rather than a lock that silently does nothing.

Fixtures are chosen by **identity**, not by anything in a route context, because a host reading from a real source
already knows which record it is asking for. **A form with no entry in the `forms` table gets no manager at all** —
`ok/parking` and `ok/traffic` render empty and unsaveable rather than quietly borrowing another form's fixture.

## The presets demo shows what applying one did, and left alone

[presets-demo-page.tsx](src/demos/presets/presets-demo-page.tsx) opens a form as **Fry, the officer** -- presets only apply to a
report that can be edited -- in a state chosen from a select, and lists beside it what the host gives for the form:
each preset's title, the fields it sets (a list of pages as how many it holds), and any lock it carries, read live
from the data manager's `readPresets`. The officer's own show too, marked "yours". `AuditLog` runs beside the report,
narrowed by default to the four records a preset raises (`preset-applied`, `preset-skipped`, `preset-saved`,
`preset-deleted`), so what applying one did, what it left alone and why reads as it happens; a checkbox shows the rest.

| Start from | The report holds | What it is good for |
| --- | --- | --- |
| A new report | the form's default: SC 432 and S438 have a locked agency name and court name | a preset that carries a locked value leaves it alone, whatever the mode |
| A partly written report | the `minimal` fixture | most of what a preset carries is skipped as *answered* |
| A well-written report | the `full` fixture | overwrite mode is what changes anything |

**Start over** clears what was saved for the form and opens it again in that state; **Clear my presets** removes the
officer's own for the form (`clearExamplePresets`), which Start over deliberately keeps. The table follows the panel:
the page wraps `writePreset` and `deletePreset` to bump a counter that has it read the presets again, the way the
workflow demo wraps `write`. A "new report" start ignores whatever was saved for the form, as `?record=new` does
anywhere; the other two read it back, which is why Start over clears it first.

## The assistant is a fake unless asked for Claude

The report viewer has the host's assistant read a crash report when a reviewer opens it in review, and adds what it
finds as suggestions. The sandbox is the host, and registers one `assistant` (exported from
[report-viewer-setup.ts](src/report-viewer-setup.ts)): a [`SandboxReportAssistant`](src/forms/sandbox-report-assistant.ts),
which hands each reading to one of two, switchable while the app runs (`use(kind)`), and raises `onReading` as each is
sent and as it ends, with the transcript and what came back:

- **The fake** (default): [fake-report-assistant.ts](src/forms/fake-report-assistant.ts) waits 1.5s, then makes up three
  suggestions from the report's own boxes -- one on a box, one on two boxes in different places, one on the report as a
  whole. No model, no account, no cost; it shows the flow, not whether a model's suggestions are any good.
- **Claude**: [claude-report-assistant.ts](src/forms/claude-report-assistant.ts) posts the transcript to the dev
  server's `/api/cross-check`, where [the plugin](server/cross-check-plugin.ts) calls `claude-opus-5-5` (adaptive
  thinking, streamed to `finalMessage()`, the answer held to a JSON schema). A refusal, a cut-off answer or an SDK error
  is logged in the vite terminal and answered with a 502, which the viewer shows as "couldn't read the report".

To use Claude, put `VITE_SANDBOX_ASSISTANT=claude` in `.env.development.local`, sign in with `ant auth login` (or set
`ANTHROPIC_API_KEY` in the terminal that starts the dev server), and restart it. API calls are billed to a Claude
Console organization, never a claude.ai plan. **Never put a key in an env file**: vite only hands `VITE_` variables to
the page and doesn't put the others in the dev server's environment, so the SDK wouldn't see it anyway. A build is
production mode, which never reads `.env.development`, so it always runs the fake.

**`/demo/assistant` is where to watch it.** [The page](src/demos/assistant/assistant-demo-page.tsx) opens the demo
crash in review as Hermes, so it is read as it opens, and [the log](src/demos/assistant/assistant-reading-log.tsx) beside
it lists each reading: its suggestions with the boxes they name in words, the filled boxes it was sent, and the
transcript as JSON. Its select switches the assistant and opens the report again, since a revision is read only once;
**Start over** opens it again with the audit history and comments forgotten. The page puts back the assistant it found
as it closes, so the env file still decides everywhere else. Its data manager has no `write`, so approving or
rejecting moves the report in memory only and leaves the demo crash's own route alone; it reads a record saved for the
demo crash over the `full` fixture, as the example manager always does.

It works on `/demo/workflow` with TR-310 too: submit as the officer, then open as the reviewer.

## The audit demo takes the short path

[audit-demo-page.tsx](src/demos/audit/audit-demo-page.tsx) renders a plain `<ReportViewer />`. It needs no controllers,
because a host only subscribes to `IAuditService`; [audit-log.tsx](src/demos/audit/audit-log.tsx) does that in an
effect and lists each record, newest first, with its raw JSON one click away. Records carry field paths and identity,
never values, so that is all the log can show. Edit a field and wait about 1.5s for `fields-edited`; Validate, Print,
Save and New Form raise the rest.

**A save the host performs itself is not audited**, since on the short path a host has no controller to report it to.
So `FormRoutePage`'s leave-the-page prompt saves through the handle's `save()`, which is the viewer's own save:
audited, a revision on, and the snapshot cleared, as a save from the header is.

## The review demo is the host side of loading and writing back

[review-demo-page.tsx](src/demos/review/review-demo-page.tsx) renders a plain `<ReportViewer />`, and its data manager is
the one place the example shows a host **keeping** what the viewer hands it. The comments and the audit history live in
`useRef`s standing in for a database. `read()` returns them with the record, in the one object; `writeComments`
replaces the comments; `writeAudit` appends the new records **by id**, as a real host should. It also has `read()` say the
report is **in review**, the only status a reviewer can comment in. Switching role remounts
the viewer (the mode is applied as the form loads), and the comments and history survive it -- which is what shows they
came back through `read()`. The user fields -- name, badge ID, rank and agency -- become the `settings.user` the records and comments are
attributed to, so the whole actor can be seen on the Audit history and Comments tabs of the report data dialog.

## The snapshots demo plays out every case of the report as the officer left it

[snapshots-demo-page.tsx](src/demos/snapshots/snapshots-demo-page.tsx) opens the S438 the host holds (`?record=held`,
fixed, so the url plays no part) through the sandbox's own sessionStorage store, wrapped so its `maxAge` is the one
chosen on the page and every call is logged. [snapshot-store-panel.tsx](src/demos/snapshots/snapshot-store-panel.tsx)
shows what the store holds -- empty, or a snapshot with its age and how long until it expires -- and the calls; the
`AuditLog` beside it is narrowed to `form-closed`, `saved`, `session-discarded` and `session-restored`.

- **The host cannot read a snapshot**, so the demo times it from when the store wrote it, kept in sessionStorage beside
  it (`example-data:snapshot-demo:written-at`) so a real reload still knows its age. A write lands about 3.5s after the
  last keystroke: the audit's `fields-edited`, raised after 1.5s of quiet, is a change too.
- **maxAge**: 30 seconds (to watch one expire), 2 minutes, 72 hours (recommended, and the default) or never. It applies
  the next time the report opens, since the viewer reads its store as it mounts.
- **Close and reopen** remounts the viewer without discarding, as a crash, a closed tab or a reload would: the resume
  prompt, with Resume and Discard, or the expired notice once the age has passed.
- **Another device saves** writes the record back a revision on under the open report, so reopening says it is out of date.
- **Discard changes** is the handle's `discardChanges()`, as a host's own prompt answered would call it; Save in the
  header clears it too.
- **Sign out** unmounts the viewer, then clears the store in an effect, so a write already due cannot land after the
  clear; signing back in offers nothing.
- **Start over** clears the record, the snapshot and the log.

## The form settings demo plays the agency

[form-settings-demo-page.tsx](src/demos/form-settings/form-settings-demo-page.tsx) opens one of the three demo forms on
its `full` record (the citation's has two violations, so its second page shows the lock) and answers the data
manager's `readFormSettings` from the switches in [form-settings-panel.tsx](src/demos/form-settings/form-settings-panel.tsx).

- **The switches come from the form**, not a list kept here: the page resolves the form from the catalog and reads
  `settings` off a new instance, a switch for each on/off default. A setting a form gains shows up with nothing to
  change; the crash and warning have none yet, and say so. Only booleans become switches.
- **The host sends only what the agency changed**, `{}` when nothing is, as JSON parsed back (a real host reads it from
  its server, untyped), so the form checks it rather than the type. A switch back at its default drops out of it.
- **A change opens the report again**, keyed on the form and the changes, since a report takes its settings as it
  opens. Each time the host is asked is listed: the form, its type and the answer.
- **Start over** forgets the saved report, so the `full` record opens again.

## The host failures demo plays out every way a host can fail

[host-failures-demo-page.tsx](src/demos/host-failures/host-failures-demo-page.tsx) opens the demo citation as Fry
through the sandbox's own data manager, keeping history, with no record named, so it is the report saved for it or a
new one. The manager is **built once** and wrapped so each call is logged with what it was asked and what it answered,
and refused ("The host is unreachable.") while its failure is switched on in
[host-failures-panel.tsx](src/demos/host-failures/host-failures-panel.tsx). The switches are read through refs, so
flipping one never hands the viewer a new manager, which would read the preferences again.

| Group | Failures | Shows on |
| --- | --- | --- |
| Opening | the report can't be read; the snapshot key is unavailable; preferences can't be read | **Close and reopen** |
| Numbers | out of numbers; releases fail | Add Page, Save, Issue, Try again; deleting a charge |
| Writing in the background | the audit history, preferences, or the report as left can't be kept | the writes as the report is worked on |
| Presets | presets can't be listed, saved or deleted | the Presets panel |
| Saving | the next save: kept, a number in use, refused with the host's own reason (typed in), or unreachable -- for one save, then kept again; and, separately, every save taking 3 seconds (a slow connection), to type while one is under way | Save, Issue |

**Open a form that isn't registered** asks for an identity the catalog doesn't hold, to show the banner a report
that can't be opened gets. Review comments aren't covered, since they are only written for a report under review.
The panel also lists each number dealt and where it stands (dealt, saved, released, in use), and `AuditLog` beside it
is narrowed to `number-released`, `saved` and `save-failed`. **Start over** clears the saved report and its snapshot
and starts a new one -- the sequence carries on, as a real host's does.

## The workflow demo moves a report once per session

A report reaches the viewer in one status and leaves in another, moved once, so [workflow-demo-page.tsx](src/demos/workflow/workflow-demo-page.tsx)
does not move a report through its whole life in one go: it keeps the report the way a host's database would, and the
user **opens it again** as each person in turn. The page shows what the host holds -- the status, the workflow history
with who moved it and when, and how many comments and audit records -- and says who should open it next.

- **Form**: the crash report (TR-310: submit, then approve or reject with a comment) or the citation (S438: issue).
  Changing it starts a new report.
- **Arrives as**: the status a report the host has not kept yet arrives in -- draft, in progress or in review for a
  crash report, draft or issued for a citation. It goes into `read()` as `status`; a report the host *has* kept carries
  its own. Changing it starts over.
- **Open it as**: the officer (`"editable"`), the reviewer (`"reviewable"`) or a viewer (`"viewable"`), each with an
  actor of their own, so the history shows different people. Switching remounts the viewer, which reads the report as it
  now stands from the host.

The data manager wraps `createExampleDataManager` with the full fixture (a blank report has validation errors that stop
every move), and adds what the example manager leaves to a real host: `write` also tells the page what was kept, and
the audit and comments live in refs. `clearExampleData(identity)` empties the sessionStorage record on Start over --
the `?reset=1` param cannot be used for it, since that clears the record on every read, which would wipe a move as
soon as the role changed.

## The other two demos take the advanced path

Both call `setup.get(IReportViewerService).loadForm` and render `<ReportViewerWorkbench setup={setup} />` directly rather than `<ReportViewer />`,
because each needs something the three props deliberately don't expose:

- [form-mode-demo-page.tsx](src/demos/form-mode/form-mode-demo-page.tsx) mutates the loaded model (`setStatus`)
  before rendering it;
- [dropzone-demo-page.tsx](src/demos/dropzone/dropzone-demo-page.tsx) owns a `ControllerManager` so its
  outside-the-form `FDraggableItem`s share the form's `DragAndDropController`.

That is the intended escape hatch, and it is exactly what `ReportViewer` does internally.

## Gotchas

- **`/ok/parking` and `/ok/traffic` have no fixtures**, so they render empty and offer no Save. Add an entry to the
  `forms` table in [src/example-data.ts](src/example-data.ts) when those forms get fixtures.
- **The entry file is `src/main.ts`, not `.tsx`** — it contains no JSX. [index.html](index.html) names it explicitly,
  so renaming it means editing both.
- Bootstrap 5 utility classes are used directly here, not `@common/ui`. The theme is not imported by any file in this
  package: `@forms/report-viewer`'s `report-viewer.tsx` carries the one
  `import "@forms/core/theme/_main.scss"` in the graph.

## Recipes

**Add a form to the sandbox** — two or three steps, all in this package:

1. import its handle in [src/report-viewer-setup.ts](src/report-viewer-setup.ts) and add it to the `forms` array
   (kept alphabetical — order doesn't otherwise matter);
2. add its identity and path to `formRoutes` in [src/form-routes.ts](src/form-routes.ts). That both registers the
   route and makes the home page list it as reachable; no new component is needed;
3. optionally add a fixture module and an entry in the `forms` table in [src/example-data.ts](src/example-data.ts)
   so the form loads with data and can be saved.

**Add a demo route**: copy [src/demos/form-mode/](src/demos/form-mode/) — page and barrel — and add its path to the
root's children in [src/app/routes.ts](src/app/routes.ts) (kept alphabetical).

**Add a fixture scenario**: add a key alongside `full`/`minimal` in the form's mock data module and reach it with
`?record=<key>`. An unknown key falls back to `full`.
