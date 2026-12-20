import { describe, expect, it } from "vitest";
import { ControllerActivity, ControllerManager } from "@forms/core";

import { IAssistantController } from "../../src/controllers/assistant-controller";

/** An assistant controller from a fresh manager, with what it reports and how many changes it raises. */
function assistant() {
    const manager = new ControllerManager();
    const controller = manager.getController<IAssistantController>(IAssistantController);
    const reported: Array<ControllerActivity> = [];
    let changes = 0;

    controller.onChanged(() => { changes += 1; });
    manager.onActivity(args => {
        if (!("form" in args)) {
            reported.push(args.activity);
        }
    });

    return { controller, getChanges: () => changes, reported };
}

describe("AssistantController", () => {
    it("has read nothing to begin with", () => {
        expect(assistant().controller).toMatchObject({ status: "idle", suggestionCount: 0 });
    });

    it("says a reading is under way, then how many suggestions it made", () => {
        const { controller, getChanges } = assistant();

        controller.begin();
        expect(controller.status).toBe("checking");

        controller.complete(3);
        expect(controller).toMatchObject({ status: "done", suggestionCount: 3 });
        expect(getChanges()).toBe(2);
    });

    it("reports a finished reading with how many suggestions it made, never what they say", () => {
        const { controller, reported } = assistant();

        controller.begin();
        controller.complete(2);

        expect(reported).toEqual([{ kind: "cross-check-run", suggestionCount: 2 }]);
    });

    it("says a reading failed, reporting nothing", () => {
        const { controller, reported } = assistant();

        controller.begin();
        controller.fail();

        expect(controller.status).toBe("failed");
        expect(reported).toEqual([]);
    });

    it("starts the next report unread", () => {
        const { controller } = assistant();
        controller.begin();
        controller.complete(1);

        controller.reset();

        expect(controller).toMatchObject({ status: "idle", suggestionCount: 0 });
    });
});
