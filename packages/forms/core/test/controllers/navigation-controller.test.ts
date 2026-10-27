import { describe, expect, it } from "vitest";

import { ActivityEventArgs } from "../../src/controllers/controller-activity";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { INavigationController } from "../../src/controllers/navigation-controller";
import { PageCollection } from "../../src/models/page-collection";
import { addCitationPage, citationPage, createTestForm } from "../fixtures/citation-form";

/** Manages its own controllers, and asks for a navigation controller that no form has to be loaded for. */
function navigation() {
    const manager = new ControllerManager();
    const controller = manager.getController<INavigationController>(INavigationController);

    let changes = 0;
    controller.onChanged(() => { changes += 1; });

    const reported: Array<ActivityEventArgs> = [];
    manager.onActivity(args => reported.push(args));

    return { controller, getChanges: () => changes, reported };
}

const first = { page: "citation", pageOrdinal: 0 };
const second = { page: "citation", pageOrdinal: 1 };

describe("NavigationController", () => {
    /** A jump still waiting was to a page of the report before; the pages showing are reported again by the next. */
    it("drops a pending target when reset, keeping the page showing", () => {
        const { controller } = navigation();
        controller.setActivePage("page-1");
        controller.goTo({ pageId: "page-2" });

        controller.reset();

        expect(controller.target).toBeUndefined();
        expect(controller.activePageId).toBe("page-1");
    });

    describe("setActivePage", () => {
        it("records the page showing, and raises a change", () => {
            const { controller, getChanges } = navigation();

            controller.setActivePage("page-1");

            expect(controller.activePageId).toBe("page-1");
            expect(getChanges()).toBe(1);
        });

        it("raises nothing when the page is the one already showing", () => {
            const { controller, getChanges } = navigation();

            controller.setActivePage("page-1");
            controller.setActivePage("page-1");

            expect(getChanges()).toBe(1);
        });

        it("forgets the page when told none is showing", () => {
            const { controller } = navigation();

            controller.setActivePage("page-1");
            controller.setActivePage(undefined);

            expect(controller.activePageId).toBeUndefined();
        });

        it("is separate from the pending target, which it leaves alone", () => {
            const { controller } = navigation();

            controller.goTo({ fieldId: "field-1", pageId: "page-2" });
            controller.setActivePage("page-1");

            expect(controller.target).toEqual({ fieldId: "field-1", pageId: "page-2" });
        });
    });

    describe("reporting a page coming into view", () => {
        it("reports nothing for the first page shown, which is the one the form opened on", () => {
            const { controller, reported } = navigation();

            controller.setActivePage("page-1", first);

            expect(reported).toEqual([]);
        });

        it("reports a different page, naming it, and reports going back to a page too", () => {
            const { controller, reported } = navigation();

            controller.setActivePage("page-1", first);
            controller.setActivePage("page-2", second);
            controller.setActivePage("page-1", first);

            expect(reported).toEqual([
                { activity: { kind: "page-focused", page: "citation", pageOrdinal: 1 } },
                { activity: { kind: "page-focused", page: "citation", pageOrdinal: 0 } }
            ]);
        });

        it("reports nothing when the page is the one already showing", () => {
            const { controller, reported } = navigation();

            controller.setActivePage("page-1", first);
            controller.setActivePage("page-2", second);
            controller.setActivePage("page-2", second);

            expect(reported).toHaveLength(1);
        });

        /** A print takes the tabs away and gives them back, and the page that returns is not one that came into view. */
        it("reports nothing when the same page comes back after none was showing", () => {
            const { controller, reported } = navigation();

            controller.setActivePage("page-1", first);
            controller.setActivePage("page-2", second);
            controller.setActivePage(undefined);
            controller.setActivePage("page-2", second);

            expect(reported).toHaveLength(1);
        });

        it("counts the first page shown for a different form as the first, and reports nothing for it", () => {
            const { controller, reported } = navigation();

            controller.setActivePage("page-1", { ...first, formId: "form-1" });
            controller.setActivePage("page-2", { ...second, formId: "form-1" });
            controller.setActivePage("page-3", { ...first, formId: "form-2" });
            controller.setActivePage("page-4", { ...second, formId: "form-2" });

            expect(reported).toEqual([
                { activity: { kind: "page-focused", page: "citation", pageOrdinal: 1 } },
                { activity: { kind: "page-focused", page: "citation", pageOrdinal: 1 } }
            ]);
        });

        it("reports nothing when it is not told what the page is", () => {
            const { controller, reported } = navigation();

            controller.setActivePage("page-1");
            controller.setActivePage("page-2");

            expect(reported).toEqual([]);
        });

        it("counts the next page shown as the first again once disposed", () => {
            const { controller, reported } = navigation();
            controller.setActivePage("page-1", first);

            controller.dispose();
            controller.setActivePage("page-2", second);

            expect(reported).toEqual([]);
        });
    });

    it("lets go of the active page when disposed", () => {
        const { controller } = navigation();
        controller.setActivePage("page-1");

        controller.dispose();

        expect(controller.activePageId).toBeUndefined();
    });

    describe("session snapshots", () => {
        it("keeps nothing until it is told what the page showing is", () => {
            const { controller } = navigation();

            controller.setActivePage("page-1");

            expect(controller.snapshot()).toBeUndefined();
        });

        it("keeps the page showing by name and position, not by id", () => {
            const { controller } = navigation();

            controller.setActivePage("page-2", { formId: "form-1", ...second });

            expect(controller.snapshot()).toEqual(second);
        });

        it("keeps the last page shown while a print takes the pages away", () => {
            const { controller } = navigation();

            controller.setActivePage("page-2", { formId: "form-1", ...second });
            controller.setActivePage(undefined);

            expect(controller.snapshot()).toEqual(second);
        });

        it("raises nothing when the page collection reports the same page again after a commit", () => {
            const { controller, getChanges } = navigation();

            controller.setActivePage("page-2", { formId: "form-1", ...second });
            controller.setActivePage("page-2", { formId: "form-1", ...second });

            expect(getChanges()).toBe(1);
        });

        it("forgets the page it kept once disposed", () => {
            const { controller } = navigation();
            controller.setActivePage("page-2", { formId: "form-1", ...second });

            controller.dispose();

            expect(controller.snapshot()).toBeUndefined();
        });

        it("goes back to the page it kept, found again in the form as it is now", async () => {
            const manager = new ControllerManager();
            const form = await addCitationPage(await createTestForm());
            manager.loadForm(form);
            const pageId = form.get<PageCollection>(citationPage).findPageByIndex(1).id;

            manager.getController<INavigationController>(INavigationController).restore(second);

            expect(manager.getController<INavigationController>(INavigationController).target).toEqual({ pageId });
        });

        it("goes nowhere for a page the form no longer has", async () => {
            const manager = new ControllerManager();
            manager.loadForm(await createTestForm());

            manager.getController<INavigationController>(INavigationController).restore(second);

            expect(manager.getController<INavigationController>(INavigationController).target).toBeUndefined();
        });
    });

    describe("the tab order", () => {
        /** The wizard's steps follow the tabs, so a page added or removed has to reach it. */
        it("holds the order the page collection reports, raising a change only when it differs", () => {
            const { controller, getChanges } = navigation();

            controller.setPageIds(["page-1", "page-2"]);
            controller.setPageIds(["page-1", "page-2"]);

            expect(controller.pageIds).toEqual(["page-1", "page-2"]);
            expect(getChanges()).toBe(1);
        });

        it("forgets it when disposed", () => {
            const { controller } = navigation();
            controller.setPageIds(["page-1"]);

            controller.dispose();

            expect(controller.pageIds).toEqual([]);
        });
    });
});
