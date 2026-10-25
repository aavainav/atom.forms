import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { NarrativeOfficerSectionModel } from "../../models/narrative-page/narrative-officer-section";

interface INarrativeOfficerSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<NarrativeOfficerSectionModel>;
}

/** Defines the narrative page's officer footer. */
export const NarrativeOfficerSection = memo(function NarrativeOfficerSection({ binding }: INarrativeOfficerSectionProps): React.JSX.Element {
    const section = useSection<NarrativeOfficerSectionModel>(binding);

    return (
        <FSection>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getOfficerName()} width={280} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.officerName, value)} />
                <FTextField field={section.getRank()} width={90} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.rank, value)} />
                <FTextField field={section.getCjaNumber()} width={110} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.cjaNumber, value)} />
                <FTextField field={section.getInternalAgency()} width={300} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.internalAgency, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
