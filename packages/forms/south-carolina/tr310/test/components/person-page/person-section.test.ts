import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { PersonSection } from "../../../src/components/person-page/person-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, personPage } from "../../fixtures/section";

describe("PersonSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(personPage, page => page.personSection, PersonSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.contributedTo, TR310ValueListId.yesNo],
                [section.state, ValueListId.state],
                [section.sex, TR310ValueListId.gender]
            ]
        });
    });
});
