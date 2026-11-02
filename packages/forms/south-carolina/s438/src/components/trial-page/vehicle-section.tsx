import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FCheckboxField, FFormStackPanel, FNumberField, FSection, FSelectField, FTextField } from "@forms/core";

import { TrialVehicleSectionModel } from "../../models/trial-page/vehicle-section";
import { IS438CitationService } from "../../services";

interface ITrialVehicleSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<TrialVehicleSectionModel>;
}

/** Defines the vehicle section for the trial page of the S438 citation form. */
export default memo(function TrialVehicleSection({ binding }: ITrialVehicleSectionProps): React.JSX.Element {
    const section = useSection<TrialVehicleSectionModel>(binding);
    const s438CitationService = useService<IS438CitationService>(IS438CitationService);

    const loadStateOptions = useCallback(() => s438CitationService.getStateOptions(), [s438CitationService]);
    const loadMakeOptions = useCallback(() => s438CitationService.getVehicleMakeOptions(), [s438CitationService]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getLicenseNumber()} width={147} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.licenseNumber, value)} />
                <FSelectField field={section.getLicenseState()} load={loadStateOptions} format="valueOnly" width={147} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.licenseState, value)} />
                <FSelectField field={section.getMake()} load={loadMakeOptions} format="valueOnly" width={147} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.make, value)} />
                <FNumberField field={section.getYear()} width={147} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.year, value)} />
            </FFormStackPanel>
            <FBorder width={588} height={44} borderEdges={["left", "top", "right"]} contentJustify="evenly">
                <FCheckboxField field={section.getHazardousMaterials()} onChange={(checked) => binding.setValue(section.hazardousMaterials, checked)} />
                <FCheckboxField field={section.getAuto()} onChange={(checked) => binding.setValue(section.auto, checked)} />
                <FCheckboxField field={section.getBicycle()} onChange={(checked) => binding.setValue(section.bicycle, checked)} />
                <FCheckboxField field={section.getMoped()} onChange={(checked) => binding.setValue(section.moped, checked)} />
                <FCheckboxField field={section.getMotorcycle()} onChange={(checked) => binding.setValue(section.motorcycle, checked)} />
                <FCheckboxField field={section.getCombination()} onChange={(checked) => binding.setValue(section.combination, checked)} />
                <FCheckboxField field={section.getPedestrian()} onChange={(checked) => binding.setValue(section.pedestrian, checked)} />
                <FCheckboxField field={section.getCommercial()} onChange={(checked) => binding.setValue(section.commercial, checked)} />
                <FCheckboxField field={section.getOther()} onChange={(checked) => binding.setValue(section.other, checked)} />
            </FBorder>
        </FSection>
    );
});
