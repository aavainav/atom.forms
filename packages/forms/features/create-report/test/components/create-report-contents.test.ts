import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement, settle } from "@common/testing";
import { IModalOptions, IModalResult, INavigationController, IPrefillCandidate, IReportPrefill, ControllerManager, ControllerManagerContext, CrashForm, FormModel } from "@forms/core";

import { CreateReportContents } from "../../src/components/create-report-contents";
import { IChildForm } from "../../src/models";
import { fakeCrashForm, fakeForm } from "../fixtures/fake-form";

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

const citation: IChildForm = { identity: { name: "Numbered Citation", version: "1.0" } };
const warning: IChildForm = { identity: { name: "Plain Warning", version: "1.0" } };

interface IMountOptions {
    /** The report the panel is over; a saved crash with two people unless given. */
    readonly form?: CrashForm<any>;
    /** The forms the host offers; the numbered citation alone unless given. */
    readonly forms?: ReadonlyArray<IChildForm>;
    /** Why building the report fails, when it does. */
    readonly refusal?: string;
    /** The page showing as the panel opens. */
    readonly showing?: string;
}

/** A saved crash report with two people, unless told it was never saved. */
function crash(revision = 1): CrashForm<any> {
    return fakeCrashForm({ revision, getPrefillCandidates: () => candidates, getPrefill: pageId => prefills[pageId] });
}

/** The report built on the form, as the report editor answers with it: a citation numbered T-41, a warning with no number. */
function built(child: IChildForm): FormModel<any> {
    return child === citation
        ? fakeForm({ name: "Numbered Citation", getReportNumber: () => "T-41", getReportNumberTerm: () => "ticket number" })
        : fakeForm({ name: "Plain Warning" });
}

/** The panel over the crash in a real controller manager, handed what the report editor would hand it. */
function mount({ form = crash(), forms = [citation], refusal, showing }: IMountOptions = {}) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);
    controllers.getController<INavigationController>(INavigationController).setActivePage(showing);

    const createReport = vi.fn<(child: IChildForm, pageId: string) => Promise<FormModel<any>>>(async child => {
        if (refusal) {
            throw new Error(refusal);
        }

        return built(child);
    });
    const onClose = vi.fn();
    const onError = vi.fn();
    const onSuccess = vi.fn();
    const showModal = vi.fn<(options: IModalOptions) => void>();
    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(CreateReportContents, { createReport, forms, onClose, onError, onSuccess, showModal })));

    /** A row's value, by its label. */
    const row = (label: string): string | undefined => Array.from(container.querySelectorAll(".f-list-group-detail"))
        .find(candidate => candidate.querySelector(".f-list-group-detail__label")?.textContent === label)
        ?.querySelector(".f-list-group-detail__value")?.textContent ?? undefined;
    const create = () => container.querySelector<HTMLButtonElement>("#create-report-confirm-button")!;
    /** Runs one of the actions of the modal Create asked with, by its title. */
    const answer = async (title: string): Promise<IModalResult> => {
        let result: IModalResult = { result: false };
        await act(async () => { result = await showModal.mock.calls[0][0].actions!.find(action => action.title === title)!.invoke(); });
        await settle();

        return result;
    };
    /** Clicks Create and confirms in the modal it asks with. */
    const createAndConfirm = async (): Promise<IModalResult> => {
        act(() => create().click());

        return answer("Create");
    };

    return { answer, container, create, createAndConfirm, createReport, onClose, onError, onSuccess, row, showModal };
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
            const { container } = mount({ forms: [citation, warning] });

            expect(container.querySelector("#create-report-form-0")!.textContent).toBe("Numbered Citation");
            expect(container.querySelector("#create-report-form-0")!.classList).toContain("active");
            expect(container.querySelector("#create-report-form-1")!.textContent).toBe("Plain Warning");
        });

        it("creates the one picked", async () => {
            const { container, createAndConfirm, createReport } = mount({ forms: [citation, warning] });

            act(() => container.querySelector<HTMLElement>("#create-report-form-1")!.click());
            await createAndConfirm();

            expect(createReport).toHaveBeenCalledWith(warning, "person-a");
        });
    });

    it("asks before creating, naming the form and the person", () => {
        const { create, createReport, showModal } = mount();

        act(() => create().click());

        const options = showModal.mock.calls[0][0];

        expect(options).toMatchObject({ content: "Create a Numbered Citation for DANA WHITFIELD?", persistent: true, title: "Report for a person" });
        expect(options.actions!.map(action => action.title)).toEqual(["Cancel", "Create"]);
        expect(createReport).not.toHaveBeenCalled();
    });

    it("creates nothing when cancelled, and closes the modal", async () => {
        const { answer, create, createReport, onClose } = mount();

        act(() => create().click());

        expect(await answer("Cancel")).toEqual({ result: true });
        expect(createReport).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
    });

    it("once confirmed, creates it for the person, says so with its number, and closes", async () => {
        const { createAndConfirm, createReport, onClose, onSuccess } = mount();

        await createAndConfirm();

        expect(createReport).toHaveBeenCalledWith(citation, "person-a");
        expect(onSuccess).toHaveBeenCalledWith("A Numbered Citation for DANA WHITFIELD was created with ticket number #T-41.");
        expect(onClose).toHaveBeenCalled();
    });

    it("says so without a number for a form that deals none", async () => {
        const { createAndConfirm, onSuccess } = mount({ forms: [warning] });

        await createAndConfirm();

        expect(onSuccess).toHaveBeenCalledWith("A Plain Warning for DANA WHITFIELD was created.");
    });

    it("shows why it failed and stays open, closing the modal", async () => {
        const { create, createAndConfirm, onClose, onError, onSuccess } = mount({ refusal: "The citation service is down." });

        expect(await createAndConfirm()).toEqual({ result: true });
        expect(onError).toHaveBeenCalledWith("The citation service is down.");
        expect(onSuccess).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
        expect(create().disabled).toBe(false);
    });
});
