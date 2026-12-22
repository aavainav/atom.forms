import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext, CrashForm, INavigationController, IPrefillCandidate, IReportPrefill } from "@forms/core";
import { ViolationService } from "@forms/feature-violations";
import { ValueListService } from "@forms/value-lists";
import { IModalService, INotificationService, ModalService, NotificationService } from "@forms/workbench";
import { WorkflowService } from "@forms/workflow";

import { CreateReportContents } from "../../src/components/panel/create-report-contents";
import { IChildForm, IReportEditorDataManager, IReportEditorService, ReportEditorService } from "../../src/services/report-editor";
import { createChildFormCatalog, numberedCitation, plainWarning } from "../fixtures/child-forms";
import { dataManagerWith } from "../fixtures/data-manager";
import { fakeCrashForm } from "../fixtures/fake-form";

const candidates: ReadonlyArray<IPrefillCandidate> = [
    { formPageId: "page-1", pageId: "person-a", title: "Person 1: DANA WHITFIELD" },
    { formPageId: "page-2", pageId: "person-b", title: "Person 2: RILEY OKAFOR" }
];

const source = { identity: { name: "Demo Crash", version: "2026-10" }, id: "crash-1", reportNumber: "DCR-0001" };

/** What each person's report would start with: Dana drove a Ford; Riley gave only a name. */
const prefills: Readonly<Record<string, IReportPrefill>> = {
    "person-a": {
        source: { ...source, pageId: "person-a" },
        person: { firstName: "DANA", lastName: "WHITFIELD", state: { value: "SC", description: "SOUTH CAROLINA" } },
        vehicle: { make: { value: "FORD", description: "FORD" }, year: 2019 },
        incident: { date: "2026-01-31", location: "MAIN ST AT 1ST AVE" }
    },
    "person-b": {
        source: { ...source, pageId: "person-b" },
        person: { firstName: "RILEY", lastName: "OKAFOR" },
        incident: {}
    }
};

const citation: IChildForm = { identity: numberedCitation };
const warning: IChildForm = { identity: plainWarning };

interface IMountOptions {
    /** The forms the host offers; the numbered citation alone unless given. */
    readonly childForms?: ReadonlyArray<IChildForm>;
    readonly form?: CrashForm<any>;
    /** Laid over a host that deals T-41 and keeps whatever it is handed. */
    readonly host?: Partial<IReportEditorDataManager<any>>;
    /** The page showing as the panel opens. */
    readonly showing?: string;
}

/** A saved crash report with two people, unless told it was never saved. */
function crash(revision = 1): CrashForm<any> {
    return fakeCrashForm({ revision, getPrefillCandidates: () => candidates, getPrefill: pageId => prefills[pageId] });
}

/** The panel over the crash in a real controller manager, against the real report editor, modal and notification services. */
function mount({ childForms = [citation], form = crash(), host, showing }: IMountOptions = {}) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);
    controllers.getController<INavigationController>(INavigationController).setActivePage(showing);

    const modalService = new ModalService();
    const notificationService = new NotificationService();
    const showConfirmModal = vi.spyOn(modalService, "showConfirmModal");
    const showNotification = vi.spyOn(notificationService, "showNotification");
    const services = createServices(registration => {
        registration.registerInstance(IModalService, modalService);
        registration.registerInstance(INotificationService, notificationService);
        registration.registerInstance(IReportEditorService, new ReportEditorService(createChildFormCatalog(), new ValueListService(), new ViolationService(), new WorkflowService()));
    });

    const onClose = vi.fn();
    const onError = vi.fn();
    const dataManager = dataManagerWith({ childReports: { create: vi.fn(async () => undefined), forms: childForms }, numbers: { assign: vi.fn(async () => "T-41") }, ...host });
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(CreateReportContents, { dataManager, onClose, onError }))));

    /** A row's value, by its label. */
    const row = (label: string): string | undefined => Array.from(container.querySelectorAll(".f-list-group-detail"))
        .find(candidate => candidate.querySelector(".f-list-group-detail__label")?.textContent === label)
        ?.querySelector(".f-list-group-detail__value")?.textContent ?? undefined;
    const create = () => container.querySelector<HTMLButtonElement>("#create-report-confirm-button")!;
    /** Clicks Create and confirms in the modal it asks with. */
    const createAndConfirm = async (): Promise<void> => {
        act(() => create().click());
        await act(async () => showConfirmModal.mock.calls[0][0].onConfirm());
        await settle();
    };

    return { container, controllers, create, createAndConfirm, dataManager, onClose, onError, row, showConfirmModal, showNotification };
}

