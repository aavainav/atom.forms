import { beforeEach, describe, expect, it, vi } from "vitest";

import { IReportReference, FindOption, FindViolation } from "../../src/mapping/data/report-prefill";
import { IFormMapper } from "../../src/mapping/form-mapper";
import { FieldDisabledReason, FieldModel, TValueType } from "../../src/models/field";
import { PageCollection } from "../../src/models/page-collection";
import { DefinitionFactory, defineFields } from "../../src/models/definition-factory";
import { FormModel } from "../../src/models/form";
import { PageModel } from "../../src/models/page";
import { SectionCollection } from "../../src/models/section-collection";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import { ComparisonOperator, FieldValueCondition } from "../../src/validation/conditions/field-value-condition";
import { MaxLengthFieldRule } from "../../src/validation/rules/max-length-field-rule";
import { RequiredFieldRule } from "../../src/validation/rules/required-field-rule";
import { RuleCollection } from "../../src/validation/rule-collection";
import { RuleIssueCollection } from "../../src/validation/rule-issue-collection";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";
import { withChanges } from "../../src/utils/clone";
import {
    addCitationPage,
    chargeFields,
    chargeSection,
    citationPage,
    createTestForm,
    getFieldValue,
    setFieldValue,
    TestCitationForm,
    TestCitationPage,
    violatorFields,
    violatorSection
} from "../fixtures/citation-form";
import { pageDefinition as foreignPageDefinition, foreignField } from "../fixtures/foreign-form";
import { savedOn, TestEditionForm } from "../fixtures/edition-form";
import { createLinkedForm, personPage, unitFields, unitPage, LinkedTestForm } from "../fixtures/linked-form";
import { chargePage, createDealer, createNumberedForm, getTicketNumbers } from "../fixtures/numbered-form";
import { createRowsForm, rowsDefinition, rowsPage } from "../fixtures/rows-form";

/** A page that repeats up to two pages, for the limit. */
class CappedTestForm extends FormModel<any> { }
class CappedTestPage extends PageModel { }

const cappedForm = DefinitionFactory.form("capped-test", CappedTestForm, {});
const cappedPage = DefinitionFactory.page("capped", cappedForm, CappedTestPage, { isRepeating: true, maxPages: 2 });

