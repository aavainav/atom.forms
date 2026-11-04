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
                        borderEdges={["top", "right"]}
                        format="valueOnly"
                        load={loadUnitTypeOptions}
                        margin={{ end: 8, start: 8 }}
                        showLabel={false}
                        textAlignment="center"
                        width={44}
                        onChange={(value) => binding.setValue(section.unit, value)}
                    />
                    <FGrid type="fluid" gutters={false}>
                        <FGrid.Row>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">01</span> Automobile</FLabel>
                                <FLabel><span className="fw-bold">02</span> Sport Utility</FLabel>
                                <FLabel><span className="fw-bold">11</span> Pickup Truck</FLabel>
                                <FLabel><span className="fw-bold">12</span> Truck Tractor</FLabel>
                                <FLabel><span className="fw-bold">13</span> Single Unit Truck</FLabel>
                                <FLabel><span className="fw-bold">14</span> Other Truck</FLabel>
                                <FLabel><span className="fw-bold">15</span> 2-Wheeled Motorcycle</FLabel>
                                <FLabel><span className="fw-bold">16</span> 3-Wheeled Motorcycle</FLabel>
                                <FLabel><span className="fw-bold">17</span> Moped</FLabel>
                                <FLabel><span className="fw-bold">18</span> Auto Cycle</FLabel>
                                <FLabel><span className="fw-bold">19</span> Cargo Van</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">20</span> {"Passenger Van (<9)"}</FLabel>
                                <FLabel><span className="fw-bold">21</span> 9 or 12 Passenger Van</FLabel>
                                <FLabel><span className="fw-bold">23</span> 15 Passenger Van</FLabel>
                                <FLabel><span className="fw-bold">24</span> School Bus</FLabel>
                                <FLabel><span className="fw-bold">25</span> Transit Bus</FLabel>
                                <FLabel><span className="fw-bold">26</span> Motor Coach</FLabel>
                                <FLabel><span className="fw-bold">27</span> Large Limo</FLabel>
                                <FLabel><span className="fw-bold">28</span> Mini-Bus</FLabel>
                                <FLabel><span className="fw-bold">29</span> Other Bus</FLabel>
                                <FLabel><span className="fw-bold">30</span> Motor Home</FLabel>
                                <FLabel><span className="fw-bold">40</span> Motorized Bike</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">41</span> Golf Cart</FLabel>
                                <FLabel><span className="fw-bold">42</span> ATV/ATC</FLabel>
                                <FLabel><span className="fw-bold">43</span> Snowmobile</FLabel>
                                <FLabel><span className="fw-bold">44</span> Other Low Speed Vehicle</FLabel>
                                <FLabel><span className="fw-bold">45</span> Recreational Off-Hwy Vehicle</FLabel>
                                <FLabel><span className="fw-bold">46</span> Construction Equipment</FLabel>
                                <FLabel><span className="fw-bold">48</span> Farm Tractor, Combine Harvester, Etc.</FLabel>
                                <FLabel><span className="fw-bold">50</span> Other Vehicle</FLabel>
                                <FLabel><span className="fw-bold">88</span> Other Motor Vehicle</FLabel>
                                <FLabel><span className="fw-bold">99</span> Unknown / Hit & Run</FLabel>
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
                        borderEdges={["top", "right"]}
                        format="valueOnly"
                        load={loadEmergencyOptions}
                        margin={{ end: 8, start: 8 }}
                        showLabel={false}
                        textAlignment="center"
                        width={44}
                        onChange={(value) => binding.setValue(section.emergencyVehicleUse, value)}
                    />
                    <FGrid type="fluid" gutters={false}>
                        <FGrid.Row>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">01</span> Non-Emergency, Non-Transport</FLabel>
                                <FLabel><span className="fw-bold">02</span> Non Emergency Transport</FLabel>
                                <FLabel><span className="fw-bold">03</span> Emergency Operation, Warning Equipment Not in Use</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">04</span> Emergency Operation, Warning Equipment in Use</FLabel>
                                <FLabel><span className="fw-bold">77</span> Not Applicable</FLabel>
                                <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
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
                        borderEdges={["top", "right"]}
                        format="valueOnly"
                        load={loadSpecialFunctionOptions}
                        margin={{ end: 8, start: 8 }}
                        showLabel={false}
                        textAlignment="center"
                        width={44}
                        onChange={(value) => binding.setValue(section.specialFunction, value)}
                    />
                    <FGrid type="fluid" gutters={false}>
                        <FGrid.Row>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">00</span> No Special Function</FLabel>
                                <FLabel><span className="fw-bold">01</span> Bus - School (Public/Private)</FLabel>
                                <FLabel><span className="fw-bold">02</span> Bus - Childcare/Daycare</FLabel>
                                <FLabel><span className="fw-bold">03</span> Bus - Transit/Commuter</FLabel>
                                <FLabel><span className="fw-bold">04</span> Bus - Charter/Tour</FLabel>
                                <FLabel><span className="fw-bold">05</span> Bus - Intercity</FLabel>
                                <FLabel><span className="fw-bold">06</span> Bus - Shuttle</FLabel>
                                <FLabel><span className="fw-bold">09</span> Farm Vehicle</FLabel>
                                <FLabel><span className="fw-bold">10</span> Highway/Maintenance</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">11</span> Mail Carrier</FLabel>
                                <FLabel><span className="fw-bold">12</span> Military</FLabel>
                                <FLabel><span className="fw-bold">13</span> {"Rental Truck (> 10K lbs)"}</FLabel>
                                <FLabel><span className="fw-bold">14</span> Truck Acting as Crash Attenuator</FLabel>
                                <FLabel><span className="fw-bold">15</span> Taxi</FLabel>
                                <FLabel><span className="fw-bold">16</span> Vehicle Used for Electronic Ride - Hauling (Rideshare)</FLabel>
                                <FLabel><span className="fw-bold">28</span> Transport Property</FLabel>
                                <FLabel><span className="fw-bold">29</span> Government</FLabel>
                                <FLabel><span className="fw-bold">30</span> Ambulance</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">31</span> Police</FLabel>
                                <FLabel><span className="fw-bold">32</span> Public Utility</FLabel>
                                <FLabel><span className="fw-bold">33</span> Fire Truck</FLabel>
                                <FLabel><span className="fw-bold">34</span> Non-Transport Emergency Services Vehicle</FLabel>
                                <FLabel><span className="fw-bold">35</span> Towing - Incident Response</FLabel>
                                <FLabel><span className="fw-bold">36</span> Safety Service Patrols - Incident Response</FLabel>
                                <FLabel><span className="fw-bold">37</span> Other Incident Response</FLabel>
                                <FLabel><span className="fw-bold">88</span> Other</FLabel>
                                <FLabel><span className="fw-bold">99</span> Unknown</FLabel>
                            </FGrid.Column>
                        </FGrid.Row>
                    </FGrid>
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
