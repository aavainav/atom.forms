import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { InjurySectionModel } from "../../models/person-page/injury-section";
import { ITR310Service } from "../../services";

interface IInjurySectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<InjurySectionModel>;
}

/** Defines the injury section of the TR-310 - how badly the person was hurt, what they contributed, and what they were doing before the impact. */
export const InjurySection = memo(function InjurySection({ binding }: IInjurySectionProps): React.JSX.Element {
    const section = useSection<InjurySectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadInjuryOptions = useCallback(() => tr310Service.getInjuryStatusOptions(), [tr310Service]);
    const loadContributingOptions = useCallback(() => tr310Service.getContributingActionOptions(), [tr310Service]);
    const loadActionOptions = useCallback(() => tr310Service.getActionPriorToImpactOptions(), [tr310Service]);

    // the form records up to two contributing actions against a single printed legend

    return (
        <FSection>
            <FFormStackPanel direction="horizontal">
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Injury Status</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getStatus()}
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadInjuryOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.status, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">0</span> No Apparent Injury</FLabel>
                                    <FLabel><span className="fw-bold">1</span> Possible Injury</FLabel>
                                    <FLabel><span className="fw-bold">2</span> Suspected Minor Injury</FLabel>
                                    <FLabel><span className="fw-bold">3</span> Suspected Serious Injury</FLabel>
                                    <FLabel><span className="fw-bold">4</span> Fatal</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">Contributing Actions / Circumstances</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getContributingActionFirst()}
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            label="1st"
                            load={loadContributingOptions}
                            margin={{ end: 8, start: 8 }}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.contributingActionFirst, value)}
                        />
                        <FSelectField
                            field={section.getContributingActionSecond()}
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            label="2nd"
                            load={loadContributingOptions}
                            margin={{ end: 8, start: 8 }}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.contributingActionSecond, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> No Improper Action</FLabel>
                                    <FLabel><span className="fw-bold">01</span> Inattentive Distracted</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Dart/Dash</FLabel>
                                    <FLabel><span className="fw-bold">03</span> In Roadway Improperly</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Not Visible (Dark Clothing, No Lighting, Etc)</FLabel>
                                    <FLabel><span className="fw-bold">05</span> Disregard Signs, Signals, Etc.</FLabel>
                                    <FLabel><span className="fw-bold">06</span> Wrong Way Riding or Walking</FLabel>
                                    <FLabel><span className="fw-bold">07</span> Failure to Yield Right of Way</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">08</span> Improper Passing</FLabel>
                                    <FLabel><span className="fw-bold">09</span> Improper Turn/Merge</FLabel>
                                    <FLabel><span className="fw-bold">10</span> Disabled Vehicle Related</FLabel>
                                    <FLabel><span className="fw-bold">11</span> Entering/Exiting Parked/Standing Vehicle</FLabel>
                                    <FLabel><span className="fw-bold">12</span> Fleeing or Evading Law Enforcement</FLabel>
                                    <FLabel><span className="fw-bold">55</span> Passenger Crossing</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other Improper Action</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Action Prior to Impact</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getActionPriorToImpact()}
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadActionOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.actionPriorToImpact, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">22</span> Entering/Crossing Roadway</FLabel>
                                    <FLabel><span className="fw-bold">23</span> Disabled Vehicle Related</FLabel>
                                    <FLabel><span className="fw-bold">24</span> Pushing Vehicle</FLabel>
                                    <FLabel><span className="fw-bold">25</span> Waiting to Cross Roadway</FLabel>
                                    <FLabel><span className="fw-bold">26</span> Working</FLabel>
                                    <FLabel><span className="fw-bold">27</span> Movement with Traffic</FLabel>
                                    <FLabel><span className="fw-bold">28</span> Movement Against Traffic</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">29</span> Movement on Sidewalk</FLabel>
                                    <FLabel><span className="fw-bold">30</span> Incident Response</FLabel>
                                    <FLabel><span className="fw-bold">31</span> Adjacent to Roadway (Shoulder, Median)</FLabel>
                                    <FLabel><span className="fw-bold">32</span> In Roadway Other</FLabel>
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
