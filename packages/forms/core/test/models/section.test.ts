import { describe, expect, it } from "vitest";

import { PageCollection } from "../../src/models/page-collection";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import { chargePage, createDealer, createNumberedForm, numberedChargeFields, numberedChargeSection } from "../fixtures/numbered-form";
import { createRowsForm, getRow, rowFields, setRowValue } from "../fixtures/rows-form";

/** The numbered form's first charge, its ticket number blank. */
async function blankCharge(): Promise<SectionModel> {
    return (await createNumberedForm()).get<PageCollection>(chargePage).getFirstPage<PageModel>().get<SectionModel>(numberedChargeSection);
}

const ticketNumberOf = (section: SectionModel) => section.get<StringFieldModel>(numberedChargeFields.ticketNumber).getValue();

describe("SectionModel", () => {
    describe("assignNumbers", () => {
        it("asks the host for each blank box it numbers, saying which page", async () => {
            const dealer = createDealer();

            const numbered = await (await blankCharge()).assignNumbers(dealer.assign, { page: "charge", pageOrdinal: 1 });

            expect(ticketNumberOf(numbered)).toBe("T-41");
            expect(dealer.asked).toEqual([{ page: "charge", pageOrdinal: 1 }]);
        });

        it("leaves a number the box already holds, and asks for none", async () => {
            const dealer = createDealer();
            const section = await (await blankCharge()).assignNumbers(createDealer().assign, { page: "charge", pageOrdinal: 0 });

            expect(await section.assignNumbers(dealer.assign, { page: "charge", pageOrdinal: 0 })).toBe(section);
            expect(dealer.asked).toEqual([]);
        });

        it("leaves the box blank when the host can't give one", async () => {
            const section = await blankCharge();

            expect(await section.assignNumbers(async () => { throw new Error("offline"); }, { page: "charge", pageOrdinal: 0 })).toBe(section);
        });
    });

    describe("clearAssignedNumbers", () => {
        it("blanks every number the host gave, or only those named", async () => {
            const numbered = await (await blankCharge()).assignNumbers(createDealer().assign, { page: "charge", pageOrdinal: 0 });

            expect(ticketNumberOf(numbered.clearAssignedNumbers())).toBe("");
            expect(ticketNumberOf(numbered.clearAssignedNumbers(["T-41"]))).toBe("");
            expect(numbered.clearAssignedNumbers(["T-99"])).toBe(numbered);
        });

        it("hands back the same section when there is nothing to clear", async () => {
            const section = await blankCharge();

            expect(section.clearAssignedNumbers()).toBe(section);
        });
    });

    describe("copyAssignedNumbers", () => {
        it("fills a blank box from the same box on the section given", async () => {
            const numbered = await (await blankCharge()).assignNumbers(createDealer().assign, { page: "charge", pageOrdinal: 0 });

            expect(ticketNumberOf((await blankCharge()).copyAssignedNumbers(numbered))).toBe("T-41");
        });

        it("leaves a box that already holds a number, and hands back the same section when nothing is copied", async () => {
            const held = await (await blankCharge()).assignNumbers(createDealer().assign, { page: "charge", pageOrdinal: 0 });
            const other = await (await blankCharge()).assignNumbers(async () => "T-99", { page: "charge", pageOrdinal: 0 });

            expect(held.copyAssignedNumbers(other)).toBe(held);
        });

        it("copies nothing from a box that is blank", async () => {
            const section = await blankCharge();

            expect(section.copyAssignedNumbers(await blankCharge())).toBe(section);
        });
    });

    describe("getAssignedNumbers", () => {
        it("answers the numbers the host gave, and none for a blank box", async () => {
            const section = await blankCharge();

            expect(section.getAssignedNumbers()).toEqual([]);
            expect((await section.assignNumbers(createDealer().assign, { page: "charge", pageOrdinal: 0 })).getAssignedNumbers()).toEqual(["T-41"]);
        });
    });

    describe("getUnassignedNumbers", () => {
        it("answers the label of each box still waiting for the host's number", async () => {
            const section = await blankCharge();

            expect(section.getUnassignedNumbers()).toEqual(["Ticket #"]);
            expect((await section.assignNumbers(createDealer().assign, { page: "charge", pageOrdinal: 0 })).getUnassignedNumbers()).toEqual([]);
        });

        it("answers none for a section with no box the host numbers", async () => {
            expect(getRow(await createRowsForm(), 0).getUnassignedNumbers()).toEqual([]);
        });
    });

    describe("getIsFilled", () => {
        it("is not filled while it holds nothing", async () => {
            expect(getRow(await createRowsForm(), 0).getIsFilled()).toBe(false);
        });

        it("is not filled by a field the form numbers", async () => {
            const form = setRowValue(await createRowsForm(), 0, rowFields.position, "2");

            expect(getRow(form, 0).getIsFilled()).toBe(false);
        });

        /** A charge holding only the ticket number it was dealt holds no charge yet. */
        it("is not filled by a number the host gave", async () => {
            const page = (await (await createNumberedForm()).assignNumbers(createDealer().assign)).get<PageCollection>(chargePage).getFirstPage<PageModel>();

            expect(page.get<SectionModel>(numberedChargeSection).getIsFilled()).toBe(false);
        });

        it("is filled once any other field is answered", async () => {
            const form = setRowValue(await createRowsForm(), 0, rowFields.name, "Bea");

            expect(getRow(form, 0).getIsFilled()).toBe(true);
        });
    });

    describe("clearAutoNumbered", () => {
        it("sets the fields the form numbers back to their default, and leaves the rest", async () => {
            const form = setRowValue(setRowValue(await createRowsForm(), 0, rowFields.position, "2"), 0, rowFields.name, "Bea");
            const cleared = getRow(form, 0).clearAutoNumbered();

            expect(cleared.get<StringFieldModel>(rowFields.position).getValue()).toBe("");
            expect(cleared.get<StringFieldModel>(rowFields.name).getValue()).toBe("BEA");
        });

        /** The host's number is given once and kept. */
        it("leaves a number the host gave", async () => {
            const page = (await (await createNumberedForm()).assignNumbers(createDealer().assign)).get<PageCollection>(chargePage).getFirstPage<PageModel>();
            const section = page.get<SectionModel>(numberedChargeSection);

            expect(section.clearAutoNumbered()).toBe(section);
        });

        /** `numberPages` must hand back the same form when nothing has moved. */
        it("hands back the same section when there is nothing to clear", async () => {
            const row = getRow(await createRowsForm(), 0);

            expect(row.clearAutoNumbered()).toBe(row);
        });
    });
});
