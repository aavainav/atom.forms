import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { ConditionsSectionModel } from "../../models/collision-page/conditions-section";
import { ITR310Service } from "../../services";

interface IConditionsSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<ConditionsSectionModel>;
}

/** Defines the conditions section of the TR-310 - light, weather, road surface, and the manner in which the units came together. */
export const ConditionsSection = memo(function ConditionsSection({ binding }: IConditionsSectionProps): React.JSX.Element {
    const section = useSection<ConditionsSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadLightOptions = useCallback(() => tr310Service.getLightConditionOptions(), [tr310Service]);
    const loadWeatherOptions = useCallback(() => tr310Service.getWeatherConditionOptions(), [tr310Service]);
    const loadRoadSurfaceOptions = useCallback(() => tr310Service.getRoadSurfaceConditionOptions(), [tr310Service]);
    const loadMannerOptions = useCallback(() => tr310Service.getMannerOfCollisionOptions(), [tr310Service]);

    // two weather boxes side by side above one shared legend

    return (
        <FSection>
            <FFormStackPanel direction="horizontal">
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Light Condition</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getLight()}
                            format="valueOnly"
                            height={44}
                            load={loadLightOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.light, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> Daylight</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Dawn</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Dusk</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Dark (Not Lighted)</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">05</span> Dark (Lighted)</FLabel>
                                    <FLabel><span className="fw-bold">06</span> Dark (Unknown Lighting)</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">Weather Condition 1 &amp; 2 (up to 2)</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getWeatherFirst()}
                            format="valueOnly"
                            height={44}
                            load={loadWeatherOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.weatherFirst, value)}
                        />
                        <FSelectField
                            field={section.getWeatherSecond()}
                            format="valueOnly"
                            height={44}
                            load={loadWeatherOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.weatherSecond, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> Clear (No Adverse Condition)</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Rain</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Cloudy</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Sleet, Hail</FLabel>
                                    <FLabel><span className="fw-bold">05</span> Snow</FLabel>
                                    <FLabel><span className="fw-bold">06</span> Fog, Mist</FLabel>
                                    <FLabel><span className="fw-bold">07</span> Blowing Snow</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">08</span> Blowing Sand Soil Dirt Dust</FLabel>
                                    <FLabel><span className="fw-bold">09</span> Severe Crosswinds</FLabel>
                                    <FLabel><span className="fw-bold">10</span> Freezing Rain</FLabel>
                                    <FLabel><span className="fw-bold">11</span> Smog, Smoke</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Road Surface Condition</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getRoadSurface()}
                            format="valueOnly"
                            height={44}
                            load={loadRoadSurfaceOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.roadSurface, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> Dry</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Wet</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Snow</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Slush</FLabel>
                                    <FLabel><span className="fw-bold">05</span> Ice/Frost</FLabel>
                                    <FLabel><span className="fw-bold">06</span> Sand</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">07</span> Water (Standing, Etc.)</FLabel>
                                    <FLabel><span className="fw-bold">08</span> Mud, Dirt, Gravel</FLabel>
                                    <FLabel><span className="fw-bold">09</span> Oil</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Manner of Collision</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getMannerOfCollision()}
                            format="valueOnly"
                            height={44}
                            load={loadMannerOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.mannerOfCollision, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> Not a Collision with MV in Transport</FLabel>
                                    <FLabel><span className="fw-bold">10</span> Front to Front</FLabel>
                                    <FLabel><span className="fw-bold">20</span> Front to Rear</FLabel>
                                    <FLabel><span className="fw-bold">30</span> Sideswipe Same Dir</FLabel>
                                    <FLabel><span className="fw-bold">40</span> Sideswipe Opposite Dir</FLabel>
                                    <FLabel><span className="fw-bold">50</span> Rear to Front</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">60</span> Rear to Side</FLabel>
                                    <FLabel><span className="fw-bold">70</span> Rear to Rear</FLabel>
                                    <FLabel><span className="fw-bold">80</span> Angle</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
        </FSection>
    );
});