describe("FormModel", () => {
    let form: TestCitationForm;

    beforeEach(async () => {
        form = await createTestForm();
    });

    /** Collects one field across every page of the citation. */
    function readAll(fieldDefinition: typeof chargeFields.offenseDescription): Array<StringFieldModel> {
        return form
            .getPages()
            .map(page => page.get<SectionModel>(chargeSection).get<StringFieldModel>(fieldDefinition));
    }

    /** The first citation page with its violator's first name closed: by the host's lock, unless told another reason. */
    function closeFirstName(target: TestCitationForm, reason: FieldDisabledReason = "host"): TestCitationForm {
        return target.mapPages<TestCitationPage>(citationPage, (page, index) => {
            const section = page.get<SectionModel>(violatorSection);
            return index === 0 ? page.set(violatorSection, section.set(violatorFields.firstName, section.get<StringFieldModel>(violatorFields.firstName).setDisabled(reason, true))) : page;
        });
    }

    describe("initialize", () => {
        it("creates a page for each page definition", () => {
            expect(form.getPages()).toHaveLength(1);
            expect(form.get<PageCollection>(citationPage).pages).toHaveLength(1);
        });

        it("names the page after its definition", () => {
            expect(form.getPages()[0].name).toBe("citation");
        });

        it("creates every field on every section, at its type's default", () => {
            expect(getFieldValue(form, violatorSection, violatorFields.firstName).getValue()).toBe("");
            expect(getFieldValue(form, chargeSection, chargeFields.fineAmount).getValue()).toBeNull();
        });
    });

    describe("numberPages", () => {
        /** A form whose pages carry no numbers has nothing to write. */
        it("hands back the same form, numbering nothing", () => {
            expect(form.numberPages()).toBe(form);
        });

        it("is asked once the pages are made, so a new form opens numbered", async () => {
            const numberPages = vi.spyOn(FormModel.prototype, "numberPages");

            const created = await createTestForm();

            // hinted after, so the form numbered holds the same pages rather than being the same form
            expect(numberPages.mock.results.at(-1)!.value.getPages().map((page: PageModel) => page.id)).toEqual(created.getPages().map(page => page.id));
        });
    });

    /** What a mapper builds pages with, since a page it creates goes through no form controller. */
    describe("a mapper's page tools", () => {
        it("adds pages until the set holds the count, leaving a set already holding it as it is", async () => {
            const three = await form.ensurePageCount(citationPage, 3);

            expect(three.getPagesFor(citationPage)).toHaveLength(3);
            expect(await three.ensurePageCount(citationPage, 2)).toBe(three);
        });

        it("rewrites only the pages the map changes, and is the same form when it changes none", async () => {
            const two = await addCitationPage(form);

            const mapped = two.mapPages<TestCitationPage>(citationPage, (page, index) => {
                const section = page.get<SectionModel>(chargeSection);
                return index === 1 ? page.set(chargeSection, section.set(chargeFields.offenseDescription, section.get<StringFieldModel>(chargeFields.offenseDescription).setValue("Speeding"))) : page;
            });

            expect(two.mapPages<TestCitationPage>(citationPage, page => page)).toBe(two);
            expect(mapped.getPages()[0]).toBe(two.getPages()[0]);
            expect(getFieldValue(mapped, chargeSection, chargeFields.offenseDescription, 1).getValue()).toBe("SPEEDING");
        });

        it("spreads the first page's shared sections onto every other page, each keeping its own field ids and its charge", async () => {
            const two = setFieldValue(setFieldValue(await addCitationPage(form), violatorSection, violatorFields.firstName, "Dana"), chargeSection, chargeFields.offenseDescription, "Speeding", 1);

            const spread = two.spreadSharedSections(citationPage);

            expect(getFieldValue(spread, violatorSection, violatorFields.firstName, 1).getValue()).toBe("DANA");
            expect(getFieldValue(spread, violatorSection, violatorFields.firstName, 1).id).toBe(getFieldValue(two, violatorSection, violatorFields.firstName, 1).id);
            expect(getFieldValue(spread, chargeSection, chargeFields.offenseDescription, 1).getValue()).toBe("SPEEDING");
            expect(spread.getPages()[0]).toBe(two.getPages()[0]);
        });

        it.each(["answer", "form", "host", "workflow"] as const)("carries a shared box closed for %s across, for the same reason", async (reason) => {
            const spread = closeFirstName(await addCitationPage(form), reason).spreadSharedSections(citationPage);

            expect(getFieldValue(spread, violatorSection, violatorFields.firstName, 1).disabledReasons).toEqual([reason]);
        });

        /** The mode and a locked page are the form's, so a copy carries only the box's own reasons. */
        it.each(["mode", "page"] as const)("leaves a box closed only for %s open on the other pages", async (reason) => {
            const spread = closeFirstName(await addCitationPage(form), reason).spreadSharedSections(citationPage);

            expect(getFieldValue(spread, violatorSection, violatorFields.firstName, 1).getIsEnabled()).toBe(true);
        });
    });

    describe("variants", () => {
        it("has none unless the form declares them, and refuses to apply one", async () => {
            expect(form.variants).toEqual([]);
            await expect(form.applyVariant("trial")).rejects.toThrow(`"${form.name}" has no variant called "trial".`);
        });

        it("has no default and is in no variant when it declares none", () => {
            expect(form.getDefaultVariant()).toBeUndefined();
            expect(form.getVariant()).toBeUndefined();
        });

        it("answers with the variant flagged as the default, wherever it is listed", () => {
            const court = { id: "court", title: "Court" };
            const trial = { id: "trial", isDefault: true, title: "Trial" };

            expect(Object.assign(Object.create(form), { variants: [court, trial] }).getDefaultVariant()).toBe(trial);
        });

        it.each([["none", []], ["two", [true, true]]])("refuses to guess when %s of its variants are flagged as the default", (_, flags) => {
            const variants = [{ id: "court", isDefault: flags[0], title: "Court" }, { id: "trial", isDefault: flags[1], title: "Trial" }];

            expect(() => Object.assign(Object.create(form), { variants }).getDefaultVariant()).toThrow("must flag exactly one of its variants as the default");
        });
    });

    describe("addPage and removePage", () => {
        it("returns a new form with the page appended", async () => {
            const withTwo = await addCitationPage(form);

            expect(withTwo).not.toBe(form);
            expect(withTwo.getPages()).toHaveLength(2);
            expect(form.getPages()).toHaveLength(1);
        });

        it("returns a new form with the page removed", async () => {
            const withTwo = await addCitationPage(form);

            expect(withTwo.removePage(0, citationPage).getPages()).toHaveLength(1);
            expect(withTwo.getPages()).toHaveLength(2);
        });
    });

    describe("what the officer can add and remove", () => {
        it("repeats a page only when its definition says so, with no limit unless it gives one", () => {
            expect([rowsPage.isRepeating, rowsPage.maxPages]).toEqual([false, undefined]);
            expect([citationPage.isRepeating, citationPage.maxPages]).toEqual([true, undefined]);
            expect([cappedPage.isRepeating, cappedPage.maxPages]).toEqual([true, 2]);
        });

        it("blocks nothing on an open set below any limit, but the first page's removal", async () => {
            const withTwo = await addCitationPage(form);
            const [first, second] = withTwo.getPages();

            expect(withTwo.getAddPageBlocker(citationPage)).toBeUndefined();
            expect(withTwo.getRemovePageBlocker(citationPage, first.id!)).toBe("firstPage");
            expect(withTwo.getRemovePageBlocker(citationPage, second.id!)).toBeUndefined();
        });

        it("blocks both while the set is locked", async () => {
            const locked = (await addCitationPage(form)).lockPageSet(citationPage);

            expect(locked.getAddPageBlocker(citationPage)).toBe("locked");
            expect(locked.getRemovePageBlocker(citationPage, locked.getPages()[1].id!)).toBe("locked");
        });

        /** A record saved with more pages than the limit still opens; it just can't grow. */
        it("blocks adding at the set's limit, though the form itself still adds past it", async () => {
            let capped = await new CappedTestForm().initialize();
            expect(capped.getAddPageBlocker(cappedPage)).toBeUndefined();

            capped = capped.addPage(await cappedPage.createPage().initialize(), cappedPage);
            expect(capped.getAddPageBlocker(cappedPage)).toBe("atLimit");

            capped = capped.addPage(await cappedPage.createPage().initialize(), cappedPage);
            expect(capped.getPagesFor(cappedPage)).toHaveLength(3);
        });

        it("holds a pair to its partner's lock, since the two are added and removed together", async () => {
            const linked = (await createLinkedForm([{ id: "u1", type: "Car" }, { id: "u2", type: "Van" }], [{ name: "Ann", unitId: "u1" }, { name: "Bo", unitId: "u2" }])).lockPageSet(unitPage);

            expect(linked.getAddPageBlocker(personPage)).toBe("locked");
            expect(linked.getRemovePageBlocker(personPage, linked.getPagesFor(personPage)[1].id!)).toBe("locked");
        });

        it("blocks removing a pair that would take the first page of either set with it", async () => {
            const crossed = await createLinkedForm([{ id: "u1", type: "Car" }, { id: "u2", type: "Van" }], [{ name: "Ann", unitId: "u2" }, { name: "Bo", unitId: "u1" }]);

            expect(crossed.getRemovePageBlocker(personPage, crossed.getPagesFor(personPage)[1].id!)).toBe("firstPage");
        });
    });

    describe("getFields and getFirstField", () => {
        it("groups a field by the page it belongs to", async () => {
            const withTwo = await addCitationPage(form);

            const fields = withTwo.getFields(chargeFields.offenseDescription);

            expect(fields.size).toBe(2);
            expect([...fields.values()].every(entry => entry.length === 1)).toBe(true);
        });

        it("answers the first field across the pages", () => {
            expect(form.getFirstField(violatorFields.firstName).name).toBe("first-name");
        });

        /** `getFields` throws for a field the form cannot reach, in `Entity.get` for another form's definition. */
        it("throws for a field belonging to another form's page", () => {
            expect(() => form.getFields(foreignField)).toThrowError(/A field was not found for definition/);
        });

        it("throws its own guard for a page it owns but holds no instances of", () => {
            // a form that has not been initialized holds an empty collection for each of its page definitions
            expect(() => new TestCitationForm().getFields(chargeFields.offenseDescription))
                .toThrowError("Page collection is missing or empty for citation.");
        });
    });

    describe("getPagesFor", () => {
        /** An empty array, so a rule on a page the form lacks is skipped. */
        it("answers an empty array for a page definition the form does not own", () => {
            expect(form.getPagesFor(foreignPageDefinition)).toEqual([]);
        });

        it("answers the pages of a definition the form does own", () => {
            expect(form.getPagesFor(citationPage)).toHaveLength(1);
        });
    });

    describe("describePlace", () => {
        it("names the page and the section", () => {
            expect(form.describePlace(chargeSection, 0)).toBe("Citation · Charge");
        });

        it("numbers a page the form holds more than one of", async () => {
            expect((await addCitationPage(form)).describePlace(chargeSection, 1)).toBe("Citation 2 · Charge");
        });

        /** A shared section reads the same on every page, so it is the one place. */
        it("leaves a shared section's page unnumbered", async () => {
            expect((await addCitationPage(form)).describePlace(violatorSection, 1)).toBe("Citation · Violator");
        });

        it("leaves the page unnumbered without an ordinal", async () => {
            expect((await addCitationPage(form)).describePlace(chargeSection)).toBe("Citation · Charge");
        });

        it("names a row of a section collection by its number", async () => {
            expect((await createRowsForm()).describePlace(rowsDefinition, 0, 1)).toBe("Rows Page · Rows, Row 2");
        });
    });

    describe("validate", () => {
        it("marks a field with its first error over any warning, keeping only the message and severity", () => {
            const field = form.getPages()[0].get<SectionModel>(chargeSection).get<StringFieldModel>(chargeFields.offenseDescription);

            const validated = form.validate(new RuleIssueCollection([
                { field, section: chargeSection, message: "Check the description", severity: RuleIssueSeverity.warning },
                { field, section: chargeSection, message: "Description is required", severity: RuleIssueSeverity.error },
                { field, section: chargeSection, message: "Description is too long", severity: RuleIssueSeverity.error }
            ]));

            expect(getFieldValue(validated, chargeSection, chargeFields.offenseDescription).getIssue()).toEqual({ message: "Description is required", severity: RuleIssueSeverity.error });
            expect(getFieldValue(validated, violatorSection, violatorFields.firstName).getIssue()).toBeUndefined();
        });

        it("marks only the fields carrying an issue", async () => {
            let withTwo = await addCitationPage(form);
            withTwo = setFieldValue(withTwo, chargeSection, chargeFields.offenseDescription, "Speeding", 0);

            const emptyOnSecondPage = withTwo
                .getPages()[1]
                .get<SectionModel>(chargeSection)
                .get<StringFieldModel>(chargeFields.offenseDescription);

            form = withTwo.validate(new RuleIssueCollection([
                { field: emptyOnSecondPage, section: chargeSection, message: "This field is required.", severity: RuleIssueSeverity.error }
            ]));

            expect(readAll(chargeFields.offenseDescription).map(field => field.getIssueSeverity())).toEqual([undefined, RuleIssueSeverity.error]);
        });

        it("marks a field carrying only a warning as a warning", () => {
            const field = getFieldValue(form, violatorSection, violatorFields.firstName);

            const validated = form.validate(new RuleIssueCollection([
                { field, section: violatorSection, message: "Check this.", severity: RuleIssueSeverity.warning }
            ]));

            expect(getFieldValue(validated, violatorSection, violatorFields.firstName).getIssueSeverity()).toBe(RuleIssueSeverity.warning);
        });

        it("marks a field carrying both an error and a warning as an error, whichever comes first", () => {
            const field = getFieldValue(form, violatorSection, violatorFields.firstName);
            const warning = { field, section: violatorSection, message: "Check this.", severity: RuleIssueSeverity.warning };
            const error = { field, section: violatorSection, message: "This field is required.", severity: RuleIssueSeverity.error };

            for (const issues of [[warning, error], [error, warning]]) {
                const validated = form.validate(new RuleIssueCollection(issues));

                expect(getFieldValue(validated, violatorSection, violatorFields.firstName).getIssueSeverity()).toBe(RuleIssueSeverity.error);
            }
        });

        it("clears an error once the issue is gone", () => {
            const field = getFieldValue(form, violatorSection, violatorFields.firstName);
            const errored = form.validate(new RuleIssueCollection([
                { field, section: violatorSection, message: "This field is required.", severity: RuleIssueSeverity.error }
            ]));

            const cleared = errored.validate(new RuleIssueCollection());

            expect(getFieldValue(cleared, violatorSection, violatorFields.firstName).getIssueSeverity()).toBeUndefined();
        });
    });

    describe("getFieldPlacements", () => {
        it("places a field by the definition it was made from and the page it is on", () => {
            const field = getFieldValue(form, chargeSection, chargeFields.offenseDescription);

            expect(form.getFieldPlacements().get(field.id!)).toEqual({
                definition: chargeFields.offenseDescription,
                pageId: form.getPages()[0].id,
                pageOrdinal: 0,
                sectionOrdinal: 0
            });
        });

        it("counts the pages of a repeating page definition from zero", async () => {
            const withTwo = await addCitationPage(form);
            const second = withTwo.getPages()[1];
            const field = second.get<SectionModel>(chargeSection).get<FieldModel<TValueType>>(chargeFields.offenseDescription);

            expect(withTwo.getFieldPlacements().get(field.id!)).toMatchObject({ pageId: second.id, pageOrdinal: 1 });
        });

        it("places every field, each under its own id", async () => {
            const withTwo = await addCitationPage(form);
            const fieldCount = withTwo.getPages().length * (Object.keys(violatorFields).length + Object.keys(chargeFields).length);

            expect(withTwo.getFieldPlacements().size).toBe(fieldCount);
        });

        describe("a section collection", () => {
            class TestRowsForm extends FormModel<any> { }
            class TestRowsPage extends PageModel { }
            class TestRowSection extends SectionModel { }

            const rowsForm = DefinitionFactory.form("test-placements-rows-form", TestRowsForm, {});
            const rowsPage = DefinitionFactory.page("rows-page", rowsForm, TestRowsPage);
            const rowsDefinition = DefinitionFactory.sectionCollection("rows", rowsPage, TestRowSection, 3);
            const rowFields = defineFields(rowsDefinition, {
                name: { label: "Name", ctor: StringFieldModel }
            });

            it("places every row's own field, not just the first", async () => {
                const rowsFormInstance = await new TestRowsForm().initialize();
                const page = rowsFormInstance.getPages()[0];
                const rows = page.get<SectionCollection<TestRowSection>>(rowsDefinition).getSections<TestRowSection>();
                const placements = rowsFormInstance.getFieldPlacements();

                rows.forEach((row, sectionOrdinal) => {
                    const field = row.get<StringFieldModel>(rowFields.name);

                    expect(placements.get(field.id!)).toMatchObject({ definition: rowFields.name, pageId: page.id, pageOrdinal: 0, sectionOrdinal });
                });
            });

            it("gives each row's field its own distinct id", async () => {
                const rowsFormInstance = await new TestRowsForm().initialize();
                const page = rowsFormInstance.getPages()[0];
                const rows = page.get<SectionCollection<TestRowSection>>(rowsDefinition).getSections<TestRowSection>();
                const ids = rows.map(row => row.get<StringFieldModel>(rowFields.name).id);

                expect(new Set(ids).size).toBe(3);
                expect(rowsFormInstance.getFieldPlacements().size).toBe(3);
            });
        });
    });

    describe("setMode", () => {
        it.each(["reviewable", "viewable"] as const)("disables every field on every page when switching to %s", async (mode) => {
            const withTwo = await addCitationPage(form);

            const locked = withTwo.setMode(mode);

            const enabled = locked
                .getPages()
                .flatMap(page => [violatorSection, chargeSection]
                    .flatMap(section => page.get<SectionModel>(section)
                        .getChildDefinitions()
                        .map(definition => page.get<SectionModel>(section).get<FieldModel<TValueType>>(definition).getIsEnabled())));

            expect(enabled).not.toHaveLength(0);
            expect(enabled.every(value => value === false)).toBe(true);
            expect(locked.mode).toBe(mode);
        });

        it.each(["reviewable", "viewable"] as const)("reopens what %s closed on going back to editable", (mode) => {
            const editable = form.setMode(mode).setMode("editable");

            expect(editable.mode).toBe("editable");
            expect(getFieldValue(editable, violatorSection, violatorFields.firstName).getIsEnabled()).toBe(true);
        });

        /** A field's own lock is a reason of its own, so a reviewer can still tell it from the mode. */
        it.each(["reviewable", "viewable"] as const)("keeps a field's own lock through %s and back", (mode) => {
            const closed = closeFirstName(form).setMode(mode);
            const reopened = closed.setMode("editable");

            expect(getFieldValue(closed, violatorSection, violatorFields.firstName).getIsLocked()).toBe(true);
            expect(getFieldValue(closed, violatorSection, violatorFields.dateOfBirth).getIsLocked()).toBe(false);
            expect(getFieldValue(reopened, violatorSection, violatorFields.firstName).getIsEnabled()).toBe(false);
            expect(getFieldValue(reopened, violatorSection, violatorFields.dateOfBirth).getIsEnabled()).toBe(true);
        });

        it("hands back the same form for the mode it is already in", () => {
            const reviewable = form.setMode("reviewable");

            expect(form.setMode("editable")).toBe(form);
            expect(reviewable.setMode("reviewable")).toBe(reviewable);
        });
    });

    describe("setStatus", () => {
        it("returns a new form carrying the status", () => {
            const issued = form.setStatus("issued");

            expect(issued).not.toBe(form);
            expect(issued.status).toBe("issued");
            expect(form.status).toBe("draft");
        });
    });

    describe("the report it was written from", () => {
        const crash: IReportReference = { identity: { name: "Demo Crash", version: "2026-10" }, id: "crash-1", pageId: "person-1", reportNumber: "2600001" };

        /** The test citation with a mapper that publishes nothing and populates nothing, as a form's own would around the source. */
        async function mapped(): Promise<TestCitationForm> {
            const mapper: IFormMapper<FormModel<any>, any> = { extract: () => ({}), populate: populated => populated };

            return withChanges(await createTestForm(), { mapper });
        }

        it("names it once told, leaving the form it came from alone", () => {
            const sourced = form.setSource(crash);

            expect(sourced.source).toEqual(crash);
            expect(form.source).toBeUndefined();
        });

        it("saves it with the data, and leaves it out of a report started on its own", async () => {
            const report = await mapped();

            expect(report.setSource(crash).extractData().source).toEqual(crash);
            expect(report.extractData()).not.toHaveProperty("source");
        });

        it("takes it back from the data it is populated with", async () => {
            const populated = await (await mapped()).populate({ data: { ...form.extractData(), source: crash } });

            expect(populated.source).toEqual(crash);
        });

        /** A form with nothing to map still keeps which report it came from. */
        it("takes it back on a form with no mapper", async () => {
            expect((await form.populate({ data: { ...form.extractData(), source: crash } })).source).toEqual(crash);
        });

        it("keeps its own when the data names none", async () => {
            const populated = await (await mapped()).setSource(crash).populate({ data: form.extractData() });

            expect(populated.source).toEqual(crash);
        });

        it("only takes the link back from a prefill, until a form says how another report's person fills it", async () => {
            const findOption = vi.fn<FindOption>(async () => undefined);
            const findViolation = vi.fn<FindViolation>(async () => undefined);

            const applied = await form.applyPrefill({ incident: {}, person: { lastName: "Whitfield", state: { value: "SC", description: "" } }, source: crash, violations: [{ statute: "56-5-1520" }] }, findOption, findViolation);

            expect(applied.source).toEqual(crash);
            expect(applied.extractData()).toEqual({ ...form.extractData(), source: crash });
            expect(findOption).not.toHaveBeenCalled();
            expect(findViolation).not.toHaveBeenCalled();
        });
    });

    describe("the reports it can start", () => {
        it("offers nobody and no prefill, until a form says how", () => {
            expect(form.getPrefillCandidates()).toEqual([]);
            expect(form.getPrefill("person-1")).toBeUndefined();
        });
    });

    describe("its report number", () => {
        it("has none, called a report number, until a form says otherwise", () => {
            expect(form.getReportNumber()).toBeUndefined();
            expect(form.getReportNumberTerm()).toBe("report number");
        });
    });

    describe("the reports written from it", () => {
        const citation: IReportReference = { identity: { name: "Demo Citation", version: "1.0" }, id: "citation-1", pageId: "person-1" };
        const warning: IReportReference = { identity: { name: "Demo Warning", version: "1.0" }, id: "warning-1", pageId: "person-2" };

        /** The test citation with a mapper publishing the violator's first name, as a form's own would around the links. */
        async function mapped(): Promise<TestCitationForm> {
            const mapper: IFormMapper<FormModel<any>, any> = { extract: (form: FormModel<any>) => ({ firstName: getFieldValue(form, violatorSection, violatorFields.firstName, 0).getValue() }), populate: populated => populated };

            return withChanges(await createTestForm(), { mapper });
        }

        it("holds none until told, then those given, leaving the form it came from alone", () => {
            const linked = form.setLinkedReports([citation, warning]);

            expect(form.linkedReports).toEqual([]);
            expect(linked.linkedReports).toEqual([citation, warning]);
        });

        it("saves them with the data, and leaves them out of a report with none", async () => {
            const report = await mapped();

            expect(report.setLinkedReports([citation]).extractData().linkedReports).toEqual([citation]);
            expect(report.extractData()).not.toHaveProperty("linkedReports");
        });

        it("takes them back from the data it is populated with", async () => {
            const populated = await (await mapped()).populate({ data: { ...form.extractData(), linkedReports: [citation] } });

            expect(populated.linkedReports).toEqual([citation]);
        });

        it("takes them back on a form with no mapper", async () => {
            expect((await form.populate({ data: { ...form.extractData(), linkedReports: [citation] } })).linkedReports).toEqual([citation]);
        });

        /** A preset or a resumed snapshot carrying none leaves the form's own alone. */
        it("keeps its own when the data names none", async () => {
            const populated = await (await mapped()).setLinkedReports([citation]).populate({ data: form.extractData() });

            expect(populated.linkedReports).toEqual([citation]);
        });

        /** The host adds a link to the saved record, so the officer has nothing to save. */
        it("leaves the report clean when one is added", async () => {
            const linked = (await mapped()).clean().setLinkedReports([citation]);

            expect(linked.getIsDirty()).toBe(false);
        });
    });

    describe("assignNumbers", () => {
        /** As a new report takes its first numbers from the host. */
        it("asks the host for a number for every empty box it numbers, page by page", async () => {
            let form = await createNumberedForm();
            form = form.addPage(await chargePage.createPage().initialize(), chargePage);
            const dealer = createDealer();

            const numbered = await form.assignNumbers(dealer.assign);

            expect(getTicketNumbers(numbered)).toEqual(["T-41", "T-42"]);
            expect(dealer.asked).toEqual([{ page: "charge", pageOrdinal: 0 }, { page: "charge", pageOrdinal: 1 }]);
        });

        /** A report the host can't number still opens, its boxes blank for a retry. */
        it("stops at the first number the host can't give, keeping those it gave and asking for no more", async () => {
            let form = await createNumberedForm();
            form = form.addPage(await chargePage.createPage().initialize(), chargePage);
            form = form.addPage(await chargePage.createPage().initialize(), chargePage);
            const asked: Array<number> = [];

            const numbered = await form.assignNumbers(async ({ pageOrdinal }) => {
                asked.push(pageOrdinal);

                if (pageOrdinal === 1) {
                    throw new Error("offline");
                }

                return `T-${pageOrdinal}`;
            });

            expect(getTicketNumbers(numbered)).toEqual(["T-0", "", ""]);
            expect(asked).toEqual([0, 1]);
        });
    });

    describe("clearAssignedNumbers", () => {
        /** As a report never saved has whatever numbers it came with taken off, and a number in use is replaced. */
        it("blanks every number the host gave on every page, or only those named", async () => {
            let form = await createNumberedForm();
            form = form.addPage(await chargePage.createPage().initialize(), chargePage);
            const numbered = await form.assignNumbers(createDealer().assign);

            expect(getTicketNumbers(numbered.clearAssignedNumbers())).toEqual(["", ""]);
            expect(getTicketNumbers(numbered.clearAssignedNumbers(["T-42"]))).toEqual(["T-41", ""]);
        });

        it("hands back the same form when there is nothing to clear", async () => {
            const form = await createNumberedForm();

            expect(form.clearAssignedNumbers()).toBe(form);
        });
    });

    describe("getIsNew", () => {
        it("is new until it has a revision, which only a save gives it", async () => {
            const form = await createNumberedForm();

            expect(form.getIsNew()).toBe(true);
            expect(form.incrementRevision().getIsNew()).toBe(false);
        });
    });

    describe("getIsDirty", () => {
        /** The test citation with a mapper publishing the violator's first name, its extracts counted. */
        async function mapped() {
            const extract = vi.fn((form: FormModel<any>) => ({ firstName: getFieldValue(form, violatorSection, violatorFields.firstName, 0).getValue() }));
            const mapper: IFormMapper<FormModel<any>, any> = { extract, populate: populated => populated };

            return { extract, form: withChanges(await createTestForm(), { mapper }).clean() };
        }

        it("is clean once cleaned, and dirty after an edit", async () => {
            const { form } = await mapped();

            expect(form.getIsDirty()).toBe(false);
            expect(setFieldValue(form, violatorSection, violatorFields.firstName, "Dana").getIsDirty()).toBe(true);
        });

        /** A form that was just cleaned holds what it was snapshotted from. */
        it("answers a freshly cleaned form without extracting it again", async () => {
            const { extract, form } = await mapped();
            extract.mockClear();

            form.getIsDirty();

            expect(extract).not.toHaveBeenCalled();
        });

        it("extracts a form once, however often it is asked", async () => {
            const { extract, form } = await mapped();
            const edited = setFieldValue(form, violatorSection, violatorFields.firstName, "Dana");
            extract.mockClear();

            edited.getIsDirty();
            edited.getIsDirty();

            expect(extract).toHaveBeenCalledOnce();
        });

        /** Each edit copies the form, the answer worked out for the last one included. */
        it("works a copied form out afresh, never reusing the answer of the form it came from", async () => {
            const { form } = await mapped();
            const edited = setFieldValue(form, violatorSection, violatorFields.firstName, "Dana");
            expect(edited.getIsDirty()).toBe(true);

            expect(setFieldValue(edited, violatorSection, violatorFields.firstName, "").getIsDirty()).toBe(false);
        });

        it("is never dirty without a mapper", async () => {
            const form = (await createTestForm()).clean();

            expect(setFieldValue(form, violatorSection, violatorFields.firstName, "Dana").getIsDirty()).toBe(false);
        });

        /** As a save does: what was typed while it wrote was not written. */
        it("compares against the form it was cleaned against, when given one", async () => {
            const { form } = await mapped();
            const written = setFieldValue(form, violatorSection, violatorFields.firstName, "Dana");
            const typedSince = setFieldValue(written, violatorSection, violatorFields.firstName, "Dana Lee");

            expect(typedSince.clean(written).getIsDirty()).toBe(true);
            expect(written.clean(written).getIsDirty()).toBe(false);
        });

        it("is clean against a form holding the same data", async () => {
            const { form } = await mapped();
            const written = setFieldValue(form, violatorSection, violatorFields.firstName, "Dana");

            expect(written.incrementRevision().clean(written).getIsDirty()).toBe(false);
        });
    });

    describe("copyAssignedNumbers", () => {
        it("fills each blank box from the same page, by id, of the form given", async () => {
            const form = await createNumberedForm();
            const numbered = await form.assignNumbers(createDealer().assign);

            expect(getTicketNumbers(form.copyAssignedNumbers(numbered))).toEqual(["T-41"]);
        });

        /** A page added while the host was asked isn't on the form the numbers came from. */
        it("leaves a page the form given doesn't hold", async () => {
            const form = await createNumberedForm();
            const numbered = await form.assignNumbers(createDealer().assign);
            const grown = form.addPage(await chargePage.createPage().initialize(), chargePage);

            expect(getTicketNumbers(grown.copyAssignedNumbers(numbered))).toEqual(["T-41", ""]);
        });

        it("hands back the same form when nothing is copied", async () => {
            const form = await createNumberedForm();

            expect(form.copyAssignedNumbers(await createNumberedForm())).toBe(form);
        });
    });

    describe("getUnassignedNumbers", () => {
        it("answers each label still waiting for the host's number once, across the pages", async () => {
            let form = await createNumberedForm();
            form = form.addPage(await chargePage.createPage().initialize(), chargePage);

            expect(form.getUnassignedNumbers()).toEqual(["Ticket #"]);
            expect((await form.assignNumbers(createDealer().assign)).getUnassignedNumbers()).toEqual([]);
        });
    });

    describe("addRuleCollection", () => {
        it("returns a new form whose rules include the ones added, leaving the original alone", () => {
            const rule = new RequiredFieldRule(violatorFields.firstName);

            const withRules = form.addRuleCollection(new RuleCollection([rule]));

            expect(withRules).not.toBe(form);
            expect(withRules.getRuleCollection().getRules()).toEqual([rule]);
            expect(form.getRuleCollection().getRules()).toHaveLength(0);
        });
    });

    describe("hintFields", () => {
        const isSpeeding = new FieldValueCondition(chargeFields.isSpeedingRelated, ComparisonOperator.equals, true);
        const speedingLimit = new MaxLengthFieldRule(chargeFields.offenseDescription, 0, 20).when(isSpeeding);

        it("writes each rule's hint on its box, on every page, once the rules are added", async () => {
            const withRules = (await addCitationPage(form)).addRuleCollection(new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));

            expect([0, 1].map(index => getFieldValue(withRules, violatorSection, violatorFields.firstName, index).getHints())).toEqual([["Required"], ["Required"]]);
            expect(getFieldValue(withRules, chargeSection, chargeFields.offenseDescription).getHints()).toEqual([]);
        });

        it("hints a page added later on the update that adds it", async () => {
            const withRules = form.addRuleCollection(new RuleCollection([new RequiredFieldRule(chargeFields.offenseDescription)]));

            const withTwo = (await addCitationPage(withRules)).hintFields();

            expect(getFieldValue(withTwo, chargeSection, chargeFields.offenseDescription, 1).getHints()).toEqual(["Required"]);
        });

        it("shows a conditional hint only while its condition holds, page by page", async () => {
            const withRules = (await addCitationPage(form)).addRuleCollection(new RuleCollection([speedingLimit]));
            const limitOn = (hinted: TestCitationForm) => [0, 1].map(index => getFieldValue(hinted, chargeSection, chargeFields.offenseDescription, index).getHints());

            const speeding = setFieldValue(withRules, chargeSection, chargeFields.isSpeedingRelated, true, 0).hintFields();
            const notSpeeding = setFieldValue(speeding, chargeSection, chargeFields.isSpeedingRelated, false, 0).hintFields();

            expect(limitOn(withRules)).toEqual([[], []]);
            expect(limitOn(speeding)).toEqual([["Up to 20 characters"], []]);
            expect(limitOn(notSpeeding)).toEqual([[], []]);
        });

        /** Most edits cost no more than a look at the page ids. */
        it("comes back as itself after an edit when the form has no conditional rules", () => {
            const edited = setFieldValue(form.addRuleCollection(new RuleCollection([new RequiredFieldRule(violatorFields.firstName)])), violatorSection, violatorFields.firstName, "Dana");

            expect(edited.hintFields()).toBe(edited);
        });

        it("comes back as itself after an edit that moves no condition", () => {
            const edited = setFieldValue(form.addRuleCollection(new RuleCollection([speedingLimit])), violatorSection, violatorFields.firstName, "Dana");

            expect(edited.hintFields()).toBe(edited);
        });

        describe("a field's own hint", () => {
            class HintedTestForm extends FormModel<any> { }
            class HintedTestPage extends PageModel { }
            class HintedTestRow extends SectionModel { }

            const hintedForm = DefinitionFactory.form("test-hinted-form", HintedTestForm, {});
            const hintedPage = DefinitionFactory.page("hinted-page", hintedForm, HintedTestPage);
            const rows = DefinitionFactory.sectionCollection("rows", hintedPage, HintedTestRow, 2);
            const rowFields = defineFields(rows, {
                plate: { label: "Plate", ctor: StringFieldModel, hint: "As on the plate" }
            });

            it("comes first, then its rules', on every row", async () => {
                const hinted = (await new HintedTestForm().initialize()).addRuleCollection(new RuleCollection([new RequiredFieldRule(rowFields.plate)]));
                const plates = hinted.getPages()[0].get<SectionCollection<HintedTestRow>>(rows).getSections<HintedTestRow>().map(row => row.get<StringFieldModel>(rowFields.plate).getHints());

                expect(plates).toEqual([["As on the plate", "Required"], ["As on the plate", "Required"]]);
            });
        });
    });
});

