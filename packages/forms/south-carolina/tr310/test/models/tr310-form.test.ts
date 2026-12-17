import { describe, expect, it } from "vitest";
import { ControllerManager, IPagePosition, PageDefinition } from "@forms/core";

import { ITR310Data } from "../../src/mapping/tr310-data";
import { TR310Mapper } from "../../src/mapping/tr310-mapper";
import { AdditionalPassengersSectionModel } from "../../src/models/narrative-page/additional-passengers-section";
import { PassengersSectionModel } from "../../src/models/person-page/passengers-section";
import { PersonPageModel } from "../../src/models/person-page/person-page";
import { TR310FormModel } from "../../src/models/tr310-form";
import { createForm } from "../fixtures/form";

describe("TR310FormModel", () => {
    describe("getCrashData", () => {
        const mapper = new TR310Mapper();
        const driver = { value: "1", description: "MV DRIVER" };
        const nonMotorist = { value: "3", description: "NON-MOTORIST" };

        it("takes no driver when the only person sharing the unit's number is not one", async () => {
            const form = await createForm();
            const populated = await mapper.populate(form, {
                data: {
                    persons: [{ personHeaderUnitNumber: "1", personHeaderPersonType: nonMotorist, personFirstName: "Riley" }],
                    units: [{ unitHeaderUnitNumber: "1" }]
                }
            });

            expect(populated.getCrashData().units[0].driverFirstName).toBe("");
        });

        /** The bug this guards: `.find()` took the first person sharing the unit's number, driver or not. */
        it("takes the driver over an earlier person sharing the same unit number who is not one", async () => {
            const form = await createForm();
            const populated = await mapper.populate(form, {
                data: {
                    persons: [
                        { personHeaderUnitNumber: "1", personHeaderPersonType: nonMotorist, personFirstName: "Riley" },
                        { personHeaderUnitNumber: "1", personHeaderPersonType: driver, personFirstName: "James" }
                    ],
                    units: [{ unitHeaderUnitNumber: "1" }]
                }
            });

            expect(populated.getCrashData().units[0].driverFirstName).toBe("JAMES");
        });

        it("matches a unit to its own driver, not another unit's", async () => {
            const form = await createForm();
            const populated = await mapper.populate(form, {
                data: {
                    persons: [
                        { personHeaderUnitNumber: "1", personHeaderPersonType: driver, personFirstName: "James" },
                        { personHeaderUnitNumber: "2", personHeaderPersonType: driver, personFirstName: "Dana" }
                    ],
                    units: [{ unitHeaderUnitNumber: "1" }, { unitHeaderUnitNumber: "2" }]
                }
            });

            const [unitOne, unitTwo] = populated.getCrashData().units;
            expect(unitOne.driverFirstName).toBe("JAMES");
            expect(unitTwo.driverFirstName).toBe("DANA");
        });
    });

    describe("its persons and units", () => {
        /** A new report opens with one person and one unit, and the person is that unit's. */
        it("opens with its first person linked to its first unit", async () => {
            const form = await createForm();
            const [person] = form.getPersonPages();

            expect(form.getLinkedPages(form.pageLinks[0], person)).toEqual([form.getUnitPages()[0]]);
        });
    });

    describe("numbering", () => {
        /** Each person page's Person # and Unit #, in page order. */
        const persons = (form: TR310FormModel) => form.getPersonPages().map(page => {
            const header = page.getPersonHeaderSection();
            return [header.getPersonNumber().getValue(), header.getUnitNumber().getValue()];
        });

        /** Each unit page's Unit #, in page order. */
        const units = (form: TR310FormModel) => form.getUnitPages().map(page => page.getUnitHeaderSection().getUnitNumber().getValue());

        /** Each passenger row's Person # and Unit # on the person page at `index`. */
        const passengers = (form: TR310FormModel, index: number) => form.getPersonPages()[index].getPassengersSection().getSections<PassengersSectionModel>()
            .map(row => [row.getPersonNumber().getValue(), row.getUnitNumber().getValue()]);

        /** Populates a new report with the data, laid over what the report itself holds, as a saved record or a preset would be. */
        async function populate(data: ITR310Data): Promise<TR310FormModel> {
            const form = await createForm();
            return await form.populate({ data: { ...form.extractData(), ...data } });
        }

        /** Loads a new report into controllers, as the report editor does, so every change is numbered. */
        async function load() {
            const controller = new ControllerManager().loadForm(await createForm());

            /** Types a passenger's first name into a row on the person page at `index`. */
            const fillPassenger = (index: number, row: number, name: string): void => {
                const page = controller.form.getPersonPages()[index];
                controller.getPageBinding(page.getDefinition<PageDefinition<PersonPageModel>>(), page.id!)
                    .getSectionCollection(page.passengersSection).getSection(row)
                    .setValue(page.getPassengersSection().getSections<PassengersSectionModel>()[row].firstName, name);
            };

            return { controller, fillPassenger };
        }

        it("opens a new report as Person 1 in Unit 1", async () => {
            const form = await createForm();

            expect(persons(form)).toEqual([["1", "1"]]);
            expect(units(form)).toEqual(["1"]);
        });

        it("numbers a pair as it is added, and closes the gap when one is removed", async () => {
            const { controller } = await load();
            await controller.addPage(controller.form.personPage);
            await controller.addPage(controller.form.personPage);

            expect(persons(controller.form)).toEqual([["1", "1"], ["2", "2"], ["3", "3"]]);

            await controller.removePage(controller.form.personPage, controller.form.getPersonPages()[1].id!);

            expect(persons(controller.form)).toEqual([["1", "1"], ["2", "2"]]);
            expect(units(controller.form)).toEqual(["1", "2"]);
        });

        /** Passengers are people too, numbered after their own person, in their person's unit. */
        it("numbers a filled passenger row after its person, moving the next person up", async () => {
            const { controller, fillPassenger } = await load();
            await controller.addPage(controller.form.personPage);

            fillPassenger(0, 0, "Alice");

            expect(passengers(controller.form, 0)).toEqual([["2", "1"], ["", ""], ["", ""], ["", ""]]);
            expect(persons(controller.form)).toEqual([["1", "1"], ["3", "2"]]);
        });

        it("blanks a passenger row's numbers when it is emptied, moving the next person back", async () => {
            const { controller, fillPassenger } = await load();
            await controller.addPage(controller.form.personPage);
            fillPassenger(0, 0, "Alice");

            fillPassenger(0, 0, "");

            expect(passengers(controller.form, 0)[0]).toEqual(["", ""]);
            expect(persons(controller.form)).toEqual([["1", "1"], ["2", "2"]]);
        });

        /** A record from elsewhere can list its units out of step with its persons. */
        it("numbers units by their pairs, not by where they are kept", async () => {
            const form = await populate({
                    persons: [{ personHeaderUnitId: "unit-b" }, { personHeaderUnitId: "unit-a" }],
                    units: [{ unitHeaderUnitId: "unit-a" }, { unitHeaderUnitId: "unit-b" }]
                });

            expect(persons(form)).toEqual([["1", "1"], ["2", "2"]]);
            expect(units(form)).toEqual(["2", "1"]);
        });

        it("numbers a unit linked to no one after the pairs, and leaves an unlinked person's Unit # blank", async () => {
            const form = await populate({
                    persons: [{ personHeaderUnitId: "unit-b" }, { personHeaderUnitId: "" }],
                    units: [{ unitHeaderUnitId: "unit-a" }, { unitHeaderUnitId: "unit-b" }]
                });

            expect(persons(form)).toEqual([["1", "1"], ["2", ""]]);
            expect(units(form)).toEqual(["2", "1"]);
        });

        it("numbers the additional passengers after everyone, keeping the Unit # the officer typed", async () => {
            const form = await populate({
                    persons: [{ passengers: [{ firstName: "Alice", lastName: "Whitfield" }] }],
                    additionalPassengers: [{ firstName: "Sam", lastName: "Rivera", unitNumber: "1" }]
                });
            const [row] = form.getNarrativePage().getAdditionalPassengersSection().getSections<AdditionalPassengersSectionModel>();

            expect(row.getPersonNumber().getValue()).toBe("3");
            expect(row.getUnitNumber().getValue()).toBe("1");
        });

        /** The officer types an overflow passenger's Unit #, often first, as it is the leftmost box. */
        it("keeps a Unit # typed into an otherwise empty additional passenger row, and numbers the person", async () => {
            const form = await populate({ additionalPassengers: [{ unitNumber: "2" }] });
            const [row] = form.getNarrativePage().getAdditionalPassengersSection().getSections<AdditionalPassengersSectionModel>();

            expect(row.getPersonNumber().getValue()).toBe("2");
            expect(row.getUnitNumber().getValue()).toBe("2");
        });

        it("leaves an empty additional passenger row without a Person #", async () => {
            const [, empty] = (await populate({ additionalPassengers: [{ unitNumber: "2" }, {}] }))
                .getNarrativePage().getAdditionalPassengersSection().getSections<AdditionalPassengersSectionModel>();

            expect(empty.getPersonNumber().getValue()).toBe("");
        });

        it("writes over numbers a record or preset brings", async () => {
            const form = await populate({ persons: [{ personHeaderPersonNumber: "9", personHeaderUnitNumber: "7" }], units: [{ unitHeaderUnitNumber: "7" }] });

            expect(persons(form)).toEqual([["1", "1"]]);
            expect(units(form)).toEqual(["1"]);
        });

        it("hands back the same form when nothing has moved", async () => {
            const form = await createForm();

            expect(form.numberPages()).toBe(form);
        });

        /** The collision header's Page #, Of and # of Units. */
        const counts = (form: TR310FormModel) => {
            const header = form.getCollisionPage().getHeaderSection();
            return [header.getPageNumber().getValue(), header.getPageCount().getValue(), header.getUnitCount().getValue()];
        };

        /** The crash report number each person, unit and narrative header shows. */
        const copies = (form: TR310FormModel) => [
            ...form.getPersonPages().map(page => page.getPersonHeaderSection().getCrashReportNumber().getValue()),
            ...form.getUnitPages().map(page => page.getUnitHeaderSection().getCrashReportNumber().getValue()),
            form.getNarrativePage().getNarrativeHeaderSection().getCrashReportNumber().getValue()
        ];

        /** The collision page, a person and their unit, and the narrative. */
        it("counts a new report as page 1 of 4, with one unit", async () => {
            expect(counts(await createForm())).toEqual(["1", "4", 1]);
        });

        it("counts the pages and units again as a pair is added and removed", async () => {
            const { controller } = await load();
            await controller.addPage(controller.form.personPage);

            expect(counts(controller.form)).toEqual(["1", "6", 2]);

            await controller.removePage(controller.form.personPage, controller.form.getPersonPages()[1].id!);

            expect(counts(controller.form)).toEqual(["1", "4", 1]);
        });

        /** The host deals the number once, onto the collision page. */
        it("shows the collision header's crash report number on every other page's header", async () => {
            const form = await populate({ headerCrashReportNumber: "2026-0004-001947", persons: [{}, {}], units: [{}, {}] });

            expect(copies(form)).toEqual(Array(5).fill("2026-0004-001947"));
        });

        it("writes over counts and copies a record or preset brings", async () => {
            const form = await populate({ headerPageCount: "9", headerPageNumber: "3", headerUnitCount: 7, persons: [{ personHeaderCrashReportNumber: "elsewhere" }] });

            expect(counts(form)).toEqual(["1", "4", 1]);
            expect(copies(form)).toEqual(["", "", ""]);
        });
    });

    describe("its header", () => {
        it("starts a new report at version 1, and keeps the version a record brings", async () => {
            const form = await createForm();
            const exported = await form.populate({ data: { ...form.extractData(), headerVersion: "2" } });

            expect(form.getCollisionPage().getHeaderSection().getVersion().getValue()).toBe("1");
            expect(exported.getCollisionPage().getHeaderSection().getVersion().getValue()).toBe("2");
        });

        /** The host raises the version, so nobody types it. */
        it("locks the version, new or loaded", async () => {
            const form = await createForm();
            const exported = await form.populate({ data: { ...form.extractData(), headerVersion: "2" } });

            expect(form.getCollisionPage().getHeaderSection().getVersion().getIsLocked()).toBe(true);
            expect(exported.getCollisionPage().getHeaderSection().getVersion().getIsLocked()).toBe(true);
        });

        /** The form or the host numbers them, so each is locked in the model, where review reads it too. */
        it("locks the numbers it gives", async () => {
            const header = (await createForm()).getCollisionPage().getHeaderSection();

            expect([header.getPageNumber(), header.getPageCount(), header.getUnitCount(), header.getCrashReportNumber()].map(field => field.getIsLocked())).toEqual([true, true, true, true]);
        });

        /** The status bar shows it. */
        it("answers its crash report number as the report's number, and none while it has none", async () => {
            const form = await createForm();
            const numbered = await form.populate({ data: { ...form.extractData(), headerCrashReportNumber: "2026-0004-001947" } });

            expect(form.getReportNumber()).toBeUndefined();
            expect(numbered.getReportNumber()).toBe("2026-0004-001947");
        });

        it("calls it a crash report number", async () => {
            expect((await createForm()).getReportNumberTerm()).toBe("crash report number");
        });
    });

    describe("FR-10 numbers", () => {
        /** A host dealing numbers as SCDPS writes them, noting each page it was asked for and each number handed back. */
        function host() {
            const asked: Array<IPagePosition> = [];
            const released: Array<[string, IPagePosition]> = [];

            return {
                asked,
                released,
                assign: async (page: IPagePosition): Promise<string> => {
                    asked.push(page);
                    return page.page === "unit-page" ? `XX-${String(asked.length).padStart(6, "0")}` : `26${String(asked.length).padStart(5, "0")}`;
                },
                release: async (number: string, page: IPagePosition): Promise<void> => {
                    released.push([number, page]);
                }
            };
        }

        /** Each unit page's FR-10 #, in page order. */
        const fr10s = (form: TR310FormModel) => form.getUnitPages().map(page => page.getUnitHeaderSection().getFr10Number().getValue());

        it("asks the host for a new report's crash report number and its first unit's FR-10 #", async () => {
            const { asked, assign } = host();
            const form = await (await createForm()).assignNumbers(assign);

            expect(asked).toHaveLength(2);
            expect(asked).toEqual(expect.arrayContaining([{ page: "collision-page", pageOrdinal: 0 }, { page: "unit-page", pageOrdinal: 0 }]));
            expect(fr10s(form)[0]).toMatch(/^XX-\d{6}$/);
        });

        /** The person page takes no number of its own. */
        it("asks for the unit's FR-10 # as a pair is added, and hands it back when the pair is removed", async () => {
            const { asked, assign, release, released } = host();
            const controller = new ControllerManager().loadForm(await createForm());
            controller.setAssignNumber(assign);
            controller.setReleaseNumber(release);

            await controller.addPage(controller.form.personPage);

            expect(asked).toEqual([{ page: "unit-page", pageOrdinal: 1 }]);
            expect(fr10s(controller.form)).toEqual(["", "XX-000001"]);

            await controller.removePage(controller.form.personPage, controller.form.getPersonPages()[1].id!);

            expect(released).toEqual([["XX-000001", { page: "unit-page", pageOrdinal: 1 }]]);
        });
    });

    describe("personal information", () => {
        /** It declares no copies, so printing offers all pages and then the public copy, blacking out these. */
        it("tags its boxes with all six kinds, and declares no copies of its own", async () => {
            const form = await createForm();

            expect(form.getPersonalInformationKinds()).toEqual(["address", "insurance", "medical", "narrative", "person", "vehicle"]);
            expect(form.printCopies).toEqual([]);
        });
    });
});
