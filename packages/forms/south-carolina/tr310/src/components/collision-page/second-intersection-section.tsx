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
            <FBorder borderEdges={["top", "left"]}>
                <FLabel fontSize="6" fontWeight="bold">SECOND ROUTE CATEGORY / SECOND INTERSECTION</FLabel>
            </FBorder>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getCategory()} width={90} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.category, value)} />
                <FTextField field={section.getAuxiliary()} width={90} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.auxiliary, value)} />
                <FTextField field={section.getRouteNumber()} width={90} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.routeNumber, value)} />
                <FTextField field={section.getRouteName()} width={320} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.routeName, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
