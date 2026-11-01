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
                            format="valueOnly"
                            load={loadInjuryOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.status, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">0</span> NO APPARENT INJURY</FLabel>
                                    <FLabel><span className="fw-bold">1</span> POSSIBLE INJURY</FLabel>
                                    <FLabel><span className="fw-bold">2</span> SUSPECTED MINOR INJURY</FLabel>
                                    <FLabel><span className="fw-bold">3</span> SUSPECTED SERIOUS INJURY</FLabel>
                                    <FLabel><span className="fw-bold">4</span> FATAL</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">Contributing Actions / Circumstances</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            format="valueOnly"
                            textAlignment="center"
                            width={44}
                            field={section.getContributingActionFirst()}
                            label="1st"
                            load={loadContributingOptions}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.contributingActionFirst, value)}
                        />
                        <FSelectField
                            format="valueOnly"
                            textAlignment="center"
                            width={44}
                            field={section.getContributingActionSecond()}
                            label="2nd"
                            load={loadContributingOptions}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.contributingActionSecond, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NO IMPROPER ACTION</FLabel>
                                    <FLabel><span className="fw-bold">01</span> INATTENTIVE DISTRACTED</FLabel>
                                    <FLabel><span className="fw-bold">02</span> DART/DASH</FLabel>
                                    <FLabel><span className="fw-bold">03</span> IN ROADWAY IMPROPERLY</FLabel>
                                    <FLabel><span className="fw-bold">04</span> NOT VISIBLE (DARK CLOTHING, NO LIGHTING, ETC)</FLabel>
                                    <FLabel><span className="fw-bold">05</span> DISREGARD SIGNS, SIGNALS, ETC.</FLabel>
                                    <FLabel><span className="fw-bold">06</span> WRONG WAY RIDING OR WALKING</FLabel>
                                    <FLabel><span className="fw-bold">07</span> FAILURE TO YIELD RIGHT OF WAY</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">08</span> IMPROPER PASSING</FLabel>
                                    <FLabel><span className="fw-bold">09</span> IMPROPER TURN/MERGE</FLabel>
                                    <FLabel><span className="fw-bold">10</span> DISABLED VEHICLE RELATED</FLabel>
                                    <FLabel><span className="fw-bold">11</span> ENTERING/EXITING PARKED/STANDING VEHICLE</FLabel>
                                    <FLabel><span className="fw-bold">12</span> FLEEING OR EVADING LAW ENFORCEMENT</FLabel>
                                    <FLabel><span className="fw-bold">55</span> PASSENGER CROSSING</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER IMPROPER ACTION</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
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
                            format="valueOnly"
                            load={loadActionOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.actionPriorToImpact, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">22</span> ENTERING/CROSSING ROADWAY</FLabel>
                                    <FLabel><span className="fw-bold">23</span> DISABLED VEHICLE RELATED</FLabel>
                                    <FLabel><span className="fw-bold">24</span> PUSHING VEHICLE</FLabel>
                                    <FLabel><span className="fw-bold">25</span> WAITING TO CROSS ROADWAY</FLabel>
                                    <FLabel><span className="fw-bold">26</span> WORKING</FLabel>
                                    <FLabel><span className="fw-bold">27</span> MOVEMENT WITH TRAFFIC</FLabel>
                                    <FLabel><span className="fw-bold">28</span> MOVEMENT AGAINST TRAFFIC</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">29</span> MOVEMENT ON SIDEWALK</FLabel>
                                    <FLabel><span className="fw-bold">30</span> INCIDENT RESPONSE</FLabel>
                                    <FLabel><span className="fw-bold">31</span> ADJACENT TO ROADWAY (SHOULDER, MEDIAN)</FLabel>
                                    <FLabel><span className="fw-bold">32</span> IN ROADWAY OTHER</FLabel>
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
