import { describe, expect, it } from "vitest";

import { SearchesSection } from "../../../src/components/record-page/searches-section";
import { expectEveryBoxWritesItsField, mountSection, recordPage } from "../../fixtures/section";

const mount = () => mountSection(recordPage, page => page.searchesSection, SearchesSection);

describe("SearchesSection", () => {
    it("draws a box for each of its fields, each writing to its own field, each yes/no pair answering one question", async () => {
        const mounted = await mount();
        const section = mounted.section();

        await expectEveryBoxWritesItsField(mounted, {
            oneOf: [[section.consentSearchRequestedYes, section.consentSearchRequestedNo], [section.consentGivenYes, section.consentGivenNo]]
        });
    });

    it("draws the yes/no answers as radios and the rest as checkboxes", async () => {
        const mounted = await mount();
        const { consentSearchRequestedYes, ofDriver } = mounted.section();

        expect(mounted.box(consentSearchRequestedYes)).toHaveProperty("type", "radio");
        expect(mounted.box(ofDriver)).toHaveProperty("type", "checkbox");
    });

    it("picks one answer once consent has been requested", async () => {
        const mounted = await mount();
        const { consentSearchRequested, consentSearchRequestedNo, consentSearchRequestedYes } = mounted.section();

        await mounted.enter(consentSearchRequested);
        await mounted.enter(consentSearchRequestedNo);
        await mounted.enter(consentSearchRequestedYes);

        expect([mounted.value(consentSearchRequestedYes), mounted.value(consentSearchRequestedNo)]).toEqual([true, false]);
    });

    it("keeps the other basis box shut until other is ticked, and opens it once it is", async () => {
        const mounted = await mount();
        const { basisOther, basisOtherSpecify } = mounted.section();

        expect(mounted.box(basisOtherSpecify)).toHaveProperty("disabled", true);

        await mounted.enter(basisOther);

        expect(mounted.box(basisOtherSpecify)).toHaveProperty("disabled", false);
    });
});
