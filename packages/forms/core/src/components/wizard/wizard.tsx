import React from "react";

import { ILayoutController, IWizardAddEntry, IWizardInstancePosition, WizardStep } from "../../controllers/layout-controller";
import { IRulesController } from "../../controllers/rules-controller";
import { useControllerManager } from "../../hooks/use-controller-manager";
import { useControllerState } from "../../hooks/use-controller-state";
import { useForm } from "../../hooks/use-form";
import { FormModel, PageChangeBlocker } from "../../models/form";
import { SectionCollectionDefinition } from "../../models/section-collection-definition";
import { IRuleIssue } from "../../validation/rule-issue";
import { RuleIssueCollection } from "../../validation/rule-issue-collection";

import { FButton } from "../button";
import { describePageChangeFailure, pageChangeReasons } from "../page/page";

import { FWizardList } from "./wizard-list";
import { FWizardReview } from "./wizard-review";

interface IFWizardProps {
    /** Draws a page, as the paper layout would, for the wizard to show one of its sections. */
    readonly renderPage: (pageId: string) => React.ReactNode;
}

/** What a step shows: its section on its page, a list's entries with each one's title, summary and steps -- a pair's partner arrives in an update of its own, so an entry can change without its page changing, and a charge typed in shows in its list -- or the review. */
const describeStep = (step: WizardStep): string => step.kind === "section"
    ? `${step.pageId}/${step.section.id}`
    : step.kind === "list"
        ? step.instances.map(instance => `${instance.title}=${instance.summary ?? ""}=${instance.steps.map(describeStep).join(",")}`).join(";")
        : step.kind;

/** Whether two lists hold the same steps. */
const sameSteps = (previous: ReadonlyArray<WizardStep>, next: ReadonlyArray<WizardStep>): boolean =>
    previous.length === next.length && previous.every((step, index) => describeStep(step) === describeStep(next[index]));

