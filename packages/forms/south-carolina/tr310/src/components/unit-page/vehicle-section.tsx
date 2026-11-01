import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FSelectField, FTextField, setOptionWithDependents } from "@forms/core";

import { VehicleSectionModel } from "../../models/unit-page/vehicle-section";
import { ITR310Service } from "../../services";

interface IVehicleSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<VehicleSectionModel>;
}

/** Defines the vehicle section of the TR-310 unit page - the plate, the VIN, and how badly the vehicle was damaged. */
export const VehicleSection = memo(function VehicleSection({ binding }: IVehicleSectionProps): React.JSX.Element {
    const section = useSection<VehicleSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const state = section.getState();
    const make = section.getMake();
    const model = section.getModel();

    const loadStatusOptions = useCallback(() => tr310Service.getUnitStatusOptions(), [tr310Service]);
    const loadHitAndRunOptions = useCallback(() => tr310Service.getYesNoOptions(), [tr310Service]);
    const loadStateOptions = useCallback(() => tr310Service.getStateOptions(), [tr310Service]);
    const loadMakeOptions = useCallback(() => tr310Service.getVehicleMakeOptions(), [tr310Service]);

    // the make's code is the model select's `parentValue`, the whole of that dependency
    const makeCode = make.getValue().value;
    const loadModelOptions = useCallback(
        (parentValue?: string) => tr310Service.getVehicleModelOptions(parentValue ?? ""),
        [tr310Service]);

    // changing the make clears the model in the same update
    const setMake = setOptionWithDependents(binding, section.make, [section.model]);

    return (
        <FSection>
            <FFormStackPanel height={54} direction="horizontal">
                <FBorder borderEdges={["top", "left"]}>
                    <FFormStackPanel direction="vertical">
                        <FLabel fontWeight="bold">1 In Transport</FLabel>
                        <FLabel fontWeight="bold">2 Parked MV</FLabel>
                        <FLabel fontWeight="bold">3 Working Vehicle/Equipment</FLabel>
                        <FLabel fontWeight="bold">9 Unknown</FLabel>
                    </FFormStackPanel>
                    <FSelectField
                        format="valueOnly"
                        field={section.getStatus()}
                        label={section.getStatus().label}
                        load={loadStatusOptions}
                        height={44}
                        textAlignment="center"
                        width={44}
                        onChange={(value) => binding.setValue(section.status, value)}
                    />
                </FBorder>
                <FTextField field={section.getPlateNumber()} width={170} maxlength={8} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.plateNumber, value)} />
                <FSelectField field={state} format="valueOnly" load={loadStateOptions} width={80} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.state, value)} />
                <FTextField field={section.getPlateExpires()} width={100} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.plateExpires, value)} />
                <FTextField field={section.getIdentificationNumber()} width={230} maxlength={17} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.identificationNumber, value)} />
                
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FSelectField
                    format="valueOnly"
                    field={section.getHitAndRun()}
                    label={section.getHitAndRun().label}
                    load={loadHitAndRunOptions}
                    width={100}
                    borderEdges={["top", "left"]}
                    onChange={(value) => binding.setValue(section.hitAndRun, value)}
                />
                <FTextField field={section.getYear()} width={80} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.year, value === "" ? null : Number(value))} />
                <FSelectField field={make} format="valueOnly" load={loadMakeOptions} width={170} borderEdges={["top", "left"]} onChange={setMake} />
                <FSelectField
                    field={model}
                    parentValue={makeCode}
                    // shut until a make is chosen, which also defers the model list's load
                    disabled={!makeCode}
                    format="descriptionOnly"
                    load={loadModelOptions}
                    placeholder={makeCode ? undefined : "Select a make first"}
                    showPlaceholderWhenDisabled={model.getIsEnabled()}
                    width={220}
                    borderEdges={["top", "left"]}
                    onChange={(value) => binding.setValue(section.model, value)}
                />
                <FTextField field={section.getBodyType()} width={120} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.bodyType, value)} />
                <FTextField field={section.getOccupantCount()} width={110} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.occupantCount, value === "" ? null : Number(value))} />
            </FFormStackPanel>
        </FSection>
    );
});
