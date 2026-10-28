import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FCheckboxField, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { DispositionSectionModel } from "../../models/court-page/disposition-section";

interface IDispositionSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<DispositionSectionModel>;
}

/** Defines the "Disposition and Sentence" block of the court's copy. */
export const DispositionSection = memo(function DispositionSection({ binding }: IDispositionSectionProps): React.JSX.Element {
    const section = useSection<DispositionSectionModel>(binding);
    const fineAmount = section.getFineAmount();
    const daysInJail = section.getDaysInJail();

    return (
        <FSection binding={binding}>
            <div className="text-center fw-bold mt-3">DISPOSITION AND SENTENCE</div>
            <div className="text-center small">MUNICIPAL COURT OF ATLANTA</div>
            <FBorder border="visible">
                <FFormStackPanel direction="horizontal">
                    <div className="w-100 p-2">
                        <div className="small fw-bold">DEFENDANT PLEADS</div>
                        <FCheckboxField field={section.getPleadsGuilty()} type="radio" onChange={() => binding.update({ update: (current) => current.selectPleads(current.pleadsGuilty) })} />
                        <FCheckboxField field={section.getPleadsNotGuilty()} type="radio" onChange={() => binding.update({ update: (current) => current.selectPleads(current.pleadsNotGuilty) })} />
                        <FCheckboxField field={section.getPleadsNoloContendere()} type="radio" onChange={() => binding.update({ update: (current) => current.selectPleads(current.pleadsNoloContendere) })} />
                    </div>
                    <div className="w-100 p-2">
                        <div className="small fw-bold">TRIAL</div>
                        <FCheckboxField field={section.getTrialJury()} type="radio" onChange={() => binding.update({ update: (current) => current.selectTrial(current.trialJury) })} />
                        <FCheckboxField field={section.getTrialCourtAdjudicated()} type="radio" onChange={() => binding.update({ update: (current) => current.selectTrial(current.trialCourtAdjudicated) })} />
                        <FCheckboxField field={section.getTrialGuilty()} type="radio" onChange={() => binding.update({ update: (current) => current.selectTrial(current.trialGuilty) })} />
                        <FCheckboxField field={section.getTrialNotGuilty()} type="radio" onChange={() => binding.update({ update: (current) => current.selectTrial(current.trialNotGuilty) })} />
                    </div>
                    <div className="w-100 p-2">
                        <div className="small fw-bold">OTHER ACTION</div>
                        <FCheckboxField field={section.getBondForfeiture()} type="radio" onChange={() => binding.update({ update: (current) => current.selectOtherAction(current.bondForfeiture) })} />
                        <FCheckboxField field={section.getNolleProssed()} type="radio" onChange={() => binding.update({ update: (current) => current.selectOtherAction(current.nolleProssed) })} />
                        <FCheckboxField field={section.getDeadDocket()} type="radio" onChange={() => binding.update({ update: (current) => current.selectOtherAction(current.deadDocket) })} />
                    </div>
                </FFormStackPanel>
            </FBorder>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={fineAmount} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.fineAmount, value)} /></div>
                <div className="w-100"><FTextField field={daysInJail} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.daysInJail, value)} /></div>
            </FFormStackPanel>
            <FBorder border="visible">
                <div className="p-2">
                    <FCheckboxField field={section.getAlcoholDrugRiskReductionSchool()} onChange={(checked) => binding.setValue(section.alcoholDrugRiskReductionSchool, checked)} />
                    <FCheckboxField field={section.getAlcoholDrugAssessment()} onChange={(checked) => binding.setValue(section.alcoholDrugAssessment, checked)} />
                    <FCheckboxField field={section.getDefensiveDrivingSchool()} onChange={(checked) => binding.setValue(section.defensiveDrivingSchool, checked)} />
                </div>
            </FBorder>
        </FSection>
    );
});
