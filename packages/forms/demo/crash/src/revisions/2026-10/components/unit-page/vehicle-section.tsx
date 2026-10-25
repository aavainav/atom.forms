import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { setOptionWithDependents, useSection, ISectionBinding, FFormStackPanel, FNumberField, FSection, FSelectField, FTextField } from "@forms/core";
import { IValueListService } from "@forms/value-lists";

import { IDemoCrashService } from "../../../../services";
import { VehicleSectionModel } from "../../models/unit-page/vehicle-section";
import { DemoCrashValueListId } from "../../value-lists";

interface IVehicleSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<VehicleSectionModel>;
}

/** The vehicle on Rev. 10/2026; the model box hangs off the make, and the plate type closes the row and the border. */
export const VehicleSection = memo(function VehicleSection({ binding }: IVehicleSectionProps): React.JSX.Element {
    const section = useSection<VehicleSectionModel>(binding);
    const service = useService<IDemoCrashService>(IDemoCrashService);
    const valueLists = useService<IValueListService>(IValueListService);

    const model = section.getModel();
    const makeCode = section.getMake().getValue().value;

    const loadMakeOptions = useCallback(() => service.getVehicleMakeOptions(), [service]);
    const loadModelOptions = useCallback((parentValue?: string) => service.getVehicleModelOptions(parentValue ?? ""), [service]);
    // the plate type list is the edition's own, so it is read straight from the lists, leaving the base service as it is
    const loadPlateTypeOptions = useCallback(async () => [...await valueLists.getOptions(DemoCrashValueListId.plateType)], [valueLists]);

    // changing the make clears the model in the same update
    const setMake = setOptionWithDependents(binding, section.make, [section.model]);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <FNumberField field={section.getYear()} width={90} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.year, value)} />
                <div className="w-100"><FSelectField height={44} field={section.getMake()} load={loadMakeOptions} borderEdges={["top", "left", "bottom"]} onChange={setMake} /></div>
                <FSelectField
                    field={model}
                    load={loadModelOptions}
                    parentValue={makeCode}
                    // shut until a make is picked, which also defers the model list's load
                    disabled={!makeCode}
                    placeholder={makeCode ? undefined : "Select a make first"}
                    showPlaceholderWhenDisabled={model.getIsEnabled()}
                    width={260}
                    borderEdges={["top", "left", "bottom"]}
                    onChange={(value) => binding.setValue(section.model, value)}
                />
                <FTextField field={section.getPlate()} width={180} borderEdges={["top", "left", "bottom"]} onChange={(value) => binding.setValue(section.plate, value)} />
                <FSelectField field={section.getPlateType()} load={loadPlateTypeOptions} width={180} borderEdges={["top", "left", "right", "bottom"]} onChange={(value) => binding.setValue(section.plateType, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
