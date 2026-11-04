import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { PersonSection } from "../../../src/components/warning-page/person-section";
import { DemoWarningValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, warningPage } from "../../fixtures/section";

describe("PersonSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(warningPage, page => page.personSection, PersonSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.sex, DemoWarningValueListId.sex],
                [section.state, ValueListId.state]
            ]
        });
    });
});
