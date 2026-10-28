import { describe, it } from "vitest";

import { OfficerSection } from "../../../src/components/complaint-page/officer-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("OfficerSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.officerSection, OfficerSection));
    });
});
