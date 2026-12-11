import { BehaviorCollection } from "../../src/behaviors/behavior-collection";
import { ClearFieldBehavior } from "../../src/behaviors/clear-field-behavior";
import { CloseFieldBehavior } from "../../src/behaviors/close-field-behavior";
import { FieldBehavior, IFieldBehaviorContext } from "../../src/behaviors/field-behavior";
import { DefinitionFactory, defineFields } from "../../src/models/definition-factory";
import { FieldModel, TValueType } from "../../src/models/field";
import { AnyFieldDefinition } from "../../src/models/field-definition";
import { FormModel } from "../../src/models/form";
import { OptionFieldModel } from "../../src/models/option-field";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";
import { ComparisonOperator, FieldValueCondition } from "../../src/validation/conditions/field-value-condition";

/** A form that adds its behaviors as it starts, as a form package's form does. */
abstract class TestBehaviorBaseForm extends FormModel<any> {
    public async initialize(): Promise<this> {
        const form = await super.initialize();
        return form.addBehaviorCollection(this.getBehaviors());
    }

    /** The behaviors the form's boxes follow. */
    protected abstract getBehaviors(): BehaviorCollection;
}

/** Each behavior run, as the box's name and whether what it watched arrived or changed. */
export const behaviorRuns: Array<string> = [];

/** Runs the behavior it wraps, writing down each run. */
class RecordingBehavior extends FieldBehavior {
    constructor(private readonly behavior: FieldBehavior) {
        super(behavior.field);
    }

    public apply(field: FieldModel<TValueType>, context: IFieldBehaviorContext): FieldModel<TValueType> {
        behaviorRuns.push(`${this.field.name}:${context.previous ? "change" : "arrival"}`);
        return this.behavior.apply(field, context);
    }

    public getWatchedFields(): ReadonlyArray<AnyFieldDefinition> {
        return this.behavior.getWatchedFields();
    }
}

/** A form whose boxes follow one another: a vehicle's make, model and trim on a page of its own, and a repeating unit page whose rows follow a box beside them and one of their own. */
export class TestBehaviorForm extends TestBehaviorBaseForm {
    protected getBehaviors(): BehaviorCollection {
        return behaviors;
    }
}
export class TestBehaviorPage extends PageModel { }
export class TestBehaviorSection extends SectionModel { }

export const behaviorForm = DefinitionFactory.form("test-behavior-form", TestBehaviorForm, {});
export const vehiclePage = DefinitionFactory.page("vehicle-page", behaviorForm, TestBehaviorPage);
export const vehicleSection = DefinitionFactory.section("vehicle", vehiclePage, TestBehaviorSection);
export const unitPage = DefinitionFactory.page("unit-page", behaviorForm, TestBehaviorPage, { isRepeating: true });
export const unitSection = DefinitionFactory.section("unit", unitPage, TestBehaviorSection);
export const rowsSection = DefinitionFactory.sectionCollection("rows", unitPage, TestBehaviorSection, 2);

// trim comes first, so the pass's order can't be the order the fields are declared in
export const vehicleFields = defineFields(vehicleSection, {
    trim: { label: "Trim", ctor: StringFieldModel },
    make: { label: "Make", ctor: OptionFieldModel },
    model: { label: "Model", ctor: OptionFieldModel },
    color: { label: "Color", ctor: StringFieldModel }
});

export const unitFields = defineFields(unitSection, {
    unitType: { label: "Unit Type", ctor: StringFieldModel }
});

export const rowFields = defineFields(rowsSection, {
    kind: { label: "Kind", ctor: StringFieldModel },
    detail: { label: "Detail", ctor: StringFieldModel },
    note: { label: "Note", ctor: StringFieldModel }
});

// trim's are added first, though it watches a box that has behaviors of its own
const behaviors = new BehaviorCollection()
    .addBehavior(new RecordingBehavior(new CloseFieldBehavior(vehicleFields.trim, new FieldValueCondition(vehicleFields.model, ComparisonOperator.isNotEmpty))))
    .addBehavior(new ClearFieldBehavior(vehicleFields.trim, vehicleFields.model))
    .addBehavior(new RecordingBehavior(new CloseFieldBehavior(vehicleFields.model, new FieldValueCondition(vehicleFields.make, ComparisonOperator.isNotEmpty))))
    .addBehavior(new ClearFieldBehavior(vehicleFields.model, vehicleFields.make))
    .addBehavior(new CloseFieldBehavior(rowFields.detail, new FieldValueCondition(rowFields.kind, ComparisonOperator.isNotEmpty)))
    .addBehavior(new CloseFieldBehavior(rowFields.note, new FieldValueCondition(unitFields.unitType, ComparisonOperator.isNotEmpty)));

