import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FSelectField } from "@forms/core";

import { CollisionSectionModel } from "../../models/collision-page/collision-section";
import { ITR310Service } from "../../services";

interface ICollisionDetailsSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<CollisionSectionModel>;
}

/** Defines the collision details section of the TR-310 - when and where the collision happened, and the three questions asked about it. */
export const CollisionDetailsSection = memo(function CollisionDetailsSection({ binding }: ICollisionDetailsSectionProps): React.JSX.Element {
    const section = useSection<CollisionSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadYesNoUnknownOptions = useCallback(() => tr310Service.getYesNoUnknownOptions(), [tr310Service]);

    return (
        <FSection>
            <FFormStackPanel direction="vertical">
                <FFormStackPanel height={62} direction="horizontal">
                    <FSelectField
                        field={section.getSecondaryCrash()}
                        borderEdges={["top", "left"]}
                        format="valueOnly"
                        label={section.getSecondaryCrash().label}
                        load={loadYesNoUnknownOptions}
                        textAlignment="center"
                        width={100}
                        onChange={(value) => binding.setValue(section.secondaryCrash, value)}
                    />
                    <FSelectField
                        field={section.getPrivatePropertyCollision()}
                        borderEdges={["top", "left"]}
                        format="valueOnly"
                        label={section.getPrivatePropertyCollision().label}
                        load={loadYesNoUnknownOptions}
                        textAlignment="center"
                        width={120}
                        onChange={(value) => binding.setValue(section.privatePropertyCollision, value)}
                    />
                    <FSelectField
                        field={section.getTotalDamageOverThreshold()}
                        borderEdges={["top", "left"]}
                        format="valueOnly"
                        label={section.getTotalDamageOverThreshold().label}
                        load={loadYesNoUnknownOptions}
                        textAlignment="center"
                        width={180}
                        onChange={(value) => binding.setValue(section.totalDamageOverThreshold, value)}
                    />
                </FFormStackPanel>
            </FFormStackPanel>
        </FSection>
    );
});