/** The wizard layout: the report a section at a time, with Back and Next; a repeating page is a list of entries to fill in one at a time. */
export default function FWizard({ renderPage }: IFWizardProps): React.JSX.Element | null {
    const controllers = useControllerManager();

    const formController = controllers.getFormController();
    const layout = controllers.getController<ILayoutController>(ILayoutController);

    const addEntry = useControllerState<ILayoutController, IWizardAddEntry | undefined>(ILayoutController, current => current.addEntry);
    const focusFieldId = useControllerState<ILayoutController, string | undefined>(ILayoutController, current => current.focusFieldId);
    const form = useForm<FormModel<any>>(formController);
    const instance = useControllerState<ILayoutController, IWizardInstancePosition | undefined>(ILayoutController, current => current.instance);
    const isFromReview = useControllerState<ILayoutController, boolean>(ILayoutController, current => current.isFromReview);
    const issues = useControllerState<IRulesController, RuleIssueCollection>(IRulesController, rules => rules.getIssueCollection());
    const reviewCards = useControllerState<ILayoutController, ReadonlyMap<string, boolean>>(ILayoutController, current => current.reviewCards);
    const rowIndex = useControllerState<ILayoutController, number>(ILayoutController, current => current.rowIndex);
    const stepIndex = useControllerState<ILayoutController, number>(ILayoutController, current => current.stepIndex);
    const steps = useControllerState<ILayoutController, Array<WizardStep>>(ILayoutController, current => current.getSteps(), sameSteps);

    const index = Math.min(stepIndex, steps.length - 1);
    const step = steps[index];

    const rootRef = React.useRef<HTMLDivElement>(null);
    const restingTop = React.useRef<number>(undefined);

    // where the wizard's top sits with the page at its top, under whatever the host pins above it
    React.useEffect(() => {
        if (rootRef.current) {
            restingTop.current = rootRef.current.getBoundingClientRect().top + window.scrollY;
        }
    }, []);

    // a new step starts at its top: scrolled past it, the page comes back to where the wizard rests
    React.useEffect(() => {
        const top = rootRef.current?.getBoundingClientRect().top;

        if (top !== undefined && restingTop.current !== undefined && top < restingTop.current) {
            window.scrollTo({ top: Math.max(0, top + window.scrollY - restingTop.current) });
        }
    }, [index, instance?.pageId, instance?.stepIndex]);

    // arriving at the review checks the report, marking each box as the toolbar's Validate does; a report only read is not checked
    React.useEffect(() => {
        if (step?.kind !== "review" || form.mode !== "editable") {
            return;
        }

        const rules = controllers.getRulesController();
        rules.validate();
        formController.update({ update: current => current.validate(rules.getIssueCollection()) });
    }, [index]);

    // the box a move asked for, focused once its step is drawn
    React.useEffect(() => {
        if (focusFieldId) {
            document.getElementById(focusFieldId)?.focus();
            layout.clearFocus();
        }
    }, [focusFieldId, index, instance?.pageId, instance?.stepIndex, rowIndex]);

    if (!step) {
        return null;
    }

    // a removed entry is no longer found, so the list shows again
    const list = step.kind === "list" ? step : undefined;
    const review = step.kind === "review" ? step : undefined;
    const entry = list && instance && list.instances.find(candidate => candidate.pageId === instance.pageId);
    const entryIndex = entry ? Math.min(instance!.stepIndex, entry.steps.length - 1) : 0;
    const shown = entry ? entry.steps[entryIndex] : step.kind === "section" ? step : undefined;
    const rows = shown?.section instanceof SectionCollectionDefinition ? shown.section : undefined;

    const reason = (blocker?: PageChangeBlocker) => blocker && pageChangeReasons[blocker];
    const go = (next: number): void => layout.goToStep(next);

    /** Where an issue's box is shown, by the page the check found it on. */
    const locateIssue = (issue: IRuleIssue) => layout.locate({ fieldId: issue.field.id, pageId: form.getPageIdForIssue(issue) ?? "" });

    const fix = (issue: IRuleIssue): void => {
        const location = locateIssue(issue);

        if (location) {
            layout.openFromReview(location, issue.field.id);
        }
    };

    // a step opened from the review offers the way back in place of moving on
    const backToReview = <FButton id="wizard-back-to-review" variant="primary" text="Back to review" onClick={() => layout.backToReview()} />;

    const add = async (): Promise<void> => {
        // the host may take it over, as a citation's violations panel does
        if (addEntry) {
            addEntry.add(list!);
            return;
        }

        const before = new Set(form.getPagesFor(list!.pageDefinition).map(page => page.id));

        try {
            await formController.addPage(list!.pageDefinition);
        } catch (error) {
            // a page that couldn't be added says why, to whoever shows the user
            controllers.reportError(describePageChangeFailure(error, "added"));
            return;
        }

        // straight into the new entry
        const added = formController.form.getPagesFor(list!.pageDefinition).find(page => !before.has(page.id));
        if (added) {
            layout.editInstance(added.id!);
        }
    };

    return (
        <div ref={rootRef} className="f-wizard">
            {/* the whole page is drawn, so everything on it works as on paper; only the step's section shows */}
            {shown && <style>{`.f-wizard .f-section:not([data-section-id="${shown.section.id}"]), .f-wizard .f-dropzone:not(:has([data-section-id="${shown.section.id}"])) { display: none; }`}</style>}
            {/* a collection shows one row at a time */}
            {rows && <style>{`.f-wizard .f-section-row:not([data-row-index="${rowIndex}"]) { display: none; }`}</style>}
            <div className="f-wizard__step">
                <div className="f-wizard__heading">{shown ? shown.section.title : (list ?? review)!.title}</div>
                {rows && (
                    <div className="f-wizard__rows">
                        {Array.from({ length: rows.count }, (_, row) => (
                            <FButton
                                key={row}
                                id={`wizard-row-${row}`}
                                variant={row === rowIndex ? "primary" : "light"}
                                text={`${rows.itemTitle} ${row + 1}`}
                                onClick={() => layout.goToRow(row)} />
                        ))}
                    </div>
                )}
                {shown
                    ? renderPage(shown.pageId)
                    : review
                        ? <FWizardReview
                            isEditable={form.mode === "editable"}
                            issues={form.mode === "editable" ? issues.getIssues() : []}
                            openCards={reviewCards}
                            steps={steps}
                            getAnswers={answerSteps => layout.getAnswers(answerSteps)}
                            locateIssue={locateIssue}
                            onEdit={location => layout.openFromReview(location)}
                            onFix={fix}
                            onOpenCards={(keys, isOpen) => layout.setReviewCardsOpen(keys, isOpen)} />
                        : <FWizardList
                        addDisabledReason={reason(form.getAddPageBlocker(list!.pageDefinition)) ?? addEntry?.getDisabledReason(list!)}
                        isEditable={form.mode === "editable"}
                        step={list!}
                        getAnswers={answerSteps => layout.getAnswers(answerSteps)}
                        getRemoveDisabledReason={candidate => reason(form.getRemovePageBlocker(list!.pageDefinition, candidate.pageId))}
                        onAdd={add}
                        onEdit={candidate => layout.editInstance(candidate.pageId)}
                        onRemove={candidate => formController.removePage(list!.pageDefinition, candidate.pageId).catch(error => controllers.reportError(describePageChangeFailure(error, "removed")))} />}
            </div>
            <div className="f-wizard__progress">
                Step {index + 1} of {steps.length} · {entry ? `${entry.title} · ${entryIndex + 1} of ${entry.steps.length}` : step.title}
            </div>
            <div className="f-wizard__actions">
                {entry ? <>
                    <FButton id="wizard-back" variant="light" text="Back" onClick={() => entryIndex === 0 ? layout.closeInstance() : layout.editInstance(entry.pageId, entryIndex - 1)} />
                    {entryIndex < entry.steps.length - 1
                        ? <FButton id="wizard-next" variant="primary" text="Next" onClick={() => layout.editInstance(entry.pageId, entryIndex + 1)} />
                        : isFromReview ? backToReview : <FButton id="wizard-done" variant="primary" text="Done" onClick={() => layout.closeInstance()} />}
                </> : <>
                    <FButton id="wizard-back" variant="light" text="Back" disabled={index === 0} onClick={() => go(index - 1)} />
                    {isFromReview ? backToReview : <FButton id="wizard-next" variant="primary" text="Next" disabled={index === steps.length - 1} onClick={() => go(index + 1)} />}
                </>}
            </div>
        </div>
    );
}
