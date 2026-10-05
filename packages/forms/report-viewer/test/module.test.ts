import { describe, expect, it } from "vitest";
import { ControllerManager, FormModel, FormStatus, FormType, ReportRole } from "@forms/core";
import { getReviewController, IReviewComment } from "@forms/review";
import { WorkflowService } from "@forms/workflow";
import { IServiceCollection } from "@shrub/core";

import { ReportViewerModule } from "../src/module";
import { IReportViewerDataManager, IReportViewerOptionRegistrationService, IReportViewerService, ReportViewerOptionRuleOverrides, ReportViewerService } from "../src/services/report-viewer";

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
    const registry = new Map<unknown, unknown>([[IReportViewerOptionRegistrationService, service], [IReportViewerService, service]]);
    // the options register before configure awaits the host, so they are in place without waiting on it
    void new ReportViewerModule().configure({ next: async () => { }, services: { get: (key: unknown) => registry.get(key) } as IServiceCollection } as never);

    const controllers = new ControllerManager();
    controllers.setRole(role);
    controllers.loadForm(Object.assign(Object.create(FormModel.prototype), {
        history: [], id: "form-1", mapper: { extract: () => ({}) }, mode: "editable", name: "Stub", status, type, version: "1.0", violationListId: "list"
    }));
    getReviewController(controllers).load(comments);

    return service.getOptions(service.getOptionContext(controllers, host), optionRules).map(option => option.id);
}

describe("the report viewer's own options", () => {
    it("offers an author the draft's tools and a new form, leaving review until there is a comment", () => {
        expect(shown()).toEqual(["validate", "presets", "new-form", "print", "day-night-mode"]);
        expect(shown({ comments: [comment] })).toEqual(["validate", "review", "presets", "new-form", "print", "day-night-mode"]);
    });

    it("offers a reviewer review before there is a comment, but not presets or a new form", () => {
        expect(shown({ role: "reviewer" })).toEqual(["validate", "review", "print", "day-night-mode"]);
    });

    it("offers a viewer validation, printing and the theme only", () => {
        expect(shown({ comments: [comment], role: "viewer" })).toEqual(["validate", "print", "day-night-mode"]);
    });

    it("offers violations on a citation and review only on a crash report", () => {
        expect(shown({ role: "reviewer", type: "citation" })).toEqual(["validate", "violations", "print", "day-night-mode"]);
    });

    it("offers only what does not change the report once it is past draft", () => {
        expect(shown({ status: "issued", type: "citation" })).toEqual(["new-form", "print", "day-night-mode"]);
    });

    it("offers the report data only once a host turns it on", () => {
        expect(shown({ optionRules: { "report-data": { enabled: true } } })).toContain("report-data");
    });
});
