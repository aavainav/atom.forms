import { IField } from "../models/field";
import { ISectionCollectionDefinition } from "../models/section-collection-definition";
import { ISectionDefinition } from "../models/section-definition";

/** Defines the severity of the rule. */
export enum RuleIssueSeverity {
    error = 0,
    warning = 1
}

/** Defines a rule issue, which contains the offending field, error message, and severity of the issue. */
export interface IRuleIssue {
    /** The field with the rule issue. */
    readonly field: IField;
    /** The section, or section collection, the field belongs to; its own `getPageDefinition()` reaches the page. */
    readonly section: ISectionDefinition | ISectionCollectionDefinition;
    /** The row of a section collection the issue is in, counting from zero; undefined outside a row. */
    readonly sectionOrdinal?: number;

    /** The rule issue message. */
    readonly message: string;
    /** The rule issue severity. */
    readonly severity: RuleIssueSeverity;
}
