import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FNumberField, FSection, FSelectField, FTextField } from "@forms/core";

import { VehicleSectionModel } from "../../models/front-page/vehicle-section";
import { IS438CitationService } from "../../services";

interface IVehicleSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<VehicleSectionModel>;
}

/** Defines the vehicle section for the front page of the S438 citation form. */
export default memo(function VehicleSection({ binding }: IVehicleSectionProps): React.JSX.Element {
    const section = useSection<VehicleSectionModel>(binding);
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
        </FSection>
    );
});