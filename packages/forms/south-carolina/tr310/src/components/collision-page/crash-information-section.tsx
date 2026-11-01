import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FCheckboxField, FSection } from "@forms/core";

import { CollisionSectionModel } from "../../models/collision-page/collision-section";

interface ICrashInformationSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<CollisionSectionModel>;
}

/** Defines the CRASH INFORMATION band of the TR-310, whose box says pictures were taken. */
export const CrashInformationSection = memo(function CrashInformationSection({ binding }: ICrashInformationSectionProps): React.JSX.Element {
    const section = useSection<CollisionSectionModel>(binding);

    return (
        <FSection>
            <FBorder background="black" borderEdges={["top", "left", "right"]} padding={{ start: 4 }}>
                <FCheckboxField 
                    field={section.getPicturesTaken()} 
                    labelFontWeight="bold"
                    labelPlacement="start" 
                    labelTextColor="white" 
                    onChange={(checked) => binding.setValue(section.picturesTaken, checked)} 
                />
            </FBorder>
        </FSection>
    );
});
