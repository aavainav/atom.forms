import { describe, expect, it } from "vitest";

import { BooleanFieldModel } from "../../src/models/boolean-field";
import { DefinitionFactory, defineFields } from "../../src/models/definition-factory";
import { FormModel } from "../../src/models/form";
import { NumberFieldModel } from "../../src/models/number-field";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";

/** Its own subclasses, built once, since the definition registry is keyed by constructor. */
class FactoryTestForm extends FormModel<any> { }
class FactoryTestPage extends PageModel { }
class FactoryTestSection extends SectionModel { }
class FactoryTestSharedSection extends SectionModel { }
class FactoryTestRowSection extends SectionModel { }

const formDefinition = DefinitionFactory.form("factory-test", FactoryTestForm, {});
const pageDefinition = DefinitionFactory.page("details", formDefinition, FactoryTestPage);
const sectionDefinition = DefinitionFactory.section("vehicle", pageDefinition, FactoryTestSection);
const sharedSectionDefinition = DefinitionFactory.section("owner", pageDefinition, FactoryTestSharedSection, { dictationName: "owner", isShared: true });
const rowsDefinition = DefinitionFactory.sectionCollection("passengers", pageDefinition, FactoryTestRowSection, 2, { dictationName: "passenger" });

const fields = defineFields(sectionDefinition, {
    driverLicenseNumber: { label: "Driver license number", ctor: StringFieldModel, personal: "person" },
    make: { label: "Make", ctor: StringFieldModel },
    modelYear: { label: "Model year", ctor: NumberFieldModel },
    vin: { label: "VIN", ctor: StringFieldModel, name: "vehicle-identification-number" },
    unitNumber: { label: "Unit #", ctor: StringFieldModel, numberedBy: "form" }
});

const ownerFields = defineFields(sharedSectionDefinition, {
    plate: { label: "Plate #", ctor: StringFieldModel, dictationNames: ["plate", "tag"] },
    cdlYes: { label: "Yes", ctor: StringFieldModel, dictationLabel: false, dictationNames: ["cdl yes"] },
    notes: { label: "Notes", ctor: StringFieldModel, textCase: "none" }
});

describe("DefinitionFactory", () => {
    it("registers a page as a child of its form and a section as a child of its page", () => {
        expect(formDefinition.children).toContain(pageDefinition);
        expect(pageDefinition.children).toContain(sectionDefinition);
        expect(pageDefinition.children).toContain(sharedSectionDefinition);
    });

    it("gives every definition its own id", () => {
        expect(sectionDefinition.id).not.toBe(sharedSectionDefinition.id);
    });

    it("treats a section as not shared unless it says otherwise", () => {
        expect(sectionDefinition.isShared).toBe(false);
        expect(sharedSectionDefinition.isShared).toBe(true);
    });

    /** "Passengers 1" reads wrong, so a collection can name one of its rows for the wizard's switcher. */
    it("names a collection's row as it is told, or by the collection's title", () => {
        const named = DefinitionFactory.sectionCollection("witnesses", pageDefinition, FactoryTestRowSection, 2, { itemTitle: "Witness", title: "Witnesses" });

        expect(named.itemTitle).toBe("Witness");
        expect(rowsDefinition.itemTitle).toBe(rowsDefinition.title);
    });

    it("walks back up from a field to its section and page", () => {
        expect(fields.make.getSectionDefinition()).toBe(sectionDefinition);
        expect(fields.make.getPageDefinition()).toBe(pageDefinition);
    });
});

describe("defineFields", () => {
    it("derives the wire name from the spec key, camel to kebab", () => {
        expect(fields.driverLicenseNumber.name).toBe("driver-license-number");
        expect(fields.modelYear.name).toBe("model-year");
    });

    it("leaves a single-word key alone", () => {
        expect(fields.make.name).toBe("make");
    });

    it("takes an explicit name over the derived one", () => {
        expect(fields.vin.name).toBe("vehicle-identification-number");
    });

    /** The returned map is keyed by the spec key, while the definition carries the kebab-cased wire name. */
    it("keys the result by the spec key rather than the wire name", () => {
        expect(Object.keys(fields)).toEqual(["driverLicenseNumber", "make", "modelYear", "vin", "unitNumber"]);
    });

    it("carries the label through and registers each field on its section", () => {
        expect(fields.modelYear.label).toBe("Model year");
        expect(sectionDefinition.children).toHaveLength(5);
        expect(sectionDefinition.children).toContain(fields.vin);
    });

    it("marks a field the form numbers, and no other", () => {
        expect(fields.unitNumber.numberedBy).toBe("form");
        expect(fields.make.numberedBy).toBeUndefined();
    });

    it("says what kind of personal information a box holds, and nothing for any other", () => {
        expect(fields.driverLicenseNumber.personal).toBe("person");
        expect(fields.make.personal).toBeUndefined();
    });

    /** A tick box can't be drawn blacked out, so a tag on one would leave its answer on the page. */
    it("refuses to tag a tick box as personal, naming it, before it joins its section", () => {
        expect(() => defineFields(sectionDefinition, { cdlYes: { label: "Yes", ctor: BooleanFieldModel, personal: "person" } })).toThrow("'cdl-yes' is a tick box");
        expect(sectionDefinition.children).toHaveLength(5);
    });

    /** A number the form or the host gives is never typed. */
    it("builds a numbered field locked by the form, and any other open", () => {
        expect(fields.unitNumber.createNew().disabledReasons).toEqual(["form"]);
        expect(fields.make.createNew().getIsEnabled()).toBe(true);
    });

    it("builds a field of the type its spec named", () => {
        expect(fields.modelYear.createNew()).toBeInstanceOf(NumberFieldModel);
        expect(fields.make.createNew()).toBeInstanceOf(StringFieldModel);
    });

    /** As the coded lists are written; free text such as notes opts out. */
    it("keeps a text field in capitals unless its spec says otherwise", () => {
        expect(fields.make.textCase).toBe("uppercase");
        expect(fields.make.createNew().setValue("Ford").getValue()).toBe("FORD");
        expect(ownerFields.notes.textCase).toBe("none");
        expect(ownerFields.notes.createNew().setValue("Left at scene").getValue()).toBe("Left at scene");
    });
});

describe("dictation names", () => {
    it("hears a field's label unless told not to", () => {
        expect(ownerFields.plate.dictationLabel).toBe(true);
        expect(ownerFields.cdlYes.dictationLabel).toBe(false);
    });

    it("gives a field the other names it is given, and none by default", () => {
        expect(ownerFields.plate.dictationNames).toEqual(["plate", "tag"]);
        expect(fields.make.dictationNames).toEqual([]);
    });

    it("gives a section, or a collection's rows, the name it is given, and none by default", () => {
        expect(sharedSectionDefinition.dictationName).toBe("owner");
        expect(rowsDefinition.dictationName).toBe("passenger");
        expect(sectionDefinition.dictationName).toBeUndefined();
    });
});
