import { describe, expect, it } from "vitest";

import { AgencySection } from "../../../src/components/record-page/agency-section";
import { PublicContactOrWarningValueListId } from "../../../src/value-lists";
import { expectEveryBoxWritesItsField, mountSection, recordPage } from "../../fixtures/section";

const mount = () => mountSection(recordPage, page => page.agencySection, AgencySection);

describe("AgencySection", () => {
    it("draws a box for each of its fields, each writing to its own field", async () => {
        const mounted = await mount();
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, { lists: [[section.county, PublicContactOrWarningValueListId.county]] });
    });

    it("draws its boxes without borders", async () => {
        const mounted = await mount();

        mounted.fields.forEach(field => expect(mounted.box(field)!.closest(".f-field-control")!.classList).toContain("border-0"));
    });
});
