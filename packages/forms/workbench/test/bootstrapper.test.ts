import { beforeEach, describe, expect, it, vi } from "vitest";
import { IModule } from "@shrub/core";

const load = vi.fn(() => Promise.resolve());
const useSettings = vi.fn((_settings: unknown) => ({ load }));
const useModules = vi.fn((_modules: ReadonlyArray<unknown>) => ({ useSettings }));

/** Only `ModuleLoader` is mocked: `WorkbenchModule` is built from the rest of `@shrub/core` at import time. */
vi.mock("@shrub/core", async importOriginal => ({
    ...(await importOriginal<Record<string, unknown>>()),
    ModuleLoader: { useModules }
}));

const { WorkbenchBootstrapper } = await import("../src/bootstrapper");
const { WorkbenchModule } = await import("../src/module");

describe("WorkbenchBootstrapper.start", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("always loads the workbench module itself", async () => {
        await WorkbenchBootstrapper.start({ bootstrappers: [], settings: {} });

        expect(useModules).toHaveBeenCalledWith([WorkbenchModule]);
    });

    it("loads the module each bootstrapper answers with, after the workbench module", async () => {
        const first = () => () => Promise.resolve<IModule>({ name: "first" });
        const second = () => () => Promise.resolve<IModule>({ name: "second" });

        await WorkbenchBootstrapper.start({ bootstrappers: [first, second], settings: {} });

        expect(useModules.mock.calls[0][0]).toHaveLength(3);
        expect(useModules.mock.calls[0][0][0]).toBe(WorkbenchModule);
    });

    /** A bootstrapper answers with nothing when its form is not part of this host. */
    it("skips a bootstrapper that answers with nothing", async () => {
        const present = () => () => Promise.resolve<IModule>({ name: "present" });
        const absent = () => undefined;

        await WorkbenchBootstrapper.start({ bootstrappers: [absent, present, absent], settings: {} });

        expect(useModules.mock.calls[0][0]).toHaveLength(2);
        expect(useModules.mock.calls[0][0].every((entry: unknown) => entry !== undefined)).toBe(true);
    });

    it("passes the settings through and loads", async () => {
        const settings = { "forms-module": { apiUrl: "https://example.test" } };

        await WorkbenchBootstrapper.start({ bootstrappers: [], settings });

        expect(useSettings).toHaveBeenCalledWith(settings);
        expect(load).toHaveBeenCalledTimes(1);
    });
});
