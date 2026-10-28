import { describe, it } from "vitest";

import { RecordSection } from "../../../src/components/detail-page/record-section";
import { detailPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("RecordSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(detailPage, page => page.recordSection, RecordSection));
    });
});
