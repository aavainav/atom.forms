import React, { memo } from "react";
import { useSection, ISectionBinding, FCheckboxField, FFormStackPanel, FNumberField, FSection, FTextField } from "@forms/core";

import { VehicleDetailSectionModel } from "../../models/detail-page/vehicle-detail-section";

interface IVehicleDetailSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<VehicleDetailSectionModel>;
}

/** Defines the vehicle detail section of the Oklahoma City parking violation form's detail page. */
export const VehicleDetailSection = memo(function VehicleDetailSection({ binding }: IVehicleDetailSectionProps): React.JSX.Element {
    const section = useSection<VehicleDetailSectionModel>(binding);
    const vin = section.getVin();
    const registrationExpires = section.getRegistrationExpires();
    const year = section.getYear();
    const type = section.getType();
    const color = section.getColor();
    const model = section.getModel();
    const noLicensePlate = section.getNoLicensePlate();

    return (
        <FSection binding={binding}>
            <div className="fw-bold mt-3">VEHICLE</div>
            <FFormStackPanel direction="horizontal">
                <FTextField field={vin} width={260} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.vin, value)} />
                <FTextField field={registrationExpires} type="date" width={170} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.registrationExpires, value)} />
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FNumberField field={year} width={110} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.year, value)} />
                <FTextField field={type} width={160} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.type, value)} />
                <FTextField field={color} width={160} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.color, value)} />
                <div className="w-100">
                    <FTextField field={model} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.model, value)} />
                </div>
            </FFormStackPanel>
            <div className="p-2">
                <FCheckboxField field={noLicensePlate} onChange={(checked) => binding.setValue(section.noLicensePlate, checked)} />
            </div>
        </FSection>
    );
});
