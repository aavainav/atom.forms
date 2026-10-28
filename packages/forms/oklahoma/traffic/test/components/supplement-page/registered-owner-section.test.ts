import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { RegisteredOwnerSection } from "../../../src/components/supplement-page/registered-owner-section";
import { OKTrafficValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, supplementPage } from "../../fixtures/section";

describe("RegisteredOwnerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(supplementPage, page => page.registeredOwnerSection, RegisteredOwnerSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.sameAsSuspect, OKTrafficValueListId.yesNo],
                [section.state, ValueListId.state]
            ]
        });
    });
});
