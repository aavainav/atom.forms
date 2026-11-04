import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FGrid, FLabel, FSection, FSelectField } from "@forms/core";

import { SafetyEquipmentSectionModel } from "../../models/person-page/safety-equipment-section";
import { ITR310Service } from "../../services";

interface ISafetyEquipmentSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<SafetyEquipmentSectionModel>;
}

/** Defines the safety equipment section of the TR-310; every box takes the same yes/no/unknown/not-applicable answer, so one legend serves all six. */
export const SafetyEquipmentSection = memo(function SafetyEquipmentSection({ binding }: ISafetyEquipmentSectionProps): React.JSX.Element {
    const section = useSection<SafetyEquipmentSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const load = useCallback(() => tr310Service.getSafetyEquipmentUseOptions(), [tr310Service]);

    const boxes = [
        { field: section.getHelmetUse(), definition: section.helmetUse },
        { field: section.getProtectivePadsUse(), definition: section.protectivePadsUse },
        { field: section.getOtherProtectiveUse(), definition: section.otherProtectiveUse },
        { field: section.getReflectiveClothingUse(), definition: section.reflectiveClothingUse },
        { field: section.getLightingUse(), definition: section.lightingUse },
        { field: section.getOtherPreventativeUse(), definition: section.otherPreventativeUse }
    ];

    return (
        <FSection>
            <FBorder borderEdges={["top", "left", "right"]}>
                <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">Safety Equipment-SE</span></FLabel>
                <FFormStackPanel direction="horizontal">
                    <FGrid type="fluid" gutters={false}>
                        <FGrid.Row>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">Y</span> Yes</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">N</span> No</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">U</span> Unknown</FLabel>
                            </FGrid.Column>
                            <FGrid.Column>
                                <FLabel><span className="fw-bold">7</span> Not Applicable</FLabel>
                            </FGrid.Column>
                        </FGrid.Row>
                    </FGrid>
                </FFormStackPanel>
                {/* six boxes with labels this long do not fit across a 1024px page, so they run three to a row */}
                {[boxes.slice(0, 3), boxes.slice(3)].map((row, index) => (
                    <FFormStackPanel key={index} height={44} direction="horizontal">
                        {row.map(({ field, definition }) => (
                            <FSelectField
                                format="valueOnly"
                                key={field.id}
                                field={field}
                                label={field.label}
                                load={load}
                                width={320}
                                borderEdges={["top", "left"]}
                                onChange={(value) => binding.setValue(definition, value)}
                            />
                        ))}
                    </FFormStackPanel>
                ))}
            </FBorder>
        </FSection>
    );
});
