import React from "react";

import { IWizardLocation, IWizardSectionStep, WizardStep } from "../../controllers/layout-controller";
import { FieldModel, TValueType } from "../../models/field";
import { FieldDefinition } from "../../models/field-definition";
import { FormModel } from "../../models/form";
import { HiddenFieldModel } from "../../models/hidden-field";
import { SectionModel } from "../../models/section";
import { SectionCollection } from "../../models/section-collection";
import { SectionCollectionDefinition } from "../../models/section-collection-definition";
import { isExternalContent, isOptionValue } from "../../utils/field-values";
import { IRuleIssue, RuleIssueSeverity } from "../../validation/rule-issue";

import { FAccordion } from "../accordion";
import { FButton } from "../button";
import { FIcon } from "../icon";

interface IFWizardReviewProps {
    readonly form: FormModel<any>;
    /** Whether a card can be opened to change it, and its issues fixed; a viewable report is only read. */
    readonly isEditable: boolean;
    /** What the last check found; none while a report is only read. */
    readonly issues: ReadonlyArray<IRuleIssue>;
    /** The cards the officer opened or closed, by key; one left alone is open only while it has an issue. */
    readonly openCards: ReadonlyMap<string, boolean>;
    readonly steps: ReadonlyArray<WizardStep>;

    /** Where an issue's box is shown in the wizard, which puts it on its card; undefined for one no step shows. */
    locateIssue(issue: IRuleIssue): IWizardLocation | undefined;
    /** Opens a card's step, or entry, to change it. */
    onEdit(location: IWizardLocation): void;
    /** Opens the step an issue is on, to put it right. */
    onFix(issue: IRuleIssue): void;
    /** Opens or closes cards, by key. */
    onOpenCards(keys: ReadonlyArray<string>, isOpen: boolean): void;
}

/** One answer on a card: what the box is called and what it holds. */
interface IReviewAnswer {
    readonly label: string;
    readonly value: string;
}

/** One card: a step, or an entry of a list, where Edit takes the officer, and what it holds. */
interface IReviewCard {
    readonly answers: Array<IReviewAnswer>;
    /** Stable as steps come and go: a section step's page and section, or a list entry's page. */
    readonly key: string;
    readonly location: IWizardLocation;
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
export const FWizardReview = ({ form, isEditable, issues, openCards, steps, locateIssue, onEdit, onFix, onOpenCards }: IFWizardReviewProps): React.JSX.Element => {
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
        ? [{ answers: answers(step), key: `${step.pageId}/${step.section.id}`, location: { rowIndex: 0, stepIndex }, title: step.title }]
        : step.kind === "list"
            ? step.instances.map(instance => ({
                answers: instance.steps.flatMap(answers),
                key: instance.pageId,
                location: { instance: { pageId: instance.pageId, stepIndex: 0 }, rowIndex: 0, stepIndex },
                title: instance.title
            }))
            : []);

    /** The card an issue goes on: the one whose step, and entry, its box is shown on. */
    const cardFor = (issue: IRuleIssue): IReviewCard | undefined => {
        const location = locateIssue(issue);
        return location && cards.find(card => card.location.stepIndex === location.stepIndex && card.location.instance?.pageId === location.instance?.pageId);
    };

    const located = issues.map(issue => ({ card: cardFor(issue), issue }));
    const errors = issues.filter(issue => issue.severity === RuleIssueSeverity.error).length;
    const warnings = issues.length - errors;

    const cardIssues = (card: IReviewCard): Array<IRuleIssue> => located.filter(entry => entry.card === card).map(entry => entry.issue);
    // a card the officer left alone opens for what needs looking at
    const isOpen = (card: IReviewCard): boolean => openCards.get(card.key) ?? cardIssues(card).length > 0;
    const allOpen = cards.every(isOpen);

    /** What a closed card says: how many answers it holds, and what the check found on it. */
    const summarize = (card: IReviewCard): string => {
        const found = cardIssues(card);
        const cardErrors = found.filter(issue => issue.severity === RuleIssueSeverity.error).length;
        const cardWarnings = found.length - cardErrors;

        return [
            card.answers.length ? count(card.answers.length, "answer") : "Nothing filled in",
            cardErrors ? count(cardErrors, "error") : "",
            cardWarnings ? count(cardWarnings, "warning") : ""
        ].filter(Boolean).join(" · ");
    };

    /** An issue as the officer reads it: which box, in which row, and what is wrong, with Fix where it can be put right. */
    const issueLine = (issue: IRuleIssue, canFix: boolean, key: number) => {
        const row = issue.section instanceof SectionCollectionDefinition && issue.sectionOrdinal !== undefined ? `${issue.section.itemTitle} ${issue.sectionOrdinal + 1} · ` : "";
        // most messages name their box already ("Location is required"); one that doesn't is told which
        const names = issue.message.toLowerCase().includes(issue.field.label.toLowerCase());
        const isError = issue.severity === RuleIssueSeverity.error;

        return (
            <div key={key} className="f-wizard-review__issue">
                <FIcon icon={isError ? "exclamation-circle" : "exclamation-triangle"} variant={isError ? "danger" : "warning"} />
                <span className="f-wizard-review__issue-text">{row}{names ? issue.message : `${issue.field.label}: ${issue.message}`}</span>
                {canFix && <FButton variant="light" text="Fix" onClick={() => onFix(issue)} />}
            </div>
        );
    };

    return (
        <div className="f-wizard-review">
            <div className="f-wizard-review__actions">
                <FButton text={allOpen ? "Collapse all" : "Expand all"} variant="light" onClick={() => onOpenCards(cards.map(card => card.key), !allOpen)} />
            </div>
            {isEditable && (
                <div className={`f-wizard-review__banner f-wizard-review__banner--${errors ? "error" : warnings ? "warning" : "ready"}`}>
                    {errors ? `${count(errors, "error")} to fix` : warnings ? `Ready, with ${count(warnings, "warning")} to check` : "Ready"}
                    {/* an issue on no step is still said, though there is nowhere to fix it */}
                    {located.filter(({ card }) => !card).map(({ issue }, index) => issueLine(issue, false, index))}
                </div>
            )}
            {cards.map(card => (
                <FAccordion
                    key={card.key}
                    actions={isEditable && <FButton text="Edit" variant="light" onClick={() => onEdit(card.location)} />}
                    heading={card.title}
                    id={`wizard-review-${card.key}`}
                    isOpen={isOpen(card)}
                    summary={summarize(card)}
                    onToggle={next => onOpenCards([card.key], next)}
                >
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
                    {isEditable && cardIssues(card).map((issue, index) => issueLine(issue, true, index))}
                </FAccordion>
            ))}
        </div>
    );
};
