import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { useSection, ISectionBinding, FBorder, FFormStackPanel, FSection, FSelectField, FTextField } from "@forms/core";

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
                <FBorder borderEdges={["top", "left"]}>
                    <FFormStackPanel direction="horizontal">
                        <FTextField field={section.getFirstName()} width={239} maxlength={50} border="hidden" onChange={(value) => binding.setValue(section.firstName, value)} />
                        <FTextField field={section.getMiddleName()} width={53} maxlength={1} border="hidden" onChange={(value) => binding.setValue(section.middleName, value)} />
                        <FTextField field={section.getLastName()} width={239} maxlength={50} border="hidden" onChange={(value) => binding.setValue(section.lastName, value)} />
                    </FFormStackPanel>
                </FBorder>
                <FTextField field={section.getPhoneNumber()} width={160} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.phoneNumber, value)} />
                <FSelectField
                    format="valueOnly"
                    field={section.getContributedTo()}
                    label={section.getContributedTo().label}
                    load={loadYesNoOptions}
                    width={140}
                    borderEdges={["top", "left"]}
                    onChange={(value) => binding.setValue(section.contributedTo, value)}
                />
                <FTextField field={section.getDateOfBirth()} width={140} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.dateOfBirth, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FBorder borderEdges={["top", "left"]}>
                    <FFormStackPanel direction="horizontal">
                        <FTextField field={section.getAddress()} width={391} border="hidden" onChange={(value) => binding.setValue(section.address, value)} />
                        <FTextField field={section.getCity()} width={200} border="hidden" onChange={(value) => binding.setValue(section.city, value)} />
                        <FSelectField field={state} format="valueOnly" load={loadStateOptions} width={80} border="hidden" onChange={(value) => binding.setValue(section.state, value)} />
                        <FTextField field={section.getZipCode()} width={120} maxlength={10} border="hidden" onChange={(value) => binding.setValue(section.zipCode, value)} />
                    </FFormStackPanel>
                </FBorder>
                <FSelectField
                    format="valueOnly"
                    field={section.getSex()}
                    label={section.getSex().label}
                    load={loadGenderOptions}
                    width={80}
                    borderEdges={["top", "left"]}
                    onChange={(value) => binding.setValue(section.sex, value)}
                />
                <FTextField field={section.getRace()} width={100} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.race, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
