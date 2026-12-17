import { describe, expect, it } from "vitest";
import { ControllerManager } from "@forms/core";

import { IPanelController } from "../../src/controllers/panel-controller";

/** A panel controller from a fresh manager, counting the changes it raises. */
function panel() {
    const controller = new ControllerManager().getController<IPanelController>(IPanelController);
    let changes = 0;
    controller.onChanged(() => { changes += 1; });

    return { controller, getChanges: () => changes };
}

describe("PanelController", () => {
    it("opens nothing to begin with", () => {
        expect(panel().controller.open).toBeUndefined();
    });

    it("opens a panel in place of the one open, raising a change only when it differs", () => {
        const { controller, getChanges } = panel();

        controller.show("presets");
        controller.show("review");
        controller.show("review");

        expect(controller.open).toBe("review");
        expect(getChanges()).toBe(2);
    });

    it("toggles a panel open and closed", () => {
        const { controller } = panel();

        controller.toggle("review");
        expect(controller.open).toBe("review");

        controller.toggle("review");
        expect(controller.open).toBeUndefined();
    });

    it("closes the panel open", () => {
        const { controller } = panel();
        controller.show("violations");

        controller.close();

        expect(controller.open).toBeUndefined();
    });

    describe("a different report coming in", () => {
        /** Its issues were the last report's check; the new one has not been checked. */
        it("closes the validation panel", () => {
            const { controller } = panel();
            controller.show("validation");

            controller.reset();

            expect(controller.open).toBeUndefined();
        });

        /** Every other panel reads the report live, so it follows the new one. */
        it("leaves any other panel open", () => {
            const { controller } = panel();
            controller.show("presets");

            controller.reset();

            expect(controller.open).toBe("presets");
        });
    });

    describe("session snapshots", () => {
        it("keeps the panel open, but not validation, whose issues are found again by validating", () => {
            const { controller } = panel();

            controller.show("presets");
            expect(controller.snapshot()).toBe("presets");

            controller.show("validation");
            expect(controller.snapshot()).toBeUndefined();
        });

        it("opens the panel it kept", () => {
            const { controller } = panel();

            controller.restore("violations");

            expect(controller.open).toBe("violations");
        });
    });
});
