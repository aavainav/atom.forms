import { describe, expect, it } from "vitest";

import { ControllerManager } from "../../src/controllers/controller-manager";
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

    /** Every panel reads the report it shows, so the one open follows the new report. */
    describe("a different report coming in", () => {
        it.each<string>(["presets", "validation"])("leaves the %s panel open", shown => {
            const { controller } = panel();
            controller.show(shown);

            controller.reset();

            expect(controller.open).toBe(shown);
        });
    });

    describe("session snapshots", () => {
        it("keeps the panel open, whichever it is", () => {
            const { controller } = panel();

            controller.show("presets");
            expect(controller.snapshot()).toBe("presets");

            controller.show("validation");
            expect(controller.snapshot()).toBe("validation");
        });

        it("keeps nothing while no panel is open", () => {
            expect(panel().controller.snapshot()).toBeUndefined();
        });

        it("opens the panel it kept", () => {
            const { controller } = panel();

            controller.restore("violations");

            expect(controller.open).toBe("violations");
        });
    });
});
