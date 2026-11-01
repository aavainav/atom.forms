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
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">First Harmful Event</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getFirst()}
                            format="valueOnly"
                            load={loadEventOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.first, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NONE LISTED</FLabel>
                                    <FLabel><span className="fw-bold">11</span> CARGO/EQUIP LOSS OR SHIFT</FLabel>
                                    <FLabel><span className="fw-bold">12</span> FELL/JUMPED FROM MV</FLabel>
                                    <FLabel><span className="fw-bold">13</span> FIRE/EXPLOSION</FLabel>
                                    <FLabel><span className="fw-bold">14</span> IMMERSION</FLabel>
                                    <FLabel><span className="fw-bold">15</span> JACKKNIFE</FLabel>
                                    <FLabel><span className="fw-bold">16</span> OVERTURN/ROLLOVER</FLabel>
                                    <FLabel><span className="fw-bold">17</span> THROWN OR FALLING OBJECT</FLabel>
                                    <FLabel><span className="fw-bold">18</span> SPILL (TWO WHEEL VEHICLE)</FLabel>
                                    <FLabel><span className="fw-bold">19</span> OTHER NON-COLLISION</FLabel>
                                    <FLabel><span className="fw-bold">20</span> ANIMAL (DEER ONLY)</FLabel>
                                    <FLabel><span className="fw-bold">21</span> ANIMAL (NOT DEER)</FLabel>
                                    <FLabel><span className="fw-bold">22</span> MOVING MOTOR VEHICLE</FLabel>
                                    <FLabel><span className="fw-bold">23</span> STOPPED MOTOR VEHICLE</FLabel>
                                    <FLabel><span className="fw-bold">24</span> MOTOR VEHICLE (PARKED)</FLabel>
                                    <FLabel><span className="fw-bold">25</span> PEDALCYCLE</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">26</span> PEDESTRIAN</FLabel>
                                    <FLabel><span className="fw-bold">27</span> OTHER NON-MOTORIST</FLabel>
                                    <FLabel><span className="fw-bold">28</span> RAILWAY VEHICLE</FLabel>
                                    <FLabel><span className="fw-bold">29</span> STRIKES OBJECT AT REST FROM MV IN TRANSPORT</FLabel>
                                    <FLabel><span className="fw-bold">30</span> STRUCK BY FALLING, SHIFTING CARGO, OR ANYTHING SET IN MOTION BY MV</FLabel>
                                    <FLabel><span className="fw-bold">31</span> CONSTRUCTION EQUIPMENT WORK ZONE</FLabel>
                                    <FLabel><span className="fw-bold">32</span> FARM EQUIPMENT</FLabel>
                                    <FLabel><span className="fw-bold">39</span> OTHER MOVABLE OBJECT</FLabel>
                                    <FLabel><span className="fw-bold">40</span> BRIDGE OVERHEAD STRUCTURE</FLabel>
                                    <FLabel><span className="fw-bold">41</span> BRIDGE PIER OR ABUTMENT</FLabel>
                                    <FLabel><span className="fw-bold">42</span> BRIDGE RAIL</FLabel>
                                    <FLabel><span className="fw-bold">43</span> CABLE BARRIER</FLabel>
                                    <FLabel><span className="fw-bold">44</span> CONCRETE TRAFFIC BARRIER</FLabel>
                                    <FLabel><span className="fw-bold">45</span> OTHER TRAFFIC BARRIER</FLabel>
                                    <FLabel><span className="fw-bold">46</span> CULVERT</FLabel>
                                    <FLabel><span className="fw-bold">47</span> CURB</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">48</span> DITCH</FLabel>
                                    <FLabel><span className="fw-bold">49</span> EMBANKMENT</FLabel>
                                    <FLabel><span className="fw-bold">50</span> FENCE</FLabel>
                                    <FLabel><span className="fw-bold">51</span> GUARDRAIL END</FLabel>
                                    <FLabel><span className="fw-bold">52</span> GUARDRAIL FACE</FLabel>
                                    <FLabel><span className="fw-bold">53</span> IMPACT ATTENUATOR/CRASH CUSHION</FLabel>
                                    <FLabel><span className="fw-bold">54</span> MAILBOX</FLabel>
                                    <FLabel><span className="fw-bold">55</span> HIGH TRAFFIC SIGN POST</FLabel>
                                    <FLabel><span className="fw-bold">56</span> TRAFFIC SIGNAL SUPPORT</FLabel>
                                    <FLabel><span className="fw-bold">57</span> TREE</FLabel>
                                    <FLabel><span className="fw-bold">58</span> LIGHT LUMINAIRE SUPPORT</FLabel>
                                    <FLabel><span className="fw-bold">59</span> UTILITY POLE</FLabel>
                                    <FLabel><span className="fw-bold">60</span> OTHER POST, POLE, SUPPORT, ETC.</FLabel>
                                    <FLabel><span className="fw-bold">61</span> OTHER (WALL, BLDG, TUNNEL, ETC.)</FLabel>
                                    <FLabel><span className="fw-bold">62</span> FIRE HYDRANT</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER UNKNOWN FIXED OBJECT</FLabel>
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
                            load={loadLocationOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.location, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> GORE</FLabel>
                                    <FLabel><span className="fw-bold">02</span> SEPARATOR</FLabel>
                                    <FLabel><span className="fw-bold">03</span> MEDIAN</FLabel>
                                    <FLabel><span className="fw-bold">04</span> ROADSIDE</FLabel>
                                    <FLabel><span className="fw-bold">05</span> ROADWAY</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">06</span> SIDEWALK</FLabel>
                                    <FLabel><span className="fw-bold">09</span> IN PARKING LANE OR ZONE</FLabel>
                                    <FLabel><span className="fw-bold">10</span> OUTSIDE TRAFFICWAY</FLabel>
                                    <FLabel><span className="fw-bold">11</span> OFF ROADWAY, UNKNOWN LOCATION</FLabel>
                                    <FLabel><span className="fw-bold">12</span> ON SHOULDER, LEFT SIDE</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">13</span> ON SHOULDER, RIGHT SIDE</FLabel>
                                    <FLabel><span className="fw-bold">14</span> PEDESTRIAN REFUGE ISLAND OR TRAFFIC ISLAND</FLabel>
                                    <FLabel><span className="fw-bold">15</span> CONTINUOUS LEFT TURN LANE</FLabel>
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