describe("CreateReportContents", () => {
    it("starts on the person whose page is showing, else the first", () => {
        expect(mount({ showing: "page-2" }).row("Name")).toBe("RILEY OKAFOR");
        expect(mount().row("Name")).toBe("DANA WHITFIELD");
    });

    it("shows what the report would start with, a coded answer by its name", () => {
        const { row } = mount();

        expect(row("Address")).toBe("SOUTH CAROLINA");
        expect(row("Vehicle")).toBe("2019 FORD");
        expect(row("Date")).toBe("2026-01-31");
        expect(row("Location")).toBe("MAIN ST AT 1ST AVE");
    });

    it("shows another person once they are picked", () => {
        const { container, row } = mount();

        act(() => container.querySelector<HTMLElement>("#create-report-person-person-b")!.click());

        expect(row("Name")).toBe("RILEY OKAFOR");
        expect(container.querySelector("#create-report-person-person-b")!.classList).toContain("active");
    });

    it("says when a group has nothing to carry over", () => {
        const { container } = mount({ showing: "page-2" });

        expect(container.textContent).toContain("Nothing to carry over.");
    });

    /** A report never saved has no id that lasts, so the new report would have nothing to link to. */
    it("holds the report back until this one is saved, and says why", () => {
        const { container, create } = mount({ form: crash(0) });

        expect(create().disabled).toBe(true);
        expect(container.querySelector("#create-report-hint")!.textContent).toBe("Save the report first, so the new report can link to it.");
    });

    describe("the form it is written on", () => {
        it("offers no choice when the host has one", () => {
            expect(mount().container.querySelector("#create-report-form-0")).toBeNull();
        });

        it("offers each the host has, the first chosen, when it has more", () => {
            const { container } = mount({ childForms: [citation, warning] });

            expect(container.querySelector("#create-report-form-0")!.textContent).toBe("Numbered Citation");
            expect(container.querySelector("#create-report-form-0")!.classList).toContain("active");
            expect(container.querySelector("#create-report-form-1")!.textContent).toBe("Plain Warning");
        });

        it("creates the one picked", async () => {
            const { container, createAndConfirm, dataManager } = mount({ childForms: [citation, warning] });

            act(() => container.querySelector<HTMLElement>("#create-report-form-1")!.click());
            await createAndConfirm();

            expect(dataManager.childReports?.create).toHaveBeenCalledWith(expect.objectContaining({ name: "Plain Warning" }), expect.objectContaining({ identity: plainWarning }));
        });
    });

    it("asks before creating, naming the form and the person", () => {
        const { create, dataManager, showConfirmModal } = mount();

        act(() => create().click());

        expect(showConfirmModal.mock.calls[0][0]).toMatchObject({ confirmText: "Create", message: "Create a Numbered Citation for DANA WHITFIELD?", title: "Report for a person" });
        expect(dataManager.childReports?.create).not.toHaveBeenCalled();
    });

    it("once confirmed, creates it, says so with its number, and closes", async () => {
        const { createAndConfirm, dataManager, onClose, showNotification } = mount();

        await createAndConfirm();

        expect(dataManager.childReports?.create).toHaveBeenCalled();
        expect(showNotification).toHaveBeenCalledWith({ type: "success", message: "A Numbered Citation for DANA WHITFIELD was created with ticket number #T-41." });
        expect(onClose).toHaveBeenCalled();
    });

    it("says so without a number for a form that deals none", async () => {
        const { createAndConfirm, showNotification } = mount({ childForms: [warning] });

        await createAndConfirm();

        expect(showNotification).toHaveBeenCalledWith({ type: "success", message: "A Plain Warning for DANA WHITFIELD was created." });
    });

    it("shows the host's refusal and stays open", async () => {
        const { create, createAndConfirm, onClose, onError } = mount({ host: { childReports: { create: vi.fn(async () => { throw new Error("The citation service is down."); }), forms: [citation] } } });

        await createAndConfirm();

        expect(onError).toHaveBeenCalledWith("The citation service is down.");
        expect(onClose).not.toHaveBeenCalled();
        expect(create().disabled).toBe(false);
    });

    it("says when no number could be had", async () => {
        const { createAndConfirm, onError } = mount({ host: { numbers: { assign: vi.fn(async () => { throw new Error("No numbers left."); }) } } });

        await createAndConfirm();

        expect(onError).toHaveBeenCalledWith("A number could not be assigned to the report.");
    });
});
