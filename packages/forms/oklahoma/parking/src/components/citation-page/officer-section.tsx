import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { OfficerSectionModel } from "../../models/citation-page/officer-section";

interface IOfficerSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<OfficerSectionModel>;
}

/** Defines the officer section of the Oklahoma City parking violation form's citation page. */
export const OfficerSection = memo(function OfficerSection({ binding }: IOfficerSectionProps): React.JSX.Element {
    const section = useSection<OfficerSectionModel>(binding);
    const officerName = section.getOfficerName();
    const commissionNumber = section.getCommissionNumber();

    return (
        <FSection binding={binding}>
            <div className="small mt-3">The above information is true and correct:</div>
            <FFormStackPanel direction="horizontal">
                <div className="w-100">
                    <FTextField field={officerName} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.officerName, value)} />
                </div>
                <FTextField field={commissionNumber} width={160} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.commissionNumber, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
