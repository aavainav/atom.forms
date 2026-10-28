import { describe, it } from "vitest";

import { RecordSection } from "../../../src/components/detail-page/record-section";
import { OKParkingValueListId } from "../../../src/value-lists";
import { detailPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("RecordSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(detailPage, page => page.recordSection, RecordSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.county, OKParkingValueListId.county]
            ]
        });
    });
});
