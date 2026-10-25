import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FSelectField, FShowIn } from "@forms/core";

import { ConditionsSectionModel } from "../../models/collision-page/conditions-section";
import { IDemoCrashService } from "../../services";

interface IConditionsSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<ConditionsSectionModel>;
}

/** The light and the weather at the time of the collision. */
export const ConditionsSection = memo(function ConditionsSection({ binding }: IConditionsSectionProps): React.JSX.Element {
    const section = useSection<ConditionsSectionModel>(binding);
    const service = useService<IDemoCrashService>(IDemoCrashService);

    const loadLightOptions = useCallback(() => service.getLightConditionOptions(), [service]);
    const loadWeatherOptions = useCallback(() => service.getWeatherConditionOptions(), [service]);

    return (
        <FSection binding={binding}>
            {/* the section's title on a black band, as the paper form draws it */}
            <FShowIn layout="paper">
                <FBorder background="black" borderEdges={["top", "left", "right"]}>
                    <FLabel fontSize="6" padding={{ bottom: 2, top: 2 }} textAlignment="center" textColor="white"><span className="fw-bold">CONDITIONS</span></FLabel>
                </FBorder>
            </FShowIn>
            <FFormStackPanel height={44} direction="horizontal">
                <div className="w-100"><FSelectField height={44} field={section.getLight()} load={loadLightOptions} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.light, value)} /></div>
                <div className="w-100"><FSelectField height={44} field={section.getWeather()} load={loadWeatherOptions} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.weather, value)} /></div>
            </FFormStackPanel>
        </FSection>
    );
});
