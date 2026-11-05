import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FTextField } from "@forms/core";

import { CollisionOfficerSectionModel } from "../../models/collision-page/collision-officer-section";

interface ICollisionOfficerSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<CollisionOfficerSectionModel>;
}

/** Defines the collision page's officer footer, which carries the reviewer as well as the investigating officer. */
export const CollisionOfficerSection = memo(function CollisionOfficerSection({ binding }: ICollisionOfficerSectionProps): React.JSX.Element {
    const section = useSection<CollisionOfficerSectionModel>(binding);

    return (
        <FSection>
            <FFormStackPanel height={44} direction="horizontal">
                <FBorder background="gray" borderEdges={["top", "left"]} width={100}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontWeight="bold" textAlignment="center">INVESTIGATING</FLabel>
                        <FLabel fontWeight="bold" textAlignment="center">OFFICER</FLabel>
                    </FFormStackPanel>
                </FBorder>
                <FTextField field={section.getOfficerName()} width={200} maxlength={100} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.officerName, value)} />
                <FBorder background="gray" borderEdges={["top", "left"]} width={40}>
                    <FLabel fontWeight="bold" textAlignment="center">RANK</FLabel>
                </FBorder>
                <FTextField field={section.getRank()} width={90} maxlength={10} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.rank, value)} />
                <FBorder background="gray" borderEdges={["top", "left"]} width={40}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontWeight="bold" textAlignment="center">CJA</FLabel>
                        <FLabel fontWeight="bold" textAlignment="center">#</FLabel>
                    </FFormStackPanel>
                </FBorder>
                <FTextField field={section.getCjaNumber()} width={110} maxlength={9} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.cjaNumber, value)} />
                <FBorder background="gray" borderEdges={["top", "left"]} width={100}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontWeight="bold" textAlignment="center">JURISDICTION</FLabel>
                        <FLabel fontWeight="bold" textAlignment="center">CODE / NAME</FLabel>
                    </FFormStackPanel>
                </FBorder>
                <FTextField field={section.getJurisdiction()} width={292} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.jurisdiction, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FBorder background="gray" borderEdges={["top", "left", "bottom"]} width={100}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontWeight="bold" textAlignment="center">REVIEWER'S</FLabel>
                        <FLabel fontWeight="bold" textAlignment="center">NAME</FLabel>
                    </FFormStackPanel>
                </FBorder>
                <FTextField field={section.getReviewerName()} width={200} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.reviewerName, value)} />
                <FBorder background="gray" borderEdges={["top", "left", "bottom"]} width={40}>
                    <FLabel fontWeight="bold" textAlignment="center">RANK</FLabel>
                </FBorder>
                <FTextField field={section.getReviewerRank()} width={70} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.reviewerRank, value)} />
                <FBorder background="gray" borderEdges={["top", "left", "bottom"]} width={100}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontWeight="bold" textAlignment="center">REVIEW</FLabel>
                        <FLabel fontWeight="bold" textAlignment="center">DATE</FLabel>
                    </FFormStackPanel>
                </FBorder>
                <FTextField field={section.getReviewDate()} width={110} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.reviewDate, value)} />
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
