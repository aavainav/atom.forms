import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { withChanges, IMigrationController, IPrefillCandidate, IReportReference, ControllerManager, ControllerManagerContext, FormModel, IWorkflowEntry, RuleCollection } from "@forms/core";
import { IAuditController } from "@forms/feature-audit";
import { IReviewComment, IReviewController } from "@forms/feature-review";

import { DetailsContents } from "../../src/components/details-contents";
import { fakeCrashForm, fakeForm } from "../fixtures/fake-form";
import { PlateNumberMigration } from "../fixtures/plate-number-migration";
import { WorkflowFakeForm } from "../fixtures/workflow-form";

const comment: IReviewComment = { at: 1, author: { id: "reviewer-1", name: "Reviewer One" }, id: "c-1", isResolved: false, source: "reviewer", target: { level: "form" }, text: "Needs a narrative." };

/** The details over a form in a real controller manager, started as a new report so the audit records it, where the panels given are offered. */
function mount(form: FormModel<any> = fakeForm(), offered: ReadonlyArray<string> = []) {
    const controllers = new ControllerManager();
    controllers.setUser({ id: "fry", name: "Philip J. Fry" });
    controllers.setArrival({ kind: "started", formId: form.id ?? "", reason: "new" });
    controllers.loadForm(form);

    const onClose = vi.fn();
    const showPanel = vi.fn();
    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DetailsContents, { isPanelOffered: (id: string) => offered.includes(id), onClose, showPanel })));

    /** A row's value, by its label. */
    const row = (label: string): string | undefined => Array.from(container.querySelectorAll(".f-list-group-detail"))
        .find(candidate => candidate.querySelector(".f-list-group-detail__label")?.textContent === label)
        ?.querySelector(".f-list-group-detail__value")?.textContent ?? undefined;

    return { container, controllers, onClose, row, showPanel, text: () => container.textContent ?? "" };
}

