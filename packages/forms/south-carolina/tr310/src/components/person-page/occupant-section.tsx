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
                            format="valueOnly"
                            load={loadEjectionOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.ejection, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> NOT EJECTED</FLabel>
                                    <FLabel><span className="fw-bold">2</span> PARTIALLY EJECTED</FLabel>
                                    <FLabel><span className="fw-bold">3</span> TOTALLY EJECTED</FLabel>
                                    <FLabel><span className="fw-bold">7</span> NOT APPLICABLE</FLabel>
                                    <FLabel><span className="fw-bold">9</span> UNKNOWN</FLabel>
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
                            format="valueOnly"
                            load={loadTransportOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.medicalFacilityTransport, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NOT TRANSPORTED</FLabel>
                                    <FLabel><span className="fw-bold">10</span> EMS AIR</FLabel>
                                    <FLabel><span className="fw-bold">11</span> EMS GROUND</FLabel>
                                    <FLabel><span className="fw-bold">12</span> EMS UNK MODE</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">20</span> LAW ENFORCEMENT</FLabel>
                                    <FLabel><span className="fw-bold">40</span> TRANSPORTED UNK TYPE</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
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
                            format="valueOnly"
                            load={loadHeadInjuryOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.headInjury, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">1</span> YES</FLabel>
                                    <FLabel><span className="fw-bold">2</span> NO</FLabel>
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
                            format="valueOnly"
                            load={loadAirBagOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.airBagDeployment, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NOT DEPLOYED</FLabel>
                                    <FLabel><span className="fw-bold">01</span> DEPLOYED FRONT</FLabel>
                                    <FLabel><span className="fw-bold">02</span> DEPLOYED SIDE</FLabel>
                                    <FLabel><span className="fw-bold">03</span> DEPLOYED CURTAIN</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">04</span> DEPLOYED OTHER</FLabel>
                                    <FLabel><span className="fw-bold">05</span> COMBINATION</FLabel>
                                    <FLabel><span className="fw-bold">06</span> DEPLOYED, UNKNOWN LOCATION</FLabel>
                                    <FLabel><span className="fw-bold">7</span> NOT APPLICABLE</FLabel>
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
                            format="valueOnly"
                            load={loadRestraintOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.restraintDevice, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NONE USED</FLabel>
                                    <FLabel><span className="fw-bold">11</span> SHOULDER BELT ONLY</FLabel>
                                    <FLabel><span className="fw-bold">12</span> LAP BELT ONLY</FLabel>
                                    <FLabel><span className="fw-bold">13</span> SHOULDER & LAP BELT</FLabel>
                                    <FLabel><span className="fw-bold">21</span> CHILD RESTRAINT (TYPE UNKNOWN)</FLabel>
                                    <FLabel><span className="fw-bold">22</span> BOOSTER SEAT</FLabel>
                                    <FLabel><span className="fw-bold">23</span> CHILD SAFETY SEAT (FORWARD FACING)</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">24</span> CHILD SAFETY SEAT (REAR FACING)</FLabel>
                                    <FLabel><span className="fw-bold">38</span> RACING-STYLE HARNESS USED</FLabel>
                                    <FLabel><span className="fw-bold">40</span> RESTRAINT USED-TYPE UNKNOWN</FLabel>
                                    <FLabel><span className="fw-bold">77</span> NOT APPLICABLE</FLabel>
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
