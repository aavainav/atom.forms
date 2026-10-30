import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FTextField } from "@forms/core";

import { SecondIntersectionSectionModel } from "../../models/collision-page/second-intersection-section";

interface ISecondIntersectionSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<SecondIntersectionSectionModel>;
}

/** Defines the second route and second intersection section of the TR-310, recorded when the collision occurred where two routes meet. */
export const SecondIntersectionSection = memo(function SecondIntersectionSection({ binding }: ISecondIntersectionSectionProps): React.JSX.Element {
    const section = useSection<SecondIntersectionSectionModel>(binding);

    return (
        <FSection>
            <FFormStackPanel direction="horizontal">
                <FFormStackPanel direction="vertical">
                    <FBorder borderEdges={["top", "left"]} height={18} width={145}>
                        <FLabel fontSize="6" fontWeight="bold" textAlignment="center">SECOND ROUTE CATEGORY</FLabel>
                    </FBorder>
                    <FFormStackPanel height={44} direction="horizontal">
                        <FTextField field={section.getCategory()} width={75} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.category, value)} />
                        <FTextField field={section.getAuxiliary()} width={70} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.auxiliary, value)} />
                    </FFormStackPanel>
                </FFormStackPanel>
                <FFormStackPanel direction="vertical">
                    <FBorder borderEdges={["top", "left"]} height={18} width={250}>
                        <FLabel fontSize="6" fontWeight="bold" textAlignment="center">SECOND INTERSECTION</FLabel>
                    </FBorder>
                    <FFormStackPanel height={44} direction="horizontal">
                        {/* TODO: Make the route number field names consistent */}
                        <FTextField field={section.getRouteNumber()} width={55} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.routeNumber, value)} />
                        <FTextField field={section.getRouteName()} width={200} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.routeName, value)} />
                    </FFormStackPanel>
                </FFormStackPanel>
            </FFormStackPanel>
        </FSection>
    );
});
