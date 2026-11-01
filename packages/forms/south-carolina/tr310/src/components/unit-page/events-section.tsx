import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { EventsSectionModel } from "../../models/unit-page/events-section";
import { ITR310Service } from "../../services";

interface IEventsSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<EventsSectionModel>;
}

/** Defines the most harmful event and sequence of events section of the TR-310 unit page; all five boxes share one printed legend. */
export const EventsSection = memo(function EventsSection({ binding }: IEventsSectionProps): React.JSX.Element {
    const section = useSection<EventsSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const load = useCallback(() => tr310Service.getSequenceOfEventsOptions(), [tr310Service]);

    const sequence = [
        { field: section.getSequenceFirst(), definition: section.sequenceFirst, label: "1st" },
        { field: section.getSequenceSecond(), definition: section.sequenceSecond, label: "2nd" },
        { field: section.getSequenceThird(), definition: section.sequenceThird, label: "3rd" },
        { field: section.getSequenceFourth(), definition: section.sequenceFourth, label: "4th" }
    ];

    return (
        <FSection>
            <FBorder borderEdges={["top", "left", "right"]}>
                <FFormStackPanel height={44} direction="horizontal">
                    <FSelectField
                        format="valueOnly"
                        field={section.getMostHarmful()}
                        label={section.getMostHarmful().label}
                        load={load}
                        width={180}
                        borderEdges={["top", "right"]}
                        onChange={(value) => binding.setValue(section.mostHarmful, value)}
                    />
                    <FLabel fontSize="6"><span className="fw-bold">Sequence of Events</span></FLabel>
                    {sequence.map(({ field, definition, label }) => (
                        <FSelectField
                            format="valueOnly"
                            textAlignment="center"
                            width={44}
                            key={field.id}
                            field={field}
                            label={label}
                            load={load}
                            borderEdges={["top", "left"]}
                            onChange={(value) => binding.setValue(definition, value)}
                        />
                    ))}
                </FFormStackPanel>
                <FGrid type="fluid" gutters={false}>
                    <FGrid.Row>
                        <FGrid.Column>
                            <FLabel><span className="fw-bold">01</span> CROSS CENTERLINE</FLabel>
                            <FLabel><span className="fw-bold">02</span> CROSS MEDIAN</FLabel>
                            <FLabel><span className="fw-bold">03</span> END DEPARTURE (T-INTERSECTION, DEAD-END)</FLabel>
                            <FLabel><span className="fw-bold">04</span> DOWNHILL RUNAWAY</FLabel>
                            <FLabel><span className="fw-bold">05</span> EQUIPMENT FAILURE</FLabel>
                            <FLabel><span className="fw-bold">06</span> RAN OFF ROAD LEFT</FLabel>
                            <FLabel><span className="fw-bold">07</span> RAN OFF ROAD RIGHT</FLabel>
                            <FLabel><span className="fw-bold">08</span> REENTERING ROADWAY</FLabel>
                            <FLabel><span className="fw-bold">09</span> SEPARATION OF UNITS</FLabel>
                            <FLabel><span className="fw-bold">10</span> OTHER NON-HARMFUL EVENT</FLabel>
                            <FLabel><span className="fw-bold">11</span> CARGO/EQUIP LOSS OR SHIFT</FLabel>
                            <FLabel><span className="fw-bold">12</span> FELL/JUMPED FROM MV</FLabel>
                            <FLabel><span className="fw-bold">13</span> FIRE/EXPLOSION</FLabel>
                            <FLabel><span className="fw-bold">14</span> IMMERSION</FLabel>
                            <FLabel><span className="fw-bold">15</span> JACKKNIFE</FLabel>
                        </FGrid.Column>
                        <FGrid.Column>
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
                            <FLabel><span className="fw-bold">26</span> PEDESTRIAN</FLabel>
                            <FLabel><span className="fw-bold">27</span> OTHER NON-MOTORIST</FLabel>
                            <FLabel><span className="fw-bold">28</span> RAILWAY VEHICLE</FLabel>
                            <FLabel><span className="fw-bold">29</span> STRIKES OBJECT AT REST FROM MV IN TRANSPORT</FLabel>
                            <FLabel><span className="fw-bold">30</span> STRUCK BY FALLING, SHIFTING CARGO, OR ANYTHING SET IN MOTION BY MV</FLabel>
                        </FGrid.Column>
                        <FGrid.Column>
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
                            <FLabel><span className="fw-bold">48</span> DITCH</FLabel>
                            <FLabel><span className="fw-bold">49</span> EMBANKMENT</FLabel>
                            <FLabel><span className="fw-bold">50</span> FENCE</FLabel>
                            <FLabel><span className="fw-bold">51</span> GUARDRAIL END</FLabel>
                        </FGrid.Column>
                        <FGrid.Column>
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
            </FBorder>
        </FSection>
    );
});
