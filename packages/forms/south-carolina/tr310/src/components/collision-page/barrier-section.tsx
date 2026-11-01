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
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getType()}
                            format="valueOnly"
                            load={loadBarrierOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.type, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NO BARRIER</FLabel>
                                    <FLabel><span className="fw-bold">01</span> CABLE</FLabel>
                                    <FLabel><span className="fw-bold">02</span> CONCRETE/JERSEY</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">03</span> EARTH EMBANKMENT</FLabel>
                                    <FLabel><span className="fw-bold">04</span> GUARDRAIL</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]} width={572}>
                    <FLabel textAlignment="center"><span className="fw-bold">Type of Intersection</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getIntersectionType()}
                            format="valueOnly"
                            load={loadIntersectionOptions}
                            showLabel={false}
                            height={44}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.intersectionType, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NOT AN INTERSECTION</FLabel>
                                    <FLabel><span className="fw-bold">01</span> T INTERSECTION</FLabel>
                                    <FLabel><span className="fw-bold">02</span> Y INTERSECTION</FLabel>
                                    <FLabel><span className="fw-bold">03</span> L INTERSECTION</FLabel>
                                    <FLabel><span className="fw-bold">04</span> FOUR LEG INTERSECTION</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">05</span> FIVE LEG OR MORE</FLabel>
                                    <FLabel><span className="fw-bold">06</span> ROUNDABOUT</FLabel>
                                    <FLabel><span className="fw-bold">07</span> TRAFFIC CIRCLE</FLabel>
                                    <FLabel><span className="fw-bold">88</span> OTHER INTERSECTION TYPE</FLabel>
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
