import React, { memo } from "react";
import { useSection, ISectionBinding, FSection, FTextField } from "@forms/core";

import { CollisionSectionModel } from "../../models/collision-page/collision-section";

interface ICollisionLocationSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<CollisionSectionModel>;
}

/** Defines the collision location section of the TR-310 - the city or town where the collision occurred. */
export const CollisionLocationSection = memo(function CollisionLocationSection({ binding }: ICollisionLocationSectionProps): React.JSX.Element {
    const section = useSection<CollisionSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FTextField field={section.getCityOrTown()} height={62} width={172} maxlength={100} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.cityOrTown, value)} />
        </FSection>
    );
});
