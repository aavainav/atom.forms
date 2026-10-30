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
                <FLabel fontWeight="bold" textAlignment="center">GPS COORDINATES DECIMAL FORMAT</FLabel>
                <FLabel fontWeight="bold" textAlignment="center">DECIMAL FORMAT</FLabel>
                <FFormStackPanel direction="vertical">
                    <FFormStackPanel height={22} direction="horizontal">
                        <FBorder width={220} height={22} borderEdges={["left", "top"]}>
                            <FLabel fontSize="6" textAlignment="center">LATITUDE (Between 32.01 &amp; 35.22)</FLabel>
                        </FBorder>
                        <FTextField field={section.getLatitude()} mask={tr310LatitudeMask} width={140} height={22} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.latitude, value)} />
                    </FFormStackPanel>
                    <FFormStackPanel height={22} direction="horizontal">
                        <FBorder width={220} height={22} borderEdges={["left", "top"]}>
                            <FLabel fontSize="6" textAlignment="center">LONGITUDE (Between -83.38 &amp; -78.5)</FLabel>
                        </FBorder>
                        <FTextField field={section.getLongitude()} mask={tr310LongitudeMask} width={140} height={22} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.longitude, value)} />
                    </FFormStackPanel>
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
