import React from "react";

import { IControllerManager } from "../../controllers/controller-manager";
import { WizardStep } from "../../controllers/layout-controller";
import { useControllers } from "../../hooks/use-controllers";
import { useForm } from "../../hooks/use-form";
import { PageChangeBlocker } from "../../models/form";
import { SectionCollectionDefinition } from "../../models/section-collection-definition";
import { FButton } from "../button";
import { pageChangeReasons } from "../page/page";
import { FWizardList } from "./wizard-list";

interface IFWizardProps {
    readonly controllers: IControllerManager;
    /** Draws a page, as the paper layout would, for the wizard to show one of its sections. */
    readonly renderPage: (pageId: string) => React.ReactNode;
}

/** What a step shows: its section on its page, or a list's entries with each one's title and steps -- a pair's partner arrives in an update of its own, so an entry can change without its page changing. */
const describeStep = (step: WizardStep): string => step.kind === "section"
    ? `${step.pageId}/${step.section.id}`
    : step.instances.map(instance => `${instance.title}=${instance.steps.map(describeStep).join(",")}`).join(";");

/** Whether two lists hold the same steps. */
const sameSteps = (previous: ReadonlyArray<WizardStep>, next: ReadonlyArray<WizardStep>): boolean =>
    previous.length === next.length && previous.every((step, index) => describeStep(step) === describeStep(next[index]));

/** The wizard layout: the report a section at a time, with Back and Next; a repeating page is a list of entries to fill in one at a time. */
export default function FWizard({ controllers, renderPage }: IFWizardProps): React.JSX.Element | null {
    const formController = controllers.getFormController();
    const form = useForm(formController);
    const steps = useControllers(controllers, current => current.getLayoutController().getSteps(), sameSteps);
    const stepIndex = useControllers(controllers, current => current.getLayoutController().stepIndex);
    const instance = useControllers(controllers, current => current.getLayoutController().instance);
    const addEntry = useControllers(controllers, current => current.getLayoutController().addEntry);
    const rowIndex = useControllers(controllers, current => current.getLayoutController().rowIndex);
    const layout = controllers.getLayoutController();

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

    if (!step) {
        return null;
    }

    // a removed entry is no longer found, so the list shows again
    const list = step.kind === "list" ? step : undefined;
    const entry = list && instance && list.instances.find(candidate => candidate.pageId === instance.pageId);
    const entryIndex = entry ? Math.min(instance!.stepIndex, entry.steps.length - 1) : 0;
    const shown = entry ? entry.steps[entryIndex] : step.kind === "section" ? step : undefined;
    const rows = shown?.section instanceof SectionCollectionDefinition ? shown.section : undefined;

    const reason = (blocker?: PageChangeBlocker) => blocker && pageChangeReasons[blocker];
    const go = (next: number): void => layout.goToStep(next);

    const add = async (): Promise<void> => {
        // the host may take it over, as a citation's violations panel does
        if (addEntry) {
            addEntry.add(list!);
            return;
        }

        const before = new Set(form.getPagesFor(list!.pageDefinition).map(page => page.id));
        await formController.addPage(list!.pageDefinition);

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
                <div className="f-wizard__heading">{shown ? shown.section.title : list!.title}</div>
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
                    : <FWizardList
                        addDisabledReason={reason(form.getAddPageBlocker(list!.pageDefinition)) ?? addEntry?.getDisabledReason(list!)}
                        isEditable={form.mode === "editable"}
                        step={list!}
                        getRemoveDisabledReason={candidate => reason(form.getRemovePageBlocker(list!.pageDefinition, candidate.pageId))}
                        onAdd={add}
                        onEdit={candidate => layout.editInstance(candidate.pageId)}
                        onRemove={candidate => formController.removePage(list!.pageDefinition, candidate.pageId)} />}
            </div>
            <div className="f-wizard__progress">
                Step {index + 1} of {steps.length} · {entry ? `${entry.title} · ${entryIndex + 1} of ${entry.steps.length}` : step.title}
            </div>
            <div className="f-wizard__actions">
                {entry ? <>
                    <FButton id="wizard-back" variant="light" text="Back" onClick={() => entryIndex === 0 ? layout.closeInstance() : layout.editInstance(entry.pageId, entryIndex - 1)} />
                    {entryIndex === entry.steps.length - 1
                        ? <FButton id="wizard-done" variant="primary" text="Done" onClick={() => layout.closeInstance()} />
                        : <FButton id="wizard-next" variant="primary" text="Next" onClick={() => layout.editInstance(entry.pageId, entryIndex + 1)} />}
                </> : <>
                    <FButton id="wizard-back" variant="light" text="Back" disabled={index === 0} onClick={() => go(index - 1)} />
                    <FButton id="wizard-next" variant="primary" text="Next" disabled={index === steps.length - 1} onClick={() => go(index + 1)} />
                </>}
            </div>
        </div>
    );
}
