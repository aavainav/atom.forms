import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { IModalOptions, IPrintCopy, ControllerManager, ControllerManagerContext, FormModel } from "@forms/core";

import { PrintDialog } from "../../src/components/print-dialog";
import { PrintOption } from "../../src/components/print-option";
import { IPrintRequest, IPrintService, PrintService } from "../../src/services";
import { createForm } from "../fixtures/form";

const courtCopy: IPrintCopy = { id: "court", name: "Court copy", layout: "side-by-side", pages: ["citation-page"] };
const violatorCopy: IPrintCopy = { id: "violator", name: "Violator copy", pages: ["citation-page"] };

/** Reports a choice as the dialog does, through the `onChange` the option handed it, failing if it was opened without one. */
function choose(options: IModalOptions, request: IPrintRequest): void {
    const onChange = options.contentProps?.onChange;
    if (typeof onChange !== "function") {
        throw new Error("The dialog was opened without onChange.");
    }

    onChange(request);
}

/** Mounts the option over a form declaring the copies given, and opens its dialog. */
async function open(copies: ReadonlyArray<IPrintCopy> = [courtCopy, violatorCopy], print = vi.fn(async () => undefined)) {
    const controllers = new ControllerManager();
    controllers.loadForm<FormModel<object>>(await createForm("Fake Citation", ["citation-page"], copies));
    const onError = vi.fn();
    const showModal = vi.fn<(options: IModalOptions) => void>();
    const printService = new PrintService({});
    // printing drives the browser's own print dialog, which a test has not got
    vi.spyOn(printService, "print").mockImplementation(print);
    const services = createServices(registration => registration.registerInstance(IPrintService, printService));
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services },
        createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(PrintOption, { tooltipPlacement: "bottom", title: "Print", showModal, onError }))));
    const click = () => act(() => container.querySelector<HTMLElement>("#print-button")!.click());

    click();

    const options = showModal.mock.calls[0][0];
    const action = (title: string) => options.actions!.find(candidate => candidate.title === title)!;

    return { action, click, controllers, onError, options, print, showModal };
}

describe("PrintOption", () => {
    it("opens the print dialog over the copies the form declares", async () => {
        const { options } = await open();

        expect(options.title).toBe("Print report");
        expect(options.content).toBe(PrintDialog);
        expect(options.contentProps?.copies).toEqual([courtCopy, violatorCopy]);
        expect(options.contentProps?.initial).toEqual({ copyId: "court", layout: "side-by-side" });
    });

    /** The copies are read as the dialog opens, so a form swapped in since offers its own. */
    it("offers the copies of the form showing as the dialog opens", async () => {
        const personCopy: IPrintCopy = { id: "person", name: "Person's copy", pages: ["warning-page"] };
        const { click, controllers, showModal } = await open();

        controllers.getFormController().setForm(await createForm("Fake Warning", ["warning-page"], [personCopy]));
        click();

        expect(showModal.mock.calls[1][0].contentProps?.copies).toEqual([personCopy]);
    });

    it("prints the first copy in its own layout when nothing is changed", async () => {
        const { action, controllers, print } = await open();

        await action("Print").invoke();

        expect(print).toHaveBeenCalledWith(controllers, { copyId: "court", layout: "side-by-side" });
    });

    it("prints what was picked in the dialog", async () => {
        const { action, options, print } = await open();

        choose(options, { copyId: "violator", layout: "top-down" });
        await action("Print").invoke();

        expect(print).toHaveBeenCalledWith(expect.anything(), { copyId: "violator", layout: "top-down" });
    });

    it("prints nothing when the dialog is cancelled", async () => {
        const { action, print } = await open();

        await action("Cancel").invoke();

        expect(print).not.toHaveBeenCalled();
    });

    it("says why when the report cannot be printed", async () => {
        const { action, onError } = await open(undefined, vi.fn(async () => { throw new Error("No printer."); }));

        await action("Print").invoke();
        await vi.waitFor(() => expect(onError).toHaveBeenCalledWith("No printer."));
    });
});
