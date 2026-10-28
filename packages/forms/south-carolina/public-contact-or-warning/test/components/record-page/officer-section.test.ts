import { describe, expect, it } from "vitest";

import { OfficerSection } from "../../../src/components/record-page/officer-section";
import { expectEveryBoxWritesItsField, mountSection, recordPage } from "../../fixtures/section";

const mount = () => mountSection(recordPage, page => page.officerSection, OfficerSection);

describe("OfficerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mount());
    });

    it("takes the SCCJA number as eight digits, writing its dash in", async () => {
        const mounted = await mount();
        const { scCjaNumber } = mounted.section();

        await mounted.type(scCjaNumber, "12345678");

        expect(mounted.value(scCjaNumber)).toBe("1234-5678");
    });
});
