import React from "react";

import { IWizardAnswer, IWizardLocation, IWizardSectionStep, WizardStep } from "../../controllers/layout-controller";
import { SectionCollectionDefinition } from "../../models/section-collection-definition";
import { IRuleIssue, RuleIssueSeverity } from "../../validation/rule-issue";

import { FAccordion } from "../accordion";
import { FButton } from "../button";
import { FIcon } from "../icon";
import { FWizardAnswers } from "./wizard-answers";

interface IFWizardReviewProps {
    /** Whether a card can be opened to change it, and its issues fixed; a viewable report is only read. */
    readonly isEditable: boolean;
    /** What the last check found; none while a report is only read. */
    readonly issues: ReadonlyArray<IRuleIssue>;
    /** The cards the officer opened or closed, by key; one left alone is open only while it has an issue. */
    readonly openCards: ReadonlyMap<string, boolean>;
    readonly steps: ReadonlyArray<WizardStep>;

    /** The filled boxes of section steps, to show on a card. */
    getAnswers(steps: ReadonlyArray<IWizardSectionStep>): Array<IWizardAnswer>;
    /** Where an issue's box is shown in the wizard, which puts it on its card; undefined for one no step shows. */
    locateIssue(issue: IRuleIssue): IWizardLocation | undefined;
    /** Opens a card's step, or entry, to change it. */
    onEdit(location: IWizardLocation): void;
    /** Opens the step an issue is on, to put it right. */
    onFix(issue: IRuleIssue): void;
    /** Opens or closes cards, by key. */
    onOpenCards(keys: ReadonlyArray<string>, isOpen: boolean): void;
}

/** One card: a step, or an entry of a list, where Edit takes the officer, and what it holds. */
interface IReviewCard {
    readonly answers: Array<IWizardAnswer>;
    /** Stable as steps come and go: a section step's page and section, or a list entry's page. */
    readonly key: string;
    readonly location: IWizardLocation;
    readonly title: string;
}

/** Counts a word, as "1 error" or "2 errors". */
function count(amount: number, word: string): string {
    return `${amount} ${word}${amount === 1 ? "" : "s"}`;
}

/** The report as a whole, a card a step: what each holds, to read through before saving or issuing, what the check found on it, and a way back to any of it. */
export const FWizardReview = ({ isEditable, issues, openCards, steps, getAnswers, locateIssue, onEdit, onFix, onOpenCards }: IFWizardReviewProps): React.JSX.Element => {
    const cards: Array<IReviewCard> = steps.flatMap((step, stepIndex): Array<IReviewCard> => step.kind === "section"
        ? [{ answers: getAnswers([step]), key: `${step.pageId}/${step.section.id}`, location: { rowIndex: 0, stepIndex }, title: step.title }]
        : step.kind === "list"
            ? step.instances.map(instance => ({
                answers: getAnswers(instance.steps),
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
                    <FWizardAnswers answers={card.answers} />
                    {isEditable && cardIssues(card).map((issue, index) => issueLine(issue, true, index))}
                </FAccordion>
            ))}
        </div>
    );
};
