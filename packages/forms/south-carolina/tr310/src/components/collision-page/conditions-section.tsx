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
                            load={loadLightOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.light, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> DAYLIGHT</FLabel>
                                    <FLabel><span className="fw-bold">02</span> DAWN</FLabel>
                                    <FLabel><span className="fw-bold">03</span> DUSK</FLabel>
                                    <FLabel><span className="fw-bold">04</span> DARK (NOT LIGHTED)</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">05</span> DARK (LIGHTED)</FLabel>
                                    <FLabel><span className="fw-bold">06</span> DARK (UNKNOWN LIGHTING)</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">Weather Condition 1 &amp; 2 (up to 2)</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            format="valueOnly"
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            field={section.getWeatherFirst()}
                            load={loadWeatherOptions}
                            onChange={(value) => binding.setValue(section.weatherFirst, value)}
                        />
                        <FSelectField
                            format="valueOnly"
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            field={section.getWeatherSecond()}
                            load={loadWeatherOptions}
                            onChange={(value) => binding.setValue(section.weatherSecond, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> CLEAR (NO ADVERSE CONDITION)</FLabel>
                                    <FLabel><span className="fw-bold">02</span> RAIN</FLabel>
                                    <FLabel><span className="fw-bold">03</span> CLOUDY</FLabel>
                                    <FLabel><span className="fw-bold">04</span> SLEET, HAIL</FLabel>
                                    <FLabel><span className="fw-bold">05</span> SNOW</FLabel>
                                    <FLabel><span className="fw-bold">06</span> FOG, MIST</FLabel>
                                    <FLabel><span className="fw-bold">07</span> BLOWING SNOW</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">08</span> BLOWING SAND SOIL DIRT DUST</FLabel>
                                    <FLabel><span className="fw-bold">09</span> SEVERE CROSSWINDS</FLabel>
                                    <FLabel><span className="fw-bold">10</span> FREEZING RAIN</FLabel>
                                    <FLabel><span className="fw-bold">11</span> SMOG, SMOKE</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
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
                            load={loadRoadSurfaceOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.roadSurface, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> DRY</FLabel>
                                    <FLabel><span className="fw-bold">02</span> WET</FLabel>
                                    <FLabel><span className="fw-bold">03</span> SNOW</FLabel>
                                    <FLabel><span className="fw-bold">04</span> SLUSH</FLabel>
                                    <FLabel><span className="fw-bold">05</span> ICE/FROST</FLabel>
                                    <FLabel><span className="fw-bold">06</span> SAND</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">07</span> WATER (STANDING, ETC.)</FLabel>
                                    <FLabel><span className="fw-bold">08</span> MUD, DIRT, GRAVEL</FLabel>
                                    <FLabel><span className="fw-bold">09</span> OIL</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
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
                            load={loadMannerOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.mannerOfCollision, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NOT A COLLISION WITH MV IN TRANSPORT</FLabel>
                                    <FLabel><span className="fw-bold">10</span> FRONT TO FRONT</FLabel>
                                    <FLabel><span className="fw-bold">20</span> FRONT TO REAR</FLabel>
                                    <FLabel><span className="fw-bold">30</span> SIDESWIPE SAME DIR</FLabel>
                                    <FLabel><span className="fw-bold">40</span> SIDESWIPE OPPOSITE DIR</FLabel>
                                    <FLabel><span className="fw-bold">50</span> REAR TO FRONT</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">60</span> REAR TO SIDE</FLabel>
                                    <FLabel><span className="fw-bold">70</span> REAR TO REAR</FLabel>
                                    <FLabel><span className="fw-bold">80</span> ANGLE</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
        </FSection>
    );
});
