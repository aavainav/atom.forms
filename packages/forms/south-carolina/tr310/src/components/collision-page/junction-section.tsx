import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { JunctionSectionModel } from "../../models/collision-page/junction-section";
import { ITR310Service } from "../../services";

interface IJunctionSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<JunctionSectionModel>;
}

/** Defines the junction section of the TR-310 - the collision's relation to a junction, the contributing roadway factors, and whether a school bus was involved. */
export const JunctionSection = memo(function JunctionSection({ binding }: IJunctionSectionProps): React.JSX.Element {
    const section = useSection<JunctionSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadRelationOptions = useCallback(() => tr310Service.getRelationToJunctionOptions(), [tr310Service]);
    const loadFactorOptions = useCallback(() => tr310Service.getRoadwayContributingFactorOptions(), [tr310Service]);
    const loadSchoolBusOptions = useCallback(() => tr310Service.getSchoolBusRelationOptions(), [tr310Service]);

    // the form records up to two contributing factors against a single printed legend

    return (
        <FSection>
            <FFormStackPanel direction="horizontal">
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Relation to Junction</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getRelation()}
                            format="valueOnly"
                            load={loadRelationOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.relation, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NON-JUNCTION</FLabel>
                                    <FLabel><span className="fw-bold">01</span> ACCELERATION/DECELERATION LANE</FLabel>
                                    <FLabel><span className="fw-bold">02</span> CROSSOVER RELATED</FLabel>
                                    <FLabel><span className="fw-bold">03</span> DRIVEWAY ACCESS OR RELATED</FLabel>
                                    <FLabel><span className="fw-bold">04</span> ENTRANCE/EXIT RAMP OR RELATED</FLabel>
                                    <FLabel><span className="fw-bold">05</span> INTERSECTION OR RELATED</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">07</span> RAILWAY GRADE CROSSING</FLabel>
                                    <FLabel><span className="fw-bold">08</span> SHARED USE PATH OR TRAIL</FLabel>
                                    <FLabel><span className="fw-bold">12</span> THROUGH ROADWAY</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER WITHIN INTERCHANGE AREA</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">Contributing Factor - Roadway/Environment 1 &amp; 2 (up to 2)</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            format="valueOnly"
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            field={section.getContributingFactorFirst()}
                            load={loadFactorOptions}
                            onChange={(value) => binding.setValue(section.contributingFactorFirst, value)}
                        />
                        <FSelectField
                            format="valueOnly"
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            field={section.getContributingFactorSecond()}
                            load={loadFactorOptions}
                            onChange={(value) => binding.setValue(section.contributingFactorSecond, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NONE</FLabel>
                                    <FLabel><span className="fw-bold">01</span> ANIMAL ON ROAD</FLabel>
                                    <FLabel><span className="fw-bold">02</span> GLARE</FLabel>
                                    <FLabel><span className="fw-bold">03</span> VISUAL OBSTRUCTION</FLabel>
                                    <FLabel><span className="fw-bold">04</span> WEATHER CONDITION</FLabel>
                                    <FLabel><span className="fw-bold">10</span> DEBRIS</FLabel>
                                    <FLabel><span className="fw-bold">11</span> OBSTRUCTION IN ROADWAY</FLabel>
                                    <FLabel><span className="fw-bold">12</span> OBSTRUCTED CROSSWALKS</FLabel>
                                    <FLabel><span className="fw-bold">13</span> ROAD SURFACE CONDITION (I.E. WET)</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">14</span> WORN, TRAVEL-POLISHED SURFACE</FLabel>
                                    <FLabel><span className="fw-bold">15</span> RUTS, HOLES, BUMPS</FLabel>
                                    <FLabel><span className="fw-bold">16</span> SHOULDER (NONE, LOW, SOFT, HIGH)</FLabel>
                                    <FLabel><span className="fw-bold">17</span> TRAFFIC CONTROL DEVICE (I.E. MISSING)</FLabel>
                                    <FLabel><span className="fw-bold">18</span> WORK ZONE (CONST/MAINT/UTILITY)</FLabel>
                                    <FLabel><span className="fw-bold">20</span> TRAFFIC INCIDENT</FLabel>
                                    <FLabel><span className="fw-bold">21</span> BACK DUE TO PRIOR CRASH</FLabel>
                                    <FLabel><span className="fw-bold">22</span> BACKUP DUE TO NON-RECURRING INCIDENT</FLabel>
                                    <FLabel><span className="fw-bold">23</span> BACKUP DUE TO REGULAR CONGESTION</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">24</span> TOLL BOOTH/PLAZA RELATED</FLabel>
                                    <FLabel><span className="fw-bold">25</span> RELATED TO BUS STOP</FLabel>
                                    <FLabel><span className="fw-bold">26</span> POLICE PURSUIT INVOLVED</FLabel>
                                    <FLabel><span className="fw-bold">27</span> NON-CONTACT VEHICLE</FLabel>
                                    <FLabel><span className="fw-bold">28</span> EMERGENCY VEHICLE RELATED</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">School Bus Related</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getSchoolBusRelated()}
                            format="valueOnly"
                            load={loadSchoolBusOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.schoolBusRelated, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> YES DIRECTLY</FLabel>
                                    <FLabel><span className="fw-bold">2</span> YES INDIRECTLY</FLabel>
                                    <FLabel><span className="fw-bold">3</span> NO</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
        </FSection>
    );
});
