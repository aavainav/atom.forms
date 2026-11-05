import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FTextField } from "@forms/core";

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
                <FBorder background="gray" borderEdges={["top", "left", "bottom"]} width={100}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontWeight="bold" textAlignment="center">INVESTIGATING</FLabel>
                        <FLabel fontWeight="bold" textAlignment="center">OFFICER</FLabel>
                    </FFormStackPanel>
                </FBorder>
                <FTextField field={section.getOfficerName()} width={240} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.officerName, value)} />
                <FBorder background="gray" borderEdges={["top", "left", "bottom"]} width={40}>
                    <FLabel fontWeight="bold" textAlignment="center">RANK</FLabel>
                </FBorder>
                <FTextField field={section.getRank()} width={90} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.rank, value)} />
                <FBorder background="gray" borderEdges={["top", "left", "bottom"]} width={40}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontWeight="bold" textAlignment="center">CJA</FLabel>
                        <FLabel fontWeight="bold" textAlignment="center">#</FLabel>
                    </FFormStackPanel>
                </FBorder>
                <FTextField field={section.getCjaNumber()} width={110} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.cjaNumber, value)} />
                <FBorder background="gray" borderEdges={["top", "left", "bottom"]} width={100}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontWeight="bold" textAlignment="center">INTERNAL</FLabel>
                        <FLabel fontWeight="bold" textAlignment="center">AGENCY</FLabel>
                    </FFormStackPanel>
                </FBorder>
                <FTextField field={section.getInternalAgency()} width={252} onChange={(value) => binding.setValue(section.internalAgency, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
