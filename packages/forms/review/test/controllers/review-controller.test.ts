import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IControllerManager, ControllerActivity } from "@forms/core";

import { IReviewComment } from "../../src/models/review-comment";
import { assistant, firstName, lastName, osei, person, personPage, placement, report, review, rivera, vehicle } from "../fixtures/review-form";

const now = 1_700_000_000_000;

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
});

afterEach(() => {
    vi.useRealTimers();
});

describe("ReviewController", () => {
    describe("canComment", () => {
        it.each([
            ["editable", false],
            ["reviewable", true],
            ["viewable", false]
        ] as const)("is decided by the form's mode while it is in review: %s is %s", (mode, expected) => {
            expect(review({ mode }).controller.canComment).toBe(expected);
        });

        it.each([
            ["draft", false],
            ["inProgress", false],
            ["inReview", true],
            ["rejected", false],
            ["approved", false]
        ] as const)("is decided by the form's status while it is reviewable: %s is %s", (status, expected) => {
            expect(review({ status }).controller.canComment).toBe(expected);
        });

        it("follows the report out of review", () => {
            const { controller, controllers } = review();

            controllers.getFormController().setForm(controllers.getFormController().form.setStatus("rejected"));

            expect(controller.canComment).toBe(false);
        });

        it("is false until a user has been set, even on a reviewable form in review", () => {
            const { controller, controllers } = review({ user: null });

            expect(controller.canComment).toBe(false);

            controllers.setUser(rivera);

            expect(controller.canComment).toBe(true);
        });
    });

    describe("canCommentOnField", () => {
        it("is false on a field locked in itself, and follows canComment on the rest", () => {
            const { controller } = review({ lockedFields: ["field-1"] });

            expect(controller.canCommentOnField("field-1")).toBe(false);
            expect(controller.canCommentOnField("field-2")).toBe(true);
        });

        it("is false on every field while nobody can comment", () => {
            expect(review({ mode: "editable" }).controller.canCommentOnField("field-2")).toBe(false);
        });

        /** Every field is closed while the form is reviewable, so only a lock of the field's own counts. */
        it("is not stopped by the mode closing every field", () => {
            const { controller, controllers } = review();
            const field = controllers.getFormController().locator.getField("field-2")!;

            vi.spyOn(controllers.getFormController().locator, "getField").mockReturnValue(field.setDisabled("mode", true));

            expect(controller.canCommentOnField("field-2")).toBe(true);
        });
    });

    describe("canResolve", () => {
        it.each([
            ["editable", true],
            ["reviewable", true],
            ["viewable", false]
        ] as const)("is decided by the form's mode: %s is %s", (mode, expected) => {
            expect(review({ mode }).controller.canResolve).toBe(expected);
        });
    });

    describe("canSeeSuggestions", () => {
        it.each([
            ["reviewer", true],
            ["author", false],
            ["viewer", false]
        ] as const)("is decided by how the user stands to the report: %s is %s", (role, expected) => {
            expect(review({ role }).controller.canSeeSuggestions).toBe(expected);
        });
    });

    describe("suggest", () => {
        it("adds each suggestion by the author it is given, open, in one change", () => {
            const { controller, getChanges } = review();

            controller.suggest(assistant, [{ target: firstName, text: "The date reads after the crash." }, { target: report, text: "No narrative." }]);

            expect(controller.comments).toMatchObject([
                { at: now, author: assistant, isResolved: false, source: "assistant", target: firstName, text: "The date reads after the crash." },
                { at: now, author: assistant, isResolved: false, source: "assistant", target: report, text: "No narrative." }
            ]);
            expect(getChanges()).toBe(1);
        });

        it("replaces the open suggestions, keeping the dismissed ones and the reviewers' comments", () => {
            const { controller } = review();
            const comment = controller.add(firstName, "Wrong date.");
            controller.suggest(assistant, [{ target: firstName, text: "Dismissed." }, { target: lastName, text: "Still open." }]);
            const dismissed = controller.comments[1];
            controller.setResolved(dismissed.id, true);

            controller.suggest(assistant, [{ target: report, text: "Second reading." }]);

            expect(controller.comments.map(each => each.text)).toEqual([comment.text, "Dismissed.", "Second reading."]);
        });

        /** A locked box can still be wrong, so the assistant may point at it. */
        it("lands on a locked field", () => {
            const { controller } = review({ lockedFields: ["field-1"] });

            controller.suggest(assistant, [{ target: firstName, text: "The date reads after the crash." }]);

            expect(controller.getFieldComments("field-1")).toHaveLength(1);
        });

        it("needs no user, since the suggestions are the author's it is given", () => {
            const { controller } = review({ user: null });

            controller.suggest(assistant, [{ target: report, text: "No narrative." }]);

            expect(controller.comments).toHaveLength(1);
        });

        it("refuses while the form is not in review", () => {
            expect(() => review({ status: "approved" }).controller.suggest(assistant, []))
                .toThrowError("Suggestions can only be added while the form is reviewable and in review.");
        });
    });

    describe("open counts", () => {
        it("counts only the reviewers' open comments as open, and the assistant's apart", () => {
            const { controller } = review();
            controller.add(firstName, "Wrong date.");
            controller.suggest(assistant, [{ target: firstName, text: "One." }, { target: lastName, text: "Two." }]);
            controller.setResolved(controller.comments[2].id, true);

            expect(controller.openCount).toBe(1);
            expect(controller.openSuggestionCount).toBe(1);
        });
    });

    describe("add", () => {
        it("stamps a comment with its author, the time and an id, and appends it", () => {
            const { controller, getChanges } = review();

            const comment = controller.add(firstName, "  Wrong date.  ");

            expect(comment).toMatchObject({ at: now, author: rivera, isResolved: false, source: "reviewer", target: firstName, text: "Wrong date." });
            expect(comment.id).toBeTruthy();
            expect(controller.comments).toEqual([comment]);
            expect(getChanges()).toBe(1);
        });

        it("keeps everything known about the user on the comment, not only their name", () => {
            const { author } = review().controller.add(firstName, "Wrong date.");

            expect(author).toEqual({ agency: "Riverside Police Department", badgeId: "4471", id: "4471", name: "Sgt. Rivera", rank: "Sergeant" });
        });

        it("refuses while the form is not reviewable", () => {
            expect(() => review({ mode: "editable" }).controller.add(firstName, "Wrong date."))
                .toThrowError("Comments can only be added while the form is reviewable and in review.");
        });

        it("refuses while the form is not in review", () => {
            expect(() => review({ status: "draft" }).controller.add(firstName, "Wrong date."))
                .toThrowError("Comments can only be added while the form is reviewable and in review.");
        });

        it("refuses until a user has been set", () => {
            expect(() => review({ user: null }).controller.add(firstName, "Wrong date."))
                .toThrowError("A user must be set before comments can be added.");
        });

        it("refuses a comment with no text", () => {
            expect(() => review().controller.add(firstName, "   ")).toThrowError("A comment needs some text.");
        });

        it("refuses a comment on a locked field", () => {
            expect(() => review({ lockedFields: ["field-1"] }).controller.add(firstName, "Wrong date."))
                .toThrowError("A comment can't be added on a locked field.");
        });

        it("takes a comment on the section or page holding a locked field", () => {
            const { controller } = review({ lockedFields: ["field-1"] });

            controller.add(person, "Check the person.");
            controller.add(personPage, "Check the page.");

            expect(controller.comments).toHaveLength(2);
        });
    });

    describe("getComments", () => {
        it("gets the comments made on exactly the target, not those beneath it", () => {
            const { controller } = review();
            const onField = controller.add(firstName, "Field.");
            controller.add(person, "Section.");
            controller.add(report, "Report.");

            expect(controller.getComments(firstName)).toEqual([onField]);
            expect(controller.getComments(lastName)).toEqual([]);
        });

        /** Every row of a section collection shares one field name and one section name, so the ordinal is the only thing telling them apart. */
        it("keeps a section collection's repeated instances apart, so a comment on one does not show on another", () => {
            const { controller } = review({
                placements: new Map([
                    ["row-1", placement("first-name", { isCollection: true, sectionOrdinal: 0 })],
                    ["row-2", placement("first-name", { isCollection: true, sectionOrdinal: 1 })]
                ])
            });

            const onRowOne = controller.add(controller.locateField("row-1")!, "Check this row.");

            expect(controller.getFieldComments("row-1")).toEqual([onRowOne]);
            expect(controller.getFieldComments("row-2")).toEqual([]);
        });

        it("gets the assistant's suggestions for a reviewer, beside the comments", () => {
            const { controller } = review();
            const comment = controller.add(firstName, "Wrong date.");
            controller.suggest(assistant, [{ target: firstName, text: "The date reads after the crash." }]);

            expect(controller.getComments(firstName).map(each => each.text)).toEqual([comment.text, "The date reads after the crash."]);
        });

        it("leaves the assistant's suggestions out for anyone else reading the report", () => {
            const { controller, controllers } = review();
            const comment = controller.add(firstName, "Wrong date.");
            controller.suggest(assistant, [{ target: firstName, text: "The date reads after the crash." }]);

            controllers.setRole("author");

            expect(controller.getComments(firstName)).toEqual([comment]);
            expect(controller.getFieldComments("field-1")).toEqual([comment]);
        });
    });

    describe("setResolved", () => {
        it("marks a comment resolved, and open again, raising a change each time", () => {
            const { controller, getChanges } = review();
            const { id } = controller.add(firstName, "Wrong date.");

            controller.setResolved(id, true);

            expect(controller.comments[0].isResolved).toBe(true);
            expect(controller.openCount).toBe(0);

            controller.setResolved(id, false);

            expect(controller.openCount).toBe(1);
            expect(getChanges()).toBe(3);
        });

        it("does nothing for a comment it does not hold", () => {
            const { controller, getChanges } = review();

            controller.setResolved("missing", true);

            expect(getChanges()).toBe(0);
        });

        it("lets the officer resolve a comment while the form is editable", () => {
            const { controller } = review({ mode: "editable" });
            controller.load([{ at: 1, author: osei, id: "held-1", isResolved: false, source: "reviewer", target: firstName, text: "Wrong date." }]);

            controller.setResolved("held-1", true);

            expect(controller.openCount).toBe(0);
        });

        it("refuses while the form is viewable", () => {
            const { controller } = review({ mode: "viewable" });
            controller.load([{ at: 1, author: osei, id: "held-1", isResolved: false, source: "reviewer", target: firstName, text: "Wrong date." }]);

            expect(() => controller.setResolved("held-1", true)).toThrowError("Comments cannot be resolved or reopened while the form is viewable.");
            expect(controller.openCount).toBe(1);
        });
    });

    describe("activity", () => {
        function collect(controllers: IControllerManager): Array<ControllerActivity> {
            const reported: Array<ControllerActivity> = [];
            controllers.onActivity(args => {
                if (!("form" in args)) {
                    reported.push(args.activity);
                }
            });

            return reported;
        }

        it("reports a comment added, naming where", () => {
            const { controller, controllers } = review();
            const reported = collect(controllers);

            const { id } = controller.add(firstName, "Wrong date.");

            expect(reported).toEqual([{ kind: "comment-added", commentId: id, target: "Person > Person details > First name" }]);
        });

        it("reports a comment resolved, and then reopened", () => {
            const { controller, controllers } = review();
            const { id } = controller.add(person, "Section.");
            const reported = collect(controllers);

            controller.setResolved(id, true);
            controller.setResolved(id, false);

            expect(reported).toEqual([
                { kind: "comment-resolved", commentId: id, target: "Person > Person details" },
                { kind: "comment-reopened", commentId: id, target: "Person > Person details" }
            ]);
        });

        it("reports nothing when a comment is already as asked", () => {
            const { controller, controllers } = review();
            const { id } = controller.add(firstName, "Wrong date.");
            const reported = collect(controllers);

            controller.setResolved(id, false);

            expect(reported).toEqual([]);
        });

        it("reports nothing for a comment it does not hold", () => {
            const { controller, controllers } = review();
            const reported = collect(controllers);

            controller.setResolved("missing", true);

            expect(reported).toEqual([]);
        });

        it("reports nothing for the assistant's suggestions, which the user didn't write", () => {
            const { controller, controllers } = review();
            const reported = collect(controllers);

            controller.suggest(assistant, [{ target: firstName, text: "The date reads after the crash." }]);

            expect(reported).toEqual([]);
        });

        it("reports nothing when the host loads its comments", () => {
            const { controller, controllers } = review();
            const reported = collect(controllers);

            controller.load([{ at: 1, author: osei, id: "held-1", isResolved: false, source: "reviewer", target: firstName, text: "Wrong date." }]);

            expect(reported).toEqual([]);
        });
    });

    describe("getFieldComments", () => {
        it("gets the comments made on the field a control draws, and no others", () => {
            const { controller } = review();
            const onField = controller.add(firstName, "Field.");
            controller.add(lastName, "Another field.");
            controller.add(person, "Section.");

            expect(controller.getFieldComments("field-1")).toEqual([onField]);
        });

        it("gets nothing for an id no field carries", () => {
            expect(review().controller.getFieldComments("missing")).toEqual([]);
        });
    });

    describe("describeTarget", () => {
        it("names the whole form the report", () => {
            expect(review().controller.describeTarget(report)).toBe("Report");
        });

        it("names a page, a section or a field by the titles the form gives them, outermost first", () => {
            const { controller } = review();

            expect(controller.describeTarget(personPage)).toBe("Person");
            expect(controller.describeTarget(person)).toBe("Person > Person details");
            expect(controller.describeTarget(firstName)).toBe("Person > Person details > First name");
        });

        it("says which of a repeating page's pages a target is on", () => {
            const { controller } = review({
                pageCount: 2,
                placements: new Map([["field-1", placement("first-name", { pageId: "page-2", pageOrdinal: 1 })]])
            });

            expect(controller.describeTarget({ level: "page", page: "person-page", pageOrdinal: 1 })).toBe("Person 2");
            expect(controller.describeTarget({ field: "first-name", level: "field", page: "person-page", pageOrdinal: 1, section: "person", sectionOrdinal: 0 }))
                .toBe("Person 2 > Person details > First name");
        });

        it("does not number a shared section, which is the same on every page", () => {
            const { controller } = review({
                pageCount: 2,
                placements: new Map([["field-1", placement("first-name", { isShared: true })]])
            });

            expect(controller.describeTarget(firstName)).toBe("Person > Person details > First name");
        });

        it("says which of a section collection's repeated instances a target is in", () => {
            const { controller } = review({
                placements: new Map([["field-1", placement("first-name", { isCollection: true, sectionOrdinal: 1 })]])
            });

            expect(controller.describeTarget({ level: "section", page: "person-page", pageOrdinal: 0, section: "person", sectionOrdinal: 1 })).toBe("Person > Person details 2");
            expect(controller.describeTarget({ field: "first-name", level: "field", page: "person-page", pageOrdinal: 0, section: "person", sectionOrdinal: 1 }))
                .toBe("Person > Person details 2 > First name");
        });

        it("does not number an ordinary section, which never repeats within its page", () => {
            const { controller } = review({
                placements: new Map([["field-1", placement("first-name")]])
            });

            expect(controller.describeTarget(firstName)).toBe("Person > Person details > First name");
        });

        it("falls back to the names a comment was made with when its definitions have gone", () => {
            const { controller } = review();

            expect(controller.describeTarget({ field: "gone", level: "field", page: "person-page", pageOrdinal: 0, section: "person", sectionOrdinal: 0 })).toBe("person-page > person > gone");
            expect(controller.describeTarget({ level: "page", page: "removed-page", pageOrdinal: 0 })).toBe("removed-page");
        });
    });

    describe("load", () => {
        it("replaces the comments with the host's, and raises a change", () => {
            const { controller, getChanges } = review();
            const held: IReviewComment = { at: 1, author: osei, id: "held-1", isResolved: true, source: "reviewer", target: report, text: "Approved once fixed." };

            controller.add(firstName, "Wrong date.");
            controller.load([held]);

            expect(controller.comments).toEqual([held]);
            expect(controller.openCount).toBe(0);
            expect(getChanges()).toBe(2);
        });

        it("raises nothing when handed the comments it already holds", () => {
            const { controller, getChanges } = review();
            const held: ReadonlyArray<IReviewComment> = [{ at: 1, author: osei, id: "held-1", isResolved: true, source: "reviewer", target: report, text: "Approved once fixed." }];

            controller.load(held);
            controller.load(held);

            expect(getChanges()).toBe(1);
        });
    });

    describe("session snapshots", () => {
        it("keeps nothing while there are no comments", () => {
            expect(review().controller.snapshot()).toBeUndefined();
        });

        it("keeps the comments as the user left them, the same array the controller holds", () => {
            const { controller } = review();
            controller.add(firstName, "Wrong date.");

            expect(controller.snapshot()).toBe(controller.comments);
        });

        it("puts the comments it kept back in place of those loaded, and raises a change", () => {
            const { controller, getChanges } = review();
            const kept: IReviewComment = { at: 1, author: osei, id: "kept-1", isResolved: false, source: "reviewer", target: report, text: "Needs a narrative." };

            controller.restore([kept]);

            expect(controller.comments).toEqual([kept]);
            expect(getChanges()).toBe(1);
        });
    });

    describe("locateField", () => {
        it("gets the field target for a field's id", () => {
            expect(review().controller.locateField("field-2")).toEqual(lastName);
        });

        it("answers undefined for an id no field carries", () => {
            expect(review().controller.locateField("missing")).toBeUndefined();
        });

        /** A shared section holds the same values on every page, so a comment on it is about all of them. */
        it("counts a shared section's field as on the first page", () => {
            const { controller } = review({ placements: new Map([["field-1", placement("first-name", { isShared: true, pageId: "page-3", pageOrdinal: 2 })]]) });

            expect(controller.locateField("field-1")).toEqual({ ...firstName, pageOrdinal: 0 });
        });

        it("carries a section collection's ordinal straight through", () => {
            const { controller } = review({ placements: new Map([["field-1", placement("first-name", { isCollection: true, sectionOrdinal: 2 })]]) });

            expect(controller.locateField("field-1")).toEqual({ ...firstName, sectionOrdinal: 2 });
        });
    });

    describe("getNavigationTarget", () => {
        it("finds the page and field a field's comment is about", () => {
            expect(review().controller.getNavigationTarget(lastName)).toEqual({ fieldId: "field-2", pageId: "page-1" });
        });

        it("sends a section or a page to its first field", () => {
            const { controller } = review();

            expect(controller.getNavigationTarget(vehicle)).toEqual({ fieldId: "field-3", pageId: "page-1" });
            expect(controller.getNavigationTarget(personPage)).toEqual({ fieldId: "field-1", pageId: "page-1" });
        });

        it("finds a shared section on its first page, but its page by the page's own ordinal", () => {
            const { controller } = review({ placements: new Map([["field-1", placement("first-name", { isShared: true, pageId: "page-3", pageOrdinal: 2 })]]) });

            expect(controller.getNavigationTarget(person)).toEqual({ fieldId: "field-1", pageId: "page-3" });
            expect(controller.getNavigationTarget({ level: "page", page: "person-page", pageOrdinal: 2 })).toEqual({ fieldId: "field-1", pageId: "page-3" });
        });

        it("finds a section collection's instance by its ordinal", () => {
            const { controller } = review({ placements: new Map([["field-1", placement("first-name", { isCollection: true, sectionOrdinal: 2 })]]) });

            expect(controller.getNavigationTarget({ level: "section", page: "person-page", pageOrdinal: 0, section: "person", sectionOrdinal: 2 })).toEqual({ fieldId: "field-1", pageId: "page-1" });
            expect(controller.getNavigationTarget(person)).toBeUndefined();
        });

        it("has nowhere to send the whole form", () => {
            expect(review().controller.getNavigationTarget(report)).toBeUndefined();
        });

        it("has nowhere to send a comment whose page has since been removed", () => {
            expect(review().controller.getNavigationTarget({ level: "page", page: "person-page", pageOrdinal: 3 })).toBeUndefined();
        });
    });

    describe("dispose", () => {
        it("lets go of the comments", () => {
            const { controller } = review();
            controller.add(firstName, "Wrong date.");

            controller.dispose();

            expect(controller.comments).toEqual([]);
        });
    });
});
