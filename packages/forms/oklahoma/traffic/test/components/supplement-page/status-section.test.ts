import { describe, it } from "vitest";
import { ValueListId } from "@forms/value-lists";

import { StatusSection } from "../../../src/components/supplement-page/status-section";
import { OKTrafficValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, supplementPage } from "../../fixtures/section";

describe("StatusSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(supplementPage, page => page.statusSection, StatusSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.signed, OKTrafficValueListId.yesNo],
                [section.requestWarrant, OKTrafficValueListId.yesNo],
                [section.trailerState, ValueListId.state],
                [section.schoolZone, OKTrafficValueListId.yesNo],
                [section.constructionWorkZone, OKTrafficValueListId.yesNo],
                [section.transient, OKTrafficValueListId.yesNo],
                [section.witnessCaptured, OKTrafficValueListId.yesNo],
                [section.noLicensePlate, OKTrafficValueListId.yesNo]
            ]
        });
    });
});
