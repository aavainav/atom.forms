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
                            height={44}
                            load={loadRelationOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.relation, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> Non-Junction</FLabel>
                                    <FLabel><span className="fw-bold">01</span> Acceleration/Deceleration Lane</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Crossover Related</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Driveway Access or Related</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Entrance/Exit Ramp or Related</FLabel>
                                    <FLabel><span className="fw-bold">05</span> Intersection or Related</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">07</span> Railway Grade Crossing</FLabel>
                                    <FLabel><span className="fw-bold">08</span> Shared Use Path or Trail</FLabel>
                                    <FLabel><span className="fw-bold">12</span> Through Roadway</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other Within Interchange Area</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">Contributing Factor - Roadway/Environment 1 &amp; 2 (up to 2)</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getContributingFactorFirst()}
                            format="valueOnly"
                            height={44}
                            load={loadFactorOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.contributingFactorFirst, value)}
                        />
                        <FSelectField
                            field={section.getContributingFactorSecond()}
                            format="valueOnly"
                            height={44}
                            load={loadFactorOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.contributingFactorSecond, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> None</FLabel>
                                    <FLabel><span className="fw-bold">01</span> Animal on Road</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Glare</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Visual Obstruction</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Weather Condition</FLabel>
                                    <FLabel><span className="fw-bold">10</span> Debris</FLabel>
                                    <FLabel><span className="fw-bold">11</span> Obstruction in Roadway</FLabel>
                                    <FLabel><span className="fw-bold">12</span> Obstructed Crosswalks</FLabel>
                                    <FLabel><span className="fw-bold">13</span> Road Surface Condition (i.e. Wet)</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">14</span> Worn, Travel-Polished Surface</FLabel>
                                    <FLabel><span className="fw-bold">15</span> Ruts, Holes, Bumps</FLabel>
                                    <FLabel><span className="fw-bold">16</span> Shoulder (None, Low, Soft, High)</FLabel>
                                    <FLabel><span className="fw-bold">17</span> Traffic Control Device (i.e. Missing)</FLabel>
                                    <FLabel><span className="fw-bold">18</span> Work Zone (Const/Maint/Utility)</FLabel>
                                    <FLabel><span className="fw-bold">20</span> Traffic Incident</FLabel>
                                    <FLabel><span className="fw-bold">21</span> Back Due to Prior Crash</FLabel>
                                    <FLabel><span className="fw-bold">22</span> Backup Due to Non-Recurring Incident</FLabel>
                                    <FLabel><span className="fw-bold">23</span> Backup Due to Regular Congestion</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">24</span> Toll Booth/Plaza Related</FLabel>
                                    <FLabel><span className="fw-bold">25</span> Related to Bus Stop</FLabel>
                                    <FLabel><span className="fw-bold">26</span> Police Pursuit Involved</FLabel>
                                    <FLabel><span className="fw-bold">27</span> Non-Contact Vehicle</FLabel>
                                    <FLabel><span className="fw-bold">28</span> Emergency Vehicle Related</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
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
                            height={44}
                            load={loadSchoolBusOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.schoolBusRelated, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> Yes Directly</FLabel>
                                    <FLabel><span className="fw-bold">2</span> Yes Indirectly</FLabel>
                                    <FLabel><span className="fw-bold">3</span> No</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
        </FSection>
    );
});
