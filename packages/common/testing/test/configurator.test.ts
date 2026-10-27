import { describe, expect, it, vi } from "vitest";
import { createOptions, ServiceMap } from "@shrub/core";

import { fakeConfigurator } from "../src/configurator";
import { fake } from "../src/fake";

describe("fakeConfigurator", () => {
    it("hands the module the services and the next step it is given", async () => {
        const services = fake<ServiceMap>(ServiceMap);
        const next = vi.fn(async () => undefined);

        const configurator = fakeConfigurator({ next, services });
        await configurator.next();

        expect(configurator.services).toBe(services);
        expect(next).toHaveBeenCalledOnce();
    });

    it("has a next step that does nothing, and services, unless given them", async () => {
        const configurator = fakeConfigurator();

        await expect(configurator.next()).resolves.toBeUndefined();
        expect(configurator.services).toBeInstanceOf(ServiceMap);
    });

    /** A module reading what a test did not set up would otherwise pass on whatever came back. */
    it("fails the test when the module reads its configuration or options", () => {
        const configurator = fakeConfigurator();

        expect(() => configurator.config.get({ key: Symbol("config") })).toThrowError("The module read something from its configurator it was not expected to.");
        expect(() => configurator.options.get(createOptions<object>("options", {}))).toThrowError("The module read something from its configurator it was not expected to.");
    });
});
