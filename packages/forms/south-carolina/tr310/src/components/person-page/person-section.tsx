import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, IOptionValue, ISectionBinding, FFieldControl, FFieldSelect, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

import { PersonSectionModel } from "../../models/person-page/person-section";
import { ITR310Service } from "../../services";

interface IPersonSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<PersonSectionModel>;
}

/** Defines the person section of the TR-310 - the driver or non-motorist the page records, and where they live. */
export const PersonSection = memo(function PersonSection({ binding }: IPersonSectionProps): React.JSX.Element {
    const section = useSection<PersonSectionModel>(binding);
    const tr310Service = useService<ITR310Service>(ITR310Service);

    const state = section.getState();

    const loadStateOptions = useCallback(() => tr310Service.getStateOptions(), [tr310Service]);
    const loadYesNoOptions = useCallback(() => tr310Service.getYesNoOptions(), [tr310Service]);
    const loadGenderOptions = useCallback(() => tr310Service.getGenderOptions(), [tr310Service]);

    return (
        <FSection>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getFirstName()} width={180} maxlength={50} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.firstName, value)} />
                <FTextField field={section.getMiddleName()} width={54} maxlength={1} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.middleName, value)} />
                <FTextField field={section.getLastName()} width={180} maxlength={50} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.lastName, value)} />
                <FTextField field={section.getPhoneNumber()} width={140} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.phoneNumber, value)} />
                <FSelectField
                    format="valueOnly"
                    field={section.getContributedTo()}
                    label={section.getContributedTo().label}
                    load={loadYesNoOptions}
                    width={120}
                    borderEdges={["top", "left"]}
                    onChange={(value) => binding.setValue(section.contributedTo, value)}
                />
                <FTextField field={section.getDateOfBirth()} width={120} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.dateOfBirth, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getAddress()} width={300} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.address, value)} />
                <FTextField field={section.getCity()} width={160} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.city, value)} />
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
                <FTextField field={section.getZipCode()} width={100} maxlength={10} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.zipCode, value)} />
                <FSelectField
                    format="valueOnly"
                    field={section.getSex()}
                    label={section.getSex().label}
                    load={loadGenderOptions}
                    width={70}
                    borderEdges={["top", "left"]}
                    onChange={(value) => binding.setValue(section.sex, value)}
                />
                <FTextField field={section.getRace()} width={70} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.race, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
