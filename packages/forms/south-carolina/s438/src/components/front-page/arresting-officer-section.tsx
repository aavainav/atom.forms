import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { ArrestingOfficerSectionModel } from "../../models/front-page/arresting-officer-section";
import { s438DateMask, s438SccjaNumberMask } from "../../models/s438-formats";

interface IArrestingOfficerSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<ArrestingOfficerSectionModel>;
}

/** Defines the arresting officer section for the front page of the S438 citation form. */
export default memo(function ArrestingOfficerSection({ binding }: IArrestingOfficerSectionProps): React.JSX.Element {
    const section = useSection<ArrestingOfficerSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getOfficerName()} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.officerName, value)} />
                <FTextField field={section.getOfficerRank()} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.officerRank, value)} />
                <FTextField field={section.getSccjaOfficerNumber()} mask={s438SccjaNumberMask} width={196} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.sccjaOfficerNumber, value)} />
            </FFormStackPanel>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getBailDeposited()} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.bailDeposited, value)} />
                <FTextField field={section.getDateOfArrest()} mask={s438DateMask} width={196} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.dateOfArrest, value)} />
                <FTextField field={section.getBondAmountRequested()} width={196} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.bondAmountRequested, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
