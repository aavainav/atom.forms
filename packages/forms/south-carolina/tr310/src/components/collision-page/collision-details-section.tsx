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
                        format="valueOnly"
                        field={section.getSecondaryCrash()}
                        label={section.getSecondaryCrash().label}
                        load={loadYesNoUnknownOptions}
                        width={100}
                        borderEdges={["top", "left"]}
                        onChange={(value) => binding.setValue(section.secondaryCrash, value)}
                    />
                    <FSelectField
                        format="valueOnly"
                        field={section.getPrivatePropertyCollision()}
                        label={section.getPrivatePropertyCollision().label}
                        load={loadYesNoUnknownOptions}
                        width={120}
                        borderEdges={["top", "left"]}
                        onChange={(value) => binding.setValue(section.privatePropertyCollision, value)}
                    />
                    <FSelectField
                        format="valueOnly"
                        field={section.getTotalDamageOverThreshold()}
                        label={section.getTotalDamageOverThreshold().label}
                        load={loadYesNoUnknownOptions}
                        width={180}
                        borderEdges={["top", "left"]}
                        onChange={(value) => binding.setValue(section.totalDamageOverThreshold, value)}
                    />
                    {/* TODO: this needs to be moved */}
                    {/* <FBorder height={44} borderEdges={["top", "left", "right"]}>
                        <FFieldCheckbox
                            id={picturesTaken.id}
                            label={picturesTaken.label}
                            checked={picturesTaken.getValue() === true}
                            disabled={!picturesTaken.getIsEnabled()}
                            issueSeverity={picturesTaken.getIssueSeverity()}
                            onChange={(checked) => binding.setValue(section.picturesTaken, checked)}
                        />
                    </FBorder> */}
                </FFormStackPanel>
            </FFormStackPanel>
        </FSection>
    );
});
