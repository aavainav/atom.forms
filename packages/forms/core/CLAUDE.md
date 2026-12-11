# `@forms/core`

The form engine: the definition/model tree, field models, validation, the controllers that own mutable state, and
the `F*` React components. Depends on `@common/event-emitter`, bootstrap, popper and zod. **It is not
a shrub module** — it registers no services and has no `module.ts`.

Everything is exported from [src/index.ts](src/index.ts); consumers only ever import `@forms/core`.

## The two parallel trees

The single idea in this package: a **definition** tree describes shape, an **entity** tree holds values, and the
two are linked by a global registry keyed on constructor.

```
FormDefinition ── PageDefinition ── SectionDefinition ── FieldDefinition      (shape, built once by a Schema)
FormModel      ── PageCollection ── PageModel ── SectionModel ── FieldModel   (values, immutable, rebuilt per edit)
                                     ^ a PageDefinition maps to a PageCollection, which holds 0..n PageModels
```

- `Entity` holds a `Map<ChildDefinition, value>`. `entity.get(definition)` reads it; `entity.set(definition, value)`
  returns a **new** entity. `Entity.set` throws if the definition is not a child of this entity's definition.
- An entity is made with `IEntityCreateOptions` (`{ id?, revision?, definition? }`). **Pages and sections carry their
  definition:** a page or section definition keeps its model constructor and builds with
  `new this.ctor({ definition: this })`, so the same model class can serve two schemas -- a form revision reuses its
  base's page and section models. Only a form is given an `id` and `revision`, those of the report it holds.
- **Forms still resolve by class.** `FormDefinition` registers the form constructor → definition in
  `Entity.definitionRegistry`, which is how `new SomeFormModel()` finds its definition with no arguments. Each edition
  of a form has its own form class, so the key stays unique. Page and section classes are not registered.
- **There is no separate schema registry.** A model reads its schema with `this.getSchema<TSchema>()`, which walks
  its own definition's `.parent` chain up to the root `FormDefinition`, whose `schema` was set when it was
  constructed. `FormModel.getSchema<TSchema>(formCtor)` does the same from a form class, for services that hold the
  class and not an instance. `Schema`'s own constructor does nothing.
- `FormModel.dispose()` clears `Entity.definitionRegistry` — it tears down every form in the process, not just one.

## File map

| Path | Contents |
| --- | --- |
| [src/models/definition.ts](src/models/definition.ts) | `Definition` base: `id` (uuid), `name`, `valueType` ctor, `parent`, `children`. |
| [src/models/form-definition.ts](src/models/form-definition.ts) · [page-definition.ts](src/models/page-definition.ts) · [section-definition.ts](src/models/section-definition.ts) · [field-definition.ts](src/models/field-definition.ts) | The four definition types. Each registers itself with its parent in its constructor. `FieldDefinition` also carries `label` and `numberedBy` (`"form"` or `"host"`). `AnyFieldDefinition` is a field definition of any type, and `AnySectionDefinition` (in `section-definition.ts`) a section or a section collection. |
| [src/models/definition-factory.ts](src/models/definition-factory.ts) | `DefinitionFactory.form/page/section` and `defineFields(section, specs)`. `defineFields` derives the wire name by camel→kebab unless `name` overrides it. `section` takes an optional `ISectionDefinitionOptions` — today just `isShared`. `page` takes an optional `IPageDefinitionOptions`: `isRepeating` (the officer adds and removes pages of it; false by default), `maxPages` and `title`. |
| [src/models/schema.ts](src/models/schema.ts) | `Schema` base — an empty constructor; a schema is found through the definition tree it builds, not by registering itself. |
| [src/models/entity.ts](src/models/entity.ts) | `Entity` base and the definition registry. |
| [src/models/actor.ts](src/models/actor.ts) | `IActor`: who did something to a report, as the host identifies them -- an `id` and a `name`, and optionally a `badgeId`, a `rank` and an `agency`. It is a **snapshot**, copied onto what the user does rather than looked up later, so a change of rank afterwards does not rewrite a report. Roles are deliberately not part of it: one person can stand differently to different reports, so the role is held beside the actor (see `report-role.ts`). Audit records, review comments and workflow history carry one. |
| [src/models/form.ts](src/models/form.ts) | `FormModel`. `initialize()`, `addPage`/`removePage`, `ensurePageCount`/`mapPages`/`spreadSharedSections` (a mapper's page tools, see *Shared sections*), `populate` (answers the form's own class: its mapper rebuilds the form it is handed), `getFirstField`, `getFields`, `getPages`, `getPagesFor`, `setMode`, `setStatus`, `validate`, and the workflow data/primitives: `workflow`, `history`, `lockSection`, `lockPageSet`, `isSectionLocked`, `isPageSetLocked`. `clean(reference?)` sets what `getIsDirty()` compares against: the form's own data, or that of the form given -- a save passes what it wrote, so anything typed during the write still reads dirty. `variants` (`IFormVariant`, [form-variant.ts](src/models/form-variant.ts)) are the blank forms a form that comes in more than one shape can start as, empty by default. A form with variants flags **exactly one** `isDefault` -- what it starts as, what a record naming no variant opens as, and what a preset naming none is for -- and `getDefaultVariant()` throws otherwise (undefined for a form with none). `getVariant()` is the id of the variant the form is in (undefined by default); `applyVariant(id)` reshapes it and throws by default. `migrations` (`IFormMigration`, [form-migration.ts](src/models/form-migration.ts)) are the steps bringing a report from an earlier edition up to this one, empty on a first edition; `migrate(data)` runs them, and the `MigrationController` holds what ran. `FormStatus` is a plain closed union; `knownStatuses` is its runtime witness, exported for `@forms/workflow` to validate a loaded status against. Interpreting `workflow` (`getTransitions`/`canTransition`/`transition`/`restoreWorkflow`) is [`@forms/workflow`](../workflow/CLAUDE.md) now, not a method here. |
| [src/models/form-settings.ts](src/models/form-settings.ts) · [src/schemas/form-settings.ts](src/schemas/form-settings.ts) | `IFormSettings` and each type's own (`ICitationFormSettings`, ...), `IFormSettingsOverrides`, `ISkippedFormSetting`, `IAppliedFormSettings`, and a zod schema per type. See *Form settings*. |
| [src/models/report-role.ts](src/models/report-role.ts) | `ReportRole` (`"author" | "reviewer" | "viewer"`): how someone stands to a report -- its author writes it, a reviewer comments on it and moves it along, a viewer only reads it. `describeRole` words one for display ("Author"). |
| [src/models/workflow.ts](src/models/workflow.ts) | `IWorkflow`, `defineWorkflow`, and the types around them: `IWorkflowTransition`, `ITransitionOptions` (which requires the `role` the move is made in), `IWorkflowEntry` (one line of history, with the `role` it was made in), `IWorkflowStamp` (a record's history), `WorkflowGuard`, `WorkflowStep`. See Workflow below. |
| [src/models/page.ts](src/models/page.ts) · [page-collection.ts](src/models/page-collection.ts) · [section.ts](src/models/section.ts) | `PageModel` (also holds dropzones), the immutable `PageCollection`, `SectionModel`. |
| [src/models/field.ts](src/models/field.ts) + [boolean-](src/models/boolean-field.ts)/[number-](src/models/number-field.ts)/[string-](src/models/string-field.ts)/[option-field.ts](src/models/option-field.ts)/[external-field.ts](src/models/external-field.ts) | `FieldModel` and its five concrete types. `IExternalContent` sits beside `IOptionValue` in `field.ts`. |
| [src/models/citation-form.ts](src/models/citation-form.ts) · [crash-form.ts](src/models/crash-form.ts) · [warning-form.ts](src/models/warning-form.ts) | Abstract `FormModel` subclasses for the three form families. Every `set*` on them returns `this` — a form stamping a value on itself must thread the change back through the page collection, or the immutable setter's result is discarded. `CitationForm.initialize()` chains `setDateOfViolation().setTimeOfViolation().setTicketNumber()`; `CrashForm` leaves the chaining to the concrete form. Each file also exports its family's workflow preset (`citationWorkflow`, `crashWorkflow`, `warningWorkflow`), but the base class doesn't carry it: a concrete form assigns one itself (see *Workflow*). |
| [src/models/import/](src/models/import/) | Drag-and-drop import: `Dropzone`, `PersonDropzone`, `VehicleDropzone`, `ViolationDropzone`, `IDraggableItem`, and the zod-validated `IImportablePerson`/`IImportableVehicle`/`IImportableViolation`. A form registers a `ViolationDropzone` with only the fields it actually prints; a dropzone ignores a key it holds no field for. A `PersonDropzone`'s state takes a code box as well as a text box: a code box takes what was dropped as the code (`{ value: "SC", description: "" }`), and the form looks it up before applying the drop. |
| [src/behaviors/](src/behaviors/) | `FieldBehavior`, `CloseFieldBehavior`, `ClearFieldBehavior` and `BehaviorCollection`: what a box does as other answers change. See *Behaviors*. |
| [src/validation/](src/validation/) | Rules, conditions, contexts, collections, and the rule registry (`RuleRegistry`, `@RegisterRule`). See below. |
| [src/controllers/](src/controllers/) | The `Controller` base class, `@RegisterController` and its registry, `ControllerManager`, and the nine controllers: dictation, drag-and-drop, external editor, form, layout, migration, navigation, print and rules. See below. |
| [src/hooks/use-form.ts](src/hooks/use-form.ts) · [use-print-state.ts](src/hooks/use-print-state.ts) · [use-active-page-id.ts](src/hooks/use-active-page-id.ts) | `useEventValue(event, read)` ([use-event-value.ts](src/hooks/use-event-value.ts)), the one `useSyncExternalStore` wrapper every subscribing hook goes through: it re-renders with `read()` whenever an `IEvent<void>` fires, and `read` must return a stored value. `ControllerManagerContext`, `useControllerManager()` and `useController(token)` ([use-controller-manager.ts](src/hooks/use-controller-manager.ts)): the report's manager, provided where it is made, so no component takes it as a prop; `useController` looks a controller up once, as shrub's `useService` does a service, and does not re-render on change. `useControllerState(token, select, isEqual?)` ([use-controller-state.ts](src/hooks/use-controller-state.ts)) reads one controller, re-rendering when it -- or a controller it declares `dependencies` on -- changes and `select` gives a different answer; `isEqual` lets a selector that builds something (a filtered list) keep its last answer. It is `useControllers(tokens, select, isEqual?)` ([use-controllers.ts](src/hooks/use-controllers.ts)) for one token: that one watches the controllers named (and their dependents) and selects over the manager, for a reader whose controllers are declared elsewhere, as the report viewer's options bar takes them from its options. `useEventValue` takes an optional `accept(args)`, which both use to hear only their own keys. `useForm(controller)`, `useFormController(manager, form)` (which also holds the manager while mounted), `usePrintState(controller)`, and `useActivePageId(controller)`. `useSection<TSection>(binding)` and `useSectionCollection<TSection>(binding)` ([use-section.ts](src/hooks/use-section.ts)) subscribe a component to its own section or collection: an edit replaces only the section it touched, so another section's instance stays the same and it does not re-render; once its page is removed the hook answers the last one shown rather than throwing. |
| [src/mapping/](src/mapping/) | `FormMapper` base and the `FieldMapper` it extends, which holds `read` and `write` alone -- the base of a page mapper, for a form that maps a page at a time so an edition can swap one page's mapper -- `IPopulateData` (`data`, `readOnlyFields?`, `status?`, `workflow?`)/`ReadOnlyFields`, and the common `ICrash` / `IReportData` contracts. `IReportPrefill` (`mapping/data/report-prefill.ts`) is what a report hands another written for one of its people, such as a crash's person to a citation -- the person, their vehicle and its owner, and the incident, coded answers as `{ value, description }` and the rest as the report wrote them -- with an `IReportReference` back to the report and person; it is not the MMUCC export `ICrash` is. A report written from another keeps that reference as `FormModel.source` (`setSource`): `extractData` saves it in the data as `source`, beside `workflow`, and `populate` takes it back from the data, mapper or not, so a host storing the record as written needs nothing more. A form fills it through `FormModel.getPrefillCandidates()` (the people another report can be written for, as `IPrefillCandidate`s: a person page's lasting id, its id in the form as it stands, and a title) and `getPrefill(pageId)`; both answer none by default, so a form offers it only once it says how, as the crash forms do. A report never saved still gives a prefill, to review; the report viewer holds it back until the report is saved, since only a saved report's id lasts. A form takes one with `FormModel.applyPrefill(prefill, findOption)`, which only sets the source until a form overrides it, as the citations do; `FindOption` is how it looks a coded answer up in its own lists (by name, then code), handed in since core has no services; the report viewer calls it as a new report loads, with one built over the value list service. Nothing it fills is locked: the officer edits on the new report. The way back is `FormModel.linkedReports` (`setLinkedReports`), on any form: the reports written from this one -- a crash's citations, later a citation's warnings -- each an `IReportReference` whose `pageId` is the page on this report it was written for. They travel in the data as `linkedReports`, beside `source`: `extractData` writes them, only once there is one, and `populate` takes them back, mapper or not, keeping the form's own when the data names none. Adding one doesn't make the form dirty, since the dirty check reads the mapper; the host adds it to the saved record as it creates the report. `read` and `write` mirror each other — target first, key named once — so every field a mapper writes is lockable by threading `populate`'s optional `readOnlyFields` through its section methods. |
| [src/components/](src/components/) | The `F*` components. See below. |
| [src/utils/](src/utils/) | `withChanges` (`clone.ts`), `buildClasses`, `useDisposables`, `IFilterable`, `Mutable`, `setOptionWithDependents`, and the date and time formats a form stamps its own boxes with: `formatIsoDate` (`YYYY-MM-DD`), `formatUsDate` (`MM/DD/YYYY`) -- the two orders `DateRangeFieldRule` parses -- `formatMilitaryTime` (`HHmm`) and `militaryTimePattern`, which a time box's rule checks it against -- and `parseFormDate`, which reads either date order back, for `DateRangeFieldRule` and `DateComparisonRule` alike. |
| [theme/](theme/) | SCSS. `theme/_main.scss` is the entry a host imports. **A Bootstrap setting only applies if `_main.scss` passes it** in its `@use "bootstrap/scss/bootstrap" with (...)`: declaring a same-named variable in `_variables.scss` does nothing on its own, which is how the font size, weight and link settings once sat there unused. |
| [test/](test/) | Vitest suites, mirroring `src/`. [test/fixtures/](test/fixtures/) holds the in-memory form and the fake rule context. Outside `tsconfig.json`'s `include`, so `tsc -b` never sees it. |

## Field models

| Model | Value type | Default | `getIsEmpty()` |
| --- | --- | --- | --- |
| `StringFieldModel` | `string \| string[]` | `""` | base: null/undefined/`""`/`false` |
| `NumberFieldModel` | `number \| number[]` | `0` | overridden: `0` counts as empty |
| `BooleanFieldModel` | `boolean \| boolean[]` | `false` | base — so a checkbox is **never** empty when true, and `false` reads as empty |
| `OptionFieldModel` | `IOptionValue` (`{value, description}`) | `{"",""}` | overridden: empty when both halves are blank |
| `ExternalFieldModel` | `IExternalContent | null` (`{image, source?, vendor}`) | `null` | overridden: empty until it holds an `image` |

`FieldModelFor` maps each contract value type to the model that holds it, so a contract's `IExternalContent` key is
written from an `ExternalFieldModel`; a string from a `StringFieldModel` or a `HiddenFieldModel` (a page's id).

**`describeValue()`** words a field's value as the officer reads it, `undefined` when it is empty: the value as text (a
list joined with commas) by default, an option's description (or its code without one), "Yes" for a tick ("Yes"/"No"
per item of a list), "Drawing" for a picture. The wizard's review cards and the report viewer's assistant transcript
both read it.

**Text in capitals.** A text field keeps its value in capitals, however it arrives -- typed, dictated, loaded by a mapper,
a preset, a drop, the form's own stamp -- as the coded lists are written and these records are kept. A field spec's
`textCase` (`FieldTextCase`) says so, `"uppercase"` by default; free text such as a narrative or notes gives `"none"`.
The definition hands it to the `StringFieldModel` it builds (`createNew`), whose `setValue` capitalises; a field built
directly, as tests do, keeps its case unless given `textCase`. Hidden fields are their own model and keep their ids as
they are; option boxes hold their list's code and description untouched. Anything that compares a text field against
fixed text compares in capitals: the citations' `getAppliedViolations`, and the report viewer's preset plan.

**Why a field is closed** is a list of reasons, `disabledReasons` (`FieldDisabledReason`), each set and cleared only by its
own source through `setDisabled(reason, isDisabled)`, the one setter, so a source reopening a box can never undo another's:

| Reason | Set by |
| --- | --- |
| `"answer"` | another answer on the form, through a form's behaviors (a model until its make, a Specify box until its Other; see *Behaviors*) |
| `"form"` | the form itself: its stamps, a picked or dropped charge, and every `numberedBy` field, locked as `createNew` builds it |
| `"host"` | the host's `readOnlyFields`, through `FormMapper.write` |
| `"mode"` | `setMode`, closing every field while the form is not editable |
| `"page"` | a citation's later page, on its shared sections' boxes, through `PageModel.setIsLocked` |
| `"workflow"` | a workflow's `lockSection`, and pages added after it |

`getIsEnabled()` is true only with no reason. `getIsLocked()` is true for `"form"`, `"host"` and `"workflow"`: the box is
locked in itself, where another answer, its page or the mode only close it. The review package asks it to know which
boxes take no comment. Components only read the model: every box is closed in the model, and the field wrappers take no
`disabled` of their own.

## Behaviors

What a box does as other answers change -- closing until one is given, emptying when one changes -- is declared beside
the rules, not written in a component or a section setter. A form package keeps it in `<form>-behaviors.ts`, whose
`createBehaviorCollection(schema)` answers a `BehaviorCollection` ([src/behaviors/](src/behaviors/)); the schema holds it
as `behaviorCollection` beside `ruleCollection`, and the form adds it in `initialize()` with
`addBehaviorCollection(...)`, before its rules. A form that adds none has none.

- **`CloseFieldBehavior(field, opensWhen, { clearsWhenClosed? })`** closes the box for `"answer"` while its condition
  fails, read on the box's own page and row. With `clearsWhenClosed` it also empties the box as it closes (SC 432's
  consent pairs), never on arrival.
