import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FTextField } from "@forms/core";

import { CoordinatesSectionModel } from "../../models/collision-page/coordinates-section";
import { tr310LatitudeMask, tr310LongitudeMask } from "../../models/tr310-formats";

interface ICoordinatesSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<CoordinatesSectionModel>;
}

/** Defines the GPS coordinates section of the TR-310. The bounds printed beside the boxes are South Carolina's, and the rules enforce them. */
export const CoordinatesSection = memo(function CoordinatesSection({ binding }: ICoordinatesSectionProps): React.JSX.Element {
    const section = useSection<CoordinatesSectionModel>(binding);

    return (
        <FSection>
            <FBorder height={124} width={175} borderEdges={["top", "left", "right"]}>
                <FFormStackPanel direction="vertical">
                    <FLabel fontWeight="bold" textAlignment="center">GPS COORDINATES DECIMAL FORMAT</FLabel>
                    <FLabel fontWeight="bold" textAlignment="center">DECIMAL FORMAT</FLabel>
                
                    <FTextField field={section.getLatitude()} mask={tr310LatitudeMask} width={140} height={22} border="hidden" onChange={(value) => binding.setValue(section.latitude, value)} />
                    <FTextField field={section.getLongitude()} mask={tr310LongitudeMask} width={140} height={44} borderEdges={["top"]} onChange={(value) => binding.setValue(section.longitude, value)} />
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
