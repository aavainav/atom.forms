import { defineWorkflow, IFormMapper, IReportData, FormDefinition, FormModel } from "@forms/core";

/** A form with no pages and a small workflow: submit, then approve or reject; `mapper` is read off a static slot. */
export class WorkflowFakeForm extends FormModel<any> {
    static mapper: IFormMapper<WorkflowFakeForm, IReportData> | undefined = undefined;
    public readonly mapper: IFormMapper<WorkflowFakeForm, IReportData> | undefined = WorkflowFakeForm.mapper;

    public readonly workflow = defineWorkflow({
        id: "fake-workflow",
        transitions: {
            approve: { from: ["inReview"], guards: ["noOpenComments"], icon: "check2-circle", mode: "reviewable", title: "Approve", to: "approved" },
            reject: { from: ["inReview"], guards: ["hasOpenComments"], icon: "x-circle", mode: "reviewable", title: "Reject", to: "rejected" },
            submit: { from: ["draft", "rejected"], guards: ["noOpenComments"], icon: "send", mode: "editable", title: "Submit for review", to: "inReview" }
        },
        version: "1"
    });
}

// registers the form's definition once, at module scope -- Entity.set validates by reference identity
new FormDefinition("workflow-fake-form", WorkflowFakeForm, {});
