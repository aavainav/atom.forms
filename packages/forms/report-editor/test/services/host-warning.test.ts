import { describe, expect, it, vi } from "vitest";

import { HostWarningService } from "../../src/services/host-warning";
import { IReportEditorDataManager } from "../../src/services/report-editor";
import { IReportEditorSetupOptions } from "../../src/setup";
import { dataManagerWith } from "../fixtures/data-manager";

/** A data manager with the stores named left out, as only plain JavaScript can leave them; the rest are given as null. */
function leavingOut(...stores: ReadonlyArray<keyof IReportEditorDataManager>): IReportEditorDataManager<any> {
    return Object.assign(dataManagerWith({}), Object.fromEntries(stores.map(store => [store, undefined])));
}

/** The setup's options with those named left out, as only plain JavaScript can leave them; the rest are given as none. */
function setupLeavingOut(...options: ReadonlyArray<keyof IReportEditorSetupOptions>): IReportEditorSetupOptions {
    return Object.assign({ assistant: null, editors: [], forms: [], recognizer: null }, Object.fromEntries(options.map(option => [option, undefined])));
}

/** What the console was told, one line for each warning. */
function warnings(): () => ReadonlyArray<string> {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    return () => warn.mock.calls.map(call => String(call[0]));
}

describe("HostWarningService", () => {
    it("warns of each store the data manager leaves out, naming it and saying to pass null", () => {
        const warned = warnings();

        new HostWarningService().checkDataManager(leavingOut("numbers", "snapshots"));

        expect(warned()).toEqual([
            "@forms/report-editor: the data manager leaves out \"numbers\" (numbers the host deals, such as a ticket number). Pass null if the host has none.",
            "@forms/report-editor: the data manager leaves out \"snapshots\" (resuming a report as the user left it). Pass null if the host has none."
        ]);
    });

    it("says nothing of a store given as null, or given", () => {
        const warned = warnings();

        new HostWarningService().checkDataManager(dataManagerWith({ numbers: { assign: async () => "T-41" } }));

        expect(warned()).toEqual([]);
    });

    it("warns of a store once, however many reports load", () => {
        const warned = warnings();
        const service = new HostWarningService();

        service.checkDataManager(leavingOut("preferences"));
        service.checkDataManager(leavingOut("preferences"));

        expect(warned()).toHaveLength(1);
    });

    it("warns of each setup option left out, saying what it is for and how to say there is none", () => {
        const warned = warnings();

        new HostWarningService().checkSetup(setupLeavingOut("assistant", "editors"));

        expect(warned()).toEqual([
            "@forms/report-editor: the setup leaves out \"assistant\" (suggestions on a submitted crash report). Pass null if the host has none.",
            "@forms/report-editor: the setup leaves out \"editors\" (drawing an external field, such as a crash diagram). Pass an empty list if the host has none."
        ]);
    });

    it("says nothing of a setup option given as none", () => {
        const warned = warnings();

        new HostWarningService().checkSetup(setupLeavingOut());

        expect(warned()).toEqual([]);
    });
});
