import { describe, expect, it } from "vitest";

import { DefinitionFactory, defineFields } from "../../../../src/models/definition-factory";
import { FormModel } from "../../../../src/models/form";
import { PageModel } from "../../../../src/models/page";
import { DateComparisonRule } from "../../../../src/models/validation/rules/date-comparison-rule";
import { RuleIssueSeverity } from "../../../../src/models/validation/rule-issue";
import { SectionModel } from "../../../../src/models/section";
import { StringFieldModel } from "../../../../src/models/string-field";
import { stubRuleContextFor } from "../../../fixtures/rule-context";

/** Its own tree: a collision date on one page and a date of birth on another, the way the TR-310 holds them; built once. */
class ComparisonTestForm extends FormModel<any> { }
class ComparisonTestCollisionPage extends PageModel { }
class ComparisonTestPersonPage extends PageModel { }
class ComparisonTestCollisionSection extends SectionModel { }
class ComparisonTestPersonSection extends SectionModel { }

const formDefinition = DefinitionFactory.form("comparison-test", ComparisonTestForm, {});
const collisionPage = DefinitionFactory.page("collision", formDefinition, ComparisonTestCollisionPage);
const personPage = DefinitionFactory.page("person", formDefinition, ComparisonTestPersonPage);

const collision = defineFields(DefinitionFactory.section("collision", collisionPage, ComparisonTestCollisionSection), {
    date: { label: "Date of collision", ctor: StringFieldModel }
});

const person = defineFields(DefinitionFactory.section("person", personPage, ComparisonTestPersonSection), {
    dateOfBirth: { label: "Date of birth", ctor: StringFieldModel }
});

function date(value: string): StringFieldModel {
    return new StringFieldModel({ label: "Date", name: "date", value: "" }).setValue(value);
}

describe("DateComparisonRule", () => {
    describe("notAfter", () => {
        const rule = DateComparisonRule.notAfter(person.dateOfBirth, collision.date, "Born after the collision");

        function context(dateOfBirth: string, collisionDate: string) {
            const field = date(dateOfBirth);
            return { field, context: stubRuleContextFor([[person.dateOfBirth, field], [collision.date, date(collisionDate)]]) };
        }

        it("passes a date before the other, and the same day", () => {
            expect(rule.validate(context("1990-03-14", "2026-10-07").context)).toEqual([]);
            expect(rule.validate(context("2026-10-07", "2026-10-07").context)).toEqual([]);
        });

        it("reports a date after the other, against its own field", () => {
            const { field, context: later } = context("2026-10-08", "2026-10-07");

            expect(rule.validate(later)).toEqual([expect.objectContaining({ field, message: "Born after the collision", severity: RuleIssueSeverity.error })]);
        });

        /** Both orders a date box may carry are read, so the two need not be written alike. */
        it("compares a date written MM/DD/YYYY against one written YYYY-MM-DD", () => {
            expect(rule.validate(context("10/08/2026", "2026-10-07").context)).toHaveLength(1);
        });
    });

    describe("notBefore", () => {
        const rule = DateComparisonRule.notBefore(person.dateOfBirth, collision.date);

        it("reports a date before the other", () => {
            expect(rule.validate(stubRuleContextFor([[person.dateOfBirth, date("2026-10-06")], [collision.date, date("2026-10-07")]]))).toHaveLength(1);
        });

        it("passes the same day", () => {
            expect(rule.validate(stubRuleContextFor([[person.dateOfBirth, date("2026-10-07")], [collision.date, date("2026-10-07")]]))).toEqual([]);
        });
    });

    /** A blank or unparseable date is the required and format rules' concern, so nothing is compared. */
    it("compares nothing when either date is blank or unreadable", () => {
        const rule = DateComparisonRule.notAfter(person.dateOfBirth, collision.date);
        const pair = (dateOfBirth: string, collisionDate: string) => stubRuleContextFor([[person.dateOfBirth, date(dateOfBirth)], [collision.date, date(collisionDate)]]);

        expect(rule.validate(pair("", "2026-10-07"))).toEqual([]);
        expect(rule.validate(pair("2027-01-01", ""))).toEqual([]);
        expect(rule.validate(pair("2027-02-30", "2026-10-07"))).toEqual([]);
        expect(rule.validate(pair("tomorrow", "2026-10-07"))).toEqual([]);
    });

    it("reports nothing when the other field cannot be resolved", () => {
        expect(DateComparisonRule.notAfter(person.dateOfBirth, collision.date).validate(stubRuleContextFor([[person.dateOfBirth, date("2027-01-01")]]))).toEqual([]);
    });

    it("is evaluated against the pages of the field it reports on", () => {
        expect(DateComparisonRule.notAfter(person.dateOfBirth, collision.date).getPageDefinition()).toBe(personPage);
    });
});
