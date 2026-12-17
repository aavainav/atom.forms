import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, unmountAll } from "@common/testing";
import { ServicesContext } from "@common/react";
import { FormCatalogService } from "@forms/catalog";
import { useControllerManager, IActor, IControllerManager, FormMode, FormModel, ReportRole } from "@forms/core";
import { IAuditController } from "@forms/feature-audit";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { WorkflowService } from "@forms/workflow";

import { ReportProvider } from "../../src/components/report-provider";
import { IInitialForm, IReportEditorService, ReportEditorService } from "../../src/services/report-editor";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";

const rivera: IActor = { id: "4471", name: "Sgt. Rivera" };

/** What a test mounts the provider with. */
interface IMountOptions {
    /** The mode the report is opened in: editable unless said otherwise. */
    readonly mode?: FormMode;
    /** How the user stands to the report: an author unless said otherwise. */
    readonly role?: ReportRole;
    /** Who is using the report, if anyone. */
    readonly user?: IActor;
}

/** A report the controllers can open: the audit records its opening, reading only its identity, its mode and what extracting it gives. */
function fakeReport(mode: FormMode = "editable"): FormModel<any> {
    return fakeForm({
        mode,
        extractData: () => ({ name: "Fake Form", status: "draft", type: "crash", version: "1.0" }),
        getFieldPlacements: () => new Map(),
        getPages: () => [],
        getPagesFor: () => [],
        setMode: next => fakeReport(next)
    });
}

/** The report as it was loaded. */
function loadedReport(): IInitialForm {
    return { catalogItem: fakeCatalogItem(), form: fakeReport(), reason: "open", skippedSettings: [], Component: () => null };
}

/** Mounts the provider over a report, against the real service, with something inside that reads the controllers it is given. */
function mount(options: IMountOptions = {}) {
    const services = createServices(registration => registration.registerInstance(IReportEditorService, new ReportEditorService(new FormCatalogService(), new ValueListService(), new ViolationService(), new WorkflowService())));
    const seen: Array<IControllerManager> = [];

    // reads the controllers as the report editor's contents do
    const Inside = (): null => {
        seen.push(useControllerManager());
        return null;
    };

    const provided = (report: IInitialForm) => createElement(ServicesContext.Provider, { value: services },
        createElement(ReportProvider, { initialForm: report, mode: options.mode ?? "editable", role: options.role ?? "author", user: options.user }, createElement(Inside)));

    const report = loadedReport();
    const mounted = mountElement(provided(report));

    return { report, seen, render: (next: IInitialForm): void => mounted.render(provided(next)) };
}

describe("ReportProvider", () => {
    it("puts the report in controllers it gives everything inside", () => {
        const { report, seen } = mount();

        expect(seen.at(-1)!.getFormController().form).toBe(report.form);
    });

    it("puts it in as the mode the host opens it in", () => {
        expect(mount({ mode: "reviewable" }).seen.at(-1)!.getFormController().form.mode).toBe("reviewable");
    });

    /** The audit records the opening as the report goes in, so they are told first. */
    it("tells the controllers who is using the report, as what, and how it arrived, before it goes in", () => {
        const { seen } = mount({ role: "reviewer", user: rivera });

        expect(seen.at(-1)!.getController<IAuditController>(IAuditController).session[0]).toMatchObject({ kind: "form-started", by: rivera, role: "reviewer" });
    });

    it("keeps the controllers while it draws the same report again, as it does whenever its host draws", () => {
        const { render, report, seen } = mount();

        render(report);

        expect(new Set(seen).size).toBe(1);
    });

    it("gives a different report controllers of its own", () => {
        const { render, seen } = mount();
        const next = loadedReport();

        render(next);

        expect(seen.at(-1)).not.toBe(seen[0]);
        expect(seen.at(-1)!.getFormController().form).toBe(next.form);
    });

    it("lets the controllers go when it goes", async () => {
        const { seen } = mount();
        const closed = vi.fn();
        seen[0].onClosed(closed);

        unmountAll();
        await Promise.resolve();

        expect(closed).toHaveBeenCalledTimes(1);
    });
});
