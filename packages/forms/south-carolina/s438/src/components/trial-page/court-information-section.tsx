import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FCheckboxField, FFormStackPanel, FLabel, FNumberField, FSection, FShowIn, FTextField } from "@forms/core";

import { TrialCourtInformationSectionModel } from "../../models/trial-page/court-information-section";
import { s438DateMask } from "../../models/s438-formats";

interface ITrialCourtInformationSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<TrialCourtInformationSectionModel>;
}

/** Defines the court information section for the trial page of the S438 citation form: the court the case went before, how it was tried, the disposition and the sentence. */
export default memo(function TrialCourtInformationSection({ binding }: ITrialCourtInformationSectionProps): React.JSX.Element {
    const section = useSection<TrialCourtInformationSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FShowIn layout="paper">
                <FBorder width={588} borderEdges={["left", "top", "right"]}>
                    <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">COURT INFORMATION</span></FLabel>
                </FBorder>
            </FShowIn>
            <FBorder width={588} height={44} borderEdges={["left", "top", "right"]} contentJustify="evenly" contentAlignment="center">
                <FLabel fontSize="6">CASE BEFORE</FLabel>
                <FCheckboxField field={section.getCaseBeforeMagistrate()} onChange={(checked) => binding.setValue(section.caseBeforeMagistrate, checked)} />
                <FCheckboxField field={section.getCaseBeforeMunicipalCourt()} onChange={(checked) => binding.setValue(section.caseBeforeMunicipalCourt, checked)} />
                <FCheckboxField field={section.getCaseBeforeCircuitCourt()} onChange={(checked) => binding.setValue(section.caseBeforeCircuitCourt, checked)} />
                <FCheckboxField field={section.getCaseBeforeFamilyCourt()} onChange={(checked) => binding.setValue(section.caseBeforeFamilyCourt, checked)} />
                <FCheckboxField field={section.getCaseBeforeFederalCourt()} onChange={(checked) => binding.setValue(section.caseBeforeFederalCourt, checked)} />
            </FBorder>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getCourtIfDifferent()} width={588} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.courtIfDifferent, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FBorder width={294} borderEdges={["left", "top"]} contentJustify="evenly" contentAlignment="center">
                    <FLabel fontSize="6">TRIAL BY</FLabel>
                    <FCheckboxField field={section.getTrialByJudge()} onChange={(checked) => binding.setValue(section.trialByJudge, checked)} />
                    <FCheckboxField field={section.getTrialByJury()} onChange={(checked) => binding.setValue(section.trialByJury, checked)} />
                </FBorder>
                <FBorder width={294} borderEdges={["left", "top", "right"]} contentJustify="evenly" contentAlignment="center">
                    <FLabel fontSize="6">DEFENDANT</FLabel>
                    <FCheckboxField field={section.getDefendantDidNotAppear()} onChange={(checked) => binding.setValue(section.defendantDidNotAppear, checked)} />
                    <FCheckboxField field={section.getDefendantAppeared()} onChange={(checked) => binding.setValue(section.defendantAppeared, checked)} />
                </FBorder>
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getDispositionDate()} mask={s438DateMask} width={110} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.dispositionDate, value)} />
                <FBorder width={380} borderEdges={["left", "top"]}>
                    <FLabel fontSize="6">DISPOSITION</FLabel>
                    <FBorder border="hidden" contentJustify="evenly">
                        <FCheckboxField field={section.getNolleProssed()} onChange={(checked) => binding.setValue(section.nolleProssed, checked)} />
                        <FCheckboxField field={section.getGuilty()} onChange={(checked) => binding.setValue(section.guilty, checked)} />
                        <FCheckboxField field={section.getForfeitedBond()} onChange={(checked) => binding.setValue(section.forfeitedBond, checked)} />
                        <FCheckboxField field={section.getNotGuilty()} onChange={(checked) => binding.setValue(section.notGuilty, checked)} />
                        <FCheckboxField field={section.getPledNoloContendere()} onChange={(checked) => binding.setValue(section.pledNoloContendere, checked)} />
                    </FBorder>
                </FBorder>
                <FBorder width={98} borderEdges={["left", "top", "right"]} contentAlignment="center">
                    <FCheckboxField field={section.getDeterminedBac()} onChange={(checked) => binding.setValue(section.determinedBac, checked)} />
                </FBorder>
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getChargeConvictedOf()} width={392} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.chargeConvictedOf, value)} />
                <FBorder width={110} borderEdges={["left", "top"]} contentAlignment="center">
                    <FCheckboxField field={section.getSameAsOriginal()} onChange={(checked) => binding.setValue(section.sameAsOriginal, checked)} />
                </FBorder>
                <FNumberField field={section.getScPoints()} width={86} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.scPoints, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getJail()} width={70} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.jail, value)} />
                <FTextField field={section.getSuspend()} width={70} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.suspend, value)} />
                <FTextField field={section.getFine()} width={70} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.fine, value)} />
                <FTextField field={section.getAmountCollected()} width={90} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.amountCollected, value)} />
                <FTextField field={section.getAmountSuspended()} width={90} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.amountSuspended, value)} />
                <FTextField field={section.getCommittedTo()} width={110} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.committedTo, value)} />
                <FBorder width={88} borderEdges={["left", "top", "right"]} contentAlignment="center">
                    <FCheckboxField field={section.getVehicleSearched()} onChange={(checked) => binding.setValue(section.vehicleSearched, checked)} />
                </FBorder>
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getCertifiedCorrect()} width={294} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.certifiedCorrect, value)} />
                <FTextField field={section.getCertifiedDate()} mask={s438DateMask} width={176} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.certifiedDate, value)} />
                <FBorder width={118} borderEdges={["left", "top", "right"]} contentAlignment="center">
                    <FCheckboxField field={section.getArrestResultOfCollision()} onChange={(checked) => binding.setValue(section.arrestResultOfCollision, checked)} />
                </FBorder>
            </FFormStackPanel>
        </FSection>
    );
});
