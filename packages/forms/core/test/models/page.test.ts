import { describe, expect, it } from "vitest";

import { PageCollection } from "../../src/models/page-collection";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import { createTestForm } from "../fixtures/citation-form";
import { chargePage, createDealer, createNumberedForm, numberedChargeFields, numberedChargeSection } from "../fixtures/numbered-form";

/** The numbered form's first charge page, with its ticket number set when one is given. */
async function chargePageWith(ticketNumber?: string): Promise<PageModel> {
    const page = (await createNumberedForm()).get<PageCollection>(chargePage).getFirstPage<PageModel>();
    const section = page.get<SectionModel>(numberedChargeSection);

    return ticketNumber === undefined ? page : page.set(numberedChargeSection, section.set(numberedChargeFields.ticketNumber, section.get<StringFieldModel>(numberedChargeFields.ticketNumber).setValue(ticketNumber)));
}

const ticketNumberOf = (page: PageModel) => page.get<SectionModel>(numberedChargeSection).get<StringFieldModel>(numberedChargeFields.ticketNumber).getValue();

describe("PageModel", () => {
    /** A form whose pages say what they hold, such as a citation's charge, overrides it. */
    it("says nothing of what it holds by default", async () => {
        expect((await createTestForm()).getPages()[0].getSummary()).toBeUndefined();
    });

    describe("assignNumbers", () => {
        it("asks the host for a number for each empty box it numbers, saying which page and where", async () => {
            const dealer = createDealer();

            const numbered = await (await chargePageWith()).assignNumbers(dealer.assign, 2);

            expect(ticketNumberOf(numbered)).toBe("T-41");
            expect(dealer.asked).toEqual([{ page: "charge", pageOrdinal: 2 }]);
        });

        it("leaves a number the box already holds, and asks for none", async () => {
            const dealer = createDealer();
            const page = await chargePageWith("T-7");

            expect(await page.assignNumbers(dealer.assign, 0)).toBe(page);
            expect(dealer.asked).toEqual([]);
        });

        /** A page whose number can't be had isn't added at all, so nothing of it may change. */
        it("rejects when the host can't give one", async () => {
            await expect((await chargePageWith()).assignNumbers(async () => { throw new Error("offline"); }, 0)).rejects.toThrow("offline");
        });

        it("leaves a page with no box the host numbers as it is", async () => {
            const page = (await createTestForm()).getPages()[0];

            expect(await page.assignNumbers(createDealer().assign, 0)).toBe(page);
        });
    });

    describe("getHostNumbers", () => {
        it("answers the numbers the host gave the page, and none for an empty box", async () => {
            expect((await chargePageWith("T-7")).getHostNumbers()).toEqual(["T-7"]);
            expect((await chargePageWith()).getHostNumbers()).toEqual([]);
        });
    });
});
