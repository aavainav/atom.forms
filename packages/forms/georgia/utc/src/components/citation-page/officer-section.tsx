import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { OfficerSectionModel } from "../../models/citation-page/officer-section";

interface IOfficerSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<OfficerSectionModel>;
}

/** Defines the officer boxes printed at the foot of Section III. */
export const OfficerSection = memo(function OfficerSection({ binding }: IOfficerSectionProps): React.JSX.Element {
    const section = useSection<OfficerSectionModel>(binding);
    const officerName = section.getOfficerName();
    const apdIdNumber = section.getApdIdNumber();
    const assignment = section.getAssignment();
    const courtCode = section.getCourtCode();
    const offDays = section.getOffDays();
    const time = section.getTime();
    const secondOfficerName = section.getSecondOfficerName();
    const secondApdIdNumber = section.getSecondApdIdNumber();
    const secondAssignment = section.getSecondAssignment();
    const secondCourtCode = section.getSecondCourtCode();
    const secondOffDays = section.getSecondOffDays();
    const secondTime = section.getSecondTime();

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={officerName} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.officerName, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FTextField field={apdIdNumber} width={150} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.apdIdNumber, value)} />
                <div className="w-100"><FTextField field={assignment} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.assignment, value)} /></div>
                <FTextField field={courtCode} width={150} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.courtCode, value)} />
                <FTextField field={offDays} width={130} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.offDays, value)} />
                <FTextField field={time} width={130} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.time, value)} />
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={secondOfficerName} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.secondOfficerName, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FTextField field={secondApdIdNumber} width={150} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.secondApdIdNumber, value)} />
                <div className="w-100"><FTextField field={secondAssignment} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.secondAssignment, value)} /></div>
                <FTextField field={secondCourtCode} width={150} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.secondCourtCode, value)} />
                <FTextField field={secondOffDays} width={130} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.secondOffDays, value)} />
                <FTextField field={secondTime} width={130} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.secondTime, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
