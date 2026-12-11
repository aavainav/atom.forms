import { beforeEach, describe, expect, it, vi } from "vitest";

import { ControllerManager } from "../../src/controllers/controller-manager";
import { IFormController } from "../../src/controllers/form-controller";
import { FieldModel, IOptionValue, TValueType } from "../../src/models/field";
import { FieldDefinition } from "../../src/models/field-definition";
import { OptionFieldModel } from "../../src/models/option-field";
import { PageCollection } from "../../src/models/page-collection";
import { SectionCollection } from "../../src/models/section-collection";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import {
    behaviorRuns,
    createBehaviorForm,
    rowFields,
    rowsSection,
    unitFields,
    unitPage,
    unitSection,
    vehicleFields,
    vehiclePage,
    vehicleSection,
    TestBehaviorForm,
    TestCycleForm,
    TestOtherRowsForm,
    TestOutsideRowForm,
    TestRepeatingWatchForm,
    TestSelfWatchForm
} from "../fixtures/behavior-form";

const ford: IOptionValue = { value: "F", description: "Ford" };
const honda: IOptionValue = { value: "H", description: "Honda" };
const focus: IOptionValue = { value: "FO", description: "Focus" };

describe("field behaviors", () => {
    let controller: IFormController<TestBehaviorForm>;

    beforeEach(async () => {
        controller = new ControllerManager().loadForm(await createBehaviorForm());
        behaviorRuns.length = 0;
    });

    /** The vehicle section as the form holds it now. */
    function vehicle(form: TestBehaviorForm = controller.form): SectionModel {
        return form.getPagesFor(vehiclePage)[0].get<SectionModel>(vehicleSection);
    }

    function setVehicle(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, value: TValueType): void {
        controller.getPageBinding(vehiclePage, controller.form.getPagesFor(vehiclePage)[0].id!).getSection(vehicleSection).setValue(fieldDefinition, value);
    }

    /** One row of the unit page given, as the form holds it now. */
    function row(pageIndex: number, index: number): SectionModel {
        return controller.form.getPagesFor(unitPage)[pageIndex].get<SectionCollection<SectionModel>>(rowsSection).getSections()[index];
    }

    describe("as a report starts", () => {
        it("runs every behavior once, each box after the fields it watches", async () => {
            behaviorRuns.length = 0;
            await createBehaviorForm();

            expect(behaviorRuns).toEqual(["model:arrival", "trim:arrival"]);
        });

        it("closes each box whose field has nothing in it yet", () => {
            expect(vehicle().get<OptionFieldModel>(vehicleFields.model).disabledReasons).toEqual(["answer"]);
            expect(vehicle().get<StringFieldModel>(vehicleFields.trim).disabledReasons).toEqual(["answer"]);
            expect(row(0, 0).get<StringFieldModel>(rowFields.detail).getIsEnabled()).toBe(false);
            expect(row(0, 1).get<StringFieldModel>(rowFields.note).getIsEnabled()).toBe(false);
        });
    });

    describe("an edit", () => {
        it("opens the box watching it, and leaves a box watching nothing that changed alone", () => {
            setVehicle(vehicleFields.make, ford);

            expect(vehicle().get<OptionFieldModel>(vehicleFields.model).getIsEnabled()).toBe(true);
            expect(vehicle().get<StringFieldModel>(vehicleFields.trim).getIsEnabled()).toBe(false);
            // the model opened but held the same nothing, so trim's behaviors never ran
            expect(behaviorRuns).toEqual(["model:change"]);
        });

        it("carries a change a behavior makes on to the boxes watching it, in the one publish", () => {
            setVehicle(vehicleFields.make, ford);
            setVehicle(vehicleFields.model, focus);
            setVehicle(vehicleFields.trim, "SE");
            const changed = vi.fn();
            controller.onChanged(changed);

            setVehicle(vehicleFields.make, honda);

            expect(vehicle().get<OptionFieldModel>(vehicleFields.model).getIsEmpty()).toBe(true);
            expect(vehicle().get<OptionFieldModel>(vehicleFields.model).getIsEnabled()).toBe(true);
            expect(vehicle().get<StringFieldModel>(vehicleFields.trim).getIsEmpty()).toBe(true);
            expect(vehicle().get<StringFieldModel>(vehicleFields.trim).getIsEnabled()).toBe(false);
            expect(changed).toHaveBeenCalledOnce();
        });

        it("keeps what the same edit gave the box, as a drop writes a make and its model together", () => {
            controller.getPageBinding(vehiclePage, controller.form.getPagesFor(vehiclePage)[0].id!).getSection(vehicleSection).update({
                update: section => section
                    .set(vehicleFields.make, section.get<OptionFieldModel>(vehicleFields.make).setValue(ford))
                    .set(vehicleFields.model, section.get<OptionFieldModel>(vehicleFields.model).setValue(focus))
            });

            expect(vehicle().get<OptionFieldModel>(vehicleFields.model).getValue()).toEqual(focus);
            expect(vehicle().get<StringFieldModel>(vehicleFields.trim).getIsEnabled()).toBe(true);
        });

        it("runs no behavior and leaves the boxes as they were for a field nobody watches", () => {
            const before = vehicle();

            setVehicle(vehicleFields.color, "Red");

            expect(behaviorRuns).toEqual([]);
            expect(vehicle().get<OptionFieldModel>(vehicleFields.model)).toBe(before.get<OptionFieldModel>(vehicleFields.model));
        });

        /** A page or section a behavior didn't change stays the same instance, so nothing else redraws. */
        it("replaces only the box a behavior changed, on its own page", () => {
            const unit = controller.form.getPagesFor(unitPage)[0];

            setVehicle(vehicleFields.make, ford);

            expect(controller.form.getPagesFor(unitPage)[0]).toBe(unit);
        });

        it("changes nothing at all for an edit that changed nothing", () => {
            const form = controller.form;

            expect(form.applyBehaviors(form)).toBe(form);
        });
    });

    describe("rows", () => {
        it("act on their own row", () => {
            controller.getPageBinding(unitPage, controller.form.getPagesFor(unitPage)[0].id!).getSectionCollection(rowsSection).getSection(1).setValue(rowFields.kind, "Passenger");

            expect(row(0, 1).get<StringFieldModel>(rowFields.detail).getIsEnabled()).toBe(true);
            expect(row(0, 0).get<StringFieldModel>(rowFields.detail).getIsEnabled()).toBe(false);
        });

        it("all follow a field outside the collection that they watch", () => {
            controller.getPageBinding(unitPage, controller.form.getPagesFor(unitPage)[0].id!).getSection(unitSection).setValue(unitFields.unitType, "Car");

            expect(row(0, 0).get<StringFieldModel>(rowFields.note).getIsEnabled()).toBe(true);
            expect(row(0, 1).get<StringFieldModel>(rowFields.note).getIsEnabled()).toBe(true);
        });
    });

    it("treats a page added as arriving, its boxes closed until answered there", async () => {
        controller.getPageBinding(unitPage, controller.form.getPagesFor(unitPage)[0].id!).getSection(unitSection).setValue(unitFields.unitType, "Car");

        await controller.addPage(unitPage);

        expect(row(0, 0).get<StringFieldModel>(rowFields.note).getIsEnabled()).toBe(true);
        expect(row(1, 0).get<StringFieldModel>(rowFields.note).getIsEnabled()).toBe(false);
    });

    it("keeps what a loaded record holds, opening the boxes it answers", async () => {
        const form = await createBehaviorForm();
        const page = form.getPagesFor(vehiclePage)[0];
        const section = page.get<SectionModel>(vehicleSection);
        const filled = section
            .set(vehicleFields.make, section.get<OptionFieldModel>(vehicleFields.make).setValue(ford))
            .set(vehicleFields.model, section.get<OptionFieldModel>(vehicleFields.model).setValue(focus))
            .set(vehicleFields.trim, section.get<StringFieldModel>(vehicleFields.trim).setValue("SE"));

        const loaded = form.set(vehiclePage, new PageCollection([page.set(vehicleSection, filled)])).applyBehaviors();

        expect(vehicle(loaded).get<OptionFieldModel>(vehicleFields.model).getValue()).toEqual(focus);
        expect(vehicle(loaded).get<OptionFieldModel>(vehicleFields.model).getIsEnabled()).toBe(true);
        expect(vehicle(loaded).get<StringFieldModel>(vehicleFields.trim).getValue()).toBe("SE");
        expect(vehicle(loaded).get<StringFieldModel>(vehicleFields.trim).getIsEnabled()).toBe(true);
    });
});

describe("planning the behaviors", () => {
    it("refuses fields watching each other, naming them", async () => {
        await expect(new TestCycleForm().initialize()).rejects.toThrowError(/fields watching each other: (first → second → first|second → first → second)/);
    });

    it("refuses a box watching itself", async () => {
        await expect(new TestSelfWatchForm().initialize()).rejects.toThrowError(/fields watching each other: alone → alone/);
    });

    it("refuses a box outside a section collection watching one of its rows", async () => {
        await expect(new TestOutsideRowForm().initialize()).rejects.toThrowError(/"summary" can't watch "entry": a row's field is watched only from its own row/);
    });

    it("refuses a row watching a row of another section collection", async () => {
        await expect(new TestOtherRowsForm().initialize()).rejects.toThrowError(/"right-entry" can't watch "left-entry"/);
    });

    it("refuses a box watching a field on a page that repeats, from another page", async () => {
        await expect(new TestRepeatingWatchForm().initialize()).rejects.toThrowError(/"total" can't watch "amount": a field on a page that repeats/);
    });
});
