import { describe, it } from "vitest";

import { CertificationSection } from "../../../src/components/complaint-page/certification-section";
import { complaintPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CertificationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(complaintPage, page => page.certificationSection, CertificationSection));
    });
});
