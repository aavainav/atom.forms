import React from "react";

import { IWizardAnswer } from "../../controllers/layout-controller";

interface IFWizardAnswersProps {
    /** The filled boxes to list, in order; none says "Nothing filled in". */
    readonly answers: ReadonlyArray<IWizardAnswer>;
}

/** The filled boxes of a card or an entry, as label and value; "Nothing filled in" when there are none. */
export const FWizardAnswers = ({ answers }: IFWizardAnswersProps): React.JSX.Element => answers.length
    ? (
        <dl className="f-wizard-answers">
            {answers.map(answer => (
                <React.Fragment key={answer.label}>
                    <dt>{answer.label}</dt>
                    <dd>{answer.value}</dd>
                </React.Fragment>
            ))}
        </dl>
    )
    : <div className="f-wizard-answers__empty">Nothing filled in</div>;
