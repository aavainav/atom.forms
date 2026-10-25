import React, { memo, useCallback } from "react";
import { useService } from "@common/react";
import { dateMask, useSectionCollection, ISectionCollectionBinding, FBorder, FFormStackPanel, FLabel, FSection, FSectionRow, FSelectField, FShowIn, FTextField } from "@forms/core";

import { PassengersSectionModel } from "../../models/person-page/passengers-section";
import { IDemoCrashService } from "../../services";

interface IPassengersSectionProps {
    /** Binds the passenger rows to the form controller, supplying each row's current values and applying changes back to the form. */
    readonly binding: ISectionCollectionBinding<PassengersSectionModel>;
}

/** The passengers riding with the person on the page, a row each. The form numbers a filled row, so its Person # and Unit # are closed. */
export const PassengersSection = memo(function PassengersSection({ binding }: IPassengersSectionProps): React.JSX.Element {
    const service = useService<IDemoCrashService>(IDemoCrashService);
    const loadInjuryOptions = useCallback(() => service.getInjuryStatusOptions(), [service]);

    const rows = useSectionCollection<PassengersSectionModel>(binding).getSections<PassengersSectionModel>().map((_, index) => binding.getSection(index));

    return (
        <FSection binding={binding}>
            {/* the section's title on a black band, as the paper form draws it */}
            <FShowIn layout="paper">
                <FBorder background="black" borderEdges={["top", "left", "right"]}>
                    <FLabel fontSize="6" padding={{ bottom: 2, top: 2 }} textAlignment="center" textColor="white"><span className="fw-bold">PASSENGERS</span></FLabel>
                </FBorder>
            </FShowIn>
            {rows.map((row, index) => {
                const section = row.get();
                // the last row closes the border
                const bottom = index === rows.length - 1 ? ["bottom" as const] : [];

                return (
                    <FSectionRow key={index} index={index}>
                        <FFormStackPanel height={44} direction="horizontal">
                            {/* numbered by the form, so nothing to fill in the wizard */}
                            <FShowIn layout="paper">
                                <FTextField field={section.getPersonNumber()} disabled width={90} borderEdges={["top", "left", ...bottom]} onChange={(value) => row.setValue(section.personNumber, value)} />
                                <FTextField field={section.getUnitNumber()} disabled width={90} borderEdges={["top", "left", ...bottom]} onChange={(value) => row.setValue(section.unitNumber, value)} />
                            </FShowIn>
                            <div className="w-100"><FTextField height={44} field={section.getFirstName()} borderEdges={["top", "left", ...bottom]} onChange={(value) => row.setValue(section.firstName, value)} /></div>
                            <div className="w-100"><FTextField height={44} field={section.getLastName()} borderEdges={["top", "left", ...bottom]} onChange={(value) => row.setValue(section.lastName, value)} /></div>
                            <FTextField field={section.getDateOfBirth()} mask={dateMask("yyyy-MM-dd")} width={150} borderEdges={["top", "left", ...bottom]} onChange={(value) => row.setValue(section.dateOfBirth, value)} />
                            <FTextField field={section.getSeatingPosition()} width={90} borderEdges={["top", "left", ...bottom]} onChange={(value) => row.setValue(section.seatingPosition, value)} />
                            <FSelectField field={section.getInjuryStatus()} load={loadInjuryOptions} width={220} borderEdges={["top", "left", "right", ...bottom]} onChange={(value) => row.setValue(section.injuryStatus, value)} />
                        </FFormStackPanel>
                    </FSectionRow>
                );
            })}
        </FSection>
    );
});
