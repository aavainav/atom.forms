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
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadUnitTypeOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.unitType, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">61</span> Vehicle on Rails (Train)</FLabel>
                                    <FLabel><span className="fw-bold">62</span> Animal Drawn Vehicle</FLabel>
                                    <FLabel><span className="fw-bold">63</span> Animal (Ridden)</FLabel>
                                    <FLabel><span className="fw-bold">64</span> Pedestrian</FLabel>
                                    <FLabel><span className="fw-bold">65</span> Other Pedestrian (Wheelchair, Skater, Etc.)</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">66</span> Bicyclist</FLabel>
                                    <FLabel><span className="fw-bold">67</span> Other Cyclist</FLabel>
                                    <FLabel><span className="fw-bold">68</span> Person in or on Building</FLabel>
                                    <FLabel><span className="fw-bold">69</span> Unknown Non-Motorist</FLabel>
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
                            borderEdges={["top", "right"]}
                            format="valueOnly"
                            load={loadDistractionOptions}
                            margin={{ end: 8, start: 8 }}
                            showLabel={false}
                            textAlignment="center"
                            width={44}
                            onChange={(value) => binding.setValue(section.distraction, value)}
                        />
                        <FGrid type="fluid" gutters={false}>
                            <FGrid.Row>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">00</span> Not Distracted</FLabel>
                                    <FLabel><span className="fw-bold">01</span> Mobile Electronic Device Related</FLabel>
                                </FGrid.Column>
                                <FGrid.Column>
                                    <FLabel><span className="fw-bold">88</span> Other Distractions</FLabel>
                                    <FLabel><span className="fw-bold">99</span> Unknown If Distracted</FLabel>
                                </FGrid.Column>
                            </FGrid.Row>
                        </FGrid>
                    </FFormStackPanel>
                </FBorder>
            </FFormStackPanel>
        </FSection>
    );
});
