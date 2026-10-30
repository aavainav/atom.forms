import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FTextField } from "@forms/core";

import { BaseIntersectionSectionModel } from "../../models/collision-page/base-intersection-section";

interface IBaseIntersectionSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<BaseIntersectionSectionModel>;
}

/** Defines the base route and base intersection section of the TR-310, the junction the collision's distance offset is measured from. */
export const BaseIntersectionSection = memo(function BaseIntersectionSection({ binding }: IBaseIntersectionSectionProps): React.JSX.Element {
    const section = useSection<BaseIntersectionSectionModel>(binding);

    return (
        <FSection>
            <FBorder borderEdges={["top", "left"]}>
                <FLabel fontSize="6"><span className="fw-bold">BASE ROUTE CATEGORY / BASE INTERSECTION</span></FLabel>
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
