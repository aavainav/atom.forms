import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, setOptionWithDependents, ISectionBinding, FFormStackPanel, FNumberField, FSection, FSelectField, FTextField } from "@forms/core";

import { VehicleSectionModel } from "../../models/complaint-page/vehicle-section";
import { IOKTrafficService } from "../../services";
import { YesNoBox } from "../fields";

interface IVehicleSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<VehicleSectionModel>;
}

/** Defines the vehicle section of the Oklahoma City traffic citation form's complaint page. */
export const VehicleSection = memo(function VehicleSection({ binding }: IVehicleSectionProps): React.JSX.Element {
    const section = useSection<VehicleSectionModel>(binding);
    const okTrafficService = useService<IOKTrafficService>(IOKTrafficService);

    const year = section.getYear();
    const make = section.getMake();
    const model = section.getModel();
    const style = section.getStyle();
    const color = section.getColor();
    const vin = section.getVin();
    const tag = section.getTag();
    const tagState = section.getTagState();
    const registrationExpires = section.getRegistrationExpires();
    const commercialVehicle = section.getCommercialVehicle();
    const hazardousMaterials = section.getHazardousMaterials();

    const loadMakeOptions = useCallback(() => okTrafficService.getVehicleMakeOptions(), [okTrafficService]);
    const loadStateOptions = useCallback(() => okTrafficService.getStateOptions(), [okTrafficService]);
    const loadYesNoOptions = useCallback(() => okTrafficService.getYesNoOptions(), [okTrafficService]);

    // the make's code is the model box's `parentValue`, the whole of that dependency
    const makeCode = make.getValue().value;
    const loadModelOptions = useCallback(
        (parentValue?: string) => okTrafficService.getVehicleModelOptions(parentValue ?? ""),
        [okTrafficService]);

    // changing the make clears the model in the same update
    const setMake = setOptionWithDependents(binding, section.make, [section.model]);

    return (
        <FSection binding={binding}>
            <div className="text-center fw-bold mt-3">VEHICLE INFORMATION</div>
            <FFormStackPanel direction="horizontal">
                <FNumberField field={year} width={110} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.year, value)} />
                <FSelectField
                    field={make}
                    load={loadMakeOptions}
                    width={200}
                    borderEdges={["left", "top"]}
                    onChange={setMake}
                />
                <FSelectField
                    field={model}
                    load={loadModelOptions}
                    parentValue={makeCode}
                    width={200}
                    borderEdges={["left", "top", "right"]}
                    onChange={(value) => binding.setValue(section.model, value)}
                />
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FTextField field={style} width={160} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.style, value)} />
                <FTextField field={color} width={160} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.color, value)} />
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><FTextField field={vin} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.vin, value)} /></div>
                <FTextField field={tag} width={160} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.tag, value)} />
                <FSelectField
                    field={tagState}
                    load={loadStateOptions}
                    format="valueOnly"
                    width={110}
                    borderEdges={["left", "top", "right"]}
                    onChange={(value) => binding.setValue(section.tagState, value)}
                />
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <FTextField field={registrationExpires} type="date" width={170} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.registrationExpires, value)} />
                <YesNoBox field={commercialVehicle} load={loadYesNoOptions} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.commercialVehicle, value)} />
                <YesNoBox field={hazardousMaterials} load={loadYesNoOptions} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.hazardousMaterials, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
