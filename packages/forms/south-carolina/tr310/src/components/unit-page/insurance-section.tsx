import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { InsuranceSectionModel } from "../../models/unit-page/insurance-section";
import { ITR310Service } from "../../services";

interface IInsuranceSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<InsuranceSectionModel>;
}

/** Defines the insurance and towing section of the TR-310 unit page. */
export const InsuranceSection = memo(function InsuranceSection({ binding }: IInsuranceSectionProps): React.JSX.Element {
    const section = useSection<InsuranceSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadCdlOptions = useCallback(() => tr310Service.getCdlRequirementOptions(), [tr310Service]);
    const loadTowOptions = useCallback(() => tr310Service.getTowStatusOptions(), [tr310Service]);

    return (
        <FSection>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getCompany()} width={280} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.company, value)} />
                <FSelectField
                    field={section.getCdlRequired()}
                    borderEdges={["top", "left"]}
                    format="valueOnly"
                    label={section.getCdlRequired().label}
                    load={loadCdlOptions}
                    width={120}
                    onChange={(value) => binding.setValue(section.cdlRequired, value)}
                />
                <FSelectField
                    field={section.getTowed()}
                    borderEdges={["top", "left"]}
                    format="valueOnly"
                    label={section.getTowed().label}
                    load={loadTowOptions}
                    width={100}
                    onChange={(value) => binding.setValue(section.towed, value)}
                />
                <FTextField field={section.getTowedBy()} width={240} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.towedBy, value)} />
                <FTextField field={section.getEstimatedDamage()} width={120} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.estimatedDamage, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
