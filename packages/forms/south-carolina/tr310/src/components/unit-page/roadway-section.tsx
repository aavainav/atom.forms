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
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadGradeOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.grade, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> Level</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Uphill</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Hillcrest</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Downhill</FLabel>
                                    <FLabel><span className="fw-bold">05</span> Sag (Bottom)</FLabel>
                                    <FLabel><span className="fw-bold">77</span> Not Applicable</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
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
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadAlignmentOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.alignment, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> Straight</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Curve Left</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Curve Right</FLabel>
                                    <FLabel><span className="fw-bold">77</span> Not Applicable</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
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
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadActionOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.vehicleActionPriorToImpact, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> Movement Essentially Straight Ahead</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Backing</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Changing Lanes</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Entering Traffic Lane</FLabel>
                                    <FLabel><span className="fw-bold">05</span> Leaving Traffic Lane</FLabel>
                                    <FLabel><span className="fw-bold">06</span> Making U-Turn</FLabel>
                                    <FLabel><span className="fw-bold">07</span> Negotiating a Curve</FLabel>
                                    <FLabel><span className="fw-bold">08</span> Overtaking/Passing</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">09</span> Parked</FLabel>
                                    <FLabel><span className="fw-bold">10</span> Turning Left</FLabel>
                                    <FLabel><span className="fw-bold">11</span> Turning Right</FLabel>
                                    <FLabel><span className="fw-bold">12</span> Slowing</FLabel>
                                    <FLabel><span className="fw-bold">13</span> Stopped</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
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
                            key={field.id}
                            field={field}
                            borderEdges={["top", "left"]}
                            format="valueOnly"
                            label={label}
                            load={loadDeviceOptions}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(definition, value)}
                        />
                    ))}
                </FFormStackPanel>
                <FGrid type="fluid" gutters={false}>
                    <FGrid.Row>
                        <FGrid.Column>
                            <FLabel><span className="fw-bold">00</span> No Controls</FLabel>
                            <FLabel><span className="fw-bold">01</span> Flagger, Law Enforcement, Crossing Guard</FLabel>
                            <FLabel><span className="fw-bold">02</span> Bicycle Crossing Sign</FLabel>
                            <FLabel><span className="fw-bold">03</span> Pedestrian Crossing Sign</FLabel>
                            <FLabel><span className="fw-bold">04</span> RR Crossing Sign</FLabel>
                            <FLabel><span className="fw-bold">05</span> "Curve Ahead" Sign</FLabel>
                            <FLabel><span className="fw-bold">06</span> "Intersection Ahead" Sign</FLabel>
                            <FLabel><span className="fw-bold">07</span> "Reduced Speed" Sign</FLabel>
                            <FLabel><span className="fw-bold">08</span> Stop Sign</FLabel>
                        </FGrid.Column>
                        <FGrid.Column>
                            <FLabel><span className="fw-bold">09</span> Yield Sign</FLabel>
                            <FLabel><span className="fw-bold">10</span> School Zone Sign</FLabel>
                            <FLabel><span className="fw-bold">11</span> Other Warning Sign</FLabel>
                            <FLabel><span className="fw-bold">12</span> Flashing RR Crossing Signal</FLabel>
                            <FLabel><span className="fw-bold">13</span> Flashing School Zone Signal</FLabel>
                            <FLabel><span className="fw-bold">14</span> Flashing Traffic Control Signal</FLabel>
                            <FLabel><span className="fw-bold">15</span> Lane Use Control Signal</FLabel>
                            <FLabel><span className="fw-bold">16</span> Ramp Meter Signal</FLabel>
                            <FLabel><span className="fw-bold">17</span> Traffic Control Signal</FLabel>
                        </FGrid.Column>
                        <FGrid.Column>
                            <FLabel><span className="fw-bold">18</span> Other Signal</FLabel>
                            <FLabel><span className="fw-bold">19</span> Bicycle Crossing Markings</FLabel>
                            <FLabel><span className="fw-bold">20</span> Pedestrian Crossing Markings</FLabel>
                            <FLabel><span className="fw-bold">21</span> Railroad Crossing Markings</FLabel>
                            <FLabel><span className="fw-bold">22</span> School Crossing Markings</FLabel>
                            <FLabel><span className="fw-bold">24</span> Other Pavement Markings</FLabel>
                            <FLabel><span className="fw-bold">30</span> Cones Barrels or Other Channelizing Devices</FLabel>
                            <FLabel><span className="fw-bold">88</span> Other</FLabel>
                            <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
                        </FGrid.Column>
                    </FGrid.Row>
                </FGrid>
            </FBorder>
            <FBorder borderEdges={["top", "left", "right"]}>
                <FLabel textAlignment="center"><span className="fw-bold">Vehicle Contributing Circumstances</span></FLabel>
                <FFormStackPanel direction="horizontal">
                    <FSelectField
                        field={section.getVehicleContributingCircumstances()}
                        borderEdges={["top", "right"]}
                        format="valueOnly"
                        load={loadCircumstanceOptions}
                        margin={{ end: 8, start: 8 }}
                        showLabel={false}
                        textAlignment="center"
                        width={44}
                        onChange={(value) => binding.setValue(section.vehicleContributingCircumstances, value)}
                    />
                    <FGrid type="fluid" gutters={false}>
                        <FGrid.Row>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">00</span> None</FLabel>
                                <FLabel><span className="fw-bold">01</span> Brakes</FLabel>
                                <FLabel><span className="fw-bold">02</span> Steering</FLabel>
                                <FLabel><span className="fw-bold">03</span> Powertrain</FLabel>
                                <FLabel><span className="fw-bold">04</span> Windows/Windshield</FLabel>
                                <FLabel><span className="fw-bold">05</span> Safety Systems</FLabel>
                                <FLabel><span className="fw-bold">06</span> Coupling Hitch Safety Chains</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">07</span> Cargo</FLabel>
                                <FLabel><span className="fw-bold">08</span> Exhaust System</FLabel>
                                <FLabel><span className="fw-bold">09</span> Body/Doors</FLabel>
                                <FLabel><span className="fw-bold">11</span> Suspension</FLabel>
                                <FLabel><span className="fw-bold">12</span> Tires</FLabel>
                                <FLabel><span className="fw-bold">13</span> Wheels</FLabel>
                                <FLabel><span className="fw-bold">15</span> Mirrors</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">16</span> Wipers</FLabel>
                                <FLabel><span className="fw-bold">17</span> Headlights</FLabel>
                                <FLabel><span className="fw-bold">18</span> Signal Lights</FLabel>
                                <FLabel><span className="fw-bold">19</span> Other Lights</FLabel>
                                <FLabel><span className="fw-bold">88</span> Other</FLabel>
                            </FGrid.Column>
                        </FGrid.Row>
                    </FGrid>
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
