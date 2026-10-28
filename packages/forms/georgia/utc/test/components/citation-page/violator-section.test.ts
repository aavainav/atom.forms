import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { ViolatorSection } from "../../../src/components/citation-page/violator-section";
import { GAUTCValueListId } from "../../../src/value-lists";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("ViolatorSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(citationPage, page => page.violatorSection, ViolatorSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.licenseState, ValueListId.state],
                [section.sex, GAUTCValueListId.sex],
                [section.state, ValueListId.state]
            ]
        });
    });
});
