import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { TravelSectionModel } from "../../models/unit-page/travel-section";
import { ITR310Service } from "../../services";

interface ITravelSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<TravelSectionModel>;
}

/** Defines the travel section of the TR-310 unit page - which way the unit was going and how speed was involved. */
export const TravelSection = memo(function TravelSection({ binding }: ITravelSectionProps): React.JSX.Element {
    const section = useSection<TravelSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadDirectionOptions = useCallback(() => tr310Service.getTravelDirectionOptions(), [tr310Service]);
    const loadSpeedOptions = useCallback(() => tr310Service.getSpeedRelationOptions(), [tr310Service]);

    return (
        <FSection>
            <FFormStackPanel height={44} direction="horizontal">
                <FSelectField
                    field={section.getDirection()}
                    borderEdges={["top", "left"]}
                    format="valueOnly"
                    label={section.getDirection().label}
                    load={loadDirectionOptions}
                    width={140}
                    onChange={(value) => binding.setValue(section.direction, value)}
                />
                <FSelectField
                    field={section.getSpeedRelated()}
                    borderEdges={["top", "left"]}
                    format="valueOnly"
                    label={section.getSpeedRelated().label}
                    load={loadSpeedOptions}
                    width={140}
                    onChange={(value) => binding.setValue(section.speedRelated, value)}
                />
                <FTextField field={section.getEstimatedSpeed()} width={110} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.estimatedSpeed, value)} />
                <FTextField field={section.getSpeedLimit()} width={110} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.speedLimit, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
