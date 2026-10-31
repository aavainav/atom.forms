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
                <FBorder background="gray" borderEdges={["top", "left"]}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontWeight="bold" textAlignment="center">INVESTIGATING</FLabel>
                        <FLabel fontWeight="bold" textAlignment="center">OFFICER</FLabel>
                    </FFormStackPanel>
                </FBorder>
                <FTextField field={section.getOfficerName()} width={280} maxlength={100} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.officerName, value)} />
                <FTextField field={section.getRank()} width={90} maxlength={10} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.rank, value)} />
                <FTextField field={section.getCjaNumber()} width={110} maxlength={9} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.cjaNumber, value)} />
                <FTextField field={section.getJurisdiction()} width={300} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.jurisdiction, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getReviewerName()} width={280} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.reviewerName, value)} />
                <FTextField field={section.getReviewerRank()} width={90} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.reviewerRank, value)} />
                <FTextField field={section.getReviewDate()} width={110} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.reviewDate, value)} />
                <FTextField field={section.getInternalAgency()} width={300} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.internalAgency, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
