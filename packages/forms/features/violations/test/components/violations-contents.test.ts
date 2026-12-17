// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext, FormModel } from "@forms/core";

import { ViolationsContents } from "../../src/components/violations-contents";
import { IViolation } from "../../src/models/violation";
import { IViolationService, ViolationService } from "../../src/services";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { createBinding, createFakeForm } from "../fixtures/fake-form";

const violations: ReadonlyArray<IViolation> = [
    { id: "speeding", code: "56-5-1520", description: "Speeding" },
    { id: "no-license", code: "56-1-20", description: "Driving without a licence" }
];

/** Mounts the contents, as a panel does when it opens, with the list request held until the test answers it. */
function mountLoading(form: FormModel<any>, controllers: ControllerManager = new ControllerManager(), hasBinding = true) {
    controllers.loadForm(form);

    // the list is loaded when the panel opens, so the request is held until the test resolves it inside an act
    let release!: () => void;
    let fail!: () => void;
    const apply = vi.fn((..._: Array<unknown>) => Promise.resolve());
    const onClose = vi.fn();
    const onError = vi.fn();
    const catalogItem = fakeCatalogItem();
    const violationService = new ViolationService();
    if (hasBinding) {
        violationService.registerViolations(catalogItem, createBinding(apply));
    }
    const getViolations = vi.spyOn(violationService, "getViolations").mockImplementation(() => new Promise<ReadonlyArray<IViolation>>((resolve, reject) => {
        release = () => resolve(violations);
        fail = () => reject(new Error("offline"));
    }));
    const services = createServices(registration => registration.registerInstance(IViolationService, violationService));
    const { container } = mount(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ViolationsContents, { catalogItem, onClose, onError }))));

    const settle = async (answer: () => void): Promise<void> => { await act(async () => { answer(); await Promise.resolve(); await Promise.resolve(); }); };

    return {
        add: () => container.querySelector<HTMLButtonElement>("#violations-add-button")!,
        apply,
        container,
        controllers,
        getViolations,
        onClose,
        onError,
        fail: () => settle(fail),
        release: () => settle(release),
        settle: () => settle(() => undefined)
    };
}

/** Mounts the contents, as a panel does when it opens, with the list loaded and the first violation ticked. */
async function mountWithATick(form: FormModel<any>, controllers: ControllerManager = new ControllerManager()) {
    const mounted = mountLoading(form, controllers);

    await mounted.release();
    act(() => mounted.container.querySelector<HTMLElement>("#violation-speeding")!.click());

    return mounted;
}

