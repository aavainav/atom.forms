import { describe, it } from "vitest";

import { DamageSection } from "../../../src/components/unit-page/damage-section";
import { TR310ValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, unitPage } from "../../fixtures/section";

describe("DamageSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(unitPage, page => page.damageSection, DamageSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.initialPointOfContact, TR310ValueListId.damageArea],
                [section.areaOne, TR310ValueListId.damageArea],
                [section.areaTwo, TR310ValueListId.damageArea],
                [section.areaThree, TR310ValueListId.damageArea],
                [section.areaFour, TR310ValueListId.damageArea],
                [section.areaFive, TR310ValueListId.damageArea],
                [section.areaSix, TR310ValueListId.damageArea],
                [section.areaSeven, TR310ValueListId.damageArea],
                [section.areaEight, TR310ValueListId.damageArea],
                [section.areaNine, TR310ValueListId.damageArea],
                [section.areaTen, TR310ValueListId.damageArea],
                [section.areaEleven, TR310ValueListId.damageArea],
                [section.areaTwelve, TR310ValueListId.damageArea]
            ]
        });
    });
});
