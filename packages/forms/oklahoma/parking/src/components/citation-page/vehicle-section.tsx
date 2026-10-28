import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { VehicleSectionModel } from "../../models/citation-page/vehicle-section";
import { IOKParkingService } from "../../services";

interface IVehicleSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<VehicleSectionModel>;
}

/** Defines the vehicle section of the Oklahoma City parking violation form's citation page. */
export const VehicleSection = memo(function VehicleSection({ binding }: IVehicleSectionProps): React.JSX.Element {
    const section = useSection<VehicleSectionModel>(binding);
    const okParkingService = useService<IOKParkingService>(IOKParkingService);

    const licenseNumber = section.getLicenseNumber();
    const make = section.getMake();
    const meterNumber = section.getMeterNumber();

    const loadMakeOptions = useCallback(() => okParkingService.getVehicleMakeOptions(), [okParkingService]);

    return (
        <FSection binding={binding}>
            <div className="text-center fw-bold mt-3">Vehicle License Number</div>
            <FFormStackPanel direction="horizontal">
                <div className="w-100">
                    <FTextField field={licenseNumber} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.licenseNumber, value)} />
                </div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FSelectField field={make} load={loadMakeOptions} width={220} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.make, value)} />
                <FTextField field={meterNumber} width={160} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.meterNumber, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
