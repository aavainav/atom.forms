import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, IOptionValue, ISectionBinding, FFieldControl, FFieldSelect, FFormStackPanel, FSection, FSelectField, FTextField, setOptionWithDependents } from "@forms/core";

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
    const loadDamageExtentOptions = useCallback(() => tr310Service.getDamageExtentOptions(), [tr310Service]);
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
            <FFormStackPanel height={44} direction="horizontal">
                <FSelectField
                    format="valueOnly"
                    field={section.getStatus()}
                    label={section.getStatus().label}
                    load={loadStatusOptions}
                    width={120}
                    borderEdges={["top", "left"]}
                    onChange={(value) => binding.setValue(section.status, value)}
                />
                <FTextField field={section.getPlateNumber()} width={170} maxlength={8} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.plateNumber, value)} />
                <FFieldControl width={80} label={state.label} labelFor={state.id} borderEdges={["top", "left"]}>
                    <FFieldSelect
                        id={state.id}
                        disabled={!state.getIsEnabled()}
                        format="valueOnly"
                        issueSeverity={state.getIssueSeverity()}
                        options={loadStateOptions}
                        searchable
                        value={state.getValue()}
                        onChange={(value) => binding.setValue(section.state, value as IOptionValue)}
                    />
                </FFieldControl>
                <FTextField field={section.getPlateExpires()} width={100} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.plateExpires, value)} />
                <FTextField field={section.getIdentificationNumber()} width={230} maxlength={17} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.identificationNumber, value)} />
                <FSelectField
                    format="valueOnly"
                    field={section.getDamageExtent()}
                    label={section.getDamageExtent().label}
                    load={loadDamageExtentOptions}
                    width={150}
                    borderEdges={["top", "left", "right"]}
                    onChange={(value) => binding.setValue(section.damageExtent, value)}
                />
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
                <FFieldControl width={170} label={make.label} labelFor={make.id} borderEdges={["top", "left"]}>
                    <FFieldSelect
                        id={make.id}
                        disabled={!make.getIsEnabled()}
                        format="valueOnly"
                        issueSeverity={make.getIssueSeverity()}
                        options={loadMakeOptions}
                        searchable
                        value={make.getValue()}
                        onChange={(value) => setMake(value as IOptionValue)}
                    />
                </FFieldControl>
                <FFieldControl width={220} label={model.label} labelFor={model.id} borderEdges={["top", "left"]}>
                    <FFieldSelect
                        id={model.id}
                        parentValue={makeCode}
                        // shut until a make is chosen, which also defers the model list's load
                        disabled={!makeCode || !model.getIsEnabled()}
                        format="descriptionOnly"
                        issueSeverity={model.getIssueSeverity()}
                        options={loadModelOptions}
                        placeholder={makeCode ? undefined : "Select a make first"}
                        showPlaceholderWhenDisabled={model.getIsEnabled()}
                        searchable
                        value={model.getValue()}
                        onChange={(value) => binding.setValue(section.model, value as IOptionValue)}
                    />
                </FFieldControl>
                <FTextField field={section.getBodyType()} width={120} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.bodyType, value)} />
                <FTextField field={section.getOccupantCount()} width={110} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.occupantCount, value === "" ? null : Number(value))} />
            </FFormStackPanel>
        </FSection>
    );
});
