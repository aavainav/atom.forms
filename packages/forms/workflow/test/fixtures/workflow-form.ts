import { defineWorkflow, withChanges, IWorkflow, FormDefinition, FormModel } from "@forms/core";

/** A form with no pages and one transition of each kind: an effect, needs a comment, needs none open, and another mode. */
export class WorkflowFakeForm extends FormModel<any> {
    public readonly workflow: IWorkflow = testWorkflow;
    public readonly wasStamped: boolean = false;
}

// registers the form's definition once, at module scope -- Entity.set validates by reference identity
new FormDefinition("workflow-fake-form", WorkflowFakeForm, {});

export const testWorkflow: IWorkflow = defineWorkflow({
    id: "test-workflow",
    locks: {
        approved: form => form.setMode("viewable"),
        issued: form => form.setMode("viewable")
    },
    transitions: {
        approve: { from: ["inReview"], guards: ["noOpenComments"], icon: "check2-circle", mode: "reviewable", title: "Approve", to: "approved" },
        issue: {
            effect: form => {
                if (!(form instanceof WorkflowFakeForm)) {
                    throw new Error("The issue effect was handed a form it does not know.");
                }

                return withChanges(form, { wasStamped: true });
            },
            from: ["draft"],
            icon: "check2-circle",
            mode: "editable",
            title: "Issue",
            to: "issued"
        },
        reject: { from: ["inReview"], guards: ["hasOpenComments"], icon: "x-circle", mode: "reviewable", title: "Reject", to: "rejected" },
        submit: { from: ["draft", "rejected"], guards: ["noOpenComments"], icon: "send", mode: "editable", title: "Submit", to: "inReview" }
    },
    version: "2"
});

/** Builds a fresh fake form. */
export function createForm(): Promise<WorkflowFakeForm> {
    return new WorkflowFakeForm().initialize();
}
