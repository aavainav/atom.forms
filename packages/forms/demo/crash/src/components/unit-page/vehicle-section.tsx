import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FFormStackPanel, FNumberField, FSection, FSelectField, FTextField } from "@forms/core";

import { VehicleSectionModel } from "../../models/unit-page/vehicle-section";
import { IDemoCrashService } from "../../services";

interface IVehicleSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<VehicleSectionModel>;
}

/** The vehicle the unit is; the model box hangs off the make. The last row of the page, so it closes the border. */
export const VehicleSection = memo(function VehicleSection({ binding }: IVehicleSectionProps): React.JSX.Element {
    const section = useSection<VehicleSectionModel>(binding);
    const service = useService<IDemoCrashService>(IDemoCrashService);

    const model = section.getModel();
    const makeCode = section.getMake().getValue().value;

    const loadMakeOptions = useCallback(() => service.getVehicleMakeOptions(), [service]);
    const loadModelOptions = useCallback((parentValue?: string) => service.getVehicleModelOptions(parentValue ?? ""), [service]);
    const loadStateOptions = useCallback(() => service.getStateOptions(), [service]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <FNumberField field={section.getYear()} width={90} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.year, value)} />
                <div className="w-100"><FSelectField height={44} field={section.getMake()} load={loadMakeOptions} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.make, value)} /></div>
                <FSelectField
                    field={model}
                    load={loadModelOptions}
                    // closed in the model until a make is picked, which also defers the model list's load
                    parentValue={makeCode}
                    placeholder={makeCode ? undefined : "Select a make first"}
                    width={260}
                    borderEdges={["top", "left", "bottom"]}
                    onChange={(value) => binding.setValue(section.model, value)}
                />
                <FTextField field={section.getPlate()} width={180} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.plate, value)} />
                <FSelectField field={section.getPlateState()} format="valueOnly" load={loadStateOptions} width={100} borderEdges={["top", "left", "right", "bottom"]} onChange={(value) => binding.setValue(section.plateState, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
