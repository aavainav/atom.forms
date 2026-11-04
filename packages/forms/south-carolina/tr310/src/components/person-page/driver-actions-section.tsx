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
                            height={44}
                            load={loadDistractionOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.distraction, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> Not Distracted</FLabel>
                                    <FLabel><span className="fw-bold">01</span> Texting or Manually Operating a Mobile Electronic Device</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Talking/Listening on Hands-Free Mobile Electronic Device</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Talking/Listening on Hands Held Mobile Electronic Device</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Unknown Use of a Mobile Electronic Device</FLabel>
                                    <FLabel><span className="fw-bold">05</span> Vehicle-Integrated Device or Controls</FLabel>
                                    <FLabel><span className="fw-bold">06</span> Passenger(s)</FLabel>
                                    <FLabel><span className="fw-bold">07</span> Other Inside Vehicle</FLabel>
                                    <FLabel><span className="fw-bold">08</span> Other Outside Vehicle</FLabel>
                                    <FLabel><span className="fw-bold">09</span> Distracted, Details Unknown</FLabel>
                                    <FLabel><span className="fw-bold">77</span> No Driver Present Unknown If Driver Present</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown If Distracted</FLabel>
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
                                field={section.getFirst()}
                                format="valueOnly"
                                height={44}
                                load={loadActionOptions}
                                margin={{ end: 8, start: 8 }}
                                textAlignment="center"
                                width={44}
                                onChange={(value) => binding.setValue(section.first, value)}
                            />
                            <FSelectField
                                field={section.getSecond()}
                                format="valueOnly"
                                height={44}
                                load={loadActionOptions}
                                margin={{ end: 8, start: 8 }}
                                textAlignment="center"
                                width={44}
                                onChange={(value) => binding.setValue(section.second, value)}
                            />
                            <FSelectField
                                field={section.getThird()}
                                format="valueOnly"
                                height={44}
                                load={loadActionOptions}
                                margin={{ end: 8, start: 8 }}
                                textAlignment="center"
                                width={44}
                                onChange={(value) => binding.setValue(section.third, value)}
                            />
                            <FSelectField
                                field={section.getFourth()}
                                format="valueOnly"
                                height={44}
                                load={loadActionOptions}
                                margin={{ end: 8, start: 8 }}
                                textAlignment="center"
                                width={44}
                                onChange={(value) => binding.setValue(section.fourth, value)}
                            />
                        </FFormStackPanel>

                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> No Contributing Action</FLabel>
                                    <FLabel><span className="fw-bold">01</span> Ran Red Light</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Ran Stop Light</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Disregarded Other Traffic Sign</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Disregarded Other Road Markings</FLabel>
                                    <FLabel><span className="fw-bold">05</span> Failed to Yield Right of Way</FLabel>
                                    <FLabel><span className="fw-bold">06</span> Made Improper Turn</FLabel>
                                    <FLabel><span className="fw-bold">07</span> Followed Too Closely</FLabel>
                                    <FLabel><span className="fw-bold">08</span> Ran Off Road</FLabel>
                                    <FLabel><span className="fw-bold">09</span> Improper Backing</FLabel>
                                    <FLabel><span className="fw-bold">10</span> Improper Passing</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">11</span> Medical Related</FLabel>
                                    <FLabel><span className="fw-bold">12</span> Aggressive Operation of Vehicle</FLabel>
                                    <FLabel><span className="fw-bold">13</span> Over-Correcting/Over-Steering</FLabel>
                                    <FLabel><span className="fw-bold">14</span> Swerving to Avoid Object</FLabel>
                                    <FLabel><span className="fw-bold">15</span> Wrong Side/Wrong Way</FLabel>
                                    <FLabel><span className="fw-bold">16</span> Vision Obscured (Within Unit)</FLabel>
                                    <FLabel><span className="fw-bold">17</span> Improper Lane Use</FLabel>
                                    <FLabel><span className="fw-bold">18</span> Inattentive, Careless, Negligent</FLabel>
                                    <FLabel><span className="fw-bold">19</span> Failed to Move Over or Slow Down as Required by Move Over Law</FLabel>
                                    <FLabel><span className="fw-bold">20</span> Towing or Pushing Improperly</FLabel>
                                    <FLabel><span className="fw-bold">21</span> Failure to Dim Lights or to Have Lights on When Required</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">22</span> Suspect Fleeing/Evading Law Enforcement</FLabel>
                                    <FLabel><span className="fw-bold">23</span> Police Officer in Pursuit</FLabel>
                                    <FLabel><span className="fw-bold">24</span> Illegally Stopped or Standing in Roadway (Vehicle Not Abandoned)</FLabel>
                                    <FLabel><span className="fw-bold">30</span> Asleep or Fatigued</FLabel>
                                    <FLabel><span className="fw-bold">31</span> Ill (Sick), Fainted</FLabel>
                                    <FLabel><span className="fw-bold">32</span> Physically Impaired</FLabel>
                                    <FLabel><span className="fw-bold">33</span> Under the Influence</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other Contributing Action</FLabel>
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
