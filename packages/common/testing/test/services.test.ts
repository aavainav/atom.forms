import { describe, expect, it } from "vitest";
import { createService } from "@shrub/core";

import { createServices } from "../src/services";

interface IGreeter {
    greet(): string;
}

const IGreeter = createService<IGreeter>("testing-greeter");
const IClock = createService<IGreeter>("testing-clock");

describe("createServices", () => {
    it("answers each service the test registered, by its key", () => {
        const greeter: IGreeter = { greet: () => "Hello" };

        const services = createServices(registration => registration.registerInstance(IGreeter, greeter));

        expect(services.get<IGreeter>(IGreeter)).toBe(greeter);
    });

    /** As the app's own container does, so a test leaning on a service it never registered fails where it asks. */
    it("refuses a service the test never registered", () => {
        const services = createServices(() => undefined);

        expect(() => services.get<IGreeter>(IClock)).toThrowError("Service not registered for key 'testing-clock'.");
    });
});
