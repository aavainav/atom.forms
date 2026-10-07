import { describe, expect, it } from "vitest";

import { DefinitionFactory, defineFields } from "../../../../src/models/definition-factory";
import { FormModel } from "../../../../src/models/form";
import { OptionFieldModel } from "../../../../src/models/option-field";
import { PageModel } from "../../../../src/models/page";
import { DistinctFieldsRule } from "../../../../src/models/validation/rules/distinct-fields-rule";
import { SectionModel } from "../../../../src/models/section";
import { StringFieldModel } from "../../../../src/models/string-field";
import { stubRuleContextFor } from "../../../fixtures/rule-context";

/** Its own tree: three coded boxes on a page, the way a report prints Traffic Control Device 1-3; built once. */
class DistinctTestForm extends FormModel<any> { }
class DistinctTestPage extends PageModel { }
class DistinctTestSection extends SectionModel { }

const formDefinition = DefinitionFactory.form("distinct-test", DistinctTestForm, {});
const pageDefinition = DefinitionFactory.page("unit", formDefinition, DistinctTestPage);
const section = DefinitionFactory.section("roadway", pageDefinition, DistinctTestSection);

const roadway = defineFields(section, {
    first: { label: "1st", ctor: OptionFieldModel },
    second: { label: "2nd", ctor: OptionFieldModel },
    third: { label: "3rd", ctor: OptionFieldModel },
    note: { label: "Note", ctor: StringFieldModel }
});

function option(value: string, description = value): OptionFieldModel {
    return new OptionFieldModel({ label: "Device", name: "device", value: "" }).setValue({ value, description });
}

const blank = (): OptionFieldModel => new OptionFieldModel({ label: "Device", name: "device", value: "" });

describe("DistinctFieldsRule", () => {
    const rule = new DistinctFieldsRule([roadway.first, roadway.second, roadway.third], "Already entered");

    function context(first: OptionFieldModel, second: OptionFieldModel, third: OptionFieldModel) {
        return stubRuleContextFor([[roadway.first, first], [roadway.second, second], [roadway.third, third]]);
    }

    it("passes boxes holding different codes", () => {
        expect(rule.validate(context(option("08"), option("17"), option("24")))).toEqual([]);
    });

    it("reports the later box that repeats an earlier one, not the earlier", () => {
        const third = option("08");

        expect(rule.validate(context(option("08"), option("17"), third))).toEqual([expect.objectContaining({ field: third, message: "Already entered" })]);
    });

    it("reports each box repeating one before it", () => {
        expect(rule.validate(context(option("08"), option("08"), option("08")))).toHaveLength(2);
    });

    /** An option is compared by its code, so the same code under another description is still a repeat. */
    it("compares options by their code", () => {
        expect(rule.validate(context(option("08", "STOP SIGN"), option("08", "Stop sign"), blank()))).toHaveLength(1);
    });

    it("ignores blank boxes, however many there are", () => {
        expect(rule.validate(context(option("08"), blank(), blank()))).toEqual([]);
    });

    it("reads plain text too", () => {
        const rule = new DistinctFieldsRule([roadway.note, roadway.first]);
        const text = new StringFieldModel({ label: "Note", name: "note", value: "" }).setValue("08");

        expect(rule.validate(stubRuleContextFor([[roadway.note, text], [roadway.first, option("08")]]))).toHaveLength(1);
    });

    it("refuses a set of fewer than two boxes", () => {
        expect(() => new DistinctFieldsRule([roadway.first])).toThrow("at least two");
    });

    it("is evaluated per page, since its boxes are not shared", () => {
        expect(rule.isShared()).toBe(false);
        expect(rule.getPageDefinition()).toBe(pageDefinition);
    });
});
