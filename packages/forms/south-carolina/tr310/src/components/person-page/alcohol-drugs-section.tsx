import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FSelectField, FTextField } from "@forms/core";

import { AlcoholDrugsSectionModel } from "../../models/person-page/alcohol-drugs-section";
import { ITR310Service } from "../../services";

interface IAlcoholDrugsSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<AlcoholDrugsSectionModel>;
}

/** Defines the alcohol and drugs section of the TR-310 - what the officer suspected and what the tests found. */
export const AlcoholDrugsSection = memo(function AlcoholDrugsSection({ binding }: IAlcoholDrugsSectionProps): React.JSX.Element {
    const section = useSection<AlcoholDrugsSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const loadSuspectedOptions = useCallback(() => tr310Service.getSuspectedSubstanceUseOptions(), [tr310Service]);
    const loadTestStatusOptions = useCallback(() => tr310Service.getTestStatusOptions(), [tr310Service]);
    const loadAlcoholTypeOptions = useCallback(() => tr310Service.getAlcoholTestTypeOptions(), [tr310Service]);
    const loadDrugTypeOptions = useCallback(() => tr310Service.getDrugTestTypeOptions(), [tr310Service]);
    const loadDrugResultOptions = useCallback(() => tr310Service.getDrugTestResultOptions(), [tr310Service]);

    return (
        <FSection>
            <FBorder background="black" borderEdges={["top", "left", "right"]}>
                <FLabel fontSize="6" fontWeight="bold" textAlignment="center" textColor="white">ALCOHOL / DRUGS</FLabel>
            </FBorder>
            <FFormStackPanel height={44} direction="horizontal">
                <FSelectField
                    field={section.getSuspectedUse()}
                    borderEdges={["top", "left"]}
                    format="valueOnly"
                    label={section.getSuspectedUse().label}
                    load={loadSuspectedOptions}
                    width={130}
                    onChange={(value) => binding.setValue(section.suspectedUse, value)}
                />
                <FSelectField
                    field={section.getAlcoholTestStatus()}
                    borderEdges={["top", "left"]}
                    format="valueOnly"
                    label={section.getAlcoholTestStatus().label}
                    load={loadTestStatusOptions}
                    width={140}
                    onChange={(value) => binding.setValue(section.alcoholTestStatus, value)}
                />
                <FSelectField
                    field={section.getAlcoholTestType()}
                    borderEdges={["top", "left"]}
                    format="valueOnly"
                    label={section.getAlcoholTestType().label}
                    load={loadAlcoholTypeOptions}
                    width={130}
                    onChange={(value) => binding.setValue(section.alcoholTestType, value)}
                />
                <FTextField field={section.getBloodAlcoholContent()} width={90} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.bloodAlcoholContent, value)} />
                <FSelectField
                    field={section.getDrugTestStatus()}
                    borderEdges={["top", "left"]}
                    format="valueOnly"
                    label={section.getDrugTestStatus().label}
                    load={loadTestStatusOptions}
                    width={130}
                    onChange={(value) => binding.setValue(section.drugTestStatus, value)}
                />
                <FSelectField
                    field={section.getDrugTestType()}
                    borderEdges={["top", "left"]}
                    format="valueOnly"
                    label={section.getDrugTestType().label}
                    load={loadDrugTypeOptions}
                    width={120}
                    onChange={(value) => binding.setValue(section.drugTestType, value)}
                />
                <FSelectField
                    field={section.getDrugTestResult()}
                    borderEdges={["top", "left", "right"]}
                    format="valueOnly"
                    label={section.getDrugTestResult().label}
                    load={loadDrugResultOptions}
                    width={130}
                    onChange={(value) => binding.setValue(section.drugTestResult, value)}
                />
            </FFormStackPanel>
        </FSection>
    );
});
