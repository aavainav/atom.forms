import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, setOptionWithDependents } from "@forms/core";

import { VehicleSectionModel } from "../../models/citation-page/vehicle-section";
import { IGAUTCService } from "../../services";
import { NumberBox, SelectBox, TextBox, twoDigitBoxWidth } from "../fields";

interface IVehicleSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<VehicleSectionModel>;
}

/** Defines the vehicle boxes of Section I of the Georgia uniform traffic citation. */
export const VehicleSection = memo(function VehicleSection({ binding }: IVehicleSectionProps): React.JSX.Element {
    const section = useSection<VehicleSectionModel>(binding);
    const gaUtcService = useService<IGAUTCService>(IGAUTCService);

    const year = section.getYear();
    const make = section.getMake();
    const model = section.getModel();
    const color = section.getColor();
    const registrationNumber = section.getRegistrationNumber();
    const registrationYear = section.getRegistrationYear();
    const registrationState = section.getRegistrationState();

    const loadMakeOptions = useCallback(() => gaUtcService.getVehicleMakeOptions(), [gaUtcService]);
    const loadStateOptions = useCallback(() => gaUtcService.getStateOptions(), [gaUtcService]);

    // the make's code is the model box's `parentValue`, the whole of that dependency
    const makeCode = make.getValue().value;
    const loadModelOptions = useCallback(
        (parentValue?: string) => gaUtcService.getVehicleModelOptions(parentValue ?? ""),
        [gaUtcService]);

    // changing the make clears the model in the same update
    const setMake = setOptionWithDependents(binding, section.make, [section.model]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <NumberBox field={year} width={110} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.year, value)} />
                <SelectBox
                    field={make}
                    load={loadMakeOptions}
                    width={200}
                    borderEdges={["left", "top"]}
                    onChange={setMake}
                />
                <SelectBox
                    field={model}
                    load={loadModelOptions}
                    parentValue={makeCode}
                    width={200}
                    borderEdges={["left", "top"]}
                    onChange={(value) => binding.setValue(section.model, value)}
                />
                <div className="w-100"><TextBox field={color} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.color, value)} /></div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100"><TextBox field={registrationNumber} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.registrationNumber, value)} /></div>
                <TextBox field={registrationYear} width={twoDigitBoxWidth} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.registrationYear, value)} />
                <SelectBox
                    field={registrationState}
                    load={loadStateOptions}
                    format="valueOnly"
                    width={110}
                    borderEdges={["left", "top", "right"]}
                    onChange={(value) => binding.setValue(section.registrationState, value)}
                />
            </FFormStackPanel>
        </FSection>
    );
});
