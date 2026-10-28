import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { WitnessSection } from "../../../src/components/supplement-page/witness-section";
import { expectEveryBoxWritesItsField, mountSection, supplementPage } from "../../fixtures/section";

describe("WitnessSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(supplementPage, page => page.witnessSection, WitnessSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.state, ValueListId.state]
            ]
        });
    });
});
