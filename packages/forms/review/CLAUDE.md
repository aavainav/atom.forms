# `@forms/review`

Holds a reviewer's comments on a report: on the whole form, a page, a section or a field. Alongside them, the host's
assistant's **suggestions**, which are comments too, marked by their `source`, and shown to the reviewer only. Owns the
comment types, the controller that holds them and works out where in a form a control or a comment belongs, and the
components that show them. Depends on `@forms/core`.

Module dependencies: none.

**This package sits below whatever renders a form, and reaches nothing upward.** Like `@forms/audit`, it is
mounted by `@forms/report-viewer`, which sets the user, loads the comments the host held when it loads the form,
saves them back through the data manager, opens the thread modal, and offers the panel as an option. A form package
never depends on it.

**Comments are not part of the record.** They are review metadata the host keeps beside a report, never in its data
contract and never in a field's value.

## Files

| Path | Contents |
| --- | --- |
| [src/controllers/review-controller.ts](src/controllers/review-controller.ts) | **The heart.** `IReviewController` (its token as well as its interface), `ReviewController`. It keeps the comments in a session snapshot (`IControllerSnapshotMap["review"]`) and puts them back with `restore`. |
| [src/models/review-comment.ts](src/models/review-comment.ts) | `ReviewTarget`, `IReviewComment` (with its required `source`, a `CommentSource`: `"reviewer"` or `"assistant"`), `ISuggestion` (a suggestion before it is added: `target` and `text`), and `getTargetKey`, which names a target so equal ones match. |
| [src/hooks/use-review-comments.ts](src/hooks/use-review-comments.ts) | `useReviewComments(controller)`: the comments, as a `useSyncExternalStore` snapshot. |
| [src/hooks/use-can-comment.ts](src/hooks/use-can-comment.ts) | `useCanComment()`: whether a comment can be added, as a `useSyncExternalStore` snapshot over the form, so a change of status redraws what offers one. Not exported. |
| [src/components/review-layer.tsx](src/components/review-layer.tsx) | `ReviewLayer`: a `FCommentMarker` portaled into the control of each field on the page showing. |
| [src/components/review-thread.tsx](src/components/review-thread.tsx) · [thread-modal.ts](src/components/thread-modal.ts) | `ReviewThread`, the body of the modal for one target, and `getThreadModal(controllers, target, canAdd?)`, which builds the `IModalOptions` to open it; `canAdd` false hides the add box, for a locked box. |
| [src/components/review-contents.tsx](src/components/review-contents.tsx) · [review-entry.tsx](src/components/review-entry.tsx) | `ReviewContents`, what the review panel shows (every comment, as an off-canvas header and body for the host's panel to hold), and its `ReviewEntry`. |

## How it works

`ReviewController` is `@RegisterController("review")`, created the first time a manager is asked for it. It holds an
immutable array of comments, replaced on every change, so `comments` is the same array until something changes and can
be a `useSyncExternalStore` snapshot. `getComments(target)` builds a new array on each call and is **not** a snapshot.

- **A target names definitions, not ids.** Below the form it carries the page, section and field *names* their
  definitions have, plus `pageOrdinal` for a page that repeats. A model instance's id is a new uuid on every load, so
  it can never be saved; definition names are stable. The form controller's `locator.placements` is the one query the
  package needs -- which definition, and which page instance, each field id belongs to -- and the names come from
  walking the definition chain (`getSectionDefinition()`, `getPageDefinition()`).
- **A shared section is one thing.** Its fields hold the same values on every page, so a comment on one of them, or on
  the section, is stored against page ordinal 0 and applies to every page's copy. A *page* target keeps its real
  ordinal. This is why the controller builds its targets itself (the private `toTarget`) rather than taking the locator's
  `IFieldLocation`, which keeps the real ordinal so a snapshot can refocus the right page's copy.
- **Locating is cached by core.** The form controller's locator walks the form once and keeps the placements until a
  page is added or removed; the review controller keeps no cache of its own.
- **Jumping to a comment** is `getNavigationTarget`, which answers the `{ pageId, fieldId }` core's navigation
  controller wants. The placement map is in definition order, so a page or a section resolves to its first field. The
  whole form, and a comment whose page has since gone, answer `undefined`.
- **Naming a target** is `describeTarget`: "Vehicle > Details > Make", outermost first, from the titles the definitions
  carry. A repeating page is numbered ("Vehicle 2"); a shared section is not, since it is the same on every page. A
  target whose definitions have gone is named by the names it was made with, so an orphaned comment still says where
  it was.
- **The host owns persistence.** It hands comments over with `load` and writes them back on `onChanged`.
- **`add` fails loudly** unless the form is `"reviewable"` **and in review** (`status === "inReview"`), a user has been
  set on the manager (`manager.setUser`), and there is some text. The controller stamps the id, the time, the author and
  `source: "reviewer"` itself, and the author is the user as an `IActor`, so a comment keeps who made it by id and not only by name.
- **A locked box takes no comment.** A box locked in itself -- a host's read-only field, a stamp, a picked charge, a
  number the form or the host gives, a workflow's locked section -- can't be changed by the officer, so there is nothing to ask of it. `canCommentOnField(fieldId)` is `canComment` and
  the field not locked (`getIsLocked()`, read through the form controller's `locator.getField`; the mode closes every
  field in review, which doesn't count), and `add` throws for a field target that is locked. A section or page holding
  one still takes comments, and the assistant's suggestions still land on one.
- **The assistant's suggestions go in with `suggest(author, suggestions)`**, which the report viewer calls once the
  host's assistant has read a submitted report. Each becomes a comment with `source: "assistant"` and the author it is
  given (the report viewer's `assistantActor`), open. It **replaces the open suggestions** and keeps the dismissed ones
  and every reviewer's comment, so a report read again after a resubmission doesn't pile up the last round's. It
  throws unless the form is reviewable and in review, but needs no user, and it **reports nothing for the audit**: a
  `comment-added` would carry the reviewer's name on what the assistant wrote. Dismissing one is `setResolved`, as
  resolving a comment is, and is reported as one, under the reviewer who did it.
- **Suggestions are the reviewer's notes, and nothing else counts them.** `canSeeSuggestions` is `manager.role ===
  "reviewer"`; `getComments` (and so `getFieldComments`, the markers and the thread) leaves them out for anyone else,
  so an officer whose report was rejected reads only what the supervisor wrote. `openCount` counts **only reviewers'**
  open comments -- it is what the workflow guards are told, so suggestions never hold up Approve or Reject -- and
  `openSuggestionCount` counts the suggestions. `comments` stays the whole list, suggestions included, since it is what
  the host keeps (`writeComments`, the snapshot, the bundle) whoever has the report open.
  `canComment` is the same test without the text, so a reviewable form with no user named, or one no longer in review,
  shows its comments but offers no way to add one.
- **The status changes while the reviewer is looking**, since approving or rejecting moves the report out of review, so
  the components read `canComment` through `useCanComment`. It subscribes to the form and re-renders only when the
  answer changes, and the panel, the thread and the layer all use it -- without it the add box would stay until
  something else drew them.
- **`setResolved` works in any mode but `"viewable"`, and throws there.** The officer whose report is reviewed
  resolves comments as they deal with them, so an editable form can resolve and reopen; it cannot add. The components
  hide the button when `canResolve` is false rather than relying on the throw.
- **It reports what the user does, for the audit.** `add` and `setResolved` call core's `emitActivity` with
  `comment-added`, `comment-resolved` or `comment-reopened` -- `{ commentId, target }`, the comment's id and
  `describeTarget`'s words, never its text. It declares those kinds by merging into `IControllerActivityMap` at the top
  of `review-controller.ts`. `load` reports nothing, since what a host hands over is not the user's doing, and neither
  does a `setResolved` that leaves a comment as it was. This package knows nothing of `@forms/audit`; the manager relays
  it, and `@forms/audit` records it.

### The components

None of them takes a form or a store -- each reads the report's **controller manager** from core's
`ControllerManagerContext` (`useControllerManager`) and finds the review controller (and, for the layer, the
navigation and print controllers) through it.

- **Markers are portaled, and follow the page showing.** `ReviewLayer` asks the form controller's locator for the ids of
  the fields on the active page (`getFieldIds`) and, for each one, portals an `FCommentMarker` into the control found by
  `getFieldControl`. Only the active page's controls are in the document, so it reads `useActivePageId` -- core's
  `FPageCollection` reports it after each commit -- and draws nothing until there is one. It also draws nothing while
  the form is printing, so markers can never reach paper. An officer reading a report sees a marker only where a
  comment is; a reviewer sees one on every field, an invitation until it holds a comment -- or, on a locked box, a lock
  on hover that opens nothing ("Locked: this box can't be changed"). A locked box with comments keeps its count, and its
  thread opens with `canAdd: false`.
- **The modal is opened by the host.** Like the print option, nothing here renders a modal: `ReviewLayer` and
  `ReviewContents` take a `showModal(options)` and call it with `getThreadModal(controllers, target)`, so the modal
  lands at the host's root rather than inside the report. The thread inside it (`ReviewThread`) subscribes to the
  controller itself, so a comment added or resolved there shows at once, though the modal's options were fixed when it
  opened. It owns its own "Comment" button for the same reason -- a modal's actions cannot re-render with its state.
- **The panel is the whole-report view.** `ReviewContents` lists every comment, open first and each group in the order
  made; the location above a comment navigates to it and closes the panel, the same way a validation entry does. It
  is where a reviewer comments on the report as a whole, since a form-level target has no control to carry a marker.
  For a reviewer, the assistant's suggestions follow under their own "Suggestions (n)" heading, open first. It takes an
  optional `notice`, shown at the top of its body, for the host to say something about the comments -- the report
  viewer's says how the assistant's reading stands.
- **A suggestion is drawn as one.** `ResolvableComment` gives it a stars icon before the author, marks it "Dismissed"
  rather than "Resolved", and offers Dismiss and Restore in place of Resolve and Reopen (`FComment`'s `icon` and
  `resolvedLabel`). The thread shows a field's suggestions beside its comments, so a reviewer who agrees with one writes
  their own comment right under it.

## Gotchas

- **Ordinals drift.** A comment on a repeating page is matched by position. If the officer adds or removes pages
  between review rounds, a comment can end up on a different page. Fixing that properly means persisting each page's
  identity in the record, which is every repeating-page mapper's business -- not this package's.
- **Only a lock in the model stops a comment.** A box closed by another answer -- in the model (`"answer"`) or by its
  section component's `disabled` prop (a model box waiting on its make) -- is still commentable, since it will take a
  value once that answer changes; so is a shared box on a citation's later page (closed for its page, `"page"`, which is
  not a lock), on the shared thread, at page ordinal 0.
- **A rename orphans comments.** Renaming a page, section or field definition means its old comments no longer resolve.
- **The controller registers when its module loads.** `src/index.ts` exports it so importing the package is enough;
  giving this package `"sideEffects": false` would silently break that.
- **It throws if no form is loaded**, because it reads the form controller. That includes `canComment`.
- **Only `"reviewable"` in review, with a user, can comment.** An editable form's officer reads comments; adding is the
  reviewer's, and only while the report is in review. The host sets the user on the manager before the components draw (the report viewer does it during
  render), since nothing raises a change when it is set.
- **A marker is placed when the layer renders.** It looks its control up in the document then, so a field that
  appears without a comment change, a page change or a print ending -- a conditionally shown section -- is not marked
  until the layer next renders.
- **The host holds the panel.** `ReviewContents` is only what the panel shows; the report viewer's one side panel holds
  it, and opening another panel replaces it.
- **Mount the layer only where markers belong.** It draws whatever the controller says, in any mode; the host decides
  it does not belong on a `"viewable"` form.

## Tests

`yarn test` runs under `jsdom`, since the controller extends core's `Controller` and so loads the barrel. The
controller tests use a real `ControllerManager` with a **fake form** carrying only `mode`, `getPages` (one page, whose
`getFields` answers a real field per placement, locked where `lockedFields` says), `getPagesFor`
and `getFieldPlacements` (built in [test/fixtures/review-form.ts](test/fixtures/review-form.ts) -- reviewable, in review,
a user set and the role `"reviewer"` unless a test says otherwise -- with placements
whose definitions carry only names and titles), so the shared-section and section-collection rules are tested through
`locateField` and `getNavigationTarget` -- no real form tree is needed, because the walk over one lives in core, where it is tested against the shared fixtures.

The component tests are `.ts` files that render through `createElement` and [test/fixtures/mount.ts](test/fixtures/mount.ts),
which mounts into a container attached to the document (a portal, and `getFieldControl`, need that), and provides
`click` and `type` -- React ignores a value set straight on a text area, so `type` goes through the native setter. The
layer tests draw a plain `div` carrying `data-field-id` for each field, standing in for core's controls.
