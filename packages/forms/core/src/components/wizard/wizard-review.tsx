import React from "react";

import { IWizardInstancePosition, IWizardSectionStep, WizardStep } from "../../controllers/layout-controller";
import { FieldDefinition } from "../../models/field-definition";
import { FieldModel, TValueType } from "../../models/field";
import { FormModel } from "../../models/form";
import { HiddenFieldModel } from "../../models/hidden-field";
import { SectionCollection } from "../../models/section-collection";
import { SectionCollectionDefinition } from "../../models/section-collection-definition";
import { SectionModel } from "../../models/section";
import { isExternalContent, isOptionValue } from "../../utils/field-values";
import { IRuleIssue, RuleIssueSeverity } from "../../validation/rule-issue";
import { FButton } from "../button";
import { FIcon } from "../icon";

/** Where a card's Edit, or an issue's Fix, takes the officer: a step, and the step of an entry within it. */
export interface IReviewTarget {
    readonly instance?: IWizardInstancePosition;
    readonly stepIndex: number;
}

interface IFWizardReviewProps {
    readonly form: FormModel<any>;
    /** Whether a card can be opened to change it, and its issues fixed; a viewable report is only read. */
    readonly isEditable: boolean;
    /** What the last check found; none while a report is only read. */
    readonly issues: ReadonlyArray<IRuleIssue>;
    readonly steps: ReadonlyArray<WizardStep>;

    /** Opens a card's step, or entry, to change it. */
    onEdit(target: IReviewTarget): void;
    /** Opens the step an issue is on, to put it right. */
    onFix(target: IReviewTarget, issue: IRuleIssue): void;
}

/** One answer on a card: what the box is called and what it holds. */
interface IReviewAnswer {
    readonly label: string;
    readonly value: string;
}

/** One card: a step, or an entry of a list, where Edit takes the officer, and what it holds. */
interface IReviewCard {
    readonly answers: Array<IReviewAnswer>;
    readonly key: string;
    readonly steps: Array<IWizardSectionStep>;
    readonly target: IReviewTarget;
    readonly title: string;
}

/** What a filled box shows on a card: an option's description, Yes for a ticked box, "Drawing" for a picture, the text as typed; undefined when empty. */
function describeValue(field: FieldModel<TValueType>): string | undefined {
    if (field.getIsEmpty()) {
        return undefined;
    }

    const value = field.getValue();
    const describe = (item: unknown): string => isOptionValue(item) ? (item.description || item.value) : isExternalContent(item) ? "Drawing" : item === true ? "Yes" : String(item);

    return Array.isArray(value) ? value.map(describe).join(", ") : describe(value);
}

/** Counts a word, as "1 error" or "2 errors". */
function count(amount: number, word: string): string {
    return `${amount} ${word}${amount === 1 ? "" : "s"}`;
}

