import { describe, expect, it } from "vitest";
import { ControllerManager } from "@forms/core";

import { RecordPageModel } from "../../src/models/record-page/record-page";
import { createForm } from "../fixtures/form";

describe("the public contact or warning's rules", () => {
    /** The first option, so the wizard says it at the top of the list rather than under Other, at its foot. */
    it("asks for a nature of contact against Speeding", async () => {
        const controllers = new ControllerManager();
        const form = await createForm();
        controllers.loadForm(form);

        controllers.getRulesController().validate();

        const section = form.getRecordPageCollection().getFirstPage<RecordPageModel>().natureOfContactSection;
        const nature = controllers.getRulesController().getIssueCollection().getIssues().filter(issue => issue.section === section && issue.message === "At least one option should be selected");
        expect(nature.map(issue => issue.field.label)).toEqual(["Speeding"]);
    });
});
