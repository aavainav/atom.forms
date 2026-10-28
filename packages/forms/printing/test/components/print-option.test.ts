import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, IModalOptions, ControllerManagerContext } from "@forms/core";

import { PrintDialog } from "../../src/components/print-dialog";
import { PrintOption } from "../../src/components/print-option";
import { IPrintProfile } from "../../src/models/print-profile";
import { IPrintRequest, IPrintService, PrintService } from "../../src/services";
import { catalogItem } from "../fixtures/catalog-item";

const item = catalogItem("Fake Citation", "citation-page");
const courtCopy: IPrintProfile = { id: "court", name: "Court copy", layout: "side-by-side", pages: ["citation-page"] };
const violatorCopy: IPrintProfile = { id: "violator", name: "Violator copy", pages: ["citation-page"] };

/** Mounts the option over a print service offering the copies given, and opens its dialog. */
function open(profiles: ReadonlyArray<IPrintProfile> = [courtCopy, violatorCopy], print = vi.fn(async () => undefined)) {
    const controllers = new ControllerManager();
    const onError = vi.fn();
    const showModal = vi.fn<(options: IModalOptions) => void>();
    const printService = new PrintService({});
    printService.registerProfiles(item, profiles);
    // printing drives the browser's own print dialog, which a test has not got
    vi.spyOn(printService, "print").mockImplementation(print);
    const services = createServices(registration => registration.registerInstance(IPrintService, printService));
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services },
        createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(PrintOption, { tooltipPlacement: "bottom", catalogItem: item, title: "Print", showModal, onError }))));

    act(() => container.querySelector<HTMLElement>("#print-button")!.click());

    const options = showModal.mock.calls[0][0];
    const contentProps = options.contentProps as { initial: IPrintRequest; onChange: (request: IPrintRequest) => void };
    const action = (title: string) => options.actions!.find(candidate => candidate.title === title)!;

    return { action, contentProps, controllers, onError, options, print };
}

describe("PrintOption", () => {
    it("opens the print dialog over the copies the form publishes", () => {
        const { contentProps, options } = open();

        expect(options.title).toBe("Print report");
        expect(options.content).toBe(PrintDialog);
        expect((options.contentProps as { profiles: ReadonlyArray<IPrintProfile> }).profiles).toEqual([courtCopy, violatorCopy]);
        expect(contentProps.initial).toEqual({ profileId: "court", layout: "side-by-side" });
    });

    it("prints the first copy in its own layout when nothing is changed", async () => {
        const { action, controllers, print } = open();

        await action("Print").invoke();

        expect(print).toHaveBeenCalledWith(controllers, item, { profileId: "court", layout: "side-by-side" });
    });

    it("prints what was picked in the dialog", async () => {
        const { action, contentProps, print } = open();

        contentProps.onChange({ profileId: "violator", layout: "top-down" });
        await action("Print").invoke();

        expect(print).toHaveBeenCalledWith(expect.anything(), item, { profileId: "violator", layout: "top-down" });
    });

    it("prints nothing when the dialog is cancelled", async () => {
        const { action, print } = open();

        await action("Cancel").invoke();

        expect(print).not.toHaveBeenCalled();
    });

    it("says why when the report cannot be printed", async () => {
        const { action, onError } = open(undefined, vi.fn(async () => { throw new Error("No printer."); }));

        await action("Print").invoke();
        await vi.waitFor(() => expect(onError).toHaveBeenCalledWith("No printer."));
    });
});
