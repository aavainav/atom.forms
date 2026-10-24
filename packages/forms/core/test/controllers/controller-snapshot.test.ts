import { describe, expect, it } from "vitest";

import { Controller } from "../../src/controllers/controller";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { RegisterController } from "../../src/controllers/controller-registry";
import { isSnapshotController, ISnapshotController } from "../../src/controllers/controller-snapshot";

declare module "../../src/controllers/controller-snapshot" {
    interface IControllerSnapshotMap {
        /** A count only these tests keep. */
        "test-kept": number;
    }
}

/** Keeps a count, which it hands back when there is one. */
@RegisterController("test-kept")
class KeptController extends Controller implements ISnapshotController<"test-kept"> {
    protected readonly initialState = {};

    count?: number;

    restore(count: number): void {
        this.count = count;
    }

    snapshot(): number | undefined {
        return this.count;
    }
}

/** Keeps nothing of a snapshot. */
@RegisterController("test-unkept")
class UnkeptController extends Controller { protected readonly initialState = {}; }

describe("session snapshots", () => {
    it("tells a controller that keeps part of a snapshot from one that does not", () => {
        const manager = new ControllerManager();

        expect(isSnapshotController(manager.getController("test-kept"))).toBe(true);
        expect(isSnapshotController(manager.getController("test-unkept"))).toBe(false);
    });

    it("gathers what each controller keeps, by key, leaving out one with nothing to keep", () => {
        const manager = new ControllerManager();
        manager.getController<KeptController>("test-kept").count = 3;
        manager.getController<UnkeptController>("test-unkept");

        expect(manager.takeSnapshot()).toEqual({ "test-kept": 3 });

        manager.getController<KeptController>("test-kept").count = undefined;

        expect(manager.takeSnapshot()).toEqual({});
    });

    it("hands each controller back what it kept, creating it if it has not been yet", () => {
        const manager = new ControllerManager();

        manager.restoreSnapshot({ "test-kept": 7 });

        expect(manager.getController<KeptController>("test-kept").count).toBe(7);
    });
});
