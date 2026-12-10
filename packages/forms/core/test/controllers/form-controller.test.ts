import { beforeEach, describe, expect, it, vi } from "vitest";

import { ActivityEventArgs } from "../../src/controllers/controller-activity";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { IFormController, PageChangeBlockedError } from "../../src/controllers/form-controller";
import { OptionFieldModel } from "../../src/models/option-field";
import { PageCollection } from "../../src/models/page-collection";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import {
    chargeFields,
    chargeSection,
    citationPage,
    createTestForm,
    TestCitationForm,
    TestCitationPage,
    violatorFields,
    violatorSection
} from "../fixtures/citation-form";
import { createLinkedForm, personFields, personPage, unitFields, unitPage } from "../fixtures/linked-form";
import { createLockingForm, lockingPage, ownChargeFields, ownChargeSection, stopFields, stopSection, LockingCitationForm } from "../fixtures/locking-form";
import { chargePage, createDealer, createNumberedForm, getTicketNumbers, numberedChargeFields, numberedChargeSection } from "../fixtures/numbered-form";
import { createRowsForm, rowFields, rowsDefinition, rowsPage, TestRowsForm } from "../fixtures/rows-form";
import { HiddenFieldModel } from "../../src/models/hidden-field";

describe("FormController", () => {
    let controller: IFormController<TestCitationForm>;

    beforeEach(async () => {
        controller = new ControllerManager().loadForm(await createTestForm());
    });

    /** Reads one field off every page of the citation, in page order. */
    function readAll<TField extends StringFieldModel | OptionFieldModel>(
        sectionDefinition: typeof violatorSection | typeof chargeSection,
        fieldDefinition: Parameters<SectionModel["get"]>[0]): Array<TField> {
        return controller.form
            .getPages()
            .map(page => page.get<SectionModel>(sectionDefinition).get<TField>(fieldDefinition));
    }

    function firstPageId(): string {
        return controller.form.getPages()[0].id!;
    }

    function setFirstName(value: string): void {
        controller
            .getPageBinding(citationPage, firstPageId())
            .getSection(violatorSection)
            .setValue(violatorFields.firstName, value);
    }

    /** Loads a form into a manager of its own, so what the manager relays can be watched. */
    async function watched() {
        const manager = new ControllerManager();
        const formController = manager.loadForm(await createTestForm());
        const relayed: Array<ActivityEventArgs> = [];
        manager.onActivity(args => relayed.push(args));

        return { formController, relayed };
    }

    describe("the host's policies", () => {
        it("say the controller changed when one is set, holding the same form", () => {
            const form = controller.form;
            const changed = vi.fn();
            controller.onChanged(changed);

            controller.setConfirmDeletePage(async () => true);

            expect(changed).toHaveBeenCalledOnce();
            expect(controller.form).toBe(form);
        });

        it("are forgotten with the form once disposed", () => {
            controller.setConfirmDeletePage(async () => false);

            controller.dispose();

            expect(() => controller.form).toThrowError(/A form must be loaded/);
        });
    });

    describe("what a binding finds and says", () => {
        it("says when the form changes, whichever section the edit was in", () => {
            const changed = vi.fn();
            controller.getPageBinding(citationPage, firstPageId()).getSection(chargeSection).onChanged(changed);

            setFirstName("Dana");

            expect(changed).toHaveBeenCalledOnce();
        });

        it("finds what it gets, for a page, a section and a shared section", () => {
            const page = controller.getPageBinding(citationPage, firstPageId());

            expect(page.find()).toBe(page.get());
            expect(page.getSection(chargeSection).find()).toBe(page.getSection(chargeSection).get());
            expect(page.getSection(violatorSection).find()).toBe(page.getSection(violatorSection).get());
        });

        it("finds what it gets, for a section collection and one of its rows", async () => {
            const rowsController = new ControllerManager().loadForm(await createRowsForm());
            const collection = rowsController.getPageBinding(rowsPage, rowsController.form.getPages()[0].id!).getSectionCollection(rowsDefinition);

            expect(collection.find()).toBe(collection.get());
            expect(collection.getSection(1).find()).toBe(collection.getSection(1).get());
        });

        /** React asks a section on a page being removed for its value once more, before it unmounts it. */
        it("finds nothing once its page is removed, where get still throws", async () => {
            await controller.addPage(citationPage);
            const removed = controller.getPageBinding(citationPage, controller.form.getPages()[1].id!);
            const section = removed.getSection(chargeSection);

            await controller.removePage(citationPage, removed.pageId);

            expect(removed.find()).toBeUndefined();
            expect(section.find()).toBeUndefined();
            expect(() => section.get()).toThrowError(/no longer part of/);
        });
    });

    describe("a shared section's binding", () => {
        /** Run per page so each page keeps its own field ids, which are DOM ids. */
        it("fans a write out to every page while leaving each page its own field identities", async () => {
            await controller.addPage(citationPage);

            setFirstName("Dana");

            const fields = readAll<StringFieldModel>(violatorSection, violatorFields.firstName);

            expect(fields).toHaveLength(2);
            expect(fields.map(field => field.getValue())).toEqual(["DANA", "DANA"]);
            expect(new Set(fields.map(field => field.id)).size).toBe(2);
        });

        it("reads the same value whichever page's binding is asked", async () => {
            await controller.addPage(citationPage);
            setFirstName("Dana");

            const second = controller.form.getPages()[1];

            expect(controller.getPageBinding(citationPage, second.id!).getSection(violatorSection)
                .get().get<StringFieldModel>(violatorFields.firstName).getValue()).toBe("DANA");
        });

        it("leaves a section that is not shared alone on the other pages", async () => {
            await controller.addPage(citationPage);

            controller
                .getPageBinding(citationPage, firstPageId())
                .getSection(chargeSection)
                .setValue(chargeFields.offenseDescription, "Speeding");

            expect(readAll<StringFieldModel>(chargeSection, chargeFields.offenseDescription).map(field => field.getValue()))
                .toEqual(["SPEEDING", ""]);
        });
    });

    describe("a citation that locks its additional pages", () => {
        /** A real citation loaded with a second page. */
        async function locking(form?: LockingCitationForm): Promise<IFormController<LockingCitationForm>> {
            const locked = new ControllerManager().loadForm(form ?? await createLockingForm());
            await locked.addPage(lockingPage);
            return locked;
        }

        const pageBinding = (form: IFormController<LockingCitationForm>, index: number) => form.getPageBinding(lockingPage, form.form.getPages()[index].id!);
        const firstName = (form: IFormController<LockingCitationForm>, index: number) => pageBinding(form, index).getSection(stopSection).get().get<StringFieldModel>(stopFields.firstName);
        const isLocked = (form: IFormController<LockingCitationForm>) => form.form.getPages().map(page => page.isLocked);

        it("locks each page after the first, and not the first", async () => {
            expect(isLocked(await locking())).toEqual([false, true]);
        });

        it("locks the additional pages of a form loaded with them", async () => {
            const form = await createLockingForm();
            const loaded = new ControllerManager().loadForm(form.addPage(await lockingPage.createPage().initialize(), lockingPage));

            expect(isLocked(loaded)).toEqual([false, true]);
        });

        it("draws a locked page's shared section closed, and says it is locked", async () => {
            const form = await locking();

            expect(firstName(form, 1).getIsEnabled()).toBe(false);
            expect(pageBinding(form, 1).isSectionLocked(stopSection)).toBe(true);
        });

        it("leaves the first page open, and a locked page's own sections", async () => {
            const form = await locking();

            expect(firstName(form, 0).getIsEnabled()).toBe(true);
            expect(pageBinding(form, 0).isSectionLocked(stopSection)).toBe(false);
            expect(pageBinding(form, 1).getSection(ownChargeSection).get().get<StringFieldModel>(ownChargeFields.offense).getIsEnabled()).toBe(true);
            expect(pageBinding(form, 1).isSectionLocked(ownChargeSection)).toBe(false);
        });

        it("shows the first page's values on a locked page", async () => {
            const form = await locking();
            pageBinding(form, 0).getSection(stopSection).setValue(stopFields.firstName, "Dana");

            expect(firstName(form, 1).getValue()).toBe("DANA");
        });

        /** React reads the section until the form changes, so it must get the same one back. */
        it("answers the same section until the form changes", async () => {
            const section = pageBinding(await locking(), 1).getSection(stopSection);

            expect(section.get()).toBe(section.get());
            expect(section.find()).toBe(section.get());
        });

        it("closes a locked page's shared boxes in the report itself, for the page", async () => {
            const form = await locking();

            expect(form.form.getPages().map(page => page.get<SectionModel>(stopSection).get<StringFieldModel>(stopFields.firstName).disabledReasons)).toEqual([[], ["page"]]);
        });

        it("unlocks the page that becomes first when the first is removed", async () => {
            const form = await locking();
            const second = form.form.getPages()[1].id!;
            // the first page of a set stays, so it goes the way a mapper's rewrite would take it
            form.update({ update: current => current.removePage(0, lockingPage) });

            expect(isLocked(form)).toEqual([false]);
            expect(form.getPageBinding(lockingPage, second).getSection(stopSection).get().get<StringFieldModel>(stopFields.firstName).getIsEnabled()).toBe(true);
        });

        it("locks nothing where the host turns it off", async () => {
            const form = await locking((await createLockingForm()).applySettings({ lockAdditionalPages: false }).form);

            expect(isLocked(form)).toEqual([false, false]);
            expect(firstName(form, 1).getIsEnabled()).toBe(true);
        });

        it("locks nothing on a form that isn't a citation", async () => {
            await controller.addPage(citationPage);

            expect(controller.form.getPages().map(page => page.isLocked)).toEqual([false, false]);
        });
    });

    describe("a section collection's binding", () => {
        let rowsController: IFormController<TestRowsForm>;

        beforeEach(async () => {
            rowsController = new ControllerManager().loadForm(await createRowsForm());
        });

        function firstRowsPageId(): string {
            return rowsController.form.getPages()[0].id!;
        }

        function binding() {
            return rowsController.getPageBinding(rowsPage, firstRowsPageId()).getSectionCollection(rowsDefinition);
        }

        it("gets the collection with all of its rows", () => {
            expect(binding().get().getSections()).toHaveLength(3);
        });

        it("hands back the same binding for the same collection", () => {
            const pageBinding = rowsController.getPageBinding(rowsPage, firstRowsPageId());

            expect(pageBinding.getSectionCollection(rowsDefinition)).toBe(pageBinding.getSectionCollection(rowsDefinition));
        });

        it("hands back the same row binding for the same index", () => {
            expect(binding().getSection(1)).toBe(binding().getSection(1));
        });

        it("reads the row at the given index", () => {
            binding().getSection(1).setValue(rowFields.name, "Riley");

            expect(binding().getSection(1).get().get<StringFieldModel>(rowFields.name).getValue()).toBe("RILEY");
        });

        it("writes to one row without disturbing the others", () => {
            binding().getSection(1).setValue(rowFields.name, "Riley");

            const names = binding().get().getSections().map(section => section.get<StringFieldModel>(rowFields.name).getValue());

            expect(names).toEqual(["", "RILEY", ""]);
        });

        it("computes a row's update from its own current state, not a stale snapshot", () => {
            const row = binding().getSection(0);
            row.setValue(rowFields.name, "Dana");

            row.update({ update: section => section.set(rowFields.name, section.get<StringFieldModel>(rowFields.name).setValue(section.get<StringFieldModel>(rowFields.name).getValue() + " Lee")) });

            expect(row.get().get<StringFieldModel>(rowFields.name).getValue()).toBe("DANA LEE");
        });

        it("computes a collection update from its own current state", () => {
            binding().update({
                update: collection => collection.replace(2, collection.getSections()[2].set(rowFields.name, collection.getSections()[2].get<StringFieldModel>(rowFields.name).setValue("Sam")))
            });

            expect(binding().get().getSections()[2].get<StringFieldModel>(rowFields.name).getValue()).toBe("SAM");
        });

        it("relays a row's update reason through, the same as any other section binding", async () => {
            const manager = new ControllerManager();
            const formController = manager.loadForm(await createRowsForm());
            const relayed: Array<ActivityEventArgs> = [];
            manager.onActivity(args => relayed.push(args));
            const pageId = formController.form.getPages()[0].id!;

            formController.getPageBinding(rowsPage, pageId).getSectionCollection(rowsDefinition).getSection(0).update({
                update: section => section.set(rowFields.name, section.get<StringFieldModel>(rowFields.name).setValue("Dana")),
                reason: { kind: "dropped", type: "person" }
            });

            expect(relayed).toHaveLength(1);
            expect(relayed[0]).toMatchObject({ activity: { kind: "dropped", type: "person" } });
        });
    });

    describe("locator", () => {
        it("locates fields on the form the controller holds now", async () => {
            await controller.addPage(citationPage);
            const added = controller.form.get<PageCollection>(citationPage).findPageByIndex(1);
            const description = added.get<SectionModel>(chargeSection).get<StringFieldModel>(chargeFields.offenseDescription);

            expect(controller.locator.find({ field: "offense-description", page: "citation", pageOrdinal: 1, section: "charge", sectionOrdinal: 0 }))
                .toEqual({ fieldId: description.id, pageId: added.id });
        });
    });

    describe("addPage", () => {
        it("answers the id of the page it added", async () => {
            const added = await controller.addPage(citationPage);

            expect(added).toEqual([controller.form.getPagesFor(citationPage)[1].id]);
        });

        /** A page arrives from `createPage` empty, so without seeding it would show blank shared sections. */
        it("seeds a new page's shared sections from the first page, field by field", async () => {
            setFirstName("Dana");

            await controller.addPage(citationPage);

            const fields = readAll<StringFieldModel>(violatorSection, violatorFields.firstName);

            expect(fields.map(field => field.getValue())).toEqual(["DANA", "DANA"]);
            expect(fields[0].id).not.toBe(fields[1].id);
        });

        it("does not seed a section that is not shared", async () => {
            controller
                .getPageBinding(citationPage, firstPageId())
                .getSection(chargeSection)
                .setValue(chargeFields.offenseCode, { description: "Alpha", value: "A" });

            await controller.addPage(citationPage);

            const codes = readAll<OptionFieldModel>(chargeSection, chargeFields.offenseCode);

            expect(codes[0].getValue()).toEqual({ value: "A", description: "Alpha" });
            expect(codes[1].getValue()).toEqual({ value: "", description: "" });
        });

        it("appends the page to the collection", async () => {
            await controller.addPage(citationPage);

            expect(controller.form.get<PageCollection>(citationPage).pages).toHaveLength(2);
        });

        /** Characterization: a new page on a read-only form gets its shared sections disabled and its own enabled. */
        it("carries a shared field's own lock onto a new page, and only that field's", async () => {
            controller.setForm(controller.form.mapPages<TestCitationPage>(citationPage, page => {
                const section = page.get<SectionModel>(violatorSection);
                return page.set(violatorSection, section.set(violatorFields.firstName, section.get<StringFieldModel>(violatorFields.firstName).setDisabled("form", true)));
            }));

            await controller.addPage(citationPage);

            const added = controller.form.getPages()[1];

            expect(added.get<SectionModel>(violatorSection)
                .get<StringFieldModel>(violatorFields.firstName).getIsLocked()).toBe(true);
            expect(added.get<SectionModel>(violatorSection)
                .get<StringFieldModel>(violatorFields.dateOfBirth).getIsEnabled()).toBe(true);
            expect(added.get<SectionModel>(chargeSection)
                .get<StringFieldModel>(chargeFields.offenseDescription).getIsEnabled()).toBe(true);
        });

        /** The mode is the form's, so a page added under it arrives open; adding is closed outside editable anyway. */
        it("does not carry the mode onto a new page", async () => {
            controller.setForm(controller.form.setMode("viewable"));

            await controller.addPage(citationPage);

            expect(controller.form.getPages()[1].get<SectionModel>(violatorSection)
                .get<StringFieldModel>(violatorFields.firstName).getIsEnabled()).toBe(true);
        });
    });

    describe("removePage", () => {
        it("removes the identified page and reports that it did", async () => {
            await controller.addPage(citationPage);
            const removed = controller.form.getPages()[1].id!;

            await expect(controller.removePage(citationPage, removed)).resolves.toBe(true);

            expect(controller.form.getPages()).toHaveLength(1);
            expect(controller.form.getPages()[0].id).not.toBe(removed);
        });

        it("refuses the first page, since a form always keeps one", async () => {
            await controller.addPage(citationPage);

            await expect(controller.removePage(citationPage, firstPageId())).resolves.toBe(false);

            expect(controller.form.getPages()).toHaveLength(2);
        });

        it("refuses a page that doesn't repeat", async () => {
            const manager = new ControllerManager();
            const formController = manager.loadForm(await createRowsForm());

            await expect(formController.removePage(rowsPage, formController.form.getPages()[0].id!)).resolves.toBe(false);
            await expect(formController.addPage(rowsPage)).rejects.toThrowError("cannot be added");
        });

        it("reports false for a page it no longer holds", async () => {
            await expect(controller.removePage(citationPage, "not-a-page")).resolves.toBe(false);
        });

        it("leaves the page in place when the confirm policy declines", async () => {
            await controller.addPage(citationPage);
            controller.setConfirmDeletePage(async () => false);

            await expect(controller.removePage(citationPage, controller.form.getPages()[1].id!)).resolves.toBe(false);

            expect(controller.form.getPages()).toHaveLength(2);
        });
    });

    describe("page changes", () => {
        it("reports a page added, naming where it sits", async () => {
            const { formController, relayed } = await watched();

            await formController.addPage(citationPage);

            expect(relayed).toEqual([{ activity: { kind: "page-added", page: "citation", pageOrdinal: 1 }, form: formController.form }]);
        });

        it("reports a page removed, naming where it sat", async () => {
            const { formController, relayed } = await watched();
            await formController.addPage(citationPage);
            relayed.length = 0;

            await formController.removePage(citationPage, formController.form.getPages()[1].id!);

            expect(relayed).toEqual([{ activity: { kind: "page-removed", page: "citation", pageOrdinal: 1 }, form: formController.form }]);
        });

        it("reports nothing when the confirm policy declines the removal", async () => {
            const { formController, relayed } = await watched();
            await formController.addPage(citationPage);
            relayed.length = 0;
            formController.setConfirmDeletePage(async () => false);

            await formController.removePage(citationPage, formController.form.getPages()[1].id!);

            expect(relayed).toEqual([]);
        });

        it("reports nothing for a page it no longer holds", async () => {
            const { formController, relayed } = await watched();

            await formController.removePage(citationPage, "not-a-page");

            expect(relayed).toEqual([]);
        });
    });

    describe("numbers the host gives", () => {
        /** A form whose charge pages each take a number from the host, loaded into a manager whose activity and errors are watched. */
        async function numbered() {
            const manager = new ControllerManager();
            const formController = manager.loadForm(await createNumberedForm());
            const errors: Array<string> = [];
            const relayed: Array<ActivityEventArgs> = [];
            manager.onActivity(args => relayed.push(args));
            manager.onError(message => errors.push(message));

            return { errors, formController, relayed };
        }

        it("asks the policy for an added page's number, saying where the page will sit", async () => {
            const { formController } = await numbered();
            const dealer = createDealer();
            formController.setAssignNumber(dealer.assign);

            await formController.addPage(chargePage);

            expect(getTicketNumbers(formController.form)).toEqual(["", "T-41"]);
            expect(dealer.asked).toEqual([{ page: "charge", pageOrdinal: 1 }]);
        });

        /** The officer can carry on writing; the number is asked for again later. */
        it("adds the page with its box blank, and says a number could not be assigned, when the policy can't give one", async () => {
            const { errors, formController, relayed } = await numbered();
            formController.setAssignNumber(async () => { throw new Error("offline"); });

            await formController.addPage(chargePage);

            expect(getTicketNumbers(formController.form)).toEqual(["", ""]);
            expect(relayed.map(args => args.activity)).toEqual([{ kind: "page-added", page: "charge", pageOrdinal: 1 }]);
            expect(errors).toEqual(["A number could not be assigned to the new page."]);
        });

        it("leaves the box empty without a policy", async () => {
            const { formController } = await numbered();

            await formController.addPage(chargePage);

            expect(getTicketNumbers(formController.form)).toEqual(["", ""]);
        });

        it("says nothing when the page is given its number", async () => {
            const { errors, formController } = await numbered();
            formController.setAssignNumber(createDealer().assign);

            await formController.addPage(chargePage);

            expect(errors).toEqual([]);
        });

        it("tells the policy each number a removed page held, after it is gone, and reports it for the audit", async () => {
            const { formController, relayed } = await numbered();
            formController.setAssignNumber(createDealer().assign);
            await formController.addPage(chargePage);
            const release = vi.fn(async () => undefined);
            formController.setReleaseNumber(release);
            relayed.length = 0;

            await formController.removePage(chargePage, formController.form.getPages()[1].id!);

            expect(release).toHaveBeenCalledWith("T-41", { page: "charge", pageOrdinal: 1 });
            expect(relayed.map(args => args.activity)).toEqual([
                { kind: "page-removed", page: "charge", pageOrdinal: 1 },
                { kind: "number-released", number: "T-41", page: "charge", pageOrdinal: 1 }
            ]);
        });

        it("releases nothing for a page whose box is empty", async () => {
            const { formController } = await numbered();
            await formController.addPage(chargePage);
            const release = vi.fn(async () => undefined);
            formController.setReleaseNumber(release);

            await formController.removePage(chargePage, formController.form.getPages()[1].id!);

            expect(release).not.toHaveBeenCalled();
        });

        /** The host was asked while the form could still change. */
        it("adds nothing, and gives the number back, when the pages are locked while the number is fetched", async () => {
            const { formController } = await numbered();
            const release = vi.fn(async () => undefined);
            formController.setReleaseNumber(release);
            formController.setAssignNumber(async () => {
                formController.update({ update: form => form.lockPageSet(chargePage) });
                return "T-41";
            });

            await expect(formController.addPage(chargePage)).rejects.toBeInstanceOf(PageChangeBlockedError);

            expect(formController.form.getPages()).toHaveLength(1);
            expect(release).toHaveBeenCalledWith("T-41", { page: "charge", pageOrdinal: 1 });
        });

        describe("fillNumbers", () => {
            it("fills every blank box through the policy, and answers that the form holds them all", async () => {
                const { formController } = await numbered();
                await formController.addPage(chargePage);
                formController.setAssignNumber(createDealer().assign);

                await expect(formController.fillNumbers()).resolves.toBe(true);
                expect(getTicketNumbers(formController.form)).toEqual(["T-41", "T-42"]);
            });

            it("leaves the boxes blank, and answers false, when the host can't give one", async () => {
                const { formController } = await numbered();
                formController.setAssignNumber(async () => { throw new Error("offline"); });

                await expect(formController.fillNumbers()).resolves.toBe(false);
                expect(getTicketNumbers(formController.form)).toEqual([""]);
            });

            /** The officer may type while the host is asked. */
            it("keeps an edit made while the host was asked", async () => {
                const { formController } = await numbered();
                const page = formController.form.getPages()[0];
                formController.setAssignNumber(async () => {
                    formController.getPageBinding(chargePage, page.id!).getSection(numberedChargeSection).setValue(numberedChargeFields.description, "Speeding");
                    return "T-41";
                });

                await formController.fillNumbers();

                const section = formController.form.getPages()[0].get<SectionModel>(numberedChargeSection);
                expect(section.get<StringFieldModel>(numberedChargeFields.description).getValue()).toBe("SPEEDING");
                expect(getTicketNumbers(formController.form)).toEqual(["T-41"]);
            });

            it("asks the host only once when asked twice at once", async () => {
                const { formController } = await numbered();
                const dealer = createDealer();
                formController.setAssignNumber(dealer.assign);

                await Promise.all([formController.fillNumbers(), formController.fillNumbers()]);

                expect(dealer.asked).toHaveLength(1);
            });

            it("asks nothing without a policy, answering whether every box is filled", async () => {
                const { formController } = await numbered();

                await expect(formController.fillNumbers()).resolves.toBe(false);
                expect(getTicketNumbers(formController.form)).toEqual([""]);
            });
        });
    });

    describe("a paired page", () => {
        /** Loads a linked form of one person on one unit into a manager of its own, so what it relays can be watched. */
        async function paired() {
            const manager = new ControllerManager();
            const formController = manager.loadForm(await createLinkedForm([{ id: "unit-1", type: "Car" }], [{ name: "Ann", unitId: "unit-1" }]));
            const errors: Array<string> = [];
            const relayed: Array<ActivityEventArgs> = [];
            manager.onActivity(args => relayed.push(args));
            manager.onError(message => errors.push(message));

            const persons = () => formController.form.get<PageCollection>(personPage).pages;
            const units = () => formController.form.get<PageCollection>(unitPage).pages;

            return { errors, formController, persons, relayed, units };
        }

        function readId(page: PageModel, fieldDefinition: typeof personFields.unitId | typeof unitFields.unitId): string {
            return page.getFields<HiddenFieldModel>(fieldDefinition)[0].getValue();
        }

        it("adds the unit with a person, the person pointing at it", async () => {
            const { formController, persons, units } = await paired();

            await formController.addPage(personPage);

            expect(persons()).toHaveLength(2);
            expect(units()).toHaveLength(2);
            expect(readId(units()[1], unitFields.unitId)).not.toBe("");
            expect(readId(persons()[1], personFields.unitId)).toBe(readId(units()[1], unitFields.unitId));
        });

        /** The page collection shows the first of them, so the officer lands on the person. */
        it("answers the ids of the pair, the link's first page first, whichever of them was added", async () => {
            const { formController, persons, units } = await paired();

            const fromPerson = await formController.addPage(personPage);
            const fromUnit = await formController.addPage(unitPage);

            expect(fromPerson).toEqual([persons()[1].id, units()[1].id]);
            expect(fromUnit).toEqual([persons()[2].id, units()[2].id]);
        });

        /** A pair is still added together, the page the host couldn't number left blank. */
        it("adds both, and says a number could not be assigned, when its partner can't be numbered", async () => {
            const { errors, formController, persons, units } = await paired();
            const release = vi.fn(async () => undefined);
            formController.setReleaseNumber(release);
            formController.setAssignNumber(async () => "T-41");
            // the linked pages have no box the host numbers, so the unit still waiting for one stands in for a refusal
            vi.spyOn(PageModel.prototype, "getUnassignedNumbers").mockReturnValueOnce([]).mockReturnValueOnce(["Unit #"]);

            await formController.addPage(personPage);

            expect([persons().length, units().length]).toEqual([2, 2]);
            expect(release).not.toHaveBeenCalled();
            expect(errors).toEqual(["A number could not be assigned to the new page."]);
        });

        it("adds the person with a unit, the same way", async () => {
            const { formController, persons, units } = await paired();

            await formController.addPage(unitPage);

            expect(persons()).toHaveLength(2);
            expect(readId(persons()[1], personFields.unitId)).toBe(readId(units()[1], unitFields.unitId));
        });

        it("reports a page added for each, the person first", async () => {
            const { formController, relayed } = await paired();

            await formController.addPage(unitPage);

            expect(relayed.map(args => args.activity)).toEqual([
                { kind: "page-added", page: "person", pageOrdinal: 1 },
                { kind: "page-added", page: "unit", pageOrdinal: 1 }
            ]);
        });

        it("removes its partner with it, reporting a page removed for each", async () => {
            const { formController, persons, relayed, units } = await paired();
            await formController.addPage(personPage);
            relayed.length = 0;

            await expect(formController.removePage(unitPage, units()[1].id!)).resolves.toBe(true);

            expect(persons()).toHaveLength(1);
            expect(units()).toHaveLength(1);
            expect(relayed.map(args => args.activity)).toEqual([
                { kind: "page-removed", page: "unit", pageOrdinal: 1 },
                { kind: "page-removed", page: "person", pageOrdinal: 1 }
            ]);
        });

        it("hands the confirm policy its partner", async () => {
            const { formController, persons, units } = await paired();
            await formController.addPage(personPage);
            const asked: Array<ReadonlyArray<PageModel>> = [];
            formController.setConfirmDeletePage(async (_, linked) => {
                asked.push(linked);
                return false;
            });

            await formController.removePage(unitPage, units()[1].id!);

            expect(asked.map(linked => linked.map(page => page.id))).toEqual([[persons()[1].id]]);
        });

        it("removes neither when the confirm policy declines", async () => {
            const { formController, persons, relayed, units } = await paired();
            await formController.addPage(personPage);
            relayed.length = 0;
            formController.setConfirmDeletePage(async () => false);

            await expect(formController.removePage(personPage, persons()[1].id!)).resolves.toBe(false);

            expect(persons()).toHaveLength(2);
            expect(units()).toHaveLength(2);
            expect(relayed).toEqual([]);
        });

        it("hands the confirm policy nothing for a page that stands alone", async () => {
            const asked: Array<ReadonlyArray<PageModel>> = [];
            await controller.addPage(citationPage);
            controller.setConfirmDeletePage(async (_, linked) => {
                asked.push(linked);
                return true;
            });

            await controller.removePage(citationPage, controller.form.getPages()[1].id!);

            expect(asked).toEqual([[]]);
        });
    });

    describe("update", () => {
        it("publishes a new form and raises onChanged once", () => {
            const before = controller.form;
            let raised = 0;
            controller.onChanged(() => { raised += 1; });

            setFirstName("Dana");

            expect(controller.form).not.toBe(before);
            expect(raised).toBe(1);
        });

        /** An answer can move the numbers after it, so every change is numbered before it is published. */
        it("numbers the form each update produces, and publishes what that answers", () => {
            const numbered = controller.form.setStatus("issued");
            vi.spyOn(TestCitationForm.prototype, "numberPages").mockReturnValue(numbered);

            setFirstName("Dana");

            expect(controller.form).toBe(numbered);
        });

        /** The models are immutable, so an update that changed nothing returns the same instance and publishes nothing. */
        it("raises nothing when the update returns the form unchanged", () => {
            let raised = 0;
            controller.onChanged(() => { raised += 1; });

            controller.update({ update: form => form });

            expect(raised).toBe(0);
        });
    });

    describe("an update that names what it was", () => {
        it("is relayed by the manager, with the form it produced", async () => {
            const { formController, relayed } = await watched();

            formController.update({ update: form => form.setStatus("issued"), reason: { kind: "dropped", type: "person" } });

            expect(relayed).toEqual([{ activity: { kind: "dropped", type: "person" }, form: formController.form }]);
        });

        it("is relayed when a section binding names it, since every edit goes through the form controller", async () => {
            const { formController, relayed } = await watched();
            const pageId = formController.form.getPages()[0].id!;

            formController.getPageBinding(citationPage, pageId).getSection(chargeSection).update({
                update: section => section.set(chargeFields.offenseDescription, section.get<StringFieldModel>(chargeFields.offenseDescription).setValue("Speeding")),
                reason: { kind: "dropped", type: "violation" }
            });

            expect(relayed).toHaveLength(1);
            expect(relayed[0]).toMatchObject({ activity: { kind: "dropped", type: "violation" } });
        });

        it("is relayed when a single value is set with a reason, through a section or a shared one", async () => {
            const { formController, relayed } = await watched();
            const page = formController.getPageBinding(citationPage, formController.form.getPages()[0].id!);

            page.getSection(chargeSection).setValue(chargeFields.offenseDescription, "Speeding", { kind: "external-edited", vendor: "easy-street-draw" });
            page.getSection(violatorSection).setValue(violatorFields.firstName, "Dana", { kind: "external-edited", vendor: "crash-designer" });

            expect(relayed.map(args => args.activity)).toEqual([
                { kind: "external-edited", vendor: "easy-street-draw" },
                { kind: "external-edited", vendor: "crash-designer" }
            ]);
        });

        it("relays nothing for an update that names nothing", async () => {
            const { formController, relayed } = await watched();

            formController.update({ update: form => form.setStatus("issued") });

            expect(relayed).toEqual([]);
        });

        it("relays nothing when the update returns the form unchanged", async () => {
            const { formController, relayed } = await watched();

            formController.update({ update: form => form, reason: { kind: "dropped", type: "person" } });

            expect(relayed).toEqual([]);
        });
    });

    describe("a page binding's isSectionLocked", () => {
        it("says whether the form has locked the section", () => {
            controller.update({ update: form => form.lockSection(chargeSection) });
            const binding = controller.getPageBinding(citationPage, firstPageId());

            expect(binding.isSectionLocked(chargeSection)).toBe(true);
            expect(binding.isSectionLocked(violatorSection)).toBe(false);
        });

        it("follows the form, so a binding made before a lock reports it once it is applied", () => {
            const binding = controller.getPageBinding(citationPage, firstPageId());

            expect(binding.isSectionLocked(chargeSection)).toBe(false);

            controller.update({ update: form => form.lockSection(chargeSection) });

            expect(binding.isSectionLocked(chargeSection)).toBe(true);
        });
    });

    describe("a locked set of pages", () => {
        it("refuses a page to be added", async () => {
            controller.update({ update: form => form.lockPageSet(citationPage) });

            // with the blocker, which whoever asked puts in words
            await expect(controller.addPage(citationPage)).rejects.toMatchObject({ blocker: "locked" });
            expect(controller.form.getPages()).toHaveLength(1);
        });

        it("refuses a page to be removed", async () => {
            await controller.addPage(citationPage);
            controller.update({ update: form => form.lockPageSet(citationPage) });

            await expect(controller.removePage(citationPage, controller.form.getPages()[1].id!)).resolves.toBe(false);
            expect(controller.form.getPages()).toHaveLength(2);
        });

        /** The officer was asked while the form could still change, so the answer is the form's reason, not quiet. */
        it("leaves a page locked while its removal was being confirmed, saying why", async () => {
            await controller.addPage(citationPage);
            controller.setConfirmDeletePage(async () => {
                controller.update({ update: form => form.lockPageSet(citationPage) });
                return true;
            });

            await expect(controller.removePage(citationPage, controller.form.getPages()[1].id!)).rejects.toMatchObject({ blocker: "locked" });
            expect(controller.form.getPages()).toHaveLength(2);
        });

        it("does nothing for a page removed by something else while its removal was being confirmed", async () => {
            await controller.addPage(citationPage);
            const second = controller.form.getPages()[1].id!;
            controller.setConfirmDeletePage(async () => {
                controller.update({ update: form => form.removePage(1, citationPage) });
                return true;
            });

            await expect(controller.removePage(citationPage, second)).resolves.toBe(false);
            expect(controller.form.getPages()).toHaveLength(1);
        });
    });

    describe("getPageBinding", () => {
        it("hands back the same binding for the same page", () => {
            const id = firstPageId();

            expect(controller.getPageBinding(citationPage, id)).toBe(controller.getPageBinding(citationPage, id));
        });

        /** A binding addresses a page by id, so it survives other pages being added or removed around it. */
        it("still resolves its page after another page is added", async () => {
            const binding = controller.getPageBinding(citationPage, firstPageId());

            await controller.addPage(citationPage);

            expect(binding.get().id).toBe(firstPageId());
        });

        it("throws once its page is no longer on the form", async () => {
            await controller.addPage(citationPage);
            const id = controller.form.getPages()[1].id!;
            const binding = controller.getPageBinding(citationPage, id);

            await controller.removePage(citationPage, id);

            expect(() => binding.get()).toThrowError(/is no longer part of citation/);
        });
    });
});