- **`ClearFieldBehavior(field, watched)`** empties the box when the watched field changes (a model when its make does),
  never on arrival, and not when the same edit answered the box too, as a drop writes a make and its model together.
- Both build on **conditions**, which say what they read (`ICondition.getFields()`), so a behavior's watched fields
  come from its condition. A new kind is a `FieldBehavior` subclass: `apply(field, context)` answers the box (the same
  instance to leave it alone), and `getWatchedFields()` what it follows. `IFieldBehaviorContext` holds `next` and
  `previous` (the box's page and row on the form now and before the edit, undefined on arrival) and `isAnswered`.

**The pass.** `addBehaviorCollection` plans once: it orders the boxes so each comes after every field it watches (a
cycle, a box watching itself, a row watched from outside its own collection, or a repeating page's field watched from
another page throws, naming them) and runs every behavior over the form as it stands. `applyBehaviors(previous?)` then
runs each box's behaviors whose watched fields changed since `previous` -- every one, with no `previous` -- on every page
and row the box is on, each reading the form as the behaviors before it left it, so a cascade (make → model → trim)
settles in one publish. It replaces only the box's own page and section, and comes back as itself when nothing moved.
It is called after `populate` (a loaded record arrives, so it keeps its answers and only closes) and in every
`FormController.update`, always before `numberPages` and the hints. A page added arrives the same way. "Changed" is
`FieldModel.hasSameValue`, which an option field answers by both halves.

Mutual exclusion -- ticking one of a set unticks the others -- stays in a section's setter (`selectConsentGiven`), since
it is one edit choosing among several boxes rather than a box following an answer.

Every field also carries `issueSeverity` and a uuid `id` used as the DOM id. `FormModel.validate`
marks each field with the worst issue on it (an error outranks a warning) or with none. The raw controls take it as
`issueSeverity` (`FExternalField` reads it off its field) and `getIssueClass` (`utils/issue-class.ts`) turns it into `is-invalid` (red) or `is-warning`
(amber). The select toggle has no border, so its glow is styled on `.f-field-select__toggle`. Bootstrap's validation
icons are off (`$enable-validation-icons: false`), since the icon and its padding crowded narrow boxes, so the glow is
the only mark. `getIsInvalid` sets `aria-invalid` for an error on the input, checkbox and text area (ARIA has no
warning, and it doesn't apply to the buttons the select and external field are).

## Controllers — where mutable state lives

`ControllerManager` is created by the React layer (`ReportViewerWorkbench`), one per form. It caches controllers by key
and re-broadcasts each one's `onChanged` through `onControllerChanged` -- and then announces every created controller
that **depends** on it, each once (a controller reached two ways, or a cycle, is announced once). It also holds **who is using the report** as
`user` (an `IActor`, set with `setUser`), which the controllers that attribute what happens -- `@forms/audit` and
`@forms/review` -- read when they act rather than keeping a copy. Set it before `loadForm`, so that what the load
itself records, such as the audit's opening record, carries it. It holds **how they stand to the report** the same way,
as `role` (a `ReportRole`, set with `setRole`), which defaults to `"viewer"` -- the least a manager nobody has told can
assume -- and which the audit stamps on every record and the report viewer reads to decide its options. It holds **how the form arrived** the same way, as
`arrival` (a `FormArrival`, set with `setArrival`): read from a record the host held, or started without one -- from the
template and as the variant the user picked, if they did. The audit reads it as it opens the form to say which, so it too is set before the
form is loaded; it names the form it is about, and is ignored for any other.

Every controller is named by a **token**, made with `createController<IFooController>("foo")` and exported beside its
class under the interface's own name, the way a shrub service token is (`export const IFooController = ...`). The token
carries the key, and its never-set `controller?` member carries the interface, so `getController<IFooController>(IFooController)` comes
back typed. The class is declared with `@RegisterController(IFooController, { eager? })`, which requires the class to
implement the token's interface and puts a **descriptor** — the key and the class — in the static `ControllerRegistry`
when the class's module loads. Importing the token therefore registers the class. A controller is reached only by its
token, `controllers.getController<ILayoutController>(ILayoutController)`; the manager has no per-controller accessors, except
`getFormController<TForm>()` (it throws until a form is loaded, and lets the caller assert the form type) and
`getRulesController(ruleCollection?)` (it sets the rule collection). Keys are used bare only inside the manager, for
snapshots and registrations, and to tell controllers apart in `onControllerChanged` (`key === IFormController.key`).
The registry holds no controllers: each manager constructs its own, lazily, the first time it is asked for, always
as `new ctor(manager)` followed by
`start()`. A controller that needs another asks the manager for it, and does so in `start()` rather than the
constructor, since the manager cannot yet be asked for anything mid-construction. `eager: true` creates it when a form
is loaded instead, for a controller that observes the others and would otherwise miss what happened before it was
first asked for. A different class registering a key that is taken throws; the same class name replacing itself is
allowed, because that is what a hot reload does.

**A controller whose answers are worked out from others declares them**: `@RegisterController(IFooController,
{ dependencies: [IFormController, INavigationController] })`. The layout controller's `getSteps()` follows the form and
the tabs' order, and the dictation controller's `getDictationNames()` and `targetLabel` the form and the page showing,
so both declare those two. A change to a dependency is then announced through the manager as a change to the dependent
too, so a component reading the dependent with `useControllerState` follows it without watching the others. The
announcement goes through the manager only: the dependent's own `onChanged` does not fire, and one never created is not
announced, since reading a controller creates it. Declare the list beside the reads, and add to it when a read is added.

Registration is an import side effect, so a controller only exists for managers created after something has imported
its module. The manager imports the ones in this package for exactly that reason. `Controller` gives each one its
`key` (from the decorator, on the class itself — a subclass that skips the decorator throws rather than sharing its
parent's), `onChanged`, a protected `emitChanged()`, a no-op `start()` and a `dispose()` to override -- an override
calls `super.dispose()`.

A controller's **state** is one object, `Controller<TState>`. It declares `protected readonly initialState: TState`
(required by the base), reads the state through the protected `current` (frozen, and the same object until something
changes), and changes it only with `setState(changes)`, which lays the changes over the state and, when any of them
differs (`Object.is`), replaces it and raises `onChanged` once. The base `dispose()` puts the state back to
`initialState`. **State is what the controller's readers see**, and the host policies it is given; **its working memory
is not** -- listeners, timers, handles, a queue, what it last compared against -- and stays in private fields, since
changing it tells nobody anything. A controller holding working memory overrides `dispose` to let it go and then calls
`super.dispose()`. Every controller holds its state this way; a drag changes no state, so it is said only through
`onDragStart` and `onDragEnd`.

**Every controller says what it clears for the next report**, through `reset()`, which the base declares abstract.
Another report can come into the same manager (the report viewer's New Form does this), and the controllers stay the
same objects, so hooks and subscriptions carry on. Most state mixes the report's (issues, the wizard step, what
dictation heard) with what the host or viewer handed in (the rule set, the recognizer, the number functions), so each
controller clears only the first: rules its issues and `checkedAt`, layout its step, row, entry and review cards (the
paper/wizard choice stays), dictation stops listening and forgets what it heard and its target, navigation a pending
target. The rest hold nothing of the report and say why in an empty body. `ControllerManager.reset()` resets every
controller created so far, and creates none.

Something that happened can be **reported** to whatever observes the manager, in two ways, and the manager relays both
as its one `onActivity` (which survives the form controller being replaced):

- **A controller reports it itself** with the protected `emitActivity({ kind, ... })`, which raises its `onActivity`;
  the manager relays it as `{ activity }`. The kinds are declared by whoever reports them, by merging into
  `IControllerActivityMap` (`declare module "@forms/core" { interface IControllerActivityMap { "kind": { ... } } }`).
- **An update names what it was**, with `reason` on `update()` (and on a binding's `update`), a kind from
  `IFormActivityMap`. The form controller relays it as `{ activity, form }`, with the form the update produced -- only
  when the form actually changed and a `reason` was given. Core declares `dropped`, `external-edited`, and `page-added` / `page-removed`,
  which `addPage` and `removePage` pass themselves (`{ page, pageOrdinal }`, counting from zero); a package above it
  merges in its own (`@forms/violations` declares `violations-added`).

**Reporting a change, never the first value:** the protected `reportChange(name, value, activity)` emits the activity
only when `value` differs from the last one seen for `name`. The first value seen is only remembered, since it is how
the report arrived (the layout the host opened it in, the page it opened on), not something the officer did.
`forgetChange(name)` drops the last value, so the next is first again -- for when something else already said the
change. Core reports three activities this way, all in `IControllerActivityMap`:

- `page-focused` (`NavigationController`, named per form, so the first page of a form swapped in is quiet too; a print's
  `undefined` in between is never passed, so the page coming back after it is quiet);
- `layout-changed` (`{ from, to }`, `LayoutController.setLayout`; the host's first layout is quiet, every switch after
  it is reported either way);
- `step-focused` (`IWizardStepFocus`: the step's title, and for a list's entry the entry's and its step's, by name since
  ids change every load; reported on the wizard's moves, never on paper, never for a collection's row, and not for the
  step a switch to the wizard opens on, which `layout-changed` already says).

Nothing in core reads an activity. `@forms/audit` records each one as it comes, and marks these three and its own
`print-ended` diagnostic.

- **`FormController`** owns the current `FormModel` and is the single path for every edit. It is constructed empty
  like every other controller; `loadForm` seeds it through `load(form)` (which announces the form through `onChanged` and is
  a no-op once a form is held), and `form` throws until then. `update(fn)` computes a new form and, if the identity changed, emits
  synchronously — deliberately **not** deferred through `startTransition`, since subscribers read `controller.form`
  directly.
  - `getPageBinding(pageDefinition, pageId)` → `IPageBinding`; `binding.getSection(sectionDefinition)` →
    `ISectionBinding`. Bindings are cached and address a page by **id**, so they survive other pages being
    added or removed. Every binding carries the form controller's `onChanged` and a `find()`, which answers
    `undefined` once its page has been removed where `get()` throws -- React asks a section on a page being removed
    for its value once more before it unmounts it.
  - **Always compute from the argument** the update callback hands you, never from a section/page captured during
    render — a captured one may already be stale.
  - `addPage`/`removePage` (removal goes through the `ConfirmPageDelete` policy set by `ReportViewerWorkbench`, which is
    handed the pages going with it). A page in a paired link brings its partner: adding either creates both, the
    pointing page given the other's id, and removing either removes both -- one update, and one `page-added` or
    `page-removed`, for each page.
    `addPage` copies the page definition's **shared** sections from the first page onto the new one, field by
    field — not by carrying the section across, since every field's uuid is the DOM id of the input rendered for
    it and pages print together.
- **`DragAndDropController`** relays `onDragStart`/`onDragEnd` between `FDraggableItem` and `FDropzone`, and holds the host's `ConfirmDropReplace` policy (`setConfirmReplace`), asked by `confirmReplace` before a drop replaces a record; with none set, a drop replaces without asking. `ReportViewerWorkbench` sets it to a confirm modal, as it does `setConfirmDeletePage`.
- **`ExternalEditorController`** holds the host's `OpenExternalEditor` and the editors behind it (`IExternalEditorInfo`: `kind`, `title`, `vendor`), set with `setOpener`. `canEdit(kind, vendor?)` says whether one can open -- for existing content only the vendor that made it, since a vendor's `source` reopens nowhere else -- and `edit(request)` asks the host, answering `undefined` when nothing can open or the user backed out. Core never sees what is behind the opener; the report viewer installs one. A section writes what comes back with `setValue(field, content, { kind: "external-edited", vendor })` -- `setValue` takes an optional `reason`, as `update` does.
- **`LayoutController`** holds the layout (`FormLayout`: `"paper"` or `"wizard"`, which the report viewer sets and keeps
  paper for review) and, for the wizard, the step showing and the entry open. `getSteps()` follows the tabs' order
  (`NavigationController.pageIds`, which emits when the order changes): a page that doesn't repeat is a step per section
  with a field to fill (`IWizardSectionStep`), and a repeating page, with any paired partner, is **one list step**
  (`IWizardListStep`) of entries (`IWizardInstance`), each holding its pages' section steps. A **shared** section is a
  step of its own on the first page, since every page holds the same; only the sections that differ go in the list, which
  sits where the first of them does. One differing section names the list and its entries ("Violation 2"); otherwise the
  pages' titles do ("Person 2 · Unit 2"). A host can take over a list's Add with `setAddEntry` (`IWizardAddEntry`: `add`
  and `getDisabledReason`, after the form's own blockers); the report viewer does for a form with a `violationListId`,
  opening the violations panel, closed once the citation isn't a draft.
  A section collection's step shows one row at a time, picked from a switcher of the collection's `itemTitle`, numbered
  ("Passenger 2"); `rowIndex`/`goToRow` hold it, back to the first row on every step change. The form marks each row with
  `FSectionRow` (`data-row-index`, `display: contents` on paper), and the wizard hides the others as it does sections.
  The last step is the **review** (`IWizardReviewStep`): `FWizardReview` draws a card a step, and one per list entry, with its
  filled boxes as label and value (an option's description, Yes for a tick, "Drawing" for a picture; empty ones left out)
  and an Edit (not on a viewable report). Edit goes through `openFromReview`, which sets `isFromReview`, so the step offers
  **Back to review** (`backToReview`) in place of Next, or of Done at an entry's end; any ordinary move forgets it.
  Arriving at the review checks the report (the rules controller, then `form.validate`, as the toolbar's Validate does but
  without its panel; not on a viewable report). A banner says how many errors there are to fix, or Ready (with warnings
  to check); each issue sits on its card, found by its page (`getPageIdForIssue`) and section, with **Fix**, which opens its
  step, its row, and focuses its box. An issue on no step is said under the banner.
  **Going to a box works in the wizard too.** `locate(target)` answers an `IWizardLocation` (step, entry step, row) for a
  page or a box on it, from the form controller's `locator.placements`: a section step on its page, a **shared** section's
  one step for a copy on any page, the entry step holding it, and the box's row; undefined for one no step shows (a hidden
  field). `showTarget` moves there and sets `focusFieldId`, which `FWizard` focuses once the step is drawn and clears
  (`clearFocus`). `FPageCollection` hands a `NavigationController.goTo` to it in the wizard (the validation panel, a
  restored session), and `openFromReview(location, focusFieldId?)` is the review's Edit and Fix through the same lookup.
  `editInstance`/`closeInstance` open and close an entry. `FWizard` draws it: a section by rendering its whole page and
  hiding every other `data-section-id`, a list through `FWizardList`, whose Add and Remove go through the form controller
  and close with the same blockers and words (`pageChangeReasons`, `withReason` in `page.tsx`) as paper's buttons.
- **`MigrationController`** holds how the open report was brought up to the form's edition. A form lists its steps
  in `migrations` ([models/form-migration.ts](src/models/form-migration.ts)): each is a class extending
  `FormMigration<TFrom, TTo>`, typed by the two editions' data contracts, with `changes`, `from`, `to`, a protected
  `apply` and, when fields moved or went, an overridden `relocate`. **The form runs them**: `FormModel.migrate(data)`
  steps from the report's edition to its own and answers an `IMigrationResult` (`data`, `from`, `steps`) -- before any
  controller exists, since a host builds and populates the form first. The controller is then handed that result with
  `load(result)`: it emits `report-migrated` (`{ from, to }`) per step for the audit, `relocate(location)` follows a
  field through the steps (`undefined` once a step dropped it), `changes` lists what changed for the officer, and
  `isMigrated` says whether any step ran. A result with no steps clears what was held. Choosing which edition a report
  opens on is not its job.
- **`PrintController`** holds the `IPrintState` (`layout`, `pageNames`, `scale`) of a print in progress, or
  `undefined` when there is none. `FPageCollection` reads it through `usePrintState` and swaps its tab strip for the
  pages the print is for. It carries no notion of *what* is being printed or why — `@forms/printing` decides that
  and `begin`s the state; core only renders it. `state` is stored by reference and replaced only in `begin`/`end`,
  since it is a `useSyncExternalStore` snapshot.
- **`NavigationController`** carries a one-shot `goTo({ pageId, fieldId })` to the page collection, which shows the
  page and focuses the field, and remembers which page is showing. `FPageCollection` reports that with `setActivePage`
  after each commit -- `undefined` while a print is in progress -- and anything that marks controls in the document
  (`@forms/review`'s comment markers) reads it through `useActivePageId`, because `FPane` renders an empty `<div>` for
  a tab that is not active, so only the active page's controls exist to be found. The controls are found by the
  `data-field-id` attribute `FFieldControl` and `FFieldCheckbox` carry on their root, through `getFieldControl`.
  `setActivePage` also takes an optional `{ page, pageOrdinal }` saying what the page is (the page collection knows the
  definition's name and where the page sits), and reports a **`page-focused`** activity when a page other than the
  last one shown comes into view, in any mode. The first page shown is silent, since the form's opening record says it, and so is
  the same page coming back after a print, which sets `undefined` in between. So is the first page of a different form
  loaded into the same manager ("Start new form"): the page collection passes the form's id as `formId`, and a page
  shown for a form other than the last one's counts as the first.
- **`RulesController`** runs the rule collection and holds the resulting
  `RuleIssueCollection`. It reads `form` through the manager each time it is needed, so it can never be validating a
  stale model; its rules are the form's own unless `getRulesController(ruleCollection)` sets one or
  `addRuleCollection` adds to it. Each `validate()` reports a **`validated`** activity (`{ issueCount, fields }`, the
  failing fields each once), since its `onChanged` also fires when the rules are set and so cannot say a validation ran.

`loadForm(form)` compares by `form.id` — seeding the same form again is a no-op; a genuinely different
form disposes the form and rules controllers. It also creates every eager controller, after the form controller, and
those survive a form swap. A form new to the manager is announced by the form controller's own `onChanged` as it is
seeded, which the manager relays as `onControllerChanged`; that is how an observer (`@forms/audit`) learns of a swap.
The host's policies (`setAssignNumber`, `setReleaseNumber`, `setConfirmDeletePage`) are in its state too, so setting
one raises `onChanged` with the same form: a listener that means "the form changed" compares the form. `dispose()`
releases controllers last created first, so one that observes another goes before what it observes.

**A form remembers the fields the host closed.** `FormModel.populate` keeps the `readOnlyFields` it was given on the form it
returns (`FormModel.readOnlyFields`), merged with those it already held (`mergeReadOnlyFields`: a field either marks
stays marked, and a list of pages is laid over by position), as the form keeps its locked sections. It is how a change
made later -- a preset applied to the report -- can tell which fields were settled by the host. It is only what the host
declared: a form's own stamps, a workflow's locked sections and a field its own rules disable are not in it. Note that
`ReadOnlyFields` types an optional list (`persons?: ReadonlyArray<...>`) as a plain `boolean`, since `undefined` is
among its values; a mark by page needs a contract whose list is not optional.

**`isFieldGroup`** (`utils/field-values.ts`, exported) is the one answer to whether a value in extracted data is a group
of fields to walk key by key, rather than one field's value: an object that is not an array, **not an option box's
`{ value, description }` pair** (`isOptionValue`) and **not an editor's content** (`isExternalContent`: a string `image`
and `vendor`), each of which is one field. Extracted data carries no types, so the walk goes by shape.
`@forms/audit`'s paths and `@forms/report-viewer`'s presets both walk a report by it.

**`useFormController` seeds a form once, not on every render.** A form swapped in since ("Start new form", through
`setForm`) has a different id, so seeding the one the hook was handed again on the next render -- any render of the
host, such as a route that re-renders as its url changes -- would dispose the controllers and bring the first form
back, and the new one would flicker and vanish. The hook seeds only when it is handed a form or a manager it has not
seeded before.

**The manager also knows when it is let go.** `retain()` and `release()` count what is showing it, and
`useFormController` retains it while mounted, closes it on `pagehide`, and reopens it on a `pageshow` that says the
browser restored the page from its cache (`persisted`). A release closes it a microtask later unless something retains
it again by then, because React's development remount (`StrictMode`) lets go and holds again at once, which is not the
viewer going. `close()` closes it now and is idempotent; `onClosed` fires once when it does, and `reopen()` on a closed
manager raises `onOpened`. **Closing detaches nothing**, since a page that is put away may come back; what is attached
is let go only when a release settles. `attach(key, setup)` runs `setup` once for the key and runs its teardown then --
after `onClosed`, last attached first, so what is said as it closes still reaches whatever it was attached for.
Attaching a key it already holds does nothing, which is what makes a remount safe; `useAuditRecorder` and
`useAuditWriter` are attached this way. Nothing re-attaches after that unless the effect that attached it runs again.
In a test, `StrictMode` only sets effects up twice when it is the **outermost** element rendered into the root;
anything above it turns that off.

**A controller can keep part of a session snapshot.** One that implements `ISnapshotController<K>` -- `snapshot()` and
`restore(snapshot)` -- keeps a shape declared under its key in `IControllerSnapshotMap`, which a package merges into as
it does `IControllerActivityMap`. `manager.takeSnapshot()` gathers what each created controller keeps, by key, leaving
out one with nothing to keep; `restoreSnapshot(snapshots)` hands each back once the form is loaded, creating it if need
be. Navigation keeps the page showing by name and position (`IActivePage` without the form id), since page ids change
on every load, and restores it as a page-only target: `INavigationTarget.fieldId` is optional, and the page collection
shows the page without focusing anything when it is left out.

The form controller's `locator` ([models/field-locator.ts](src/models/field-locator.ts)) is the source of truth for
where fields sit: `placements` (each field's `IFieldPlacement`, by id), `locate(fieldId)` to an `IFieldLocation` --
page, section and field names and positions -- and `find(location)` back to an `IFieldTarget`, for whatever has to name
a field across a reload; `getFieldIds(pageId)` lists a page's fields, and `getField(fieldId)` the field model itself, as
the form holds it now. The walk is cached until a page is added or
removed, since field ids survive edits. `@forms/review` still resolves comment targets with its own cache.

## Shared sections

A section declared `DefinitionFactory.section(name, page, Ctor, { isShared: true })` holds the same values on
**every instance of its page**. It exists because a citation page repeats once per violation and only the charge
is meant to differ: the violator, vehicle and officer boxes read the same on all of them.

One flag, three consumers, and **no change to any component**:

- `PageBinding.getSection` hands back a `SharedSectionBinding` for a shared definition, whose `update` runs against
  every page's own copy of the section. A section component keeps calling `binding.setValue(...)` and the write
  fans out, because the flag is on the definition rather than in the call.
- `FormController.addPage` seeds a new page's shared sections from the first page.
- `RulesController` evaluates a rule reading only shared sections once, not once per page.

**The update is run per page rather than one result being written into all of them.** Every `FieldModel` carries a
uuid used as its DOM id, so a section shared by reference would repeat those ids across pages — which collides for
real under `FPageCollection`'s print branch, where the pages render together rather than as tab panes. Running the
update per page converges the values while leaving each page its own field identities, which works because a field
is set to an absolute value rather than by a delta.

A mapper does **not** get this for free: a page it creates goes through `pageDefinition.createPage` rather than the
form controller. So a mapper writes the shared sections onto the first page and then calls
`form.spreadSharedSections(pageDefinition)`, which copies them onto every other page field by field
(`copySharedSections`, the same copy the form controller gives a page the officer adds), each page keeping its own
field ids. A mapper adds its pages with `ensurePageCount(pageDefinition, count)` and rewrites them with
`mapPages(pageDefinition, map)`, which replaces only the pages that changed.

**A citation locks its additional pages.** `form.locksAdditionalPages()` is false on `FormModel` and answers
`settings.lockAdditionalPages` on a `CitationForm` (on unless the host turns it off). Where it holds, a shared section
is edited on the first page only:

- **The form controller keeps `PageModel.isLocked`**, on `load` and after every `update` (`markLockedPages`): every
  page after the first of its set is locked, the first never. So adding a page, a mapper's pages, and the first page
  going all come out right, and an edit that moves no page replaces none.
- **A locked page closes its shared sections' boxes.** `PageModel.setIsLocked` closes every field of the page's shared
  sections for `"page"`, and reopens them when the page is unlocked, so a page that becomes first opens. The binding
  hands the section out as the model holds it, and `PageBinding.isSectionLocked` is true for a shared section there,
  which closes its dropzones. The page's own sections stay open, and writes still fan out.
- **It is closed for its own reason, and nothing is saved.** A box closed for another reason (a workflow lock,
  `readOnlyFields`) keeps it through a lock and an unlock, `copySharedSections` never copies `"page"`, and `"page"` is
  not a lock, so review still takes a comment there, on the shared thread. `isLocked` is worked out again whenever a
  report loads. The wizard already edits shared sections on the first page.

## Form settings

How a form behaves where agencies differ. Each form type has its own settings interface extending `IFormSettings`
(empty today), so the type says which forms a setting is for: `ICitationFormSettings` holds `lockAdditionalPages`,
and `ICrashFormSettings` and `IWarningFormSettings` are empty. Each base class narrows `FormModel.settings` to its
type with its defaults (`CitationForm` starts `lockAdditionalPages: true`) and `settingsSchema` to its schema.

The host overrides them: `form.applySettings(overrides)` lays an `IFormSettingsOverrides` over the defaults and
returns `{ form, skipped }`. An entry left `undefined` is ignored; one the form has no setting for is skipped as
`"unknown"`, and one whose value fails the schema as `"invalid"`, keeping the default. Nothing throws. **How a
state's and an agency's settings combine is the host's**: core knows neither, and takes one set of overrides per form.
The report viewer asks for them through its data manager's `readFormSettings(form)` and applies them before
`initialize()`.

A schema is written `satisfies z.ZodType<I...>` rather than annotated, which would hide the `shape` each override is
checked against key by key. A new setting goes on its type's interface, its schema and its base class's defaults.

## Workflow -- the model half; [`@forms/workflow`](../workflow/CLAUDE.md) is the other half

This package owns only the **data** and the generic primitives a workflow's `locks` call into; **interpreting** a
workflow -- which transitions a form can make now, and what making one changes -- is `@forms/workflow`'s
`WorkflowService`, one level above core. `FormModel` used to do both (`getTransitions`, `transition`,
`restoreWorkflow`, a private `applyLocks`), but that bloated the model with logic that only ever mattered to a form
that had a workflow, so it moved out. Nothing here calls into `@forms/workflow` -- core has no dependency the other
way -- the service is simply handed a form and reads its `workflow` off it.

A form declares the rules its reports move by as an `IWorkflow` on the form model: `transitions` keyed by id, and
`locks` keyed by status. It works off the closed `FormStatus` union -- a workflow does not invent statuses -- and
`citationWorkflow`/`crashWorkflow`/`warningWorkflow` are presets a concrete form assigns to its own `workflow`
directly (**not** inherited from `CitationForm`/`CrashForm`/`WarningForm` -- see `packages/forms/CLAUDE.md`'s
"Conventions that hold everywhere"), as-is or overridden with `preset.with({ id, locks, transitions })`: the same as
the preset except for what it is given, a lock or a transition replacing the preset's under the same key.
`defineWorkflow` freezes what it makes, since one workflow can be shared by more than one form, and refuses a
transition made from no status.

A transition names the statuses it is made `from`, the `mode` the form must be in (the capacity the user acts in --
a transition is gated by mode, not by `ReportRole`; the host picks both), the `to` status, the bootstrap `icon` its
button shows (required -- its button carries no text, so a transition has to pick one), an optional `effect` run on
the form as it moves, and optional `guards` (today two, opposites of each other: `"hasOpenComments"` and
`"noOpenComments"`). `WorkflowService.getTransitions(form)` lists what can be made now, and
`WorkflowService.transition(form, id, by, { issues, role, note?, openComments?, at? })` makes one, returning the new form.
It **throws** unless the transition exists, the form is in a `from` status and the right mode, **the validation
result holds no error** (warnings do not count, and there is no exception for Reject), and whatever guard the
transition names holds -- `hasOpenComments` needs at least one comment open (Reject), `noOpenComments` needs none
(resubmitting a rejected crash report, or approving one, so every comment must be resolved first). The service is *told* the
validation result and the open-comment count rather than finding them itself -- it cannot see the rules controller
or the review controller -- so a caller has to validate first. Each transition appends `{ transition, from, to, at,
by, role, note? }` to `form.history`, the `role` being the one it was made in, and `FormModel.extractData` stamps `{ id, version, history }` into the record as
`workflow` -- that stamping stays here, since it only reads `form.history`/`form.workflow`, both plain data.

A `lock` is a function `(form) => form` run when a form takes the status **and again when a record in that status is
loaded**. Loading is `WorkflowService.restoreWorkflow(form, status, stamp)` now, called as an explicit step after
`populate` -- `populate` itself no longer restores `status`/`workflow` or applies any lock, since that is
interpretation, not mapping. Three primitives close things without a mode change, and stay here since they are
generic form capabilities a lock function calls into rather than workflow-specific themselves:

- `lockSection(definition)` disables the section's fields on every page, and on any page added later.
- `lockPageSet(definition)` closes the structure only: `addPage` and `removePage` throw, and the fields are untouched.
- `setMode("viewable")` closes the whole form, and is what the family presets use.

`isSectionLocked` / `isPageSetLocked` are what a component asks (`IPageBinding.isSectionLocked` for a page's own
section), and `FPageCollection` closes add and delete for a locked page set, saying why. A record loaded under a different workflow
id keeps its history rather than dropping what it cannot read.

## Page links

A form whose pages point at one another -- every crash report's person pages at their units -- declares it in
`pageLinks` (`IPageLink`, [models/page-link.ts](src/models/page-link.ts)): `from`, a hidden reference field on the page
that points, holding `to`, the hidden id field of the page pointed at. One reference, on one side: a person names its
unit and the unit names nobody, so the two can never disagree. `isPaired` says the pages are added and removed
together (`FormController.addPage`/`removePage`), and has `FPageCollection` weave the two groups into pairs. The
page pointed at stamps its own id as it initializes, so a new pair has something to link by. `FormModel.getLinkedPages(link, page)` follows a link from **either** side -- the unit a person names, or every
person naming a unit -- and finds nothing for an empty or unmatched reference, or a page outside the link.

Rules follow it with `LinkedPageCondition(link, condition)`, which reads its condition in a `RuleContext` bound to the
linked page, so a unit field is that unit's and not the first unit page's (`RuleContext.getField`'s fallback). A page
linked to nothing never satisfies it, so its gated rules stay quiet until `LinkedPageRule` has had the link put right.

**Numbered pages.** `FormModel.numberPages()` writes the numbers a form gives its pages and people from where they sit
now -- a crash report's Person # and Unit #. It does nothing here; a form whose pages carry numbers overrides it (the
TR-310 does), since each form counts differently. Core asks it after `initialize`, after `populate` (so numbers in a
saved record or a preset never stick) and after every `FormController.update` (since an answer can move the numbers
after it). An override must write only a number that changes and hand back the same instance otherwise, or every update
would publish. The number boxes are locked in the model as they are built (`"form"`), so they read locked to review
too, and no other source reopening a box can open them. A field the form numbers says so in its spec (`defineFields(section, { personNumber: { ..., numberedBy:
"form" } })`), and what asks whether a section or row holds anyone leaves it out -- as it does a box the host numbers --
`SectionModel.getIsFilled()`, and `SectionFilledCondition`, which needs no `except` for either. `clearAutoNumbered()` sets
the form's own numbers back on an empty row, never a host's, and hands back the same section when there is nothing to
clear, so an override can use it and still publish nothing.

**Host numbers.** A box marked `numberedBy: "host"` takes a number the host deals once, such as each charge's ticket
number on a citation, and is locked as it is built, since nobody may change it. The form controller asks for it through an
`AssignNumber` policy (`setAssignNumber`, [models/numbering.ts](src/models/numbering.ts), given the page's `IPagePosition` from `page.ts`) as `addPage` creates the
page, before adding it. **A number the host can't give never stops anything**: its box is left blank, nothing more is
asked for in that go, and `addPage` adds the page and reports "A number could not be assigned to the new page." through
`ControllerManager.reportError`. It checks the form's blockers again once the numbers come back, and `removePage` once
its confirmation is answered, rejecting with a `PageChangeBlockedError` (the blocker) and giving back any number it was dealt.
`FPageCollection`'s and the wizard's Add and Remove never swallow a failure: they pass it, put in words by
`describePageChangeFailure`, to `ControllerManager.reportError`, whose `onError` the report viewer turns into a notification. Once `removePage` has removed a page it tells a
`ReleaseNumber` policy (`setReleaseNumber`) each number the page held, and reports `number-released` for the audit.
`SectionModel.assignNumbers` fills a section's blank host boxes, stopping at the first refusal and keeping what it was
given; `PageModel` and `FormModel` do the same over their sections and pages, as a new report and a preset adding pages
need. `getAssignedNumbers` answers the numbers a section or page holds, and `getUnassignedNumbers` the labels of its (or
the form's) boxes still waiting for one. **`FormController.fillNumbers()` is the retry**: it deals every blank box
through the policy onto a copy of the form, then lays the numbers onto the form as it is by then with
`copyAssignedNumbers` (by page id), so nothing typed while the host was asked is lost; two calls at once share one
round, and it answers whether the form now holds every number. A loaded record is never numbered: its numbers come with it. The report viewer installs both
policies from its data manager's `assignNumber` / `releaseNumber`.

## Validation

`Rule` (abstract) → `FieldRule` (bound to one `FieldDefinition`) → the concrete rules. `Rule.when(condition)`
returns a copy gated by a `Condition`.

**A rule reading a field in a section collection checks each row in turn -- any rule, decided in the base.**
`Rule.getSectionCollection()` finds the fields a rule holds by walking its own members (a field definition, a list of
them, a rule it combines, a page link's two), so no rule class says anything itself: the collection they sit in is the
one whose rows it checks, and `RulesController` runs it once per row on each page, with a `RuleContext` bound to that
row (`sectionOrdinal`). A rule's gating condition is not counted. A rule mixing a row field with ordinary ones (a
passenger's date of birth against the collision date) is checked per row, the ordinary ones read as before; one reading
the rows of two collections throws when first validated, since their rows cannot be paired. `getField` reads a field in
that collection from the row, so a condition reads the row it is checking. `Rule.validate` stamps every issue with its
row (`IRuleIssue.sectionOrdinal`), which the validation panel names. The members a rule may keep are `RuleMember` in
rule.ts; a member of another kind is skipped, and `rule.test.ts` fails for any core rule keeping one, so adding a kind
means adding it there. Gate a row's rules on
`SectionFilledCondition(collection, except?)` -- satisfied once the row holds any answer apart from the fields the form
numbers or the host deals (`numberedBy`) and any named -- so an empty row stays quiet.

| Rule | Notes |
| --- | --- |
| `RequiredFieldRule` | Fires on an empty value. |
| `MaxLengthFieldRule` | Takes min **and** max; message interpolates `{maxLength}`. Skips empty values. Measures a non-string value (e.g. a number) by its printed length. |
| `NumberRangeFieldRule`, `DateRangeFieldRule` | Skip empty and unparseable values. `DateRangeFieldRule` statics: `notInFuture`, `inFuture` (after today; today itself is refused), `notBefore`. Parses `YYYY-MM-DD` and `MM/DD/YYYY`, which cannot be mistaken for each other. |
| `PatternFieldRule` | Strips a global flag (`lastIndex` would leak between pages). Names itself by `new.target.ruleName`, so a subclass declaring its own `ruleName` is named and registered as itself. |
| `AlphanumericFieldRule` | A `PatternFieldRule` subclass. |
| `RequiredSelectionRule` | At least one of a checkbox group, or `atLeast(n, …)` of it; reports **once**, against the anchor field. |
| `CompositeRule` | `LogicalOperator.and` reports every issue; `or` reports nothing if any rule passes. Statics `and`/`or`. Its rules need not share a field. |
| `FieldConditionRule` | Requires its field to meet a `Condition` (which may read other fields), reporting against the field. Skips a blank field. Statics `oneOf(field, codes)` / `noneOf(field, codes)` (through `in`/`notIn`) and `blank(field)`. The way to check a dropdown's code, which `PatternFieldRule` cannot: it tests `String(value)`. |
| `DistinctFieldsRule` | A set of boxes on one page must hold different values (options compared by code); reports each box repeating an earlier one, ignores blanks. Needs at least two. |
| `DateComparisonRule` | A date `notAfter` / `notBefore` another date field, which may be on another page (`RuleContext.getField` falls back to its first instance). Skips either one blank or unparseable. |
| `LinkedPageRule` | Checks a page's link from its `from` side: `linked` (it points at a page that exists) or `unique` (no other page points at the same one). Reports against an anchor box the officer can see, since the reference is hidden. |

Conditions: `FieldValueCondition` (`equals`/`notEquals`/`isEmpty`/`isNotEmpty`/`in`/`notIn`; unwraps `IOptionValue` before
comparing), `CompositeCondition` (`all`/`any`) and `LinkedPageCondition`, which reads any condition on the page linked to the rule's own (see *Page links*). `in` and `notIn` take a list of plain codes, and a blank field holds
none of them, so it satisfies `notIn` as it does `notEquals`. The constructor is overloaded by operator, so the compiler
asks for a value with `equals`/`notEquals`, a list with `in`/`notIn`, and nothing with `isEmpty`/`isNotEmpty`. Every
condition answers `getFields()`, the fields it reads (a composite its children's, `SectionFilledCondition` the ones it
counts), which is how a behavior built on one knows what it watches; a new condition implements it.

`RulesController.validate()` evaluates each rule **once per page instance** of `rule.getPageDefinition()`, building
a `RuleContext(form, page)` — except a rule that answers `isShared()`, which is evaluated against the first page
alone. `FieldRule.isShared()` reads its field's section; `CompositeRule` and `RequiredSelectionRule` answer true
only when every field they read is shared. Without it a required violator name would be reported once per page on
a citation carrying three violations, all of them the same issue. That is what keeps a multi-field rule comparing fields from the *same* copy of a
repeatable page. `RuleContext.getField` resolves within the bound page, falling back to the first instance on the
form when the field belongs to another page definition. `FormModel.getPagesFor` returns `[]` (rather than throwing)
for a page the form has no instances of, so such a rule is skipped.

## Tests

`yarn test` (watch: `yarn test-watch`, typecheck: `yarn test-types`). The config is one line on top of the shared
[vitest.config.base.mts](../vitest.config.base.mts), overriding its `jsdom` default to `environment: "node"` — the
model, controller, mapping and validation surface has no react or DOM dependency, and keeping the environment out
of the way is what makes an accidental import of a component fail loudly rather than quietly succeed against a
shim. That is also why this package's tests import deep source paths rather than `@forms/core`.

Tests live in [test/](test/), mirroring `src/`, **not** beside the source: `tsconfig.json` sets `include: ["src"]`
and `rootDir: "src"`, so a colocated `*.test.ts` would be compiled into `dist/`. [test/tsconfig.json](test/tsconfig.json)
is what typechecks them and what oxc reads compiler options from — Vitest itself strips types without checking them.
Every component has a test in [test/components/](test/components/), one file per component (a family such as
`FGrid` or `FOffCanvas` shares one). Hooks are tested in [test/hooks/](test/hooks/), and `useDisposables` in
[test/utils/](test/utils/), through `@common/testing`'s `renderHook`: it calls the hook from inside a small component
and gives back the last result, a count of renders, `rerender` and `unmount`. A hook that subscribes to a controller is checked for the same things each time:
that it answers what the controller holds, follows a change, does **not** render again for an update that changed
nothing (the snapshot is the stored state itself, so a fresh object would loop), stops listening on unmount, and
listens to the controller it is handed *now* when given another.

Components are tested one of two ways. A purely presentational one is rendered with `renderToStaticMarkup`, which needs
no DOM, so it stays in the `node` environment. One that has behaviour -- a click, a drag, a focus, an effect -- opts
into `jsdom` for its file with a `// @vitest-environment jsdom` docblock and is drawn with `@common/testing`'s `mount`. The
files are `.ts`, so elements are built with `createElement`. Three things jsdom lacks are stood in for by hand: drag
events get a `dataTransfer` defined on a plain `Event`; layout (`clientWidth` and the like, for `FWatermark`) is
defined on `HTMLElement.prototype` for the length of a test; and `AnimationEvent` is defined before react-dom loads,
or it takes jsdom for an old browser and listens for the webkit-prefixed animation event. `FFieldSelect` mocks
`@popperjs/core` (`createPopper` and `detectOverflow`), since popper measures layout. `FPageCollection` is driven over a real form and controllers from
[test/fixtures/citation-form.ts](test/fixtures/citation-form.ts) rather than fakes. Workflow behaviour is driven over
[test/fixtures/workflow-form.ts](test/fixtures/workflow-form.ts) (a header and a charge section on one repeating page, with a
workflow that runs an effect, needs an open comment and locks the charge) and the family presets over
[`@forms/workflow`'s test/fixtures/preset-forms.ts](../workflow/test/fixtures/preset-forms.ts) (concrete citation and crash forms with no pages), since interpreting a workflow is that package's.

| Rule | Why |
| --- | --- |
| Import deep source paths, never `src/index.ts` or `src/utils/index.ts` | The barrel re-exports `src/utils`, which pulls in `disposable.ts` and with it a value import of react |
| Build a fixture's definition tree once, at module scope | `Entity.set` validates by reference identity, so a tree rebuilt per test throws for any entity still holding the old definitions |
| Give each fixture its own form subclass | `Entity.definitionRegistry` is keyed by form constructor, so a form class backs exactly one definition; page and section classes may be shared |
| Build a page with its definition (`new TestPage({ definition })` or `createPage`) | Pages and sections are not registered, so a bare `new TestPage()` has no definition to find |
| Give each fixture controller its own key | `ControllerRegistry` is static and throws when a different class claims a key that is taken |
| Build a controller through a `ControllerManager`, never `new` | A controller's constructor takes the manager and finds its key from the decorator; `manager.loadForm(form)` is how a `FormController` gets its form |
| Seed field values with `setValue`, never a field model's constructor | A concrete field's `value` class-field initializer runs after the base constructor and overwrites it — see Gotchas |
| Never call `FormModel.dispose()` in a hook | It clears both registries process-wide. Vitest's per-file isolation already gives each file a fresh tree, which is why `isolate` is left on and the pool is `vmThreads` (a context per file) rather than `isolate: false` |
| `await` a form's `initialize()` | It is what creates the pages; a form that has only been constructed holds empty page collections |
| A rule needs no form | `IRuleContext` is `{form, page, getField}` and nothing reads `form` or `page`, so `fakeRuleContext(field)` is a complete stand-in. Only `RulesController.validate` needs a real `RuleContext` |

## Components

Presentational and mostly prop-driven; they do not reach for the form themselves.

**Class names follow BEM**, prefixed `f-`: a component is a block (`f-dropzone`), a part inside it is an element with
`__` (`f-dropzone__badge`, `f-comment__author`), and a state or variant of the block itself is a modifier with `--`
(`f-dropzone--over`, `f-page--crash`). A modifier sits beside its block's class, never alone (`class="f-page
f-page--crash"`), and a component that renders as its own thing elsewhere is its own block (`f-comment-marker`,
`f-comment-list`), not an element of another.

- `FAsyncLoader` runs an `op` as it mounts, shows `loading` meanwhile and renders `children` with the result. Given an
  `error` slot, a failed `op` is caught and shown there, with the controller whose `reload()` tries again; without one
  the rejection is left uncaught, so a caller never loses a failure silently.
- `FBanner` is a message across the form (`variant`, an optional `action`, its children as the message) that stays for
  as long as what it says holds: it has no close button, and whoever renders it takes it away.
- Structure: `FForm` (taking the report's `id`, not the form, so a root need not hold the form to render it; it fills what is left of the column it sits in, `flex-grow-1`, which the report viewer's column gives it, rather than a whole window of its own), `FPageCollection`, `FPage`, `FSection`, `FFormStackPanel`, `FBorder`, `FAccordion`,
  `FWatermark` (+ `getStatusWatermark`), `FNavTab` (tabs and panes; a pane's `content` is a component, lazy or not,
  and `onSelect` reports each tab selected -- `FPageCollection` composes its `Tab` and `Pane` parts directly),
  `FFormHeader` (title, optional subtitle, optional `borderVisibility`, and `children` as an actions slot -- no
  knowledge of what fills it).
- **A form's black bands** are an `FBorder` with `background="black"` holding an `FLabel` with `textColor="white"`.
  `FBorder`'s `background` and `FLabel`'s `textColor` (default `secondary`) take colours from the form's **own palette**
  (black, white, gray, and the theme's primary to danger), not Bootstrap's `bg-*`/`text-*` classes: each name is a
  `f-border--{name}` or `f-label--{name}` class reading a token with a day and a night value, so none glares or vanishes at
  night. A black or white fill gives way to the page at night, a theme colour keeps a faint tint, and text turns light
  enough to read. Any `background` adds `f-border--filled`, whose `print-color-adjust: exact` keeps the fill on paper.
  **Adding a colour** is a `(day, night)` pair in the `$backgrounds` or `$texts` map in `theme/_theme.scss`, which
  generates the token and the class, and the name in `FBorderBackground` or `FLabelTextColor` -- both, or it compiles and
  draws nothing. A text colour is also a field label's (`FControlLabelTextColor`, `FCheckboxLabelTextColor`, each
  component declaring its own), whose modifiers `_field-control.scss` and `_field-checkbox.scss` generate from `$texts`;
  and a fill is also a field box's (`FControlBackground`, taken by `FTextField`), whose modifiers `_field-control.scss`
  generates from `$backgrounds`.
- `FWorkflowActions` renders an icon button (its `transition.icon`, no text) for each `IAvailableTransition` it is
  given (`transitions`, `openComments`, `user`), always tooltipped -- with its title while enabled, with a blocker
  it computes itself while not -- and reports a click as `onSelect(transition, user)`. Purely presentational, like
  everything else here -- `@forms/report-viewer`'s `WorkflowActions` (not this one) owns validating and confirming,
  and its `IReportViewerService.transition` the saving and applying, since none of that is reachable from core.
- Fields: `FFieldControl` (label + border chrome), `FFieldInput`, `FFieldSelect`, `FFieldCheckbox`,
  `FFieldTextArea` (a multi-line input that takes `label` for assistive technology and `margin`), `FLabel`,
  `FInputGroup`.
- `src/components/fields/` holds `FTextField`, `FTextAreaField` (several lines, drawing `FFieldTextArea` borderless inside the
  box, for a narrative; it takes a `StringFieldModel` and `rows` for where the box has no height, as in the wizard), `FNumberField`, `FSelectField` and `FCheckboxField` (a tick box with
  its label beside it, taking an optional `label` override rather than `showLabel`, and `type="radio"` for one of a set)
  -- one file each -- the compound
  boxes bound directly to a field model (`field.label`/`getIsEnabled()`/`getIssueSeverity()`/`getValue()`/`id` read
  straight off it, `FFieldControl` and the raw control wired together underneath) rather than a caller wiring
  `FFieldControl` and `FFieldInput`/`FFieldSelect` by hand. Each takes `showLabel` (default true) so a caller can
  suppress the label for a row inside a table that prints its column labels once, in a header row above it, instead
  of on every row. Every one takes `margin`, the space around the box outside its border (around the box and its label
  for `FCheckboxField`). `FTextField` and `FSelectField` also take `border` (for a borderless box), `inputMargin` and
  `inputPadding`, which style the control inside the box rather than the box itself. `FTextField` capitalises as it is typed
  when its field keeps capitals (see *Text in capitals* below), through `FFieldInput`'s `textCase`, so the cursor stays put. Every one takes
  `labelFontWeight` and `labelTextColor` (from the form's palette; a box on a black band takes white), passed to the
  label. Every one takes `labelFontSize`, and those with a value to show (text, number, select, text area) take
  `fontSize` for it, both `1` (largest) to `6`, each leaving its own size when not given; a select's menu keeps its
  own. Every control declares its own size type, but the theme draws them all from one `$font-sizes` map in
  `_variables.scss`. A label larger than 6 overlaps the value unless `inputPadding` gives it room on top.
  `FCheckboxField` also takes `labelPlacement` (`start`, `end` -- the default -- `top` or `bottom`), for a label
  printed before or above its box. None takes `disabled`: each is closed exactly when its field is (see *Why a field is
  closed*). `FSelectField` takes `placeholder` and `searchable` (true by default), and keeps its placeholder showing
  while closed only for `"answer"`, since a box waiting on another answer still says what it wants. `FTextField` takes
  `placeholder` too, hidden whenever the box is closed -- the way to say what an unlabelled box holds (TR-310's header
  times read `HHMM`). Every form package used to hand-roll this pairing, or keep a near-duplicate `TextBox`/`NumberBox`/
  `SelectBox` trio in its own `fields.tsx` -- these three are that pairing, generalized. A form-specific name or
  default (TR-310's `CodeBox`, pinned to a 44px width and `valueOnly` format; ok-traffic's `YesNoBox`, pinned to its
  Y/N list) stays local as a thin wrapper over `FSelectField` rather than moving here.
- `FExternalField` (also in `fields/`) shows an external field's picture and, while the field is enabled and an editor can open it, is a button that opens the host's editor through the `ExternalEditorController` it is given (`controller`, `kind`, `emptyText`), handing what comes back to `onChange`. Disabled -- viewable, reviewable, a locked section, print -- it is just the picture; a drawing whose vendor isn't installed says only the editor that made it can change it.
- **Masks:** `FTextField` takes a `mask` (`IInputMask`, [field-input/input-mask.ts](src/components/field-input/input-mask.ts)),
  the shape the box fills as it is typed: `#` a digit, `A` a letter, `*` either, anything else written in for the user.
  `phoneMask("(###) ###-####" | "###-###-####" | "##########")`, `dateMask("MM/dd/yyyy" | "yyyy-MM-dd")`,
  `timeMask("HHmm" | "HH:mm")`, `zipCodeMask` (five digits, or nine; `minSlots` is a shorter length that also
  counts as finished -- with `isLengthRange`, every length from it up to the whole shape does, as a coordinate's 5 to
  7 decimals) and `heightMask` (`5'9"` or `5'09"`) are built in, each field picking the variant its form
  writes. Punctuation after the last slot -- a height's closing `"` -- is written in as the box is left, or kept when
  the value came with it, never while typing, so a backspace can take it off. A shape of a form's own is a plain
  `IInputMask` in that form's formats file (`src/models/<form>-formats.ts`), which every box drawing it imports. A mask is a component prop, not
  part of the field or its definition: the model holds only the value, which is what the box shows. It becomes the
  input's existing `formatter` ([mask-formatter.ts](src/components/field-input/mask-formatter.ts), internal): only
  letters and digits are read, so a paste with other punctuation reads the same; what does not fit, or runs past the
  shape, is refused; punctuation is written in only once the next character comes; and on blur an unfinished value
  is left as typed for the rules to flag. It also sets `maxlength` to the shape's length and `inputMode`, the keypad a
  touch screen offers, through `FFieldInput`'s own `inputMode` prop. Only the shape is checked: whether `13/45/2026`
  is a real date is the rules'.
- Review: `FComment` (author, time, text, and its children as its actions; an optional `icon` before the author, and
  `resolvedLabel` for what a resolved one is marked, "Resolved" by default -- the assistant's suggestions use a stars
  icon and "Dismissed") and `FCommentMarker` (a button in a
  control's corner: a count, or an invitation to add the first comment; with `isLocked` and no comments, a lock that is
  no button, shown on hover as the invitation is, `f-comment-marker--locked`). Presentational only -- `@forms/review` owns
  what they show. A marker sits in the corner of a control, so the control has to be positioned; `_comment.scss`
  does that for any `[data-field-id]` holding one. An empty marker is hidden until its control is hovered or focused,
  but stays a real button, since a disabled input swallows the pointer and a reviewer on a locked form still has to
  reach it by keyboard.
- Lists/chrome: `FListGroup`, `FListGroupItem` (with `onClick` and no `href`, a `role="button"` row reached by Tab and pressed with Enter or Space; not while disabled), `FListGroupCheckbox`, `FListGroupDetail` (a row stating one fact, its `label` beside its value, which cannot be acted on), `FListGroupHeading` (a row titling the items
  beneath it, which cannot be acted on), `FBadge`, `FButton`, `FCode`, `FIcon`, `FModal`,
  `FOffCanvas`, `FNotification`, `FLoadingIndicator`, `FAsyncLoader`. `FCode` is a `<pre><code>` panel whose
  colors are bootstrap's theme-aware custom properties, so it follows the day/night toggle. `FBadge` is a bootstrap
  badge with a prop for each concern -- `variant`, `pill`, `overlay` (on the corner of the `FButton` it is in, which
  the theme positions) and a `label` read by assistive technology. An `FModal` action that rejects leaves the modal
  open with its buttons usable again, and hands `onError` the error's message, or one naming the failed button when
  there is none; core has no notifications, so showing it is the host's.
- Import: `FDraggableItem`, `FDropzone`. `FDraggableItem` takes `disabled` for an item a panel is offering but
  cannot currently be dragged — it clears `draggable` and refuses `dragStart`, which is what stops a panel's
  locked row reaching the form by the one route a disabled checkbox does not cover. `FDropzone` takes the page's
  `binding` and gates itself: closed when the form isn't editable, the zone's section is locked, or it has no `onDrop`,
  so no page writes its own gate. It follows the mode and the lock through the binding's `onChanged`, since its page no
  longer redraws it on every change. **A drop replaces the whole record** its zone maps (NCIC: a field the item lacks is
  cleared, never kept), so when the zone already holds one -- `Dropzone.getIsOccupied(page)`, any mapped field answered
  on the page as it stands, read through `getCurrentFields(page)` since the dropzone's own `fields` are the snapshot
  taken when the page was built -- it asks `confirmReplace` first, naming both records with `describe` (person: first
  and last name; vehicle: year make model; violation: description, else statute). It asks before `onDrop`, which may be
  async, so a refused replacement never starts a vehicle lookup. Host field locks (`readOnlyFields`) are not checked:
  no drop target is host-locked today.
  While dragging, only a zone that takes the item is styled: `f-dropzone--accepts` (dashed green outline, faint tint),
  then `f-dropzone--over` with a "Drop to fill" badge once the item is over it (a `dragenter`/`dragleave` count, since
  moving between inputs inside fires both). A wrong-type zone gets nothing; a closed zone of the right type gets a
  "Locked" badge on hover. A zone that won't take the drop leaves `dragover` uncancelled with `dropEffect` "none", so the
  browser shows its refused cursor. While a drag is under way each zone also listens for the window's `drop`, `dragend`
  and first `pointermove`, so a source removed mid-drag can't leave zones lit. Colours come from `$dropzone-accent-rgb`
  (`var(--bs-success-rgb)`), outlines rather than borders so nothing moves.
  **A drop can also be made with a button**, for the keyboard and touch screens: each mounted `FDropzone` registers an
  `IDropTarget` (`id`, `type`, `title` -- its section's title unless given one -- `pageId`, `isClosed`, and `fill`) with the
  `DragAndDropController` (`registerTarget`, `targets`, read through `useDropTargets`). A drop and a button both go
  through the zone's one `fill(item)`, so the replace confirmation, lookups and audit are the same. `FApplyButton`
  (`item`, `disabled?`, with the manager from the context) offers the targets of the item's type on the active page (`useActivePageId`,
  since every page's zones stay mounted): none, a disabled "Nothing here takes a person"; one, "Fill Violator Section"
  straight away, or "… is locked"; several, "Apply to…" opening an inline list beneath it (closed ones marked "Locked",
  Escape closes it). The violations panel doesn't use it: tick and Add is already its keyboard route.

`FNotification` closes itself after `duration` milliseconds, counting down in a bar along its bottom edge. **The bar
is the timer**: the notification calls `onClose` on the bar's `animationend`, so pausing the animation (on hover, on
focus within, or while the tab is hidden) pauses both, with no timer to keep in step. `count` shows a `×N` badge once
above one, and doubles as the bar's `key`, so raising the same notification again restarts the countdown. Dismissal
depends on animations running: if something suppresses them the notification simply stays until closed, and the
animation must not be disabled under `prefers-reduced-motion`, or nothing would ever close it. An omitted or `0`
`duration` shows no bar and never closes on its own.

**The form has its own colours, which follow the day/night theme**
([theme/_theme.scss](theme/_theme.scss)) -- **the one file for everything that differs between day and night**; no
component stylesheet carries a `[data-bs-theme]` selector, it reads the tokens: `--f-page-bg`, `--f-page-text` (text and
field labels), `--f-border-color` (the form's lines, and a modal's edge), `--f-watermark`, and the palette's `--f-bg-{name}` and `--f-text-{name}`, each set for
`[data-bs-theme="light"]` and `[data-bs-theme="dark"]`. At night the page is `$dark`, so an officer writing in the
dark is not looking at a block of white. The form's lines are `--f-border-color` because `.f-page`, `.f-border` and
`.f-field-control` set `--bs-border-color` to it, which Bootstrap's border utilities draw with -- so don't put `border-dark` or `bg-white` on
a form part; paint it from the tokens. **A print is always day**: `FPageCollection`'s print layout carries
`data-bs-theme="light"`, and Bootstrap nests colour modes, so paper comes out white with black lines and bands whatever
the screen is set to. (A page printed straight from the browser, without the viewer's Print, is not covered.)

**A field's ring is drawn once**: `theme/_mixins.scss`'s `glow($state)` is the only `box-shadow` a field uses, for
`focus` (blue by day, a soft teal at night, unlike the warning's amber), `invalid` and `warning`, each a `--f-glow-*`
token in `_theme.scss`. Focus passes `$important: true`, so the ring of the field being typed in wins over its issue's.
Input, select, textarea and external field each keep their own selectors and call it.

**A closed box is shaded while the report is edited** ([theme/components/_field-closed.scss](theme/components/_field-closed.scss)):
an input, select or textarea that is `:disabled` -- a locked page's shared sections, a number the host deals, a box the
host or a rule closed -- takes `--f-field-closed-bg`, a see-through shade (a darkening by day, a faint lift at night),
so a dropzone's tint or a band's fill still shows behind a closed box rather than being painted over.
`FForm` marks the mode as `f-form--editable`, read with `useControllerState`, and the shade applies only under it: a
viewable or reviewable report is closed throughout and keeps its paper look, and a print is viewable. Every box is
otherwise transparent, open or closed, from the theme rather than `bg-transparent` (whose `!important` would win); the
wizard's closed boxes say it with `!important`, as its own fill does. A checkbox keeps Bootstrap's dimming. A closed
select reads as plainly as a closed text box: its toggle is a `.btn`, so `opacity: 1` undoes Bootstrap's fade, and every
box's label carries `z-index: 1`, since the select's toggle is positioned and would draw over it.

**Two of Bootstrap's own colours are given a night value**, since the theme's would glare or vanish on the dark page:
`btn-light`, every quiet button from the options bar to Add Page, takes a
faint lift of the dark through Bootstrap's `--bs-btn-*` variables; and `text-secondary`,
which draws every `FIcon` by default and the form header's title in the theme's navy, takes a light slate. Both are
scoped to the class, so secondary badges and backgrounds keep their colours; both sit in `_theme.scss`'s dark block. The tooltip's text is fixed
(`$tooltip-color`), as its navy background is: Bootstrap's default text is the page background, which turns dark at night.

**`FPage` also auto-fits itself to whatever width it's given**, since every state form's page is a fixed pixel width
(`.f-page.f-page--crash { width: 1024px !important; }` etc. in `theme/components/_page.scss`) built to match the printed
form, and that alone is most of a small screen — a toughbook, say. `usePageScale` (`src/hooks/use-page-scale.ts`)
measures the page against its own parent element on every resize (`ResizeObserver`) and answers a factor applied as
`--f-page-scale`, consumed by `zoom: var(--f-page-scale, 1);` on `.f-page` itself. `zoom`, not `transform: scale`, is
deliberate: it changes the *used values* of the whole subtree, so the shrunk page's layout box, click regions, and
every field's real size all agree — nothing needs separate coordinate compensation the way a transform would.
Scaling is one-way (`Math.min(..., 1)`): a page already narrower than its container is never blown up. It bottoms
out at `minScale` (0.7) rather than shrinking indefinitely, past which the container scrolls horizontally instead —
below that, individual fields start becoming uncomfortably small to read or tap. Because the natural width differs
by form type, `usePageScale` recovers it by dividing the page's own current measurement by whatever scale it last
applied, rather than trusting a hardcoded constant — this also means repeated resizes converge instead of
compounding, since each measurement backs out its own previous effect first.

This runs **only** on screen. `.f-print .f-page` (`theme/components/_print.scss`) forces `zoom: 1`, so a page's
on-screen auto-fit scale never compounds with `--f-print-scale` — print already measures and scales the whole
`.f-print` block itself (see `@forms/printing`'s `PrintService.getScale`, the pattern `usePageScale` mirrors for the
screen case).

`FOffCanvas` takes a `placement` of `"start"` (the default, where the validation panel sits) or `"end"`. Two panels
that can be open at once need different edges, or they cover each other. It is plain markup with no backdrop and
no portal, so it has to be rendered somewhere that is not itself a stacking context — which is why
`@forms/report-viewer` mounts every panel at its own root rather than inside its `position-fixed` options bar.

A panel is `FOffCanvas.Header`, `FOffCanvas.Body` and, for one that has actions, `FOffCanvas.Footer`. The body is the
part that scrolls (Bootstrap makes the off canvas a flex column and the body the growing one), so the footer that
follows it stays pinned at the bottom with the actions in reach however long the list is. It has a prop for each
concern rather than utility classes for a caller to spell: `borderVisibility` (a border above it, like the header's
below it), `direction` (`"horizontal"` by default, or `"vertical"`), `contentAlignment` and `contentJustify` (the same
values `FBorder` takes, and applied only when given), and `padding` (pixels, sixteen on every side unless told
otherwise, with per-side overrides that leave the other sides at sixteen).

`FPageCollection` reads the manager from `ControllerManagerContext` (resolving the form and print controllers from
it) and redraws only when what it draws changes: it selects a plain **view** of the form (`IPageCollectionView` --
the pages in tab order with their place and their Add and Delete blockers, and the mode, status, type and id), compared
by value, so an edit inside a page redraws neither it nor any page. It takes `groups` of `{pageDefinition, children(binding)}`, and renders them as **one continuous tab
strip numbered across all groups combined**. Two groups joined by a paired link (`IPageLink.isPaired`, see *Page links*)
are **woven into pairs** instead: each page of whichever group comes first, then the pages linked to it, found by link
rather than position, with any page left unlinked after the pairs -- in the tab strip and in print alike. A paired group
shown without its partner lays out on its own. It derives the watermark from `form.status`, stamping it only while
`form.mode === "viewable"`, and wires the page add/delete buttons to the form controller, both only on a page whose
definition `isRepeating` and only while `form.mode === "editable"` -- hidden when viewable or reviewable. Of a pair, only the
leading group's pages offer add, while both offer delete. **Add takes the user to the page added** -- the first page of
a pair, which `FormController.addPage` answers first among the ids it returns -- and glides the tab strip into view
(`scrollIntoView`, smooth), since the button sits at the foot of the page. A page added any other way (a violations
service, a preset, the wizard's list) moves nothing. **Delete shows the page before the one deleted**, rather than the
first: the page before it in its own collection, or, for the trailing page of a pair, the one before the page leading it,
so a deleted pair gives way to the person before. It is worked out before the confirmation is asked and held meanwhile
(`replacementId`), since the strip redraws the moment the pages go; cancelling moves nothing. A button the form blocks is drawn **closed with its reason**
in a tooltip, never hidden: `getAddPageBlocker` / `getRemovePageBlocker` answer a `PageChangeBlocker` -- `"locked"` (its
set or a paired partner's), `"atLimit"` (`maxPages`) or `"firstPage"` (the first page of a set, or a pair holding one, is
never removed) -- which `FPage` shows through `addPageDisabledReason` / `deletePageDisabledReason`. `FormMode` has three values: `"editable"`, `"viewable"` (a locked snapshot, styled like a
printed record) and `"reviewable"` (viewable that a reviewer can also comment on while it is in review, and so without the watermark, since
it is being worked on). Everything else that locks a form -- `setMode`, add/delete, `FDropzone`'s own gate -- asks whether the mode is *not* `"editable"`, so a new locked mode needs no change to any
of them; the watermark is the exception, and a new locked mode gets none until it is added there.

While the print controller holds a state, it renders a second way instead: the pages the print is for, flat, inside
`<div class="f-print f-print--{layout}">`, with the add and delete affordances omitted — neither belongs on paper.
Pages are selected by page definition **name** and ordered by the print state's `pageNames`, so a printable copy can
be declared as plain strings by a form module and a name matching a repeating page type contributes every instance
of it.

**`FPageCollection` itself knows nothing about printing being "like" viewable mode — it doesn't have to, because
`@forms/printing` switches the form to `"viewable"` for the duration of the print.** See
[`@forms/printing`](../printing/CLAUDE.md)'s `PrintService.print`. By the time the print branch renders, `form.mode`
already reads `"viewable"`, so the watermark, the disabled fields, and everything downstream that keys off `mode` or
`disabled` behave exactly as they would if the record had been opened read-only in the first place — nothing here
is print-specific.

`IPageBinding.mode` mirrors the owning form's `FormModel.mode`, so a page component that only has a binding (never
the form itself) can still gate a dropzone's `onDrop` on it without the mode being threaded down as a separate prop.

`FFieldSelect` takes `options` as an array **or** a loader `(parentValue?) => Promise<IOptionValue[]>`, plus
`parentValue`. A dependent select is expressed entirely by passing the parent's code as `parentValue` — no field
carries knowledge of another field. Its value takes a text box's padding (`{ start: 8, top: 16, end: 8, bottom: 4 }`,
which `padding` overrides side by side) and starts at the left, so it lines up with a text box beside it --
`textAlignment` (`start`, `center`, `end`; on `FSelectField`, and on `FFieldInput`, `FTextField` and `FNumberField` alike) moves it
across, and the padding up or down; its caret is
a small icon centred along the box's bottom edge, out of the value's way however narrow the box. Its placeholder (and
`FFieldInput`'s), and its toggle's caret, are
hidden while `disabled`, since a locked field inviting a click or a keystroke it can't act on is confusing whether
that lock came from the whole form being viewable or from print. `showPlaceholderWhenDisabled` opts a select back in
for the one legitimate case where `disabled` means something else: a select disabled because another field's value
is missing, not because the form is read-only; `FSelectField` sets it itself, for a box closed only for `"answer"`. A date `FFieldInput` with nothing typed into it renders as plain text
rather than `type="date"` while disabled, since an empty native date input shows its own "mm/dd/yyyy" regardless of
`placeholder` -- that hint is the browser's own control chrome, not styleable text, so it can't be hidden any other
way; a date carrying a value keeps rendering as `type="date"` so it still shows through the browser's own display.

`FFieldSelect`'s menu is drawn only while it is open, and at the end of the document (`createPortal` to `document.body`),
since the form body scrolls (its sideways scroll makes it a scrolling box both ways) and the page is zoomed to fit;
inside either, the menu was cut off or misplaced. The toggle names it with `aria-controls`, which is how a test finds
it. On a desktop popper hangs it off its box: its own `flip` is off, and `fitToRoom` opens it on the side with more
room and holds it to that room (`getMenuRoom` in `menu-room.ts`, never under 8rem), the list scrolling inside. Under
576px (a `matchMedia` it follows as the window changes) it is a full-screen sheet instead, headed by `menuTitle` (`FSelectField` passes its label)
and an X, with no popper and no focus in the search, which would raise the keyboard over the list. Escape and the X
close it and hand focus back to the box; crossing the breakpoint closes it. A `searchable` select offers its search box
only once the list holds more than 20 options (`searchThreshold`), or when dictation opened it searched for what was
said; a shorter list is read at a glance. `FSelectField` is `searchable` by default. A single select with something
chosen heads its list with a muted "None" row (`f-field-select__dropdown-item--clear`, an option row in muted text) that clears it to
`emptySelection`, the same empty pair dictation's clear writes; it hides while a search narrows the list. jsdom has no `matchMedia`, so
`@common/testing`'s setup answers every query unmatched, and a phone test stubs `fakeMediaQueryList(query, true)`.

## Recipes

**Add a field type**: new `FieldModel` subclass in `src/models/`, export it from `index.ts`. Override `getIsEmpty`
if the type's default should read as empty.

**Add a controller**: in `src/controllers/`, an interface extending `IController`, its token beside it
(`export const IFooController = createController<IFooController>("foo")`), a state interface, and a class extending
`Controller<IFooControllerState>` decorated `@RegisterController(IFooController)` (add `{ eager: true }` if it observes
the others, and `dependencies` naming the controllers any answer it gives is worked out from). Give it an `initialState`, read its state through `this.current`, and change it only with `setState`. Implement `reset()`, clearing what it holds of the report, or empty with a line saying why it holds nothing. Do
no work in the constructor; read other controllers through `this.manager.getController<IBarController>(IBarController)` in
`start()`. Export the token as a value from `index.ts` and add a side-effect import for its module to
`controller-manager.ts`; callers use `controllers.getController<IFooController>(IFooController)`, with no accessor added to the
manager. A controller from another package does the same with `createController`, `Controller` and
`RegisterController` from `@forms/core`. A controller keeping a session snapshot gives its token the same key as its
`IControllerSnapshotMap` entry.

**Add a validation rule**: subclass `FieldRule` (single field) or `Rule` (anything else) in
`src/validation/rules/`, give it a `static readonly ruleName` -- kebab case ending in `-rule`, the same as its file (`required-field-rule`) --
and decorate it with `@RegisterRule(YourRule.ruleName)` (from `validation/rule-registry.ts`), passing the same
name to its base constructor. Written out rather than taken from `YourRule.name`, which a production build minifies;
the registry throws when a different class claims a name already taken. Give it a `static readonly defaultMessage`, export the class and its interface from `index.ts`.

**Add a component**: `src/components/<name>/<name>.tsx` + `index.ts`, export from `src/index.ts`, add
`theme/components/_<name>.scss` and reference it from `theme/_main.scss` if it needs styles. A colour that should
differ at night is a token set in both blocks of `theme/_theme.scss` and read with `var(--f-...)`, never a
`[data-bs-theme]` rule in the component's own file.

**Close and clear a dependent select until its parent is answered**: add a `CloseFieldBehavior` (opens when the parent
`isNotEmpty`) and a `ClearFieldBehavior` (the parent) to the form's `createBehaviorCollection`, and write the parent
with a plain `binding.setValue`. `setOptionWithDependents(binding, parentField, [dependentFields])` is the older way,
still used by the GA and OK forms while they are on hold.

**Add a test**: `test/<mirror of the source path>.test.ts`, importing the source by deep relative path. Reach for
[test/fixtures/citation-form.ts](test/fixtures/citation-form.ts) only when the assertion genuinely needs a built
form — a rule or a collection does not. `test/tsconfig.json` inherits `isolatedModules` (a type-only import must
be written `import type`) and `noUnusedLocals` (an unused import is a hard error), so run `yarn test-types` as well
as `yarn test`.

## Gotchas

- `Entity.get` **throws** for a missing/falsy value; `PageModel.getDropzone` throws for an unregistered dropzone.
- A dropzone is registered in `PageModel.initialize()`, and `initialize()` must be awaited — it is what creates the
  page's sections. Anything creating a page (`FormController.addPage`, a mapper adding pages) has to await it.
- `Dropzone.section`/`page` are snapshots from construction time. `applyTo(section, fieldMap)` takes the *current*
  section for exactly that reason.
- `FormMapper.read` **always** assigns a field's current value, whether or not it has been answered — an untouched
  number field reports `0`, not a missing key. `FormMapper.write` skips `undefined`, so an unmentioned field keeps
  its current value.
- `FormMapper.write(section, definition, data, key, readOnlyFields?)` takes the **source object and key**, not a
  value — `this.write(section, section.city, data, "agencyCity", readOnlyFields)`, mirroring `read`. `key` is
  required, so locking is not opt-in per field: a section method that threads `readOnlyFields` locks every field it
  writes, and one that doesn't simply never locks. `readOnlyFields` is a `ReadOnlyFields<T>` — a mirror of `T`'s own
  shape with `boolean`s in place of values — checked with `readOnlyFields?.[key]` rather than a collection lookup.
  Most section methods for a repeated page's person or unit record are left without the parameter today, so nothing
  in those sub-records is lockable yet, though the type itself is shaped to express it if a mapper wires it up. The
  caller naming a field is a host's `IReportViewerDataManager.read` (see `@forms/report-viewer`); a `readOnlyFields`
  that doesn't mark a key leaves the field editable.
- A concrete field model declares `public readonly value = <default>` as a class-field initializer, which under
  `useDefineForClassFields` runs *after* `FieldModel`'s constructor has assigned `field.value` — so
  `new StringFieldModel({name, label, value: "abc"}).value` is `""`, not `"abc"`. Nothing in production notices,
  because `FieldDefinition.createNew` always passes `""` and real values arrive through `setValue`, which goes
  through `withChanges` and bypasses the constructor. Pinned by a characterization test in
  [test/models/field.test.ts](test/models/field.test.ts).
- `setMode` closes and reopens only for the mode (`"mode"` among `disabledReasons`), so setting a form back to
  `"editable"` reopens what the mode closed and leaves every other reason. A rejected report is still edited again by
  *loading* it (the fresh form is editable, and its status is restored).
- `form.addPage` / `removePage` throw for a locked page set, but are **not** held to `isRepeating`, `maxPages` or the
  first-page rule: `initialize`, a mapper and the form itself add freely, so a record over the limit still opens.
  What the officer does goes through `FormController.addPage` (rejects) and `removePage` (answers false), which ask the
  form's blockers; a caller adding on their behalf, such as a violations service, asks `getAddPageBlocker` first.
- `WorkflowService.transition` does not save, validate or comment anything; it is a pure function of the form and
  what it is told. The ordering of validate, save the candidate, then apply belongs to the caller.
- `FormController.addPage` (and `spreadSharedSections`) copies a shared field's own reasons (`"answer"`, `"form"`,
  `"host"`, `"workflow"`), never the mode or the page, so after `setMode("viewable")` (or `"reviewable"`) a newly added
  page arrives with its fields open for the mode.
- `CompositeRule.getPageDefinition()` answers with its *first* rule's page definition, so a group spanning two page
  definitions is only ever evaluated against the pages of the first.
