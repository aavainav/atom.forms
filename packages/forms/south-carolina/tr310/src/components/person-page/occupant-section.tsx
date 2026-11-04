import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField, FTextField } from "@forms/core";

import { OccupantSectionModel } from "../../models/person-page/occupant-section";
import { ITR310Service } from "../../services";

interface IOccupantSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<OccupantSectionModel>;
}

/** Defines the occupant section of the TR-310 - where the person sat, whether they were ejected, and what restrained them. */
export const OccupantSection = memo(function OccupantSection({ binding }: IOccupantSectionProps): React.JSX.Element {
    const section = useSection<OccupantSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadEjectionOptions = useCallback(() => tr310Service.getEjectionOptions(), [tr310Service]);
    const loadTransportOptions = useCallback(() => tr310Service.getMedicalFacilityTransportOptions(), [tr310Service]);
    const loadHeadInjuryOptions = useCallback(() => tr310Service.getHeadInjuryOptions(), [tr310Service]);
    const loadAirBagOptions = useCallback(() => tr310Service.getAirBagDeploymentOptions(), [tr310Service]);
    const loadRestraintOptions = useCallback(() => tr310Service.getRestraintDeviceOptions(), [tr310Service]);

    return (
        <FSection>
            <FBorder background="black" borderEdges={["top", "left", "right"]}>
                <FLabel fontSize="6" fontWeight="bold" textAlignment="center" textColor="white">DRIVER / NON-MOTORIST</FLabel>
            </FBorder>
            <FFormStackPanel direction="horizontal">
                <FTextField field={section.getSeatingLocation()} width={330} height={44} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.seatingLocation, value)} />
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Ejection</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getEjection()}
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadEjectionOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.ejection, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> Not Ejected</FLabel>
                                    <FLabel><span className="fw-bold">2</span> Partially Ejected</FLabel>
                                    <FLabel><span className="fw-bold">3</span> Totally Ejected</FLabel>
                                    <FLabel><span className="fw-bold">7</span> Not Applicable</FLabel>
                                    <FLabel><span className="fw-bold">9</span> Unknown</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Transported To Medical Facility</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getMedicalFacilityTransport()}
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadTransportOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.medicalFacilityTransport, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> Not Transported</FLabel>
                                    <FLabel><span className="fw-bold">10</span> EMS Air</FLabel>
                                    <FLabel><span className="fw-bold">11</span> EMS Ground</FLabel>
                                    <FLabel><span className="fw-bold">12</span> EMS Unk Mode</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">20</span> Law Enforcement</FLabel>
                                    <FLabel><span className="fw-bold">40</span> Transported Unk Type</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Motorcycle/Moped Head Injury-HI</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getHeadInjury()}
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadHeadInjuryOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.headInjury, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> Yes</FLabel>
                                    <FLabel><span className="fw-bold">2</span> No</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Air Bag Deployment-ABD</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getAirBagDeployment()}
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadAirBagOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.airBagDeployment, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> Not Deployed</FLabel>
                                    <FLabel><span className="fw-bold">01</span> Deployed Front</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Deployed Side</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Deployed Curtain</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">04</span> Deployed Other</FLabel>
                                    <FLabel><span className="fw-bold">05</span> Combination</FLabel>
                                    <FLabel><span className="fw-bold">06</span> Deployed, Unknown Location</FLabel>
                                    <FLabel><span className="fw-bold">7</span> Not Applicable</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Restraint Device-RD</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getRestraintDevice()}
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadRestraintOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.restraintDevice, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> None Used</FLabel>
                                    <FLabel><span className="fw-bold">11</span> Shoulder Belt Only</FLabel>
                                    <FLabel><span className="fw-bold">12</span> Lap Belt Only</FLabel>
                                    <FLabel><span className="fw-bold">13</span> Shoulder & Lap Belt</FLabel>
                                    <FLabel><span className="fw-bold">21</span> Child Restraint (Type Unknown)</FLabel>
                                    <FLabel><span className="fw-bold">22</span> Booster Seat</FLabel>
                                    <FLabel><span className="fw-bold">23</span> Child Safety Seat (Forward Facing)</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">24</span> Child Safety Seat (Rear Facing)</FLabel>
                                    <FLabel><span className="fw-bold">38</span> Racing-Style Harness Used</FLabel>
                                    <FLabel><span className="fw-bold">40</span> Restraint Used-Type Unknown</FLabel>
                                    <FLabel><span className="fw-bold">77</span> Not Applicable</FLabel>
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
