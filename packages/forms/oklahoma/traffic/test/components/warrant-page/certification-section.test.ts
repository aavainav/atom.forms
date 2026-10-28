import { describe, it } from "vitest";

import { CertificationSection } from "../../../src/components/warrant-page/certification-section";
import { expectEveryBoxWritesItsField, mountSection, warrantPage } from "../../fixtures/section";

describe("CertificationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(warrantPage, page => page.certificationSection, CertificationSection));
    });
});
