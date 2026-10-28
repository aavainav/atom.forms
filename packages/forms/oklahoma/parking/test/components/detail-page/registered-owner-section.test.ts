import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { RegisteredOwnerSection } from "../../../src/components/detail-page/registered-owner-section";
import { detailPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("RegisteredOwnerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(detailPage, page => page.registeredOwnerSection, RegisteredOwnerSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.state, ValueListId.state]
            ]
        });
    });
});
