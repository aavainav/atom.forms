import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import OwnerSection from "../../../src/components/front-page/owner-section";
import { expectEveryBoxWritesItsField, frontPage, mountSection } from "../../fixtures/section";

describe("OwnerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(frontPage, page => page.ownerSection, OwnerSection);

        await expectEveryBoxWritesItsField(mounted, { lists: [[mounted.section().state, ValueListId.state]] });
    });
});
