import { beforeEach, describe, expect, it, vi } from "vitest";
import { IFormPackage } from "@forms/catalog";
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

/** Stands in for a form package's module. */
class FakeFormModule implements IModule {
    readonly name = "fake-form";
}

describe("WorkbenchBootstrapper.start", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("always loads the workbench module itself", async () => {
        await WorkbenchBootstrapper.start({ bootstrappers: [], forms: [], settings: {} });

        expect(useModules).toHaveBeenCalledWith([WorkbenchModule]);
    });

    it("loads the module each bootstrapper answers with, after the workbench module", async () => {
        const first = () => () => Promise.resolve<IModule>({ name: "first" });
        const second = () => () => Promise.resolve<IModule>({ name: "second" });

        await WorkbenchBootstrapper.start({ bootstrappers: [first, second], forms: [], settings: {} });

        expect(useModules.mock.calls[0][0]).toHaveLength(3);
        expect(useModules.mock.calls[0][0][0]).toBe(WorkbenchModule);
    });

    it("loads each form's module after the workbench module, ahead of the host's own", async () => {
        const form: IFormPackage = { load: () => Promise.resolve(FakeFormModule) };
        const page = () => () => Promise.resolve<IModule>({ name: "page" });

        await WorkbenchBootstrapper.start({ bootstrappers: [page], forms: [form], settings: {} });

        expect(useModules.mock.calls[0][0]).toHaveLength(3);
        expect(useModules.mock.calls[0][0][1]).toBe(form.load);
    });

    /** A bootstrapper answers with nothing when its form is not part of this host. */
    it("skips a bootstrapper that answers with nothing", async () => {
        const present = () => () => Promise.resolve<IModule>({ name: "present" });
        const absent = () => undefined;

        await WorkbenchBootstrapper.start({ bootstrappers: [absent, present, absent], forms: [], settings: {} });

        expect(useModules.mock.calls[0][0]).toHaveLength(2);
        expect(useModules.mock.calls[0][0].every((entry: unknown) => entry !== undefined)).toBe(true);
    });

    it("passes the settings through and loads", async () => {
        const settings = { "forms-module": { apiUrl: "https://example.test" } };

        await WorkbenchBootstrapper.start({ bootstrappers: [], forms: [], settings });

        expect(useSettings).toHaveBeenCalledWith(settings);
        expect(load).toHaveBeenCalledTimes(1);
    });
});
