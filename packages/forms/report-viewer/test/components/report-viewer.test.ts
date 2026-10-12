import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { fakeServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";

import { ReportViewer } from "../../src/components/report-viewer";
import { IReportViewerDataManager, IReportViewerService } from "../../src/services/report-viewer";

// the form it renders once loaded is the report viewer form's own business, and is tested there
vi.mock("../../src/components/report-viewer-form", () => ({ ReportViewerForm: () => null }));

const identity = { name: "Fake Form", version: "1.0" };
const dataManager: IReportViewerDataManager = { read: async () => undefined };

/** Mounts the report viewer over a service that loads nothing in particular, and gives back what it was asked to load. */
async function mount(template?: string) {
    const loadForm = vi.fn(async () => ({}));
    const services = fakeServices([[IReportViewerService, { loadForm }]]);

    mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ReportViewer, { dataManager, identity, role: "author", template })));
    await settle();

    return { loadForm };
}

describe("ReportViewer", () => {
    it("opens the report the host holds when it is given no template", async () => {
        const { loadForm } = await mount();

        expect(loadForm).toHaveBeenCalledTimes(1);
        expect(loadForm).toHaveBeenCalledWith(identity, dataManager, "open", undefined);
    });

    it("starts a new report from the template it is given, in place of opening one", async () => {
        const { loadForm } = await mount("speeding");

        expect(loadForm).toHaveBeenCalledTimes(1);
        expect(loadForm).toHaveBeenCalledWith(identity, dataManager, "new", "speeding");
    });
});
