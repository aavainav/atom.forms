import { describe, expect, it } from "vitest";

import ArrestingOfficerSection from "../../../src/components/front-page/arresting-officer-section";
import { expectEveryBoxWritesItsField, frontPage, mountSection } from "../../fixtures/section";

const mount = () => mountSection(frontPage, page => page.arrestingOfficerSection, ArrestingOfficerSection);

describe("ArrestingOfficerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mount());
    });

    it("takes the SCCJA number as eight digits, writing its dash in and refusing letters", async () => {
        const mounted = await mount();
        const { sccjaOfficerNumber } = mounted.section();

        await mounted.type(sccjaOfficerNumber, "12345678");
        expect(mounted.value(sccjaOfficerNumber)).toBe("1234-5678");

        await mounted.type(sccjaOfficerNumber, "1234-567A");
        expect(mounted.box(sccjaOfficerNumber)).toHaveProperty("value", "1234-5678");
    });
});
