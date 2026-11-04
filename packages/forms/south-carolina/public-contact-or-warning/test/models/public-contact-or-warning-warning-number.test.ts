import { describe, expect, it } from "vitest";

import { createForm } from "../fixtures/form";

describe("the SC 432 warning number", () => {
    it("is dealt by the host to a new warning", async () => {
        const numbered = await (await createForm()).assignNumbers(async () => "W1");

        expect(numbered.mapper.extract(numbered).warningNumber).toBe("W1");
    });

    it("is the report number", async () => {
        const numbered = await (await createForm()).assignNumbers(async () => "W1");

        expect(numbered.getReportNumber()).toBe("W1");
    });

    it("is undefined until the host deals one", async () => {
        expect((await createForm()).getReportNumber()).toBeUndefined();
    });

    it("is called a warning number", async () => {
        expect((await createForm()).getReportNumberTerm()).toBe("warning number");
    });
});
