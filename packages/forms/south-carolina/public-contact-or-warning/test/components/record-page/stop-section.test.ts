import { describe, expect, it } from "vitest";

import { StopSection } from "../../../src/components/record-page/stop-section";
import { PublicContactOrWarningValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, recordPage } from "../../fixtures/section";

const mount = () => mountSection(recordPage, page => page.stopSection, StopSection);

describe("StopSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { lists: [[section.county, PublicContactOrWarningValueListId.county]] });
    });

    it("draws the date as a date box", async () => {
        const mounted = await mount();

        expect(mounted.box(mounted.section().date)).toHaveProperty("type", "date");
    });
});
