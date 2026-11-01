import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FSelectField } from "@forms/core";

import { VehicleSectionModel } from "../../models/unit-page/vehicle-section";
import { ITR310Service } from "../../services";

interface IExtentOfDamageSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<VehicleSectionModel>;
}

/** Defines the vehicle extent of damage section of the TR-310 unit page. */
export const ExtentOfDamageSection = memo(function ExtentOfDamageSection({ binding }: IExtentOfDamageSectionProps): React.JSX.Element {
    const section = useSection<VehicleSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadDamageExtentOptions = useCallback(() => tr310Service.getDamageExtentOptions(), [tr310Service]);

    return (
        <FSection>
            <FBorder borderEdges={["left", "top", "right"]} width={200}>
                <FLabel fontSize="6" fontWeight="bold">EXTENT OF DAMAGE</FLabel>
                <FFormStackPanel direction="horizontal">
                    <FSelectField
                        format="valueOnly"
                        field={section.getDamageExtent()}
                        label={section.getDamageExtent().label}
                        load={loadDamageExtentOptions}
                        height={44}
                        textAlignment="center"
                        width={44}
                        borderEdges={["top", "left", "right"]}
                        onChange={(value) => binding.setValue(section.damageExtent, value)}
                    />

                    <FFormStackPanel direction="vertical">
                        <FLabel fontSize="6" fontWeight="bold">00 No Damage</FLabel>
                        <FLabel fontSize="6" fontWeight="bold">01 Minor Damage</FLabel>
                        <FLabel fontSize="6" fontWeight="bold">02 Functional Damage</FLabel>
                        <FLabel fontSize="6" fontWeight="bold">03 Disabling Damage</FLabel>
                        <FLabel fontSize="6" fontWeight="bold">99 Unknown Vehicle Not At Scene</FLabel>
                    </FFormStackPanel>
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
