import { describe, it } from "vitest";

import { ViolationInformationSection } from "../../../src/components/complaint-page/violation-information-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("ViolationInformationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.violationInformationSection, ViolationInformationSection));
    });
});
