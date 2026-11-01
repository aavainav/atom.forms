import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { DriverActionsSectionModel } from "../../models/person-page/driver-actions-section";
import { ITR310Service } from "../../services";

interface IDriverActionsSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<DriverActionsSectionModel>;
}

/** Defines the driver distraction and actions section of the TR-310; the four action boxes share one printed legend. */
export const DriverActionsSection = memo(function DriverActionsSection({ binding }: IDriverActionsSectionProps): React.JSX.Element {
    const section = useSection<DriverActionsSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadDistractionOptions = useCallback(() => tr310Service.getDriverDistractionOptions(), [tr310Service]);
    const loadActionOptions = useCallback(() => tr310Service.getDriverActionOptions(), [tr310Service]);

    return (
        <FSection>
            <FFormStackPanel direction="horizontal">
                <FBorder borderEdges={["top", "left"]} width={350}>
                    <FLabel fontWeight="bold" textAlignment="center">Driver Distraction</FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getDistraction()}
                            format="valueOnly"
                            load={loadDistractionOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.distraction, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NOT DISTRACTED</FLabel>
                                    <FLabel><span className="fw-bold">01</span> TEXTING OR MANUALLY OPERATING A MOBILE ELECTRONIC DEVICE</FLabel>
                                    <FLabel><span className="fw-bold">02</span> TALKING/LISTENING ON HANDS-FREE MOBILE ELECTRONIC DEVICE</FLabel>
                                    <FLabel><span className="fw-bold">03</span> TALKING/LISTENING ON HANDS HELD MOBILE ELECTRONIC DEVICE</FLabel>
                                    <FLabel><span className="fw-bold">04</span> UNKNOWN USE OF A MOBILE ELECTRONIC DEVICE</FLabel>
                                    <FLabel><span className="fw-bold">05</span> VEHICLE-INTEGRATED DEVICE OR CONTROLS</FLabel>
                                    <FLabel><span className="fw-bold">06</span> PASSENGER(S)</FLabel>
                                    <FLabel><span className="fw-bold">07</span> OTHER INSIDE VEHICLE</FLabel>
                                    <FLabel><span className="fw-bold">08</span> OTHER OUTSIDE VEHICLE</FLabel>
                                    <FLabel><span className="fw-bold">09</span> DISTRACTED, DETAILS UNKNOWN</FLabel>
                                    <FLabel><span className="fw-bold">77</span> NO DRIVER PRESENT UNKNOWN IF DRIVER PRESENT</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN IF DISTRACTED</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontWeight="bold" textAlignment="center">Driver Actions at Time of Crash</FLabel>
                        <FFormStackPanel direction="horizontal">
                            <FSelectField
                                format="valueOnly"
                                height={44}
                                textAlignment="center"
                                width={44}
                                field={section.getFirst()}
                                load={loadActionOptions}
                                onChange={(value) => binding.setValue(section.first, value)}
                            />
                            <FSelectField
                                format="valueOnly"
                                height={44}
                                textAlignment="center"
                                width={44}
                                field={section.getSecond()}
                                load={loadActionOptions}
                                onChange={(value) => binding.setValue(section.second, value)}
                            />
                            <FSelectField
                                format="valueOnly"
                                height={44}
                                textAlignment="center"
                                width={44}
                                field={section.getThird()}
                                load={loadActionOptions}
                                onChange={(value) => binding.setValue(section.third, value)}
                            />
                            <FSelectField
                                format="valueOnly"
                                height={44}
                                textAlignment="center"
                                width={44}
                                field={section.getFourth()}
                                load={loadActionOptions}
                                onChange={(value) => binding.setValue(section.fourth, value)}
                            />
                        </FFormStackPanel>

                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NO CONTRIBUTING ACTION</FLabel>
                                    <FLabel><span className="fw-bold">01</span> RAN RED LIGHT</FLabel>
                                    <FLabel><span className="fw-bold">02</span> RAN STOP LIGHT</FLabel>
                                    <FLabel><span className="fw-bold">03</span> DISREGARDED OTHER TRAFFIC SIGN</FLabel>
                                    <FLabel><span className="fw-bold">04</span> DISREGARDED OTHER ROAD MARKINGS</FLabel>
                                    <FLabel><span className="fw-bold">05</span> FAILED TO YIELD RIGHT OF WAY</FLabel>
                                    <FLabel><span className="fw-bold">06</span> MADE IMPROPER TURN</FLabel>
                                    <FLabel><span className="fw-bold">07</span> FOLLOWED TOO CLOSELY</FLabel>
                                    <FLabel><span className="fw-bold">08</span> RAN OFF ROAD</FLabel>
                                    <FLabel><span className="fw-bold">09</span> IMPROPER BACKING</FLabel>
                                    <FLabel><span className="fw-bold">10</span> IMPROPER PASSING</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">11</span> MEDICAL RELATED</FLabel>
                                    <FLabel><span className="fw-bold">12</span> AGGRESSIVE OPERATION OF VEHICLE</FLabel>
                                    <FLabel><span className="fw-bold">13</span> OVER-CORRECTING/OVER-STEERING</FLabel>
                                    <FLabel><span className="fw-bold">14</span> SWERVING TO AVOID OBJECT</FLabel>
                                    <FLabel><span className="fw-bold">15</span> WRONG SIDE/WRONG WAY</FLabel>
                                    <FLabel><span className="fw-bold">16</span> VISION OBSCURED (WITHIN UNIT)</FLabel>
                                    <FLabel><span className="fw-bold">17</span> IMPROPER LANE USE</FLabel>
                                    <FLabel><span className="fw-bold">18</span> INATTENTIVE, CARELESS, NEGLIGENT</FLabel>
                                    <FLabel><span className="fw-bold">19</span> FAILED TO MOVE OVER OR SLOW DOWN AS REQUIRED BY MOVE OVER LAW</FLabel>
                                    <FLabel><span className="fw-bold">20</span> TOWING OR PUSHING IMPROPERLY</FLabel>
                                    <FLabel><span className="fw-bold">21</span> FAILURE TO DIM LIGHTS OR TO HAVE LIGHTS ON WHEN REQUIRED</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">22</span> SUSPECT FLEEING/EVADING LAW ENFORCEMENT</FLabel>
                                    <FLabel><span className="fw-bold">23</span> POLICE OFFICER IN PURSUIT</FLabel>
                                    <FLabel><span className="fw-bold">24</span> ILLEGALLY STOPPED OR STANDING IN ROADWAY (VEHICLE NOT ABANDONED)</FLabel>
                                    <FLabel><span className="fw-bold">30</span> ASLEEP OR FATIGUED</FLabel>
                                    <FLabel><span className="fw-bold">31</span> ILL (SICK), FAINTED</FLabel>
                                    <FLabel><span className="fw-bold">32</span> PHYSICALLY IMPAIRED</FLabel>
                                    <FLabel><span className="fw-bold">33</span> UNDER THE INFLUENCE</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER CONTRIBUTING ACTION</FLabel>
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
