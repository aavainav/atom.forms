import {
    BooleanFieldModel,
    ControllerManager,
    DefinitionFactory,
    FormModel,
    FormType,
    HiddenFieldModel,
    NumberFieldModel,
    OptionFieldModel,
    PageModel,
    SectionModel,
    StringFieldModel,
    defineFields
} from "@forms/core";

/** A small crash-like form: a repeating unit page with a shared section, its own section with a hidden id, and a collection of rows. Built once at module scope. */
export class TranscriptTestForm extends FormModel<any> {
    readonly type: FormType = "crash";
}
export class TranscriptUnitPage extends PageModel { }
export class TranscriptCrashSection extends SectionModel { }
export class TranscriptVehicleSection extends SectionModel { }
export class TranscriptPassengerSection extends SectionModel { }

export const transcriptForm = DefinitionFactory.form("transcript-test", TranscriptTestForm, {});
export const unitPage = DefinitionFactory.page("unit", transcriptForm, TranscriptUnitPage, { isRepeating: true, title: "Unit" });

export const crashSection = DefinitionFactory.section("crash", unitPage, TranscriptCrashSection, { isShared: true, title: "Crash" });
export const vehicleSection = DefinitionFactory.section("vehicle", unitPage, TranscriptVehicleSection, { title: "Vehicle" });
export const passengersSection = DefinitionFactory.sectionCollection("passengers", unitPage, TranscriptPassengerSection, 2, { itemTitle: "Passenger", title: "Passengers" });

export const crashFields = defineFields(crashSection, {
    crashDate: { label: "Crash Date", ctor: StringFieldModel }
});

export const vehicleFields = defineFields(vehicleSection, {
    vehicleMake: { label: "Make", ctor: OptionFieldModel },
    vehicleYear: { label: "Year", ctor: NumberFieldModel },
    isTowed: { label: "Towed", ctor: BooleanFieldModel },
    unitId: { label: "Unit Id", ctor: HiddenFieldModel }
});

export const passengerFields = defineFields(passengersSection, {
    passengerName: { label: "Name", ctor: StringFieldModel }
});

/** Real controllers holding the form with as many unit pages as asked for, each added the way the officer adds one. */
export async function transcriptControllers(units: number = 1): Promise<ControllerManager> {
    const controllers = new ControllerManager();
    controllers.loadForm(await new TranscriptTestForm().initialize());

    for (let added = 1; added < units; added++) {
        await controllers.getFormController().addPage(unitPage);
    }

    return controllers;
}

/** Real controllers holding the form as a supervisor opens it: submitted, and reviewable. */
export async function reviewingControllers(): Promise<ControllerManager> {
    const controllers = await transcriptControllers();
    const formController = controllers.getFormController();

    controllers.setRole("reviewer");
    formController.setForm(formController.form.setMode("reviewable").setStatus("inReview"));

    return controllers;
}

/** The id of the unit page at the position given. */
export function unitPageId(controllers: ControllerManager, index: number): string {
    return controllers.getFormController().form.getPagesFor(unitPage)[index].id!;
}
