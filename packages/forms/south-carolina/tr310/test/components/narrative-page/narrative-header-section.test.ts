import { describe, it } from "vitest";

import { NarrativeHeaderSection } from "../../../src/components/narrative-page/narrative-header-section";
import { expectEveryBoxWritesItsField, mountSection, narrativePage } from "../../fixtures/section";

describe("NarrativeHeaderSection", () => {
    /** The crash report number is the collision header's, shown here. */
    it("draws a box for each of its fields, each writing to its own field, the crash report number closed", async () => {
        const mounted = await mountSection(narrativePage, page => page.narrativeHeaderSection, NarrativeHeaderSection);

        await expectEveryBoxWritesItsField(mounted, { closed: [mounted.section().crashReportNumber] });
    });
});
