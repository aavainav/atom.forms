import { describe, it } from "vitest";

import { ChargeSection } from "../../../src/components/citation-page/charge-section";
import { citationPage, expectEveryBoxWritesItsField, mountSection } from "../../fixtures/section";

describe("ChargeSection", () => {
    /** A new citation stamps the date of the violation and closes its box; the citation number is drawn at the top of the page, by the header. */
    it("draws a box for each of its fields, each writing to its own field, with the stamped date closed", async () => {
        const mounted = await mountSection(citationPage, page => page.chargeSection, ChargeSection);

        await expectEveryBoxWritesItsField(mounted, { closed: [mounted.section().violationDate], drawnElsewhere: [mounted.section().citationNumber] });
    });
});
