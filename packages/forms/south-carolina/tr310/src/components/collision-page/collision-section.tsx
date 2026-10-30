import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { CollisionSectionModel } from "../../models/collision-page/collision-section";
import { tr310TimeMask } from "../../models/tr310-formats";
import { ITR310Service } from "../../services";

interface ICollisionSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<CollisionSectionModel>;
}

/** Defines the collision section of the TR-310 - when and where the collision happened, and the three questions asked about it. */
export const CollisionSection = memo(function CollisionSection({ binding }: ICollisionSectionProps): React.JSX.Element {
    const section = useSection<CollisionSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const county = section.getCounty();

    const loadCountyOptions = useCallback(() => tr310Service.getCountyOptions(), [tr310Service]);

    return (
        <FSection>
            <FFormStackPanel direction="vertical">
                <FFormStackPanel height={62} direction="horizontal">
                    <FTextField field={section.getDate()} width={120} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.date, value)} />
                    <FTextField field={section.getTime()} mask={tr310TimeMask} width={100} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.time, value)} />
                    <FSelectField field={county} format="descriptionOnly" load={loadCountyOptions} width={180} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.county, value)} />
                </FFormStackPanel>
            </FFormStackPanel>
        </FSection>
    );
});
