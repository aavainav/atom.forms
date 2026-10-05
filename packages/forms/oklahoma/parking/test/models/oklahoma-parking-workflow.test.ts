import { describe, expect, it } from "vitest";
import { citationWorkflow, RuleIssueCollection } from "@forms/core";
import type { IActor } from "@forms/core";
import { WorkflowService } from "@forms/workflow";

import type { OKParkingFormModel } from "../../src/models/parking-form";
import { createForm } from "../fixtures/form";

const officer: IActor = { id: "officer-1", name: "Officer One" };
const issues = new RuleIssueCollection();
const service = new WorkflowService();

describe("the Oklahoma parking workflow", () => {
    it("is the citation workflow, which closes the whole citation once it is issued", async () => {
        expect((await createForm()).workflow).toBe(citationWorkflow);
    });

    it("lets an officer issue a citation, and closes it", async () => {
        const issued = service.transition(await createForm(), "issue", officer, { issues, role: "author" });

        expect(issued.status).toBe("issued");
        expect(issued.mode).toBe("viewable");
        expect(service.getTransitions(issued)).toEqual([]);
    });

    it("carries who issued it in the record, under the workflow it was issued by", async () => {
        const { workflow } = service.transition(await createForm(), "issue", officer, { at: 4, issues, role: "author" }).extractData();

        expect(workflow?.id).toBe("citation");
        expect(workflow?.history).toEqual([{ at: 4, by: officer, from: "draft", role: "author", to: "issued", transition: "issue" }]);
    });

    it("loads an issued record closed, as it was issued", async () => {
        const record = service.transition(await createForm(), "issue", officer, { issues, role: "author" }).extractData();

        const populated = await (await createForm()).populate({ data: record }) as OKParkingFormModel;
        const loaded = service.restoreWorkflow(populated, record.status, record.workflow);

        expect(loaded.status).toBe("issued");
        expect(loaded.mode).toBe("viewable");
        expect(loaded.history).toHaveLength(1);
    });
});
