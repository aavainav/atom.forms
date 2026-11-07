import { describe, expect, it } from "vitest";

import { TR310Crash } from "../src/form-package";
import { TR310Module } from "../src/module";

describe("TR310Crash", () => {
    it("loads the form's module", async () => {
        expect(await TR310Crash.load()).toBe(TR310Module);
    });
});