describe("ViolationsContents", () => {
    describe("while its list loads", () => {
        it("shows a spinner under its title, with no list and no Add, until the list arrives", async () => {
            const { add, container, release } = mountLoading(createFakeForm());

            expect(container.querySelector("h5")!.textContent).toBe("Violations");
            expect(container.querySelector(".btn-close")).not.toBeNull();
            expect(container.querySelector(".spinner-border")).not.toBeNull();
            expect(container.textContent).toContain("Loading violations...");
            expect(add()).toBeNull();

            await release();

            expect(container.querySelector(".spinner-border")).toBeNull();
            expect(container.querySelector("#violation-speeding")).not.toBeNull();
            expect(add()).not.toBeNull();
        });

        it("stops spinning and says so when the list cannot be loaded, leaving it empty", async () => {
            const { add, container, fail, onError } = mountLoading(createFakeForm());

            await fail();

            expect(container.querySelector(".spinner-border")).toBeNull();
            expect(onError).toHaveBeenCalledWith("The violations could not be loaded.");
            expect(add()).not.toBeNull();
        });

        it("asks for nothing on a form with no violation binding", async () => {
            const { container, getViolations, settle } = mountLoading(createFakeForm(), new ControllerManager(), false);

            await settle();

            expect(getViolations).not.toHaveBeenCalled();
            expect(container.querySelector(".spinner-border")).toBeNull();
        });
    });

    it("hands the ticked violations to the binding when Add is clicked, while the form is open", async () => {
        const { add, apply, onError } = await mountWithATick(createFakeForm());

        await act(async () => add().click());

        expect(apply).toHaveBeenCalledTimes(1);
        expect(apply.mock.calls[0][1]).toEqual([violations[0]]);
        expect(onError).not.toHaveBeenCalled();
    });

    it("closes its panel once the ticked violations are added", async () => {
        const { add, onClose } = await mountWithATick(createFakeForm());

        await act(async () => add().click());

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("closes its panel from its own close button", async () => {
        const { container, onClose } = await mountWithATick(createFakeForm());

        act(() => container.querySelector<HTMLElement>(".btn-close")!.click());

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("leaves its panel open when adding fails", async () => {
        const { add, onClose } = await mountWithATick(createFakeForm({ mode: "viewable" }));

        await act(async () => add().click());

        expect(onClose).not.toHaveBeenCalled();
    });

    it("refuses to add once the form has closed its violations while the panel was open, and says so", async () => {
        const { add, apply, controllers, onError } = await mountWithATick(createFakeForm());

        act(() => controllers.getFormController().update({ update: () => createFakeForm({ lockedPageSets: ["citation"] }) }));
        await act(async () => add().click());

        expect(apply).not.toHaveBeenCalled();
        expect(onError).toHaveBeenCalledWith("The violations cannot be changed on this form.");
    });

    it("refuses once the form is no longer editable, as it does for a locked page set", async () => {
        const { add, apply, controllers, onError } = await mountWithATick(createFakeForm());

        act(() => controllers.getFormController().update({ update: () => createFakeForm({ mode: "viewable" }) }));
        await act(async () => add().click());

        expect(apply).not.toHaveBeenCalled();
        expect(onError).toHaveBeenCalledTimes(1);
    });

    describe("favorites", () => {
        it("shows a violation already favorited in the user's preferences as starred", async () => {
            const controllers = new ControllerManager();
            controllers.setPreferences({ violationFavorites: { list: ["no-license"] } });

            const { container } = await mountWithATick(createFakeForm(), controllers);

            expect(container.querySelector("#violation-favorite-no-license")!.className).toContain("bi-star-fill");
            expect(container.querySelector("#violation-favorite-speeding")!.className).not.toContain("bi-star-fill");
        });

        it("adds a violation to the user's preferences when its star is clicked", async () => {
            const { container, controllers } = await mountWithATick(createFakeForm());

            act(() => container.querySelector<HTMLElement>("#violation-favorite-no-license")!.click());

            expect(controllers.preferences).toEqual({ violationFavorites: { list: ["no-license"] } });
        });

        it("fills the star in immediately, on the same click that favorites it", async () => {
            const { container } = await mountWithATick(createFakeForm());
            const star = container.querySelector<HTMLElement>("#violation-favorite-no-license")!;

            expect(star.className).not.toContain("bi-star-fill");
            act(() => star.click());

            expect(star.className).toContain("bi-star-fill");
        });

        it("removes a violation from the user's preferences when its star is clicked again", async () => {
            const controllers = new ControllerManager();
            controllers.setPreferences({ violationFavorites: { list: ["no-license"] } });

            const { container } = await mountWithATick(createFakeForm(), controllers);
            act(() => container.querySelector<HTMLElement>("#violation-favorite-no-license")!.click());

            expect(controllers.preferences).toEqual({ violationFavorites: { list: [] } });
        });

        it("leaves another list's favorites untouched", async () => {
            const controllers = new ControllerManager();
            controllers.setPreferences({ violationFavorites: { "another-list": ["some-other-id"] } });

            const { container } = await mountWithATick(createFakeForm(), controllers);
            act(() => container.querySelector<HTMLElement>("#violation-favorite-no-license")!.click());

            expect(controllers.preferences).toEqual({ violationFavorites: { "another-list": ["some-other-id"], list: ["no-license"] } });
        });

        it("sorts a favorited violation ahead of the rest of the list", async () => {
            const controllers = new ControllerManager();
            // no-license is the second violation in the unfiltered list, so this is only true once it is favorited
            controllers.setPreferences({ violationFavorites: { list: ["no-license"] } });

            const { container } = await mountWithATick(createFakeForm(), controllers);
            const ids = [...container.querySelectorAll("#violation-list .list-group-item")].map(item => item.id.replace("violation-", ""));

            expect(ids[0]).toBe("no-license");
        });

        it("does not toggle the violation itself when its star is clicked", async () => {
            const { add, apply, container } = await mountWithATick(createFakeForm());

            act(() => container.querySelector<HTMLElement>("#violation-favorite-no-license")!.click());
            await act(async () => add().click());

            // only the row already ticked before the star was clicked was applied
            expect(apply.mock.calls[0][1]).toEqual([violations[0]]);
        });
    });
});
