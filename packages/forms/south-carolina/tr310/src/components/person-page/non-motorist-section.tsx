import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { NonMotoristSectionModel } from "../../models/person-page/non-motorist-section";
import { ITR310Service } from "../../services";

interface INonMotoristSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<NonMotoristSectionModel>;
}

/** Defines the non-motorist section of the TR-310, which stands in for the driver fields when the page records one. */
export const NonMotoristSection = memo(function NonMotoristSection({ binding }: INonMotoristSectionProps): React.JSX.Element {
    const section = useSection<NonMotoristSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadUnitTypeOptions = useCallback(() => tr310Service.getNonMotoristUnitTypeOptions(), [tr310Service]);
    const loadDistractionOptions = useCallback(() => tr310Service.getNonMotoristDistractionOptions(), [tr310Service]);

    return (
        <FSection>
            <FFormStackPanel direction="horizontal">
                <FBorder borderEdges={["top", "left"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Non-Motorist Unit Type</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getUnitType()}
                            format="valueOnly"
                            load={loadUnitTypeOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.unitType, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">61</span> VEHICLE ON RAILS (TRAIN)</FLabel>
                                    <FLabel><span className="fw-bold">62</span> ANIMAL DRAWN VEHICLE</FLabel>
                                    <FLabel><span className="fw-bold">63</span> ANIMAL (RIDDEN)</FLabel>
                                    <FLabel><span className="fw-bold">64</span> PEDESTRIAN</FLabel>
                                    <FLabel><span className="fw-bold">65</span> OTHER PEDESTRIAN (WHEELCHAIR, SKATER, ETC.)</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">66</span> BICYCLIST</FLabel>
                                    <FLabel><span className="fw-bold">67</span> OTHER CYCLIST</FLabel>
                                    <FLabel><span className="fw-bold">68</span> PERSON IN OR ON BUILDING</FLabel>
                                    <FLabel><span className="fw-bold">69</span> UNKNOWN NON-MOTORIST</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
                <FBorder borderEdges={["top", "left", "right"]}>
                    <FLabel textAlignment="center"><span className="fw-bold">Non-Motorist Distraction</span></FLabel>
                    <FFormStackPanel direction="horizontal">
                        <FSelectField
                            field={section.getDistraction()}
                            format="valueOnly"
                            load={loadDistractionOptions}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            borderEdges={["top", "right"]}
                            onChange={(value) => binding.setValue(section.distraction, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> NOT DISTRACTED</FLabel>
                                    <FLabel><span className="fw-bold">01</span> MOBILE ELECTRONIC DEVICE RELATED</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">88</span> OTHER DISTRACTIONS</FLabel>
                                    <FLabel><span className="fw-bold">99</span> UNKNOWN IF DISTRACTED</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
        </FSection>
    );
});
