import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FCheckboxField, FFormStackPanel, FSection } from "@forms/core";

import { ConditionsSectionModel } from "../../models/citation-page/conditions-section";

interface IConditionsSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<ConditionsSectionModel>;
}

/** The conditions bar at the foot of Section II, laid out as the paper lays it out -- five columns, each heading its own boxes, plus a commercial violation column of three independent flags. */
export const ConditionsSection = memo(function ConditionsSection({ binding }: IConditionsSectionProps): React.JSX.Element {
    const section = useSection<ConditionsSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FBorder border="visible">
                <FFormStackPanel direction="horizontal">
                    <div className="w-100 p-2">
                        <div className="small fw-bold">WEATHER</div>
                        <FCheckboxField field={section.getWeatherClear()} type="radio" onChange={() => binding.update({ update: (current) => current.selectWeather(current.weatherClear) })} />
                        <FCheckboxField field={section.getWeatherCloudy()} type="radio" onChange={() => binding.update({ update: (current) => current.selectWeather(current.weatherCloudy) })} />
                        <FCheckboxField field={section.getWeatherRaining()} type="radio" onChange={() => binding.update({ update: (current) => current.selectWeather(current.weatherRaining) })} />
                        <FCheckboxField field={section.getWeatherOther()} type="radio" onChange={() => binding.update({ update: (current) => current.selectWeather(current.weatherOther) })} />
                    </div>
                    <div className="w-100 p-2">
                        <div className="small fw-bold">(A) ROAD</div>
                        <FCheckboxField field={section.getRoadDry()} type="radio" onChange={() => binding.update({ update: (current) => current.selectRoad(current.roadDry) })} />
                        <FCheckboxField field={section.getRoadWet()} type="radio" onChange={() => binding.update({ update: (current) => current.selectRoad(current.roadWet) })} />
                        <FCheckboxField field={section.getRoadIce()} type="radio" onChange={() => binding.update({ update: (current) => current.selectRoad(current.roadIce) })} />
                        <FCheckboxField field={section.getRoadOther()} type="radio" onChange={() => binding.update({ update: (current) => current.selectRoad(current.roadOther) })} />
                    </div>
                    <div className="w-100 p-2">
                        <div className="small fw-bold">ROAD (B)</div>
                        <FCheckboxField field={section.getSurfaceConcrete()} type="radio" onChange={() => binding.update({ update: (current) => current.selectSurface(current.surfaceConcrete) })} />
                        <FCheckboxField field={section.getSurfaceBlacktop()} type="radio" onChange={() => binding.update({ update: (current) => current.selectSurface(current.surfaceBlacktop) })} />
                        <FCheckboxField field={section.getSurfaceDirt()} type="radio" onChange={() => binding.update({ update: (current) => current.selectSurface(current.surfaceDirt) })} />
                        <FCheckboxField field={section.getSurfaceOther()} type="radio" onChange={() => binding.update({ update: (current) => current.selectSurface(current.surfaceOther) })} />
                    </div>
                    <div className="w-100 p-2">
                        <div className="small fw-bold">TRAFFIC</div>
                        <FCheckboxField field={section.getTrafficLight()} type="radio" onChange={() => binding.update({ update: (current) => current.selectTraffic(current.trafficLight) })} />
                        <FCheckboxField field={section.getTrafficMedium()} type="radio" onChange={() => binding.update({ update: (current) => current.selectTraffic(current.trafficMedium) })} />
                        <FCheckboxField field={section.getTrafficHeavy()} type="radio" onChange={() => binding.update({ update: (current) => current.selectTraffic(current.trafficHeavy) })} />
                    </div>
                    <div className="w-100 p-2">
                        <div className="small fw-bold">LIGHTING</div>
                        <FCheckboxField field={section.getLightingDaylight()} type="radio" onChange={() => binding.update({ update: (current) => current.selectLighting(current.lightingDaylight) })} />
                        <FCheckboxField field={section.getLightingDarkness()} type="radio" onChange={() => binding.update({ update: (current) => current.selectLighting(current.lightingDarkness) })} />
                        <FCheckboxField field={section.getLightingOther()} type="radio" onChange={() => binding.update({ update: (current) => current.selectLighting(current.lightingOther) })} />
                    </div>
                    <div className="w-100 p-2">
                        <div className="small fw-bold">COMMERCIAL VIOLATION INFORMATION</div>
                        <FCheckboxField field={section.getSixteenPlusPassengers()} onChange={(checked) => binding.setValue(section.sixteenPlusPassengers, checked)} />
                        <FCheckboxField field={section.getCommercialVehicle()} onChange={(checked) => binding.setValue(section.commercialVehicle, checked)} />
                        <FCheckboxField field={section.getHazardousMaterial()} onChange={(checked) => binding.setValue(section.hazardousMaterial, checked)} />
                    </div>
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
