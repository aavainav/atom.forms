import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { setOptionWithDependents, useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FNumberField, FSection, FSelectField, FShowIn, FTextField } from "@forms/core";

import { VehicleSectionModel } from "../../models/citation-page/vehicle-section";
import { IDemoCitationService } from "../../services";

interface IVehicleSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<VehicleSectionModel>;
}

/** The vehicle driven, shared by every citation page; the model box hangs off the make. */
export const VehicleSection = memo(function VehicleSection({ binding }: IVehicleSectionProps): React.JSX.Element {
    const section = useSection<VehicleSectionModel>(binding);
    const service = useService<IDemoCitationService>(IDemoCitationService);

    const model = section.getModel();
    const makeCode = section.getMake().getValue().value;

    const loadMakeOptions = useCallback(() => service.getVehicleMakeOptions(), [service]);
    const loadModelOptions = useCallback((parentValue?: string) => service.getVehicleModelOptions(parentValue ?? ""), [service]);
    const loadStateOptions = useCallback(() => service.getStateOptions(), [service]);

    // changing the make clears the model in the same update
    const setMake = setOptionWithDependents(binding, section.make, [section.model]);

    return (
        <FSection binding={binding}>
            {/* the section's title on a black band, as the paper form draws it */}
            <FShowIn layout="paper">
                <FBorder background="black" borderEdges={["top", "left", "right"]}>
                    <FLabel fontSize="6" padding={{ bottom: 2, top: 2 }} textAlignment="center" textColor="white"><span className="fw-bold">VEHICLE</span></FLabel>
                </FBorder>
            </FShowIn>
            <FFormStackPanel height={44} direction="horizontal">
                <FNumberField field={section.getYear()} width={70} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.year, value)} />
                <div className="w-100"><FSelectField height={44} field={section.getMake()} load={loadMakeOptions} borderEdges={["top", "left"]} onChange={setMake} /></div>
                <FSelectField
                    field={model}
                    load={loadModelOptions}
                    parentValue={makeCode}
                    // shut until a make is picked, which also defers the model list's load
                    disabled={!makeCode}
                    placeholder={makeCode ? undefined : "Select a make first"}
                    showPlaceholderWhenDisabled={model.getIsEnabled()}
                    width={170}
                    borderEdges={["top", "left"]}
                    onChange={(value) => binding.setValue(section.model, value)}
                />
                <FTextField field={section.getPlate()} width={110} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.plate, value)} />
                <FSelectField field={section.getPlateState()} format="valueOnly" load={loadStateOptions} width={80} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.plateState, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
