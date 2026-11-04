import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { TrafficwaySectionModel } from "../../models/collision-page/trafficway-section";
import { ITR310Service } from "../../services";

interface ITrafficwaySectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<TrafficwaySectionModel>;
}

/** Defines the trafficway section of the TR-310 - how the trafficway runs and how it is divided. */
export const TrafficwaySection = memo(function TrafficwaySection({ binding }: ITrafficwaySectionProps): React.JSX.Element {
    const section = useSection<TrafficwaySectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadDirectionOptions = useCallback(() => tr310Service.getTrafficwayDirectionOptions(), [tr310Service]);
    const loadDivisionOptions = useCallback(() => tr310Service.getTrafficwayDivisionOptions(), [tr310Service]);

    return (
        <FSection>
            <FFormStackPanel direction="horizontal" >
                <FBorder borderEdges={["top", "left"]} width={300}>
                    <FLabel textAlignment="center"><span className="fw-bold">Trafficway Direction</span></FLabel>
                    <FFormStackPanel direction="horizontal" height={60}>
                        <FSelectField
                            field={section.getDirection()}
                            format="valueOnly"
                            height={44}
                            load={loadDirectionOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.direction, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> One Way</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Two Way</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]} width={672}>
                    <FLabel textAlignment="center"><span className="fw-bold">Trafficway Divided</span></FLabel>
                    <FFormStackPanel direction="horizontal" height={60}>
                        <FSelectField
                            field={section.getDivided()}
                            format="valueOnly"
                            height={44}
                            load={loadDivisionOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.divided, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">01</span> Not Divided</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Not Divided, with Continuous Left Turn Lane</FLabel>
                                    <FLabel><span className="fw-bold">03</span> Divided, Flush Median (Greater than 4ft Wide)</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">04</span> Divided, Raised Median (Curbed)</FLabel>
                                    <FLabel><span className="fw-bold">05</span> Divided, Depressed Median</FLabel>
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
