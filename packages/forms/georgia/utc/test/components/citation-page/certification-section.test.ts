import { describe, it } from "vitest";

import { CertificationSection } from "../../../src/components/citation-page/certification-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("CertificationSection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        await expectEveryBoxWritesItsField(await mountSection(citationPage, page => page.certificationSection, CertificationSection));
    });
});
