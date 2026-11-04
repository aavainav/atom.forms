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
                        field={section.getMostHarmful()}
                        borderEdges={["top", "right"]}
                        format="valueOnly"
                        label={section.getMostHarmful().label}
                        load={load}
                        width={180}
                        onChange={(value) => binding.setValue(section.mostHarmful, value)}
                    />
                    <FLabel fontSize="6"><span className="fw-bold">Sequence of Events</span></FLabel>
                    {sequence.map(({ field, definition, label }) => (
                        <FSelectField
                            key={field.id}
                            field={field}
                            borderEdges={["top", "left"]}
                            format="valueOnly"
                            label={label}
                            load={load}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(definition, value)}
                        />
                    ))}
                </FFormStackPanel>
                <FGrid type="fluid" gutters={false}>
                    <FGrid.Row>
                        <FGrid.Column>
                            <FLabel><span className="fw-bold">01</span> Cross Centerline</FLabel>
                            <FLabel><span className="fw-bold">02</span> Cross Median</FLabel>
                            <FLabel><span className="fw-bold">03</span> End Departure (T-Intersection, Dead-End)</FLabel>
                            <FLabel><span className="fw-bold">04</span> Downhill Runaway</FLabel>
                            <FLabel><span className="fw-bold">05</span> Equipment Failure</FLabel>
                            <FLabel><span className="fw-bold">06</span> Ran Off Road Left</FLabel>
                            <FLabel><span className="fw-bold">07</span> Ran Off Road Right</FLabel>
                            <FLabel><span className="fw-bold">08</span> Reentering Roadway</FLabel>
                            <FLabel><span className="fw-bold">09</span> Separation of Units</FLabel>
                            <FLabel><span className="fw-bold">10</span> Other Non-Harmful Event</FLabel>
                            <FLabel><span className="fw-bold">11</span> Cargo/Equip Loss or Shift</FLabel>
                            <FLabel><span className="fw-bold">12</span> Fell/Jumped from MV</FLabel>
                            <FLabel><span className="fw-bold">13</span> Fire/Explosion</FLabel>
                            <FLabel><span className="fw-bold">14</span> Immersion</FLabel>
                            <FLabel><span className="fw-bold">15</span> Jackknife</FLabel>
                        </FGrid.Column>
                        <FGrid.Column>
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
                            <FLabel><span className="fw-bold">26</span> Pedestrian</FLabel>
                            <FLabel><span className="fw-bold">27</span> Other Non-Motorist</FLabel>
                            <FLabel><span className="fw-bold">28</span> Railway Vehicle</FLabel>
                            <FLabel><span className="fw-bold">29</span> Strikes Object at Rest from MV in Transport</FLabel>
                            <FLabel><span className="fw-bold">30</span> Struck by Falling, Shifting Cargo, or Anything Set in Motion by MV</FLabel>
                        </FGrid.Column>
                        <FGrid.Column>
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
                            <FLabel><span className="fw-bold">48</span> Ditch</FLabel>
                            <FLabel><span className="fw-bold">49</span> Embankment</FLabel>
                            <FLabel><span className="fw-bold">50</span> Fence</FLabel>
                            <FLabel><span className="fw-bold">51</span> Guardrail End</FLabel>
                        </FGrid.Column>
                        <FGrid.Column>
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
            </FBorder>
        </FSection>
    );
});
