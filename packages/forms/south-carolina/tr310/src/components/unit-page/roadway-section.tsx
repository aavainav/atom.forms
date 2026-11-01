import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { RoadwaySectionModel } from "../../models/unit-page/roadway-section";
import { ITR310Service } from "../../services";

interface IRoadwaySectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<RoadwaySectionModel>;
}

/** Defines the roadway section of the TR-310 unit page - the grade and alignment, what the vehicle was doing, the traffic control devices, and the vehicle's own contributing circumstances. */
export const RoadwaySection = memo(function RoadwaySection({ binding }: IRoadwaySectionProps): React.JSX.Element {
    const section = useSection<RoadwaySectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadGradeOptions = useCallback(() => tr310Service.getRoadwayGradeOptions(), [tr310Service]);
    const loadAlignmentOptions = useCallback(() => tr310Service.getRoadwayAlignmentOptions(), [tr310Service]);
    const loadActionOptions = useCallback(() => tr310Service.getVehicleActionPriorToImpactOptions(), [tr310Service]);
    const loadDeviceOptions = useCallback(() => tr310Service.getTrafficControlDeviceOptions(), [tr310Service]);
    const loadCircumstanceOptions = useCallback(() => tr310Service.getVehicleContributingCircumstanceOptions(), [tr310Service]);

    // the form records up to four traffic control devices against a single printed legend

    const devices = [
        { field: section.getTrafficControlDeviceFirst(), definition: section.trafficControlDeviceFirst, label: "1st" },
        { field: section.getTrafficControlDeviceSecond(), definition: section.trafficControlDeviceSecond, label: "2nd" },
        { field: section.getTrafficControlDeviceThird(), definition: section.trafficControlDeviceThird, label: "3rd" },
        { field: section.getTrafficControlDeviceFourth(), definition: section.trafficControlDeviceFourth, label: "4th" }
    ];

    return (
        <FSection>
            <FFormStackPanel direction="horizontal">
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Roadway Grade</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getGrade()}
                            format="valueOnly"
                            load={loadGradeOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.grade, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> LEVEL</FLabel>
                                    <FLabel><span className="fw-bold">02</span> UPHILL</FLabel>
                                    <FLabel><span className="fw-bold">03</span> HILLCREST</FLabel>
                                    <FLabel><span className="fw-bold">04</span> DOWNHILL</FLabel>
                                    <FLabel><span className="fw-bold">05</span> SAG (BOTTOM)</FLabel>
                                    <FLabel><span className="fw-bold">77</span> NOT APPLICABLE</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Alignment</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getAlignment()}
                            format="valueOnly"
                            load={loadAlignmentOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.alignment, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> STRAIGHT</FLabel>
                                    <FLabel><span className="fw-bold">02</span> CURVE LEFT</FLabel>
                                    <FLabel><span className="fw-bold">03</span> CURVE RIGHT</FLabel>
                                    <FLabel><span className="fw-bold">77</span> NOT APPLICABLE</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Vehicle Action Prior to Impact</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getVehicleActionPriorToImpact()}
                            format="valueOnly"
                            load={loadActionOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.vehicleActionPriorToImpact, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> MOVEMENT ESSENTIALLY STRAIGHT AHEAD</FLabel>
                                    <FLabel><span className="fw-bold">02</span> BACKING</FLabel>
                                    <FLabel><span className="fw-bold">03</span> CHANGING LANES</FLabel>
                                    <FLabel><span className="fw-bold">04</span> ENTERING TRAFFIC LANE</FLabel>
                                    <FLabel><span className="fw-bold">05</span> LEAVING TRAFFIC LANE</FLabel>
                                    <FLabel><span className="fw-bold">06</span> MAKING U-TURN</FLabel>
                                    <FLabel><span className="fw-bold">07</span> NEGOTIATING A CURVE</FLabel>
                                    <FLabel><span className="fw-bold">08</span> OVERTAKING/PASSING</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">09</span> PARKED</FLabel>
                                    <FLabel><span className="fw-bold">10</span> TURNING LEFT</FLabel>
                                    <FLabel><span className="fw-bold">11</span> TURNING RIGHT</FLabel>
                                    <FLabel><span className="fw-bold">12</span> SLOWING</FLabel>
                                    <FLabel><span className="fw-bold">13</span> STOPPED</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
            <FBorder borderEdges={["top", "left", "right"]}>
                <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">Traffic Control Device (up to 4)</span></FLabel>
                <FFormStackPanel height={44} direction="horizontal">
                    {devices.map(({ field, definition, label }) => (
                        <FSelectField
                            format="valueOnly"
                            textAlignment="center"
                            width={44}
                            key={field.id}
                            field={field}
                            label={label}
                            load={loadDeviceOptions}
                            borderEdges={["top", "left"]}
                            onChange={(value) => binding.setValue(definition, value)}
                        />
                    ))}
                </FFormStackPanel>
                <FGrid type="fluid" gutters={false}>
                    <FGrid.Row>
                        <FGrid.Column>
                            <FLabel><span className="fw-bold">00</span> NO CONTROLS</FLabel>
                            <FLabel><span className="fw-bold">01</span> FLAGGER, LAW ENFORCEMENT, CROSSING GUARD</FLabel>
                            <FLabel><span className="fw-bold">02</span> BICYCLE CROSSING SIGN</FLabel>
                            <FLabel><span className="fw-bold">03</span> PEDESTRIAN CROSSING SIGN</FLabel>
                            <FLabel><span className="fw-bold">04</span> RR CROSSING SIGN</FLabel>
                            <FLabel><span className="fw-bold">05</span> "CURVE AHEAD" SIGN</FLabel>
                            <FLabel><span className="fw-bold">06</span> "INTERSECTION AHEAD" SIGN</FLabel>
                            <FLabel><span className="fw-bold">07</span> "REDUCED SPEED" SIGN</FLabel>
                            <FLabel><span className="fw-bold">08</span> STOP SIGN</FLabel>
                        </FGrid.Column>
                        <FGrid.Column>
                            <FLabel><span className="fw-bold">09</span> YIELD SIGN</FLabel>
                            <FLabel><span className="fw-bold">10</span> SCHOOL ZONE SIGN</FLabel>
                            <FLabel><span className="fw-bold">11</span> OTHER WARNING SIGN</FLabel>
                            <FLabel><span className="fw-bold">12</span> FLASHING RR CROSSING SIGNAL</FLabel>
                            <FLabel><span className="fw-bold">13</span> FLASHING SCHOOL ZONE SIGNAL</FLabel>
                            <FLabel><span className="fw-bold">14</span> FLASHING TRAFFIC CONTROL SIGNAL</FLabel>
                            <FLabel><span className="fw-bold">15</span> LANE USE CONTROL SIGNAL</FLabel>
                            <FLabel><span className="fw-bold">16</span> RAMP METER SIGNAL</FLabel>
                            <FLabel><span className="fw-bold">17</span> TRAFFIC CONTROL SIGNAL</FLabel>
                        </FGrid.Column>
                        <FGrid.Column>
                            <FLabel><span className="fw-bold">18</span> OTHER SIGNAL</FLabel>
                            <FLabel><span className="fw-bold">19</span> BICYCLE CROSSING MARKINGS</FLabel>
                            <FLabel><span className="fw-bold">20</span> PEDESTRIAN CROSSING MARKINGS</FLabel>
                            <FLabel><span className="fw-bold">21</span> RAILROAD CROSSING MARKINGS</FLabel>
                            <FLabel><span className="fw-bold">22</span> SCHOOL CROSSING MARKINGS</FLabel>
                            <FLabel><span className="fw-bold">24</span> OTHER PAVEMENT MARKINGS</FLabel>
                            <FLabel><span className="fw-bold">30</span> CONES BARRELS OR OTHER CHANNELIZING DEVICES</FLabel>
                            <FLabel><span className="fw-bold">88</span> OTHER</FLabel>
                            <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
                        </FGrid.Column>
                    </FGrid.Row>
                </FGrid>
            </FBorder>
            <FBorder borderEdges={["top", "left", "right"]}>
                <FLabel textAlignment="center"><span className="fw-bold">Vehicle Contributing Circumstances</span></FLabel>
                <FFormStackPanel direction="horizontal">
                    <FSelectField
                        field={section.getVehicleContributingCircumstances()}
                        format="valueOnly"
                        load={loadCircumstanceOptions}
                        showLabel={false}
                        textAlignment="center"
                        width={44}
                        borderEdges={["top", "right"]}
                        onChange={(value) => binding.setValue(section.vehicleContributingCircumstances, value)}
                    />
                    <FGrid type="fluid" gutters={false}>
                        <FGrid.Row>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">00</span> NONE</FLabel>
                                <FLabel><span className="fw-bold">01</span> BRAKES</FLabel>
                                <FLabel><span className="fw-bold">02</span> STEERING</FLabel>
                                <FLabel><span className="fw-bold">03</span> POWERTRAIN</FLabel>
                                <FLabel><span className="fw-bold">04</span> WINDOWS/WINDSHIELD</FLabel>
                                <FLabel><span className="fw-bold">05</span> SAFETY SYSTEMS</FLabel>
                                <FLabel><span className="fw-bold">06</span> COUPLING HITCH SAFETY CHAINS</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">07</span> CARGO</FLabel>
                                <FLabel><span className="fw-bold">08</span> EXHAUST SYSTEM</FLabel>
                                <FLabel><span className="fw-bold">09</span> BODY/DOORS</FLabel>
                                <FLabel><span className="fw-bold">11</span> SUSPENSION</FLabel>
                                <FLabel><span className="fw-bold">12</span> TIRES</FLabel>
                                <FLabel><span className="fw-bold">13</span> WHEELS</FLabel>
                                <FLabel><span className="fw-bold">15</span> MIRRORS</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">16</span> WIPERS</FLabel>
                                <FLabel><span className="fw-bold">17</span> HEADLIGHTS</FLabel>
                                <FLabel><span className="fw-bold">18</span> SIGNAL LIGHTS</FLabel>
                                <FLabel><span className="fw-bold">19</span> OTHER LIGHTS</FLabel>
                                <FLabel><span className="fw-bold">88</span> OTHER</FLabel>
                            </FGrid.Column>
                        </FGrid.Row>
                    </FGrid>
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
