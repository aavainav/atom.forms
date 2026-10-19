import React from "react";

import { IControllerManager } from "../../controllers/controller-manager";
import { IWizardStep } from "../../controllers/layout-controller";
import { useControllers } from "../../hooks/use-controllers";
import { FButton } from "../button";

interface IFWizardProps {
    readonly controllers: IControllerManager;
    /** Draws a page, as the paper layout would, for the wizard to show one of its sections. */
    readonly renderPage: (pageId: string) => React.ReactNode;
}

/** Whether two lists hold the same steps. */
const sameSteps = (previous: ReadonlyArray<IWizardStep>, next: ReadonlyArray<IWizardStep>): boolean =>
    previous.length === next.length && previous.every((step, index) => step.pageId === next[index].pageId && step.section === next[index].section);

/** The wizard layout: the report a section at a time, with Back and Next. */
export default function FWizard({ controllers, renderPage }: IFWizardProps): React.JSX.Element | null {
    const steps = useControllers(controllers, current => current.getLayoutController().getSteps(), sameSteps);
    const stepIndex = useControllers(controllers, current => current.getLayoutController().stepIndex);
    
    const index = Math.min(stepIndex, steps.length - 1);
    const step = steps[index];

    if (!step) {
        return null;
    }

    const go = (next: number): void => controllers.getLayoutController().goToStep(next);

    return (
        <div className="f-wizard">
            {/* the whole page is drawn, so everything on it works as on paper; only the step's section shows */}
            <style>{`.f-wizard .f-section:not([data-section-id="${step.section.id}"]), .f-wizard .f-dropzone:not(:has([data-section-id="${step.section.id}"])) { display: none; }`}</style>
            <div className="f-wizard__step">
                {step.section.title && <div className="f-wizard__heading">{step.section.title}</div>}
                {renderPage(step.pageId)}
            </div>
            <div className="f-wizard__progress">Step {index + 1} of {steps.length} · {step.title}</div>
            <div className="f-wizard__actions">
                <FButton id="wizard-back" variant="light" text="Back" disabled={index === 0} onClick={() => go(index - 1)} />
                <FButton id="wizard-next" variant="primary" text="Next" disabled={index === steps.length - 1} onClick={() => go(index + 1)} />
            </div>
        </div>
    );
}
