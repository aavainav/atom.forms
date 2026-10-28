import { describe, it } from "vitest";

import { ViolationInformationSection } from "../../../src/components/complaint-page/violation-information-section";
import { OKTrafficValueListId } from "../../../src/value-lists";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("ViolationInformationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mountSection(complaintPage, page => page.violationInformationSection, ViolationInformationSection);
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            lists: [
                [section.highFatalitySpeed, OKTrafficValueListId.yesNo]
            ]
        });
    });
});
