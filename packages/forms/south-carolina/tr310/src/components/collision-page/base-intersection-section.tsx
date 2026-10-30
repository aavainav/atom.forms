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
            <FFormStackPanel direction="horizontal">
                <FFormStackPanel direction="vertical">
                    <FBorder borderEdges={["top", "left"]} height={18} width={145}>
                        <FLabel fontSize="6" fontWeight="bold" textAlignment="center">BASE ROUTE CATEGORY</FLabel>
                    </FBorder>
                    <FFormStackPanel height={44} direction="horizontal">
                        <FTextField field={section.getCategory()} width={75} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.category, value)} />
                        <FTextField field={section.getAuxiliary()} width={70} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.auxiliary, value)} />
                    </FFormStackPanel>
                </FFormStackPanel>
                <FFormStackPanel direction="vertical">
                    <FBorder borderEdges={["top", "left"]} height={18} width={250}>
                        <FLabel fontSize="6" fontWeight="bold" textAlignment="center">BASE INTERSECTION</FLabel>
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
