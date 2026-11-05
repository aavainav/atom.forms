import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { HarmfulEventSectionModel } from "../../models/collision-page/harmful-event-section";
import { ITR310Service } from "../../services";

interface IHarmfulEventSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<HarmfulEventSectionModel>;
}

/** Defines the first harmful event section of the TR-310 - what first caused injury or damage, and where on the trafficway it happened. */
export const HarmfulEventSection = memo(function HarmfulEventSection({ binding }: IHarmfulEventSectionProps): React.JSX.Element {
    const section = useSection<HarmfulEventSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadEventOptions = useCallback(() => tr310Service.getFirstHarmfulEventOptions(), [tr310Service]);
    const loadLocationOptions = useCallback(() => tr310Service.getFirstHarmfulEventLocationOptions(), [tr310Service]);

    return (
        <FSection>
            <FFormStackPanel direction="horizontal">
                <FBorder borderEdges={["top", "left"]} width={600}>
                    <FLabel textAlignment="center"><span className="fw-bold">First Harmful Event</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getFirst()}
                            format="valueOnly"
                            height={44}
                            load={loadEventOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.first, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> None Listed</FLabel>
                                    <FLabel><span className="fw-bold">11</span> Cargo/Equip Loss or Shift</FLabel>
                                    <FLabel><span className="fw-bold">12</span> Fell/Jumped from MV</FLabel>
                                    <FLabel><span className="fw-bold">13</span> Fire/Explosion</FLabel>
                                    <FLabel><span className="fw-bold">14</span> Immersion</FLabel>
                                    <FLabel><span className="fw-bold">15</span> Jackknife</FLabel>
                                    <FLabel><span className="fw-bold">16</span> Overturn/Rollover</FLabel>
                                    <FLabel><span className="fw-bold">17</span> Thrown or Falling Object</FLabel>
                                    <FLabel><span className="fw-bold">18</span> Spill (Two Wheel Vehicle)</FLabel>
                                    <FLabel><span className="fw-bold">19</span> Other Non-Collision</FLabel>
                                    <FLabel><span className="fw-bold">20</span> Animal (Deer Only)</FLabel>
                                    <FLabel><span className="fw-bold">21</span> Animal (Not Deer)</FLabel>
                                    <FLabel><span className="fw-bold">22</span> Moving Motor Vehicle</FLabel>
                                    <FLabel><span className="fw-bold">23</span> Stopped Motor Vehicle</FLabel>
                                    <FLabel><span className="fw-bold">24</span> Motor Vehicle (Parked)</FLabel>
                                    <FLabel><span className="fw-bold">25</span> Pedalcycle</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">26</span> Pedestrian</FLabel>
                                    <FLabel><span className="fw-bold">27</span> Other Non-Motorist</FLabel>
                                    <FLabel><span className="fw-bold">28</span> Railway Vehicle</FLabel>
                                    <FLabel><span className="fw-bold">29</span> Strikes Object at Rest from MV in Transport</FLabel>
                                    <FLabel><span className="fw-bold">30</span> Struck by Falling, Shifting Cargo, or Anything Set in Motion by MV</FLabel>
                                    <FLabel><span className="fw-bold">31</span> Construction Equipment Work Zone</FLabel>
                                    <FLabel><span className="fw-bold">32</span> Farm Equipment</FLabel>
                                    <FLabel><span className="fw-bold">39</span> Other Movable Object</FLabel>
                                    <FLabel><span className="fw-bold">40</span> Bridge Overhead Structure</FLabel>
                                    <FLabel><span className="fw-bold">41</span> Bridge Pier or Abutment</FLabel>
                                    <FLabel><span className="fw-bold">42</span> Bridge Rail</FLabel>
                                    <FLabel><span className="fw-bold">43</span> Cable Barrier</FLabel>
                                    <FLabel><span className="fw-bold">44</span> Concrete Traffic Barrier</FLabel>
                                    <FLabel><span className="fw-bold">45</span> Other Traffic Barrier</FLabel>
                                    <FLabel><span className="fw-bold">46</span> Culvert</FLabel>
                                    <FLabel><span className="fw-bold">47</span> Curb</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">48</span> Ditch</FLabel>
                                    <FLabel><span className="fw-bold">49</span> Embankment</FLabel>
                                    <FLabel><span className="fw-bold">50</span> Fence</FLabel>
                                    <FLabel><span className="fw-bold">51</span> Guardrail End</FLabel>
                                    <FLabel><span className="fw-bold">52</span> Guardrail Face</FLabel>
                                    <FLabel><span className="fw-bold">53</span> Impact Attenuator/Crash Cushion</FLabel>
                                    <FLabel><span className="fw-bold">54</span> Mailbox</FLabel>
                                    <FLabel><span className="fw-bold">55</span> High Traffic Sign Post</FLabel>
                                    <FLabel><span className="fw-bold">56</span> Traffic Signal Support</FLabel>
                                    <FLabel><span className="fw-bold">57</span> Tree</FLabel>
                                    <FLabel><span className="fw-bold">58</span> Light Luminaire Support</FLabel>
                                    <FLabel><span className="fw-bold">59</span> Utility Pole</FLabel>
                                    <FLabel><span className="fw-bold">60</span> Other Post, Pole, Support, Etc.</FLabel>
                                    <FLabel><span className="fw-bold">61</span> Other (Wall, Bldg, Tunnel, Etc.)</FLabel>
                                    <FLabel><span className="fw-bold">62</span> Fire Hydrant</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other Unknown Fixed Object</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">First Harmful Event Location</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getLocation()}
                            format="valueOnly"
                            height={44}
                            load={loadLocationOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.location, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> Gore</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Separator</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Median</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Roadside</FLabel>
                                    <FLabel><span className="fw-bold">05</span> Roadway</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">06</span> Sidewalk</FLabel>
                                    <FLabel><span className="fw-bold">09</span> In Parking Lane or Zone</FLabel>
                                    <FLabel><span className="fw-bold">10</span> Outside Trafficway</FLabel>
                                    <FLabel><span className="fw-bold">11</span> Off Roadway, Unknown Location</FLabel>
                                    <FLabel><span className="fw-bold">12</span> On Shoulder, Left Side</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">13</span> On Shoulder, Right Side</FLabel>
                                    <FLabel><span className="fw-bold">14</span> Pedestrian Refuge Island or Traffic Island</FLabel>
                                    <FLabel><span className="fw-bold">15</span> Continuous Left Turn Lane</FLabel>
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
