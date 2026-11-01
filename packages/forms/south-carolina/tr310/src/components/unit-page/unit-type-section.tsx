import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { UnitTypeSectionModel } from "../../models/unit-page/unit-type-section";
import { ITR310Service } from "../../services";

interface IUnitTypeSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<UnitTypeSectionModel>;
}

/** Defines the unit type section of the TR-310 - what kind of unit it was, its emergency use, and its special function. */
export const UnitTypeSection = memo(function UnitTypeSection({ binding }: IUnitTypeSectionProps): React.JSX.Element {
    const section = useSection<UnitTypeSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadUnitTypeOptions = useCallback(() => tr310Service.getUnitTypeOptions(), [tr310Service]);
    const loadEmergencyOptions = useCallback(() => tr310Service.getEmergencyVehicleUseOptions(), [tr310Service]);
    const loadSpecialFunctionOptions = useCallback(() => tr310Service.getSpecialFunctionOptions(), [tr310Service]);

    return (
        <FSection>
            {/* the unit type and special function lists are long enough to want the full width of the page */}
            <FBorder borderEdges={["top", "left", "right"]}>
                <FLabel textAlignment="center"><span className="fw-bold">Unit Type</span></FLabel>
                <FFormStackPanel direction="horizontal">
                    <FSelectField
                        field={section.getUnit()}
                        format="valueOnly"
                        load={loadUnitTypeOptions}
                        showLabel={false}
                        textAlignment="center"
                        width={44}
                        borderEdges={["top", "right"]}
                        onChange={(value) => binding.setValue(section.unit, value)}
                    />
                    <FGrid type="fluid" gutters={false}>
                        <FGrid.Row>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">01</span> AUTOMOBILE</FLabel>
                                <FLabel><span className="fw-bold">02</span> SPORT UTILITY</FLabel>
                                <FLabel><span className="fw-bold">11</span> PICKUP TRUCK</FLabel>
                                <FLabel><span className="fw-bold">12</span> TRUCK TRACTOR</FLabel>
                                <FLabel><span className="fw-bold">13</span> SINGLE UNIT TRUCK</FLabel>
                                <FLabel><span className="fw-bold">14</span> OTHER TRUCK</FLabel>
                                <FLabel><span className="fw-bold">15</span> 2-WHEELED MOTORCYCLE</FLabel>
                                <FLabel><span className="fw-bold">16</span> 3-WHEELED MOTORCYCLE</FLabel>
                                <FLabel><span className="fw-bold">17</span> MOPED</FLabel>
                                <FLabel><span className="fw-bold">18</span> AUTO CYCLE</FLabel>
                                <FLabel><span className="fw-bold">19</span> CARGO VAN</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">20</span> {"PASSENGER VAN (<9)"}</FLabel>
                                <FLabel><span className="fw-bold">21</span> 9 OR 12 PASSENGER VAN</FLabel>
                                <FLabel><span className="fw-bold">23</span> 15 PASSENGER VAN</FLabel>
                                <FLabel><span className="fw-bold">24</span> SCHOOL BUS</FLabel>
                                <FLabel><span className="fw-bold">25</span> TRANSIT BUS</FLabel>
                                <FLabel><span className="fw-bold">26</span> MOTOR COACH</FLabel>
                                <FLabel><span className="fw-bold">27</span> LARGE LIMO</FLabel>
                                <FLabel><span className="fw-bold">28</span> MINI-BUS</FLabel>
                                <FLabel><span className="fw-bold">29</span> OTHER BUS</FLabel>
                                <FLabel><span className="fw-bold">30</span> MOTOR HOME</FLabel>
                                <FLabel><span className="fw-bold">40</span> MOTORIZED BIKE</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">41</span> GOLF CART</FLabel>
                                <FLabel><span className="fw-bold">42</span> ATV/ATC</FLabel>
                                <FLabel><span className="fw-bold">43</span> SNOWMOBILE</FLabel>
                                <FLabel><span className="fw-bold">44</span> OTHER LOW SPEED VEHICLE</FLabel>
                                <FLabel><span className="fw-bold">45</span> RECREATIONAL OFF-HWY VEHICLE</FLabel>
                                <FLabel><span className="fw-bold">46</span> CONSTRUCTION EQUIPMENT</FLabel>
                                <FLabel><span className="fw-bold">48</span> FARM TRACTOR, COMBINE HARVESTER, ETC.</FLabel>
                                <FLabel><span className="fw-bold">50</span> OTHER VEHICLE</FLabel>
                                <FLabel><span className="fw-bold">88</span> OTHER MOTOR VEHICLE</FLabel>
                                <FLabel><span className="fw-bold">99</span> UNKNOWN / HIT & RUN</FLabel>
                            </FGrid.Column>
                        </FGrid.Row>
                    </FGrid>
                </FFormStackPanel>
            </FBorder>
            <FBorder borderEdges={["top", "left", "right"]}>
                <FLabel textAlignment="center"><span className="fw-bold">Emergency Vehicle Use</span></FLabel>
                <FFormStackPanel direction="horizontal">
                    <FSelectField
                        field={section.getEmergencyVehicleUse()}
                        format="valueOnly"
                        load={loadEmergencyOptions}
                        showLabel={false}
                        textAlignment="center"
                        width={44}
                        borderEdges={["top", "right"]}
                        onChange={(value) => binding.setValue(section.emergencyVehicleUse, value)}
                    />
                    <FGrid type="fluid" gutters={false}>
                        <FGrid.Row>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">01</span> NON-EMERGENCY, NON-TRANSPORT</FLabel>
                                <FLabel><span className="fw-bold">02</span> NON EMERGENCY TRANSPORT</FLabel>
                                <FLabel><span className="fw-bold">03</span> EMERGENCY OPERATION, WARNING EQUIPMENT NOT IN USE</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">04</span> EMERGENCY OPERATION, WARNING EQUIPMENT IN USE</FLabel>
                                <FLabel><span className="fw-bold">77</span> NOT APPLICABLE</FLabel>
                                <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
                            </FGrid.Column>
                        </FGrid.Row>
                    </FGrid>
                </FFormStackPanel>
            </FBorder>
            <FBorder borderEdges={["top", "left", "right"]}>
                <FLabel textAlignment="center"><span className="fw-bold">Special Function of Motor Vehicle</span></FLabel>
                <FFormStackPanel direction="horizontal">
                    <FSelectField
                        field={section.getSpecialFunction()}
                        format="valueOnly"
                        load={loadSpecialFunctionOptions}
                        showLabel={false}
                        textAlignment="center"
                        width={44}
                        borderEdges={["top", "right"]}
                        onChange={(value) => binding.setValue(section.specialFunction, value)}
                    />
                    <FGrid type="fluid" gutters={false}>
                        <FGrid.Row>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">00</span> NO SPECIAL FUNCTION</FLabel>
                                <FLabel><span className="fw-bold">01</span> BUS - SCHOOL (PUBLIC/PRIVATE)</FLabel>
                                <FLabel><span className="fw-bold">02</span> BUS - CHILDCARE/DAYCARE</FLabel>
                                <FLabel><span className="fw-bold">03</span> BUS - TRANSIT/COMMUTER</FLabel>
                                <FLabel><span className="fw-bold">04</span> BUS - CHARTER/TOUR</FLabel>
                                <FLabel><span className="fw-bold">05</span> BUS - INTERCITY</FLabel>
                                <FLabel><span className="fw-bold">06</span> BUS - SHUTTLE</FLabel>
                                <FLabel><span className="fw-bold">09</span> FARM VEHICLE</FLabel>
                                <FLabel><span className="fw-bold">10</span> HIGHWAY/MAINTENANCE</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">11</span> MAIL CARRIER</FLabel>
                                <FLabel><span className="fw-bold">12</span> MILITARY</FLabel>
                                <FLabel><span className="fw-bold">13</span> {"RENTAL TRUCK (> 10K LBS)"}</FLabel>
                                <FLabel><span className="fw-bold">14</span> TRUCK ACTING AS CRASH ATTENUATOR</FLabel>
                                <FLabel><span className="fw-bold">15</span> TAXI</FLabel>
                                <FLabel><span className="fw-bold">16</span> VEHICLE USED FOR ELECTRONIC RIDE - HAULING (RIDESHARE)</FLabel>
                                <FLabel><span className="fw-bold">28</span> TRANSPORT PROPERTY</FLabel>
                                <FLabel><span className="fw-bold">29</span> GOVERNMENT</FLabel>
                                <FLabel><span className="fw-bold">30</span> AMBULANCE</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">31</span> POLICE</FLabel>
                                <FLabel><span className="fw-bold">32</span> PUBLIC UTILITY</FLabel>
                                <FLabel><span className="fw-bold">33</span> FIRE TRUCK</FLabel>
                                <FLabel><span className="fw-bold">34</span> NON-TRANSPORT EMERGENCY SERVICES VEHICLE</FLabel>
                                <FLabel><span className="fw-bold">35</span> TOWING - INCIDENT RESPONSE</FLabel>
                                <FLabel><span className="fw-bold">36</span> SAFETY SERVICE PATROLS - INCIDENT RESPONSE</FLabel>
                                <FLabel><span className="fw-bold">37</span> OTHER INCIDENT RESPONSE</FLabel>
                                <FLabel><span className="fw-bold">88</span> OTHER</FLabel>
                                <FLabel><span className="fw-bold">99</span> UNKNOWN</FLabel>
                            </FGrid.Column>
                        </FGrid.Row>
                    </FGrid>
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
