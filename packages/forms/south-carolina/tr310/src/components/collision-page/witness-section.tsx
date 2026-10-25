import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSectionCollection, IOptionValue, ISectionCollectionBinding, FBorder, OptionFieldModel, StringFieldModel, FFieldControl, FFieldSelect, FFormStackPanel, FLabel, FSection, FTextField } from "@forms/core";

import { WitnessSectionModel } from "../../models/collision-page/witness-section";
import { ITR310Service } from "../../services";

interface IWitnessSectionProps {
    /** Binds the three witness rows to the form controller, supplying each row's current values and applying changes back to the form. */
    readonly binding: ISectionCollectionBinding<WitnessSectionModel>;
}

/** The witness and property owner section of the TR-310: a fixed three rows, each its own section instance in a collection. */
export const WitnessSection = memo(function WitnessSection({ binding }: IWitnessSectionProps): React.JSX.Element {
    const tr310Service = useService<ITR310Service>(ITR310Service);
    const loadStateOptions = useCallback(() => tr310Service.getStateOptions(), [tr310Service]);

    const rows = useSectionCollection<WitnessSectionModel>(binding).getSections<WitnessSectionModel>().map((_, index) => binding.getSection(index));
    const headerSection = rows[0].get();

    return (
        <FSection>
            <FLabel fontSize="6" textAlignment="center"><span className="fw-bold">WITNESS (W) or PROPERTY OWNER (P)</span></FLabel>
            <FFormStackPanel direction="horizontal">
                <FBorder border="hidden" width={40}><FLabel textAlignment="center">{headerSection.get<StringFieldModel>(headerSection.type).label}</FLabel></FBorder>
                <FBorder border="hidden" width={100}><FLabel textAlignment="center">{headerSection.get<StringFieldModel>(headerSection.firstName).label}</FLabel></FBorder>
                <FBorder border="hidden" width={36}><FLabel textAlignment="center">{headerSection.get<StringFieldModel>(headerSection.middleInitial).label}</FLabel></FBorder>
                <FBorder border="hidden" width={100}><FLabel textAlignment="center">{headerSection.get<StringFieldModel>(headerSection.lastName).label}</FLabel></FBorder>
                <FBorder border="hidden" width={130}><FLabel textAlignment="center">{headerSection.get<StringFieldModel>(headerSection.address).label}</FLabel></FBorder>
                <FBorder border="hidden" width={100}><FLabel textAlignment="center">{headerSection.get<StringFieldModel>(headerSection.city).label}</FLabel></FBorder>
                <FBorder border="hidden" width={60}><FLabel textAlignment="center">{headerSection.get<OptionFieldModel>(headerSection.state).label}</FLabel></FBorder>
                <FBorder border="hidden" width={70}><FLabel textAlignment="center">{headerSection.get<StringFieldModel>(headerSection.zipCode).label}</FLabel></FBorder>
                <FBorder border="hidden" width={100}><FLabel textAlignment="center">{headerSection.get<StringFieldModel>(headerSection.telephone).label}</FLabel></FBorder>
                <FBorder border="hidden" width={90}><FLabel textAlignment="center">{headerSection.get<StringFieldModel>(headerSection.propertyDamageAmount).label}</FLabel></FBorder>
                <FBorder border="hidden" width={130}><FLabel textAlignment="center">{headerSection.get<StringFieldModel>(headerSection.propertyDamageDescription).label}</FLabel></FBorder>
            </FFormStackPanel>
            {rows.map((row, index) => {
                const section = row.get();
                const state = section.get<OptionFieldModel>(section.state);

                return (
                    <FFormStackPanel key={index} height={44} direction="horizontal">
                        <FTextField field={section.get<StringFieldModel>(section.type)} width={40} maxlength={1} showLabel={false} borderEdges={["top", "left"]} onChange={(value) => row.setValue(section.type, value)} />
                        <FTextField field={section.get<StringFieldModel>(section.firstName)} width={100} showLabel={false} borderEdges={["top", "left"]} onChange={(value) => row.setValue(section.firstName, value)} />
                        <FTextField field={section.get<StringFieldModel>(section.middleInitial)} width={36} maxlength={1} showLabel={false} borderEdges={["top", "left"]} onChange={(value) => row.setValue(section.middleInitial, value)} />
                        <FTextField field={section.get<StringFieldModel>(section.lastName)} width={100} showLabel={false} borderEdges={["top", "left"]} onChange={(value) => row.setValue(section.lastName, value)} />
                        <FTextField field={section.get<StringFieldModel>(section.address)} width={130} showLabel={false} borderEdges={["top", "left"]} onChange={(value) => row.setValue(section.address, value)} />
                        <FTextField field={section.get<StringFieldModel>(section.city)} width={100} showLabel={false} borderEdges={["top", "left"]} onChange={(value) => row.setValue(section.city, value)} />
                        <FFieldControl width={60} labelFor={state.id} borderEdges={["top", "left"]}>
                            <FFieldSelect
                                id={state.id}
                                disabled={!state.getIsEnabled()}
                                format="valueOnly"
                                issueSeverity={state.getIssueSeverity()}
                                options={loadStateOptions}
                                searchable
                                value={state.getValue()}
                                onChange={(value) => row.setValue(section.state, value as IOptionValue)}
                            />
                        </FFieldControl>
                        <FTextField field={section.get<StringFieldModel>(section.zipCode)} width={70} maxlength={10} showLabel={false} borderEdges={["top", "left"]} onChange={(value) => row.setValue(section.zipCode, value)} />
                        <FTextField field={section.get<StringFieldModel>(section.telephone)} width={100} showLabel={false} borderEdges={["top", "left"]} onChange={(value) => row.setValue(section.telephone, value)} />
                        <FTextField field={section.get<StringFieldModel>(section.propertyDamageAmount)} width={90} showLabel={false} borderEdges={["top", "left"]} onChange={(value) => row.setValue(section.propertyDamageAmount, value)} />
                        <FTextField field={section.get<StringFieldModel>(section.propertyDamageDescription)} width={130} showLabel={false} borderEdges={["top", "left", "right"]} onChange={(value) => row.setValue(section.propertyDamageDescription, value)} />
                    </FFormStackPanel>
                );
            })}
        </FSection>
    );
});
