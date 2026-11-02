import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FCheckboxField, FFormStackPanel, FLabel, FNumberField, FSection, FTextField } from "@forms/core";

import { TrialViolationSectionModel } from "../../models/trial-page/violation-section";
import { s438DateMask, s438TimeMask } from "../../models/s438-formats";

interface ITrialViolationSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<TrialViolationSectionModel>;
}

/** Defines the violation section for the trial page of the S438 citation form. */
export default memo(function TrialViolationSection({ binding }: ITrialViolationSectionProps): React.JSX.Element {
    const section = useSection<TrialViolationSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getSectionNumber()} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.sectionNumber, value)} />
                <FTextField field={section.getDescription()} width={244} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.description, value)} />
                <FBorder width={148} borderEdges={["left", "top", "right"]}>
                    <FLabel fontSize="6">Court Appearance Required</FLabel>
                    <FBorder border="hidden" contentJustify="evenly">
                        {/* one answer to one question, so drawn as radios; picking one clears the other */}
                        <FCheckboxField type="radio" field={section.getCourtAppearanceRequiredYes()} onChange={() => binding.update({ update: current => current.selectCourtAppearanceRequired(current.courtAppearanceRequiredYes) })} />
                        <FCheckboxField type="radio" field={section.getCourtAppearanceRequiredNo()} onChange={() => binding.update({ update: current => current.selectCourtAppearanceRequired(current.courtAppearanceRequiredNo) })} />
                    </FBorder>
                </FBorder>
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getDateOfViolation()} mask={s438DateMask} width={118} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.dateOfViolation, value)} />
                <FTextField field={section.getTimeOfViolation()} mask={s438TimeMask} width={100} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.timeOfViolation, value)} />
                <FNumberField field={section.getSpeed()} width={80} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.speed, value)} />
                <FNumberField field={section.getSpeedLimit()} width={80} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.speedLimit, value)} />
                <FNumberField field={section.getScPoints()} width={90} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.scPoints, value)} />
                <FTextField field={section.getBloodAlcoholLevel()} width={120} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.bloodAlcoholLevel, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
