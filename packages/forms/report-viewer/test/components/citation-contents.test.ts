import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement, settle } from "@common/testing";
import { IAuditController } from "@forms/audit";
import { ControllerManager, ControllerManagerContext, CrashForm, ICitationCandidate, ICitationPrefill, INavigationController, IReportReference } from "@forms/core";

import { CitationContents } from "../../src/components/panel/citation-contents";
import { IReportViewerDataManager } from "../../src/services";
import { fakeCrashForm } from "../fixtures/fake-form";

const candidates: ReadonlyArray<ICitationCandidate> = [
    { formPageId: "page-1", pageId: "person-a", title: "Person 1: DANA WHITFIELD" },
    { formPageId: "page-2", pageId: "person-b", title: "Person 2: RILEY OKAFOR" }
];

const source = { identity: { name: "Demo Crash", version: "2026-10" }, id: "crash-1", reportNumber: "DCR-0001" };

/** The citation the host created for Dana. */
const citation: IReportReference = { id: "citation-1", identity: { name: "Demo Citation", version: "1.0" }, pageId: "person-a" };

/** What each person's citation would start with: Dana drove a Ford; Riley gave only a name. */
const prefills: Readonly<Record<string, ICitationPrefill>> = {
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

/** A saved crash report with two people, unless told it was never saved. */
function crash(revision = 1): CrashForm<any> {
    return fakeCrashForm({ revision, getCitationCandidates: () => candidates, getCitationPrefill: pageId => prefills[pageId] });
}

/** The panel over the crash in a real controller manager, with the page given showing. */
function mount(form: CrashForm<any> = crash(), createCitation: IReportViewerDataManager<any>["createCitation"] = vi.fn(async () => citation), showing?: string) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);
    controllers.getController<INavigationController>(INavigationController).setActivePage(showing);

    const onClose = vi.fn();
    const onError = vi.fn();
    const dataManager: IReportViewerDataManager<any> = { read: async () => undefined, createCitation };
    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(CitationContents, { dataManager, onClose, onError })));

    /** A row's value, by its label. */
    const row = (label: string): string | undefined => Array.from(container.querySelectorAll(".f-list-group-detail"))
        .find(candidate => candidate.querySelector(".f-list-group-detail__label")?.textContent === label)
        ?.querySelector(".f-list-group-detail__value")?.textContent ?? undefined;
    const create = () => container.querySelector<HTMLButtonElement>("#citation-create-button")!;

    return { container, controllers, create, onClose, onError, row };
}

describe("CitationContents", () => {
    it("starts on the person whose page is showing, else the first", () => {
        expect(mount(crash(), undefined, "page-2").row("Name")).toBe("RILEY OKAFOR");
        expect(mount().row("Name")).toBe("DANA WHITFIELD");
    });

    it("shows what the citation would start with, a coded answer by its name", () => {
        const { row } = mount();

        expect(row("Address")).toBe("SOUTH CAROLINA");
        expect(row("Vehicle")).toBe("2019 FORD");
        expect(row("Date")).toBe("2026-01-31");
        expect(row("Location")).toBe("MAIN ST AT 1ST AVE");
    });

    it("shows another person once they are picked", () => {
        const { container, row } = mount();

        act(() => container.querySelector<HTMLElement>("#citation-person-person-b")!.click());

        expect(row("Name")).toBe("RILEY OKAFOR");
        expect(container.querySelector("#citation-person-person-b")!.classList).toContain("active");
    });

    it("says when a group has nothing to carry over", () => {
        const { container } = mount(crash(), undefined, "page-2");

        expect(container.textContent).toContain("Nothing to carry over.");
    });

    /** A report never saved has no id that lasts, so the citation would have nothing to link to. */
    it("holds the citation back until the report is saved, and says why", () => {
        const { container, create } = mount(crash(0));

        expect(create().disabled).toBe(true);
        expect(container.querySelector("#citation-hint")!.textContent).toBe("Save the report first, so the citation can link to it.");
    });

    it("hands the host the chosen person's prefill, records it, and closes", async () => {
        const createCitation = vi.fn(async () => citation);
        const { controllers, create, onClose } = mount(crash(), createCitation);
        const recordCitationCreated = vi.spyOn(controllers.getController<IAuditController>(IAuditController), "recordCitationCreated");

        await act(async () => create().click());
        await settle();

        expect(createCitation).toHaveBeenCalledWith(prefills["person-a"]);
        expect(recordCitationCreated).toHaveBeenCalledWith("person-a");
        expect(onClose).toHaveBeenCalled();
    });

    it("links the crash to the citation the host created, beside any it had", async () => {
        const earlier: IReportReference = { id: "citation-0", identity: { name: "Demo Citation", version: "1.0" }, pageId: "person-b" };
        const { controllers, create } = mount(fakeCrashForm({ revision: 1, linkedCitations: [earlier], getCitationCandidates: () => candidates, getCitationPrefill: pageId => prefills[pageId] }));

        await act(async () => create().click());
        await settle();

        const form = controllers.getFormController().form;
        expect(form instanceof CrashForm && form.linkedCitations).toEqual([earlier, citation]);
    });

    it("shows the host's refusal and stays open, recording nothing", async () => {
        const { controllers, create, onClose, onError } = mount(crash(), vi.fn(async () => { throw new Error("The citation service is down."); }));
        const recordCitationCreated = vi.spyOn(controllers.getController<IAuditController>(IAuditController), "recordCitationCreated");

        await act(async () => create().click());
        await settle();

        expect(onError).toHaveBeenCalledWith("The citation service is down.");
        expect(recordCitationCreated).not.toHaveBeenCalled();
        const form = controllers.getFormController().form;
        expect(form instanceof CrashForm && form.linkedCitations).toEqual([]);
        expect(onClose).not.toHaveBeenCalled();
        expect(create().disabled).toBe(false);
    });
});
