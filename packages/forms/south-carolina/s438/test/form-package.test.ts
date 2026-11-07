import { describe, expect, it } from "vitest";

import { S438Citation } from "../src/form-package";
import { S438CitationModule } from "../src/module";

describe("S438Citation", () => {
    it("loads the form's module", async () => {
        expect(await S438Citation.load()).toBe(S438CitationModule);
    });
});
