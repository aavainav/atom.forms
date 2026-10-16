import { describe, expect, it } from "vitest";
import { fake, fakeServices } from "@common/testing";
import { ControllerManager, FormMapper, FormModel, FormStatus, FormType, ReportRole } from "@forms/core";
import { getReviewController, IReviewComment } from "@forms/review";
import { WorkflowService } from "@forms/workflow";

import { ReportViewerModule } from "../src/module";
import { IReportViewerDataManager, IReportViewerOption, IReportViewerOptionRegistrationService, IReportViewerService, ReportViewerOptionRuleOverrides, ReportViewerService } from "../src/services/report-viewer";
import { fakeForm } from "./fixtures/fake-form";

const comment: IReviewComment = { at: 1, author: { id: "reviewer-1", name: "Reviewer One" }, id: "c-1", isResolved: false, target: { level: "form" }, text: "Needs a narrative." };

/** A host that keeps comments and has presets. */
const host: IReportViewerDataManager<any> = { read: async () => undefined, readPresets: async () => [], writeComments: async () => undefined };

interface IShownOptions {
    readonly comments?: ReadonlyArray<IReviewComment>;
    readonly optionRules?: ReportViewerOptionRuleOverrides;
    readonly role?: ReportRole;
    readonly status?: FormStatus;
    readonly type?: FormType;
}

/** The ids of the report viewer's own options shown to the given role, over an editable form with a violation list and a mapper. */
function shown({ comments = [], optionRules, role = "author", status = "draft", type = "crash" }: IShownOptions = {}): Array<string> {
    const service = new ReportViewerService({} as never, new WorkflowService());
    const services = fakeServices([[IReportViewerOptionRegistrationService, service], [IReportViewerService, service]]);
    // the options register before configure awaits the host, so they are in place without waiting on it
    void new ReportViewerModule().configure({ next: async () => { }, services } as never);

    const controllers = new ControllerManager();
    controllers.setRole(role);
    controllers.loadForm(fakeForm({ mapper: fake(FormMapper<FormModel<any>, object>, { extract: () => ({}) }), name: "Fake", status, type, violationListId: "list" }));
    getReviewController(controllers).load(comments);

    return service.getOptions(service.getOptionContext(controllers, host), optionRules).map(option => option.id);
}

describe("the report viewer's own options", () => {
    it("files each option under its toolbar group", () => {
        const registered: Array<IReportViewerOption> = [];
        const service = new ReportViewerService({} as never, new WorkflowService());
        const services = fakeServices([[IReportViewerOptionRegistrationService, { registerOption: (option: IReportViewerOption) => registered.push(option) }], [IReportViewerService, service]]);
        void new ReportViewerModule().configure({ next: async () => { }, services } as never);

        expect(Object.fromEntries(registered.map(option => [option.id, option.group]))).toEqual({
            "day-night-mode": "display",
            details: "report",
            "new-form": "report",
            presets: "entry",
            print: "report",
            "report-data": "report",
            review: "checks",
            validate: "checks",
            violations: "entry"
        });
    });

    it("offers an author the draft's tools and a new form, leaving review until there is a comment", () => {
        expect(shown()).toEqual(["validate", "presets", "new-form", "details", "print", "day-night-mode"]);
        expect(shown({ comments: [comment] })).toEqual(["validate", "review", "presets", "new-form", "details", "print", "day-night-mode"]);
    });

    it("offers a reviewer review before there is a comment, but not presets or a new form", () => {
        expect(shown({ role: "reviewer" })).toEqual(["validate", "review", "details", "print", "day-night-mode"]);
    });

    it("offers a viewer validation, the details, printing and the theme only", () => {
        expect(shown({ comments: [comment], role: "viewer" })).toEqual(["validate", "details", "print", "day-night-mode"]);
    });

    it("offers violations on a citation and review only on a crash report", () => {
        expect(shown({ role: "reviewer", type: "citation" })).toEqual(["validate", "violations", "details", "print", "day-night-mode"]);
    });

    it("offers only what does not change the report once it is past draft", () => {
        expect(shown({ status: "issued", type: "citation" })).toEqual(["new-form", "details", "print", "day-night-mode"]);
    });

    it("offers the report data only once a host turns it on", () => {
        expect(shown({ optionRules: { "report-data": { enabled: true } } })).toContain("report-data");
    });
});
