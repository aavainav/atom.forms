import { describe, expect, it } from "vitest";
import { ControllerManager } from "@forms/core";

import { ISaveController } from "../../src/controllers/save-controller";

/** A write the test finishes or fails when it chooses. */
function pending() {
    let finish: () => void = () => undefined;
    let fail: (error: Error) => void = () => undefined;
    const promise = new Promise<void>((resolve, reject) => {
        finish = resolve;
        fail = reject;
    });

    return { fail, finish, promise };
}

describe("SaveController", () => {
    it("says a write is under way until it settles", async () => {
        const save = new ControllerManager().getController<ISaveController>(ISaveController);
        const write = pending();

        const running = save.run(() => write.promise);
        expect(save.isSaving).toBe(true);

        write.finish();
        await running;

        expect(save.isSaving).toBe(false);
    });

    it("hands a second caller the write already under way, rather than writing again", async () => {
        const save = new ControllerManager().getController<ISaveController>(ISaveController);
        const write = pending();
        let writes = 0;
        const start = (): Promise<void> => {
            writes += 1;
            return write.promise;
        };

        const first = save.run(start);
        const second = save.run(start);
        write.finish();
        await Promise.all([first, second]);

        expect(second).toBe(first);
        expect(writes).toBe(1);
    });

    it("stops saying a write is under way when it fails, passing the failure on", async () => {
        const save = new ControllerManager().getController<ISaveController>(ISaveController);
        const write = pending();

        const running = save.run(() => write.promise);
        write.fail(new Error("The server is down."));

        await expect(running).rejects.toThrow("The server is down.");
        expect(save.isSaving).toBe(false);
    });

    it("writes again once the last write has settled", async () => {
        const save = new ControllerManager().getController<ISaveController>(ISaveController);
        let writes = 0;
        const write = async (): Promise<void> => { writes += 1; };

        await save.run(write);
        await save.run(write);

        expect(writes).toBe(2);
    });

    it("raises onChanged as a write starts and as it ends", async () => {
        const save = new ControllerManager().getController<ISaveController>(ISaveController);
        let changes = 0;
        save.onChanged(() => { changes += 1; });

        await save.run(async () => undefined);

        expect(changes).toBe(2);
    });
});