export function createBehaviorForm(): Promise<TestBehaviorForm> {
    return new TestBehaviorForm().initialize();
}

/** Two boxes watching each other. */
export class TestCycleForm extends TestBehaviorBaseForm {
    protected getBehaviors(): BehaviorCollection {
        return new BehaviorCollection()
            .addBehavior(new ClearFieldBehavior(cycleFields.first, cycleFields.second))
            .addBehavior(new ClearFieldBehavior(cycleFields.second, cycleFields.first));
    }
}
const cycleForm = DefinitionFactory.form("test-cycle-form", TestCycleForm, {});
const cycleSection = DefinitionFactory.section("cycle", DefinitionFactory.page("cycle-page", cycleForm, TestBehaviorPage), TestBehaviorSection);
const cycleFields = defineFields(cycleSection, {
    first: { label: "First", ctor: StringFieldModel },
    second: { label: "Second", ctor: StringFieldModel }
});

/** A box watching itself. */
export class TestSelfWatchForm extends TestBehaviorBaseForm {
    protected getBehaviors(): BehaviorCollection {
        return new BehaviorCollection().addBehavior(new ClearFieldBehavior(selfFields.alone, selfFields.alone));
    }
}
const selfForm = DefinitionFactory.form("test-self-watch-form", TestSelfWatchForm, {});
const selfSection = DefinitionFactory.section("self", DefinitionFactory.page("self-page", selfForm, TestBehaviorPage), TestBehaviorSection);
const selfFields = defineFields(selfSection, {
    alone: { label: "Alone", ctor: StringFieldModel }
});

/** A box outside a section collection watching one of its rows. */
export class TestOutsideRowForm extends TestBehaviorBaseForm {
    protected getBehaviors(): BehaviorCollection {
        return new BehaviorCollection().addBehavior(new ClearFieldBehavior(outsideFields.summary, insideFields.entry));
    }
}
const outsideForm = DefinitionFactory.form("test-outside-row-form", TestOutsideRowForm, {});
const outsidePage = DefinitionFactory.page("outside-page", outsideForm, TestBehaviorPage);
const outsideFields = defineFields(DefinitionFactory.section("outside", outsidePage, TestBehaviorSection), {
    summary: { label: "Summary", ctor: StringFieldModel }
});
const insideFields = defineFields(DefinitionFactory.sectionCollection("inside", outsidePage, TestBehaviorSection, 2), {
    entry: { label: "Entry", ctor: StringFieldModel }
});

/** A row of one section collection watching a row of another. */
export class TestOtherRowsForm extends TestBehaviorBaseForm {
    protected getBehaviors(): BehaviorCollection {
        return new BehaviorCollection().addBehavior(new ClearFieldBehavior(rightFields.rightEntry, leftFields.leftEntry));
    }
}
const otherRowsForm = DefinitionFactory.form("test-other-rows-form", TestOtherRowsForm, {});
const otherRowsPage = DefinitionFactory.page("other-rows-page", otherRowsForm, TestBehaviorPage);
const leftFields = defineFields(DefinitionFactory.sectionCollection("left", otherRowsPage, TestBehaviorSection, 2), {
    leftEntry: { label: "Left", ctor: StringFieldModel }
});
const rightFields = defineFields(DefinitionFactory.sectionCollection("right", otherRowsPage, TestBehaviorSection, 2), {
    rightEntry: { label: "Right", ctor: StringFieldModel }
});

/** A box on a page that doesn't repeat watching one on a page that does. */
export class TestRepeatingWatchForm extends TestBehaviorBaseForm {
    protected getBehaviors(): BehaviorCollection {
        return new BehaviorCollection().addBehavior(new ClearFieldBehavior(onceFields.total, eachFields.amount));
    }
}
const repeatingWatchForm = DefinitionFactory.form("test-repeating-watch-form", TestRepeatingWatchForm, {});
const onceFields = defineFields(DefinitionFactory.section("once", DefinitionFactory.page("once-page", repeatingWatchForm, TestBehaviorPage), TestBehaviorSection), {
    total: { label: "Total", ctor: StringFieldModel }
});
const eachFields = defineFields(DefinitionFactory.section("each", DefinitionFactory.page("each-page", repeatingWatchForm, TestBehaviorPage, { isRepeating: true }), TestBehaviorSection), {
    amount: { label: "Amount", ctor: StringFieldModel }
});
