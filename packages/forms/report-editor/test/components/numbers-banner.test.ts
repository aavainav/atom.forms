import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { ControllerManager, ControllerManagerContext, FormModel } from "@forms/core";

import NumbersBanner from "../../src/components/numbers-banner/numbers-banner";
import { IReportEditorDataManager } from "../../src/services/report-editor";
import { dataManagerWith } from "../fixtures/data-manager";
import { fakeForm } from "../fixtures/fake-form";

interface IMountOptions {
    /** The host's numbers; given unless said otherwise. */
    readonly assignNumber?: IReportEditorDataManager<any>["assignNumber"] | null;
    readonly form?: FormModel<any>;
    /** The labels the form says are waiting for a number. */
    readonly unassigned?: ReadonlyArray<string>;
}

/** Mounts the banner over a fake form in a real controller manager, the form saying which numbers it is waiting for. */
function mount(options: IMountOptions = {}) {
    const { assignNumber = async () => "T-41", unassigned = ["Ticket Number"] } = options;
    const form = options.form ?? fakeForm();
    vi.spyOn(form, "getUnassignedNumbers").mockReturnValue([...unassigned]);

    const controllers = new ControllerManager();
    controllers.loadForm(form);

    const onError = vi.fn();
    const dataManager = dataManagerWith({ assignNumber: assignNumber ?? undefined });
    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(NumbersBanner, { dataManager, onError })));

    return { container, controllers, onError, retry: () => container.querySelector<HTMLButtonElement>("#numbers-banner-retry") };
}

describe("NumbersBanner", () => {
    it("says which number the report is waiting for, and what that stops", () => {
        const { container } = mount();

        expect(container.querySelector(".f-banner--warning")).not.toBeNull();
        expect(container.textContent).toContain("This report has no ticket number yet.");
        expect(container.textContent).toContain("it can't be submitted or issued until it has one");
    });

    it("shows nothing once every number is given", () => {
        expect(mount({ unassigned: [] }).container.innerHTML).toBe("");
    });

    it("shows nothing for a host that numbers nothing", () => {
        expect(mount({ assignNumber: null }).container.innerHTML).toBe("");
    });

    /** Only the officer writing it can do anything about it. */
    it("shows nothing on a report that isn't editable", () => {
        expect(mount({ form: fakeForm({ mode: "viewable" }) }).container.innerHTML).toBe("");
    });

    it("asks for the numbers again on Try again, saying nothing when they come", async () => {
        const { controllers, onError, retry } = mount();
        const fillNumbers = vi.spyOn(controllers.getFormController(), "fillNumbers").mockResolvedValue(true);

        await act(async () => retry()!.click());

        expect(fillNumbers).toHaveBeenCalledOnce();
        expect(onError).not.toHaveBeenCalled();
    });

    it("says so when the host still can't give one", async () => {
        const { controllers, onError, retry } = mount();
        vi.spyOn(controllers.getFormController(), "fillNumbers").mockResolvedValue(false);

        await act(async () => retry()!.click());

        expect(onError).toHaveBeenCalledWith("A number could not be assigned to this report.");
    });

    it("closes Try again while the host is asked", async () => {
        const { controllers, retry } = mount();
        let answer: (isGiven: boolean) => void = () => undefined;
        vi.spyOn(controllers.getFormController(), "fillNumbers").mockReturnValue(new Promise(resolve => { answer = resolve; }));

        act(() => retry()!.click());
        expect(retry()!.disabled).toBe(true);

        await act(async () => answer(false));
        expect(retry()!.disabled).toBe(false);
    });
});
