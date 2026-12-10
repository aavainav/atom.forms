import { describe, expect, it } from "vitest";

import { PageCollection } from "../../src/models/page-collection";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import { chargeFields, chargeSection, createTestForm, violatorFields, violatorSection } from "../fixtures/citation-form";
import { chargePage, createDealer, createNumberedForm, numberedChargeFields, numberedChargeSection } from "../fixtures/numbered-form";

/** The numbered form's first charge page, with its ticket number set when one is given. */
async function chargePageWith(ticketNumber?: string): Promise<PageModel> {
    const page = (await createNumberedForm()).get<PageCollection>(chargePage).getFirstPage<PageModel>();
    const section = page.get<SectionModel>(numberedChargeSection);

    return ticketNumber === undefined ? page : page.set(numberedChargeSection, section.set(numberedChargeFields.ticketNumber, section.get<StringFieldModel>(numberedChargeFields.ticketNumber).setValue(ticketNumber)));
}

const ticketNumberOf = (page: PageModel) => page.get<SectionModel>(numberedChargeSection).get<StringFieldModel>(numberedChargeFields.ticketNumber).getValue();

/** The violator's first name, in a section every citation page shares. */
const firstNameOf = (page: PageModel) => page.get<SectionModel>(violatorSection).get<StringFieldModel>(violatorFields.firstName);

/** The charge's offense, in a section of the page's own. */
const offenseOf = (page: PageModel) => page.get<SectionModel>(chargeSection).get<StringFieldModel>(chargeFields.offenseDescription);

describe("PageModel", () => {
    /** A form whose pages say what they hold, such as a citation's charge, overrides it. */
    it("says nothing of what it holds by default", async () => {
        expect((await createTestForm()).getPages()[0].getSummary()).toBeUndefined();
    });

    describe("setIsLocked", () => {
        it("answers the same page when it already is as asked", async () => {
            const page = (await createTestForm()).getPages()[0];

            expect(page.isLocked).toBe(false);
            expect(page.setIsLocked(false)).toBe(page);
        });

        it("answers a locked copy, leaving the page it was called on as it was", async () => {
            const page = (await createTestForm()).getPages()[0];
            const locked = page.setIsLocked(true);

            expect(locked.isLocked).toBe(true);
            expect(page.isLocked).toBe(false);
            expect(locked.setIsLocked(true)).toBe(locked);
        });

        /** A locked page's shared sections are edited on the first page. */
        it("closes its shared sections' boxes for the page, and leaves its own open", async () => {
            const locked = (await createTestForm()).getPages()[0].setIsLocked(true);

            expect(firstNameOf(locked).disabledReasons).toEqual(["page"]);
            expect(offenseOf(locked).getIsEnabled()).toBe(true);
        });

        it("reopens them once unlocked", async () => {
            const unlocked = (await createTestForm()).getPages()[0].setIsLocked(true).setIsLocked(false);

            expect(firstNameOf(unlocked).getIsEnabled()).toBe(true);
        });

        it("keeps a box's other reasons through a lock and back", async () => {
            const page = (await createTestForm()).getPages()[0];
            const section = page.get<SectionModel>(violatorSection);
            const held = page.set(violatorSection, section.set(violatorFields.firstName, section.get<StringFieldModel>(violatorFields.firstName).setDisabled("host", true)));

            expect(firstNameOf(held.setIsLocked(true).setIsLocked(false)).disabledReasons).toEqual(["host"]);
        });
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

        /** The page goes in all the same, its box blank for a retry. */
        it("leaves the box blank when the host can't give one", async () => {
            const page = await chargePageWith();

            expect(ticketNumberOf(await page.assignNumbers(async () => { throw new Error("offline"); }, 0))).toBe("");
        });

        it("leaves a page with no box the host numbers as it is", async () => {
            const page = (await createTestForm()).getPages()[0];

            expect(await page.assignNumbers(createDealer().assign, 0)).toBe(page);
        });
    });

    describe("clearAssignedNumbers", () => {
        it("blanks the numbers the host gave, and hands back the same page with none to clear", async () => {
            const blank = await chargePageWith();

            expect(ticketNumberOf((await chargePageWith("T-7")).clearAssignedNumbers())).toBe("");
            expect(blank.clearAssignedNumbers()).toBe(blank);
        });
    });

    describe("copyAssignedNumbers", () => {
        it("fills each blank box from the same box on the page given", async () => {
            expect(ticketNumberOf((await chargePageWith()).copyAssignedNumbers(await chargePageWith("T-7")))).toBe("T-7");
        });

        it("hands back the same page when nothing is copied", async () => {
            const page = await chargePageWith("T-7");

            expect(page.copyAssignedNumbers(await chargePageWith("T-9"))).toBe(page);
        });
    });

    describe("getAssignedNumbers", () => {
        it("answers the numbers the host gave the page, and none for an empty box", async () => {
            expect((await chargePageWith("T-7")).getAssignedNumbers()).toEqual(["T-7"]);
            expect((await chargePageWith()).getAssignedNumbers()).toEqual([]);
        });
    });

    describe("getUnassignedNumbers", () => {
        it("answers the label of each box still waiting for the host's number, and none once it has one", async () => {
            expect((await chargePageWith()).getUnassignedNumbers()).toEqual(["Ticket #"]);
            expect((await chargePageWith("T-7")).getUnassignedNumbers()).toEqual([]);
        });
    });
});
