import React from "react";
import { dateMask, timeMask, ISectionBinding, FFormStackPanel, FLabel, FNumberField, FSection, FTextField } from "@forms/core";

import { ChargeSectionModel } from "../../models/citation-page/charge-section";

interface IChargeSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<ChargeSectionModel>;
}

/** The one violation a citation page is for. A violation picked from the list locks its statute, description and fine. */
export const ChargeSection = ({ binding }: IChargeSectionProps): React.JSX.Element => {
    const section = binding.get();

    return (
        <FSection>
            <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">VIOLATION</span></FLabel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getViolationDate()} mask={dateMask("yyyy-MM-dd")} width={120} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.violationDate, value)} />
                <FTextField field={section.getViolationTime()} mask={timeMask("HHmm")} width={80} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.violationTime, value)} />
                <div className="w-100"><FTextField height={44} field={section.getLocation()} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.location, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getStatute()} width={120} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.statute, value)} />
                <div className="w-100"><FTextField height={44} field={section.getDescription()} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.description, value)} /></div>
                <FNumberField field={section.getFine()} width={90} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.fine, value)} />
            </FFormStackPanel>
        </FSection>
    );
};
