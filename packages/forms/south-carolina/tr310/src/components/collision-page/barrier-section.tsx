import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { BarrierSectionModel } from "../../models/collision-page/barrier-section";
import { ITR310Service } from "../../services";

interface IBarrierSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<BarrierSectionModel>;
}

/** Defines the barrier and intersection type section of the TR-310. */
export const BarrierSection = memo(function BarrierSection({ binding }: IBarrierSectionProps): React.JSX.Element {
    const section = useSection<BarrierSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadBarrierOptions = useCallback(() => tr310Service.getBarrierTypeOptions(), [tr310Service]);
    const loadIntersectionOptions = useCallback(() => tr310Service.getIntersectionTypeOptions(), [tr310Service]);

    return (
        <FSection>
            <FFormStackPanel direction="horizontal">
                <FBorder borderEdges={["top", "left"]} width={400}>
                    <FLabel textAlignment="center"><span className="fw-bold">Barrier Type</span></FLabel>
                    <FFormStackPanel direction="horizontal" height={86}>
                        <FSelectField
                            field={section.getType()}
                            format="valueOnly"
                            height={44}
                            load={loadBarrierOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.type, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> No Barrier</FLabel>
                                    <FLabel><span className="fw-bold">01</span> Cable</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Concrete/Jersey</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">03</span> Earth Embankment</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Guardrail</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]} width={572}>
                    <FLabel textAlignment="center"><span className="fw-bold">Type of Intersection</span></FLabel>
                    <FFormStackPanel direction="horizontal" height={86}>
                        <FSelectField
                            field={section.getIntersectionType()}
                            format="valueOnly"
                            height={44}
                            load={loadIntersectionOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.intersectionType, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> Not an Intersection</FLabel>
                                    <FLabel><span className="fw-bold">01</span> T Intersection</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Y Intersection</FLabel>
                                    <FLabel><span className="fw-bold">03</span> L Intersection</FLabel>
                                    <FLabel><span className="fw-bold">04</span> Four Leg Intersection</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">05</span> Five Leg or More</FLabel>
                                    <FLabel><span className="fw-bold">06</span> Roundabout</FLabel>
                                    <FLabel><span className="fw-bold">07</span> Traffic Circle</FLabel>
                                    <FLabel><span className="fw-bold">88</span> Other Intersection Type</FLabel>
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