describe("DetailsContents", () => {
    describe("the report", () => {
        it("shows the form, its edition and its status", () => {
            const { container, row } = mount();

            expect(row("Form")).toBe("Fake Form");
            expect(row("Edition")).toBe("Rev. 1.0");
            expect(container.querySelector(".badge.text-bg-secondary")?.textContent).toBe("Draft");
        });

        it("shows the report's number when the form has one, and leaves the row out when it does not", () => {
            expect(mount(fakeForm({ getReportNumber: () => "DCR-0042" })).row("Number")).toBe("DCR-0042");
            expect(mount().row("Number")).toBeUndefined();
        });

        it("says how many times the report has been saved", () => {
            expect(mount().row("Saved")).toBe("Not yet");
            expect(mount(fakeForm({ revision: 1 })).row("Saved")).toBe("1 time");
            expect(mount(fakeForm({ revision: 4 })).row("Saved")).toBe("4 times");
        });
    });

    describe("its history", () => {
        it("says when it was created and last saved, and by whom, from the audit", () => {
            const { controllers, row } = mount();

            act(() => controllers.getController<IAuditController>(IAuditController).recordSaved());

            expect(row("Created")).toMatch(/· Philip J\. Fry$/);
            expect(row("Last saved")).toMatch(/· Philip J\. Fry$/);
        });

        it("lists each step of the workflow by its transition's title, who made it as what, and the note kept with it", async () => {
            const entry: IWorkflowEntry = { at: Date.now(), by: { id: "osei", name: "Lt. Osei" }, from: "inReview", note: "Plate state does not match.", role: "reviewer", to: "rejected", transition: "reject" };
            const form = withChanges(await new WorkflowFakeForm().initialize(), { history: [entry] });

            const value = mount(form).row("Reject");

            expect(value).toContain("Lt. Osei, reviewer");
            expect(value).toContain("“Plate state does not match.”");
        });
    });

    describe("the full history", () => {
        it("is linked only where the History panel is offered", () => {
            expect(mount(fakeForm(), ["audit"]).container.querySelector("#details-full-history")).not.toBeNull();
            expect(mount().container.querySelector("#details-full-history")).toBeNull();
        });

        it("opens the History panel when its link is pressed", () => {
            const { container, showPanel } = mount(fakeForm(), ["audit"]);

            act(() => container.querySelector<HTMLButtonElement>("#details-full-history")!.click());

            expect(showPanel).toHaveBeenCalledOnce();
            expect(showPanel).toHaveBeenCalledWith("audit");
        });
    });

    describe("its linked reports", () => {
        const candidates: ReadonlyArray<IPrefillCandidate> = [{ formPageId: "page-1", pageId: "person-a", title: "Person 1: DANA WHITFIELD" }];
        const crashReport: IReportReference = { id: "crash-1", identity: { name: "Demo Crash Report", version: "2026-10" }, pageId: "person-a", reportNumber: "DCR-0001" };

        /** The Written row's value. */
        function writtenValue(container: HTMLElement): Element | undefined {
            return Array.from(container.querySelectorAll(".f-list-group-detail"))
                .find(candidate => candidate.querySelector(".f-list-group-detail__label")?.textContent === "Written")
                ?.querySelector(".f-list-group-detail__value") ?? undefined;
        }

        /** A report written from this one, for the page given. */
        function written(name: string, id: string, pageId: string, reportNumber?: string): IReportReference {
            return { id, identity: { name, version: "1.0" }, pageId, ...(reportNumber ? { reportNumber } : {}) };
        }

        it("leaves the group out of a report linked to no other", () => {
            expect(mount().text()).not.toContain("Linked reports");
            expect(mount(fakeCrashForm()).text()).not.toContain("Linked reports");
        });

        it("names the report a citation was written from", () => {
            expect(mount(fakeForm({ source: crashReport })).row("Written from")).toBe("Demo Crash Report · DCR-0001");
        });

        it("lists a crash report's citations, each with who it is for", () => {
            const { container } = mount(fakeCrashForm({ getPrefillCandidates: () => candidates, linkedReports: [written("Demo Citation", "citation-1", "person-a", "T-41")] }));
            const value = writtenValue(container);

            expect(value?.firstChild?.textContent).toBe("Demo Citation · T-41");
            expect(value?.querySelector(".f-details__note")?.textContent).toBe("Person 1: DANA WHITFIELD");
        });

        it("says when a citation has no number yet, or its person has left the report", () => {
            const { container } = mount(fakeCrashForm({ getPrefillCandidates: () => candidates, linkedReports: [written("Demo Citation", "citation-2", "person-z")] }));
            const value = writtenValue(container);

            expect(value?.firstChild?.textContent).toBe("Demo Citation · not numbered yet");
            expect(value?.querySelector(".f-details__note")?.textContent).toBe("A person no longer on the report");
        });

        /** Only a form that names its people says who, so another form's links say no one. */
        it("lists the reports written from a form naming no people, without naming who", () => {
            const { container } = mount(fakeForm({ linkedReports: [written("Demo Warning", "warning-1", "person-a", "W-7")] }));
            const value = writtenValue(container);

            expect(value?.textContent).toBe("Demo Warning · W-7");
            expect(value?.querySelector(".f-details__note")).toBeNull();
        });
    });

    describe("its edition", () => {
        it("leaves the edition out of a report that was not brought forward", () => {
            expect(mount().text()).not.toContain("Brought forward");
        });

        it("says which edition a migrated report came from, and what changed", () => {
            const { controllers, text } = mount();

            act(() => controllers.getController<IMigrationController>(IMigrationController).load({ data: { name: "Fake Form", status: "draft", type: "crash", version: "2026-10" }, from: "2024-07", steps: [new PlateNumberMigration()] }));

            expect(text()).toContain("Brought forward from Rev. 2024-07");
            expect(text()).toContain("Plate was renamed Plate Number.");
        });
    });

    describe("its checks", () => {
        it("says the report has not been checked, then the last check's count and time", () => {
            const { controllers, row } = mount();

            expect(row("Issues")).toBe("Not checked");

            act(() => {
                controllers.getRulesController(new RuleCollection([]));
                controllers.getRulesController().validate();
            });

            expect(row("Issues")).toMatch(/^0 \(last checked /);
        });

        it("counts the comments only once there are some", () => {
            const { controllers, row } = mount();

            expect(row("Comments")).toBeUndefined();

            act(() => controllers.getController<IReviewController>(IReviewController).load([comment]));

            expect(row("Comments")).toBe("1 open of 1");
        });

        it("leaves the assistant's suggestions out of the comments", () => {
            const { controllers, row } = mount();
            const suggested: IReviewComment = { ...comment, author: { id: "assistant", name: "Report assistant" }, id: "s-1", source: "assistant" };

            act(() => controllers.getController<IReviewController>(IReviewController).load([suggested]));
            expect(row("Comments")).toBeUndefined();

            act(() => controllers.getController<IReviewController>(IReviewController).load([comment, suggested]));
            expect(row("Comments")).toBe("1 open of 1");
        });
    });

    it("closes when its close button is pressed", () => {
        const { container, onClose } = mount();

        act(() => container.querySelector<HTMLButtonElement>(".btn-close")!.click());

        expect(onClose).toHaveBeenCalledOnce();
    });
});
