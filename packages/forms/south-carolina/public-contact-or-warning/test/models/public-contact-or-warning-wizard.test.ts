import { describe, expect, it } from "vitest";
import { ILayoutController, INavigationController, ControllerManager } from "@forms/core";

import { createForm } from "../fixtures/form";

describe("the public contact or warning in the wizard layout", () => {
    it("is a step a section, each titled, then the review", async () => {
        const controllers = new ControllerManager();
        const form = await createForm();
        controllers.loadForm(form);
        controllers.getController<INavigationController>(INavigationController).setPageIds(form.getPages().map(page => page.id!));

        expect(controllers.getController<ILayoutController>(ILayoutController).getSteps().map(step => step.title)).toEqual([
            "Agency", "Person", "Route", "Stop", "Vehicle", "Officer", "Nature of Contact", "Primary Reason", "Searches", "Review"
        ]);
    });
});
