import { describe, it } from "vitest";

import { ArraignmentSection } from "../../../src/components/complaint-page/arraignment-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("ArraignmentSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.arraignmentSection, ArraignmentSection));
    });
});
