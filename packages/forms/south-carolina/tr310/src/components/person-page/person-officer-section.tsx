import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { PersonOfficerSectionModel } from "../../models/person-page/person-officer-section";

interface IPersonOfficerSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<PersonOfficerSectionModel>;
}

/** Defines the person page's officer footer. */
export const PersonOfficerSection = memo(function PersonOfficerSection({ binding }: IPersonOfficerSectionProps): React.JSX.Element {
    const section = useSection<PersonOfficerSectionModel>(binding);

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