describe("FormModel.describeStatus", () => {
    it("names a status as it is shown, starting with a capital", () => {
        expect(FormModel.describeStatus("draft")).toBe("Draft");
        expect(FormModel.describeStatus("inReview")).toBe("In review");
    });
});

describe("FormModel.getLinkedPages", () => {
    /** Two units, and three persons: one on each unit, and one pointing at a unit the report does not hold. */
    async function crash(): Promise<LinkedTestForm> {
        return createLinkedForm(
            [{ id: "unit-a", type: "car" }, { id: "unit-b", type: "motorcycle" }],
            [{ name: "Dana", unitId: "unit-a" }, { name: "Alex", unitId: "unit-b" }, { name: "Sam", unitId: "unit-gone" }]
        );
    }

    it("finds the unit a person points at", async () => {
        const form = await crash();
        const [, alex] = form.getPagesFor(personPage);

        expect(form.getLinkedPages(form.pageLinks[0], alex)).toEqual([form.getPagesFor(unitPage)[1]]);
    });

    it("finds the person pointing at a unit, from the unit side", async () => {
        const form = await crash();
        const [dana] = form.getPagesFor(personPage);

        expect(form.getLinkedPages(form.pageLinks[0], form.getPagesFor(unitPage)[0])).toEqual([dana]);
    });

    it("finds every person pointing at the same unit", async () => {
        const form = await createLinkedForm([{ id: "unit-a", type: "car" }], [{ name: "Dana", unitId: "unit-a" }, { name: "Alex", unitId: "unit-a" }]);

        expect(form.getLinkedPages(form.pageLinks[0], form.getPagesFor(unitPage)[0])).toHaveLength(2);
    });

    it("finds nothing for a reference no page answers to, or no reference at all", async () => {
        const form = await crash();
        const unmatched = await createLinkedForm([{ id: "unit-a", type: "car" }], [{ name: "Dana", unitId: "" }]);

        expect(form.getLinkedPages(form.pageLinks[0], form.getPagesFor(personPage)[2])).toEqual([]);
        expect(unmatched.getLinkedPages(unmatched.pageLinks[0], unmatched.getPagesFor(personPage)[0])).toEqual([]);
    });

    it("finds nothing for a page on neither side of the link", async () => {
        const form = await crash();
        const unitToUnit = { from: unitFields.unitId, to: unitFields.unitId };

        expect(form.getLinkedPages(unitToUnit, form.getPagesFor(personPage)[0])).toEqual([]);
    });

    /** A form that has a number says which of its fields holds it; a form in general has none. */
    it("has no report number of its own", async () => {
        expect((await createTestForm()).getReportNumber()).toBeUndefined();
    });

    describe("migrate", () => {
        const form = new TestEditionForm();

        it("brings a report two editions behind up to the form's, a step at a time", async () => {
            const result = await form.migrate(savedOn("2024-07", { plate: "ABC123", plateState: "SC" }));

            expect(result.data).toEqual(savedOn("2028-01", { plateNumber: "ABC123" }));
            expect(result.steps.map(step => step.to)).toEqual(["2026-10", "2028-01"]);
            expect(result.from).toBe("2024-07");
        });

        it("starts a report one edition behind from the step for its edition", async () => {
            const result = await form.migrate(savedOn("2026-10", { plate: "ABC123" }));

            expect(result.steps.map(step => step.from)).toEqual(["2026-10"]);
        });

        it("hands back a report already on the form's edition as it was, with no steps", async () => {
            const report = savedOn("2028-01", { plateNumber: "ABC123" });

            expect(await form.migrate(report)).toEqual({ data: report, from: "2028-01", steps: [] });
        });

        /** A template or preset names no edition, and is taken as the form's own. */
        it("hands back a report naming no edition as it was", async () => {
            const template = savedOn("", { plateNumber: "ABC123" });

            expect((await form.migrate(template)).data).toBe(template);
        });

        it("throws for a report from an edition the form has no step for", async () => {
            await expect(form.migrate(savedOn("2020-01", { plate: "ABC123" })))
                .rejects.toThrowError(`"Edition Form" 2028-01 has no step bringing a report from 2020-01.`);
        });
    });
});
