import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { PersonSection } from "../../../src/components/person-page/person-section";
import { DemoCrashValueListId } from "../../../src/value-lists";
import { personPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("PersonSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(personPage, page => page.personSection, PersonSection);
        const { injuryStatus, state } = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { lists: [[injuryStatus, DemoCrashValueListId.injuryStatus], [state, ValueListId.state]] });
    });
});