/** The report as a whole, a card a step: what each holds, to read through before saving or issuing, what the check found on it, and a way back to any of it. */
export const FWizardReview = ({ form, isEditable, issues, steps, onEdit, onFix }: IFWizardReviewProps): React.JSX.Element => {
    /** The answers a section step holds; a collection's rows each named and numbered ("Passenger 2 · First Name"). */
    const answers = (step: IWizardSectionStep): Array<IReviewAnswer> => {
        const page = form.getPages().find(candidate => candidate.id === step.pageId);

        if (!page) {
            return [];
        }

        const fields = step.section.children.filter((child): child is FieldDefinition<FieldModel<TValueType>> => child instanceof FieldDefinition && child.valueType !== HiddenFieldModel);
        const section = step.section;
        const rows = section instanceof SectionCollectionDefinition
            ? page.get<SectionCollection<SectionModel>>(section).getSections<SectionModel>().map((row, index) => ({ prefix: `${section.itemTitle} ${index + 1} · `, row }))
            : [{ prefix: "", row: page.get<SectionModel>(section) }];

        return rows.flatMap(({ prefix, row }) => fields.flatMap(definition => {
            const value = describeValue(row.get<FieldModel<TValueType>>(definition));
            return value === undefined ? [] : [{ label: `${prefix}${definition.label}`, value }];
        }));
    };

    const cards: Array<IReviewCard> = steps.flatMap((step, stepIndex): Array<IReviewCard> => step.kind === "section"
        ? [{ answers: answers(step), key: `step-${stepIndex}`, steps: [step], target: { stepIndex }, title: step.title }]
        : step.kind === "list"
            ? step.instances.map(instance => ({
                answers: instance.steps.flatMap(answers),
                key: instance.pageId,
                steps: [...instance.steps],
                target: { instance: { pageId: instance.pageId, stepIndex: 0 }, stepIndex },
                title: instance.title
            }))
            : []);

    /** Where an issue is put right: the step showing its section on its page, or the step of the entry holding it. */
    const locate = (issue: IRuleIssue): { readonly card: IReviewCard; readonly target: IReviewTarget } | undefined => {
        const pageId = form.getPageIdForIssue(issue);

        for (const card of cards) {
            const inner = card.steps.findIndex(step => step.pageId === pageId && step.section === issue.section);

            if (inner >= 0) {
                return { card, target: card.target.instance ? { ...card.target, instance: { ...card.target.instance, stepIndex: inner } } : card.target };
            }
        }

        return undefined;
    };

    const located = issues.map(issue => ({ issue, place: locate(issue) }));
    const errors = issues.filter(issue => issue.severity === RuleIssueSeverity.error).length;
    const warnings = issues.length - errors;

    /** An issue as the officer reads it: which box, in which row, and what is wrong, with Fix where it can be put right. */
    const issueLine = (issue: IRuleIssue, target: IReviewTarget | undefined, key: number) => {
        const row = issue.section instanceof SectionCollectionDefinition && issue.sectionOrdinal !== undefined ? `${issue.section.itemTitle} ${issue.sectionOrdinal + 1} · ` : "";
        // most messages name their box already ("Location is required"); one that doesn't is told which
        const names = issue.message.toLowerCase().includes(issue.field.label.toLowerCase());
        const isError = issue.severity === RuleIssueSeverity.error;

        return (
            <div key={key} className="f-wizard-review__issue">
                <FIcon icon={isError ? "exclamation-circle" : "exclamation-triangle"} variant={isError ? "danger" : "warning"} />
                <span className="f-wizard-review__issue-text">{row}{names ? issue.message : `${issue.field.label}: ${issue.message}`}</span>
                {target && <FButton variant="light" text="Fix" onClick={() => onFix(target, issue)} />}
            </div>
        );
    };

    return (
        <div className="f-wizard-review">
            {isEditable && (
                <div className={`f-wizard-review__banner f-wizard-review__banner--${errors ? "error" : warnings ? "warning" : "ready"}`}>
                    {errors ? `${count(errors, "error")} to fix` : warnings ? `Ready, with ${count(warnings, "warning")} to check` : "Ready"}
                    {/* an issue on no step is still said, though there is nowhere to fix it */}
                    {located.filter(({ place }) => !place).map(({ issue }, index) => issueLine(issue, undefined, index))}
                </div>
            )}
            {cards.map(card => (
                <div key={card.key} className="f-wizard-review__card">
                    <div className="f-wizard-review__title">
                        <span>{card.title}</span>
                        {isEditable && <FButton variant="light" text="Edit" onClick={() => onEdit(card.target)} />}
                    </div>
                    {card.answers.length
                        ? (
                            <dl className="f-wizard-review__answers">
                                {card.answers.map(answer => (
                                    <React.Fragment key={answer.label}>
                                        <dt>{answer.label}</dt>
                                        <dd>{answer.value}</dd>
                                    </React.Fragment>
                                ))}
                            </dl>
                        )
                        : <div className="f-wizard-review__empty">Nothing filled in</div>}
                    {isEditable && located.filter(({ place }) => place?.card === card).map(({ issue, place }, index) => issueLine(issue, place!.target, index))}
                </div>
            ))}
        </div>
    );
};
