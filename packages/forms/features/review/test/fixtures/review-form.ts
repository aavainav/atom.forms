import { fake } from "@common/testing";
import { IActor, IFieldPlacement, ControllerManager, FieldDefinition, FieldModel, FormMode, FormModel, FormStatus, PageDefinition, PageModel, ReportRole, SectionCollectionDefinition, SectionDefinition, StringFieldModel, TValueType } from "@forms/core";

import { IReviewController } from "../../src/controllers/review-controller";
import { ReviewTarget } from "../../src/models/review-comment";

const fieldLabels: Readonly<Record<string, string>> = { "first-name": "First name", "last-name": "Last name", make: "Make" };
const sectionTitles: Readonly<Record<string, string>> = { person: "Person details", vehicle: "Vehicle" };

/** How a fake placement differs from the default: a field in the person section, on the first page. */
export interface IPlacementOptions {
    /** Whether the fake section is a section collection, whose rows are numbered. An ordinary section when omitted. */
    readonly isCollection?: boolean;
    /** Whether the fake section is shared, so a comment on it is kept at page ordinal 0. Not shared when omitted. */
    readonly isShared?: boolean;
    /** The id of the page the field is on. `page-1` when omitted. */
    readonly pageId?: string;
    /** Where that page sits among its definition's pages, counting from zero. 0 when omitted. */
    readonly pageOrdinal?: number;
    /** The fake section's name; `person` and `vehicle` carry titles. `person` when omitted. */
    readonly sectionName?: string;
    /** The row the field is on in a section collection, counting from zero. 0 when omitted. */
    readonly sectionOrdinal?: number;
}

/** Stands in for a placement: the controller reads only names, titles, whether the section is shared, and the page. */
export function placement(fieldName: string, options: IPlacementOptions = {}): IFieldPlacement {
    const { isCollection = false, isShared = false, pageId = "page-1", pageOrdinal = 0, sectionName = "person", sectionOrdinal = 0 } = options;
    const page = fake<PageDefinition>(PageDefinition, { name: "person-page", title: "Person" });
    const sectionMembers = { isShared, name: sectionName, title: sectionTitles[sectionName], getPageDefinition: () => page };
    const section = isCollection ? fake<SectionCollectionDefinition>(SectionCollectionDefinition, sectionMembers) : fake<SectionDefinition>(SectionDefinition, sectionMembers);
    const definition = fake<FieldDefinition<FieldModel<TValueType>>>(FieldDefinition, { label: fieldLabels[fieldName], name: fieldName, getSectionDefinition: () => section });

    return { definition, pageId, pageOrdinal, sectionOrdinal };
}

/** Three fields on one page: two in the person section and one in the vehicle section. */
export const placements = new Map<string, IFieldPlacement>([
    ["field-1", placement("first-name")],
    ["field-2", placement("last-name")],
    ["field-3", placement("make", { sectionName: "vehicle" })]
]);

export const firstName: ReviewTarget = { field: "first-name", level: "field", page: "person-page", pageOrdinal: 0, section: "person", sectionOrdinal: 0 };
export const lastName: ReviewTarget = { field: "last-name", level: "field", page: "person-page", pageOrdinal: 0, section: "person", sectionOrdinal: 0 };
export const person: ReviewTarget = { level: "section", page: "person-page", pageOrdinal: 0, section: "person", sectionOrdinal: 0 };
export const vehicle: ReviewTarget = { level: "section", page: "person-page", pageOrdinal: 0, section: "vehicle", sectionOrdinal: 0 };
export const personPage: ReviewTarget = { level: "page", page: "person-page", pageOrdinal: 0 };
export const report: ReviewTarget = { level: "form" };

export const rivera: IActor = { agency: "Riverside Police Department", badgeId: "4471", id: "4471", name: "Sgt. Rivera", rank: "Sergeant" };
export const osei: IActor = { agency: "Riverside Police Department", badgeId: "0912", id: "9", name: "Lt. Osei", rank: "Lieutenant" };
export const assistant: IActor = { id: "assistant", name: "Report assistant" };

/** How the fake form and its manager differ from the default: a reviewer on a reviewable form in review. */
export interface IReviewOptions {
    /** The ids of the fields locked in themselves, as the host or a rule would lock them. None when omitted. */
    readonly lockedFields?: ReadonlyArray<string>;
    /** The form's mode. Reviewable when omitted. */
    readonly mode?: FormMode;
    /** How many pages the form holds of the one page definition. */
    readonly pageCount?: number;
    /** The form's placements, when the ones every test shares will not do. */
    readonly placements?: ReadonlyMap<string, IFieldPlacement>;
    /** How the user stands to the report. A reviewer when omitted, as the form is reviewable and in review. */
    readonly role?: ReportRole;
    /** Where the report stands. In review when omitted, which is the only status a reviewer can comment in. */
    readonly status?: FormStatus;
    /** Who is commenting; null for nobody. Sgt. Rivera when omitted. */
    readonly user?: IActor | null;
}

/** A page holding a real field for each placement on it, locked where the options say, so the locator can hand fields out. */
function fakePage(formPlacements: ReadonlyMap<string, IFieldPlacement>, lockedFields: ReadonlyArray<string>): PageModel {
    const fields = new Map<string, StringFieldModel>([...formPlacements].map(([fieldId, { definition }]) => [fieldId, new StringFieldModel({ label: definition.label, name: definition.name, value: "" }).setDisabled("host", lockedFields.includes(fieldId))]));

    return fake<PageModel>(PageModel, {
        id: "page-1",
        getFields<TField>(definition: FieldDefinition<FieldModel<TValueType>>): Array<TField> {
            const held: Array<TField> = [];

            for (const [fieldId, placed] of formPlacements) {
                if (placed.definition === definition && placed.pageId === "page-1") {
                    held[placed.sectionOrdinal] = <TField>fields.get(fieldId);
                }
            }

            return held;
        }
    });
}

/** Loads a fake form into a manager and gets its review controller, counting the changes it raises. */
export function review(options: IReviewOptions = {}) {
    const { lockedFields = [], mode = "reviewable", pageCount = 1, role = "reviewer", status = "inReview", user = rivera } = options;
    const formPlacements = options.placements ?? placements;
    const page = fakePage(formPlacements, lockedFields);
    const form = fake<FormModel<any>>(FormModel, {
        // the audit, which the assistant's package brings in, reads it on every change
        history: [],
        id: "form-1",
        mode,
        status,
        getFieldPlacements: () => new Map(formPlacements),
        getPages: () => [page],
        getPagesFor: () => Array.from({ length: pageCount }, (_, index) => fake<PageModel>(PageModel, { id: `page-${index + 1}` })),
        // a fake holds no behaviors, so running them leaves it as it is
        applyBehaviors(this: FormModel<any>) {
            return this;
        },
        // a fake holds no hints, so hinting leaves it as it is
        hintFields(this: FormModel<any>) {
            return this;
        }
    });

    const manager = new ControllerManager();
    manager.setRole(role);

    if (user) {
        manager.setUser(user);
    }

    manager.loadForm(form);

    const controller = manager.getController<IReviewController>(IReviewController);

    let changes = 0;
    controller.onChanged(() => { changes += 1; });

    return { controller, controllers: manager, getChanges: () => changes };
}
