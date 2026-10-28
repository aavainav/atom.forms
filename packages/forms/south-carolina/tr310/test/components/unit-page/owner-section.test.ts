import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { OwnerSection } from "../../../src/components/unit-page/owner-section";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("OwnerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(unitPage, page => page.ownerSection, OwnerSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.state, ValueListId.state]
            ]
        });
    });
});
