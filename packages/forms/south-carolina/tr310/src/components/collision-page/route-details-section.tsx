import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { RouteSectionModel } from "../../models/collision-page/route-section";

interface IRouteDetailsSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<RouteSectionModel>;
}

/** Defines the on-route details section of the TR-310 - the route the collision occurred on, the lane, and the offset from the base intersection. */
export const RouteDetailsSection = memo(function RouteDetailsSection({ binding }: IRouteDetailsSectionProps): React.JSX.Element {
    const section = useSection<RouteSectionModel>(binding);

    return (
        <FSection>
            <FFormStackPanel height={62} direction="horizontal">
                <FTextField field={section.getRailroadId()} width={100} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.railroadId, value)} />
                <FTextField field={section.getLaneNumber()} width={50} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.laneNumber, value)} />
                <FTextField field={section.getLaneCount()} width={50} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.laneCount, value)} />
                <FFormStackPanel height={62} direction="vertical">
                    <FTextField field={section.getDistanceOffsetMiles()} height={22} width={110} label="Distance Offset - Miles" borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.distanceOffsetMiles, value)} />
                    <FTextField field={section.getDistanceOffsetFeet()} height={22} width={110} label="Distance Offset - Feet" borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.distanceOffsetFeet, value)} />
                </FFormStackPanel>
                <FTextField field={section.getDirection()} width={90} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.direction, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
