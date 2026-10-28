import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { ComplaintSectionModel } from "../../models/complaint-page/complaint-section";

interface IComplaintSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<ComplaintSectionModel>;
}

/** Defines the complaint section of the Oklahoma City parking violation form's complaint page. */
export const ComplaintSection = memo(function ComplaintSection({ binding }: IComplaintSectionProps): React.JSX.Element {
    const section = useSection<ComplaintSectionModel>(binding);
    const citationNumber = section.getCitationNumber();
    const counselor = section.getCounselor();
    const date = section.getDate();

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <FTextField field={citationNumber} width={260} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.citationNumber, value)} />
            </FFormStackPanel>
            <p className="small mt-3 mb-0">
                The within and foregoing Complaint on page one hereof which is herein included by reference, has been
                examined and there is probable cause for filing this information.
            </p>
            <p className="small mb-3">Municipal Counselor, Oklahoma City, Oklahoma</p>
            <FFormStackPanel direction="horizontal">
                <div className="w-100">
                    <FTextField field={counselor} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.counselor, value)} />
                </div>
                <FTextField field={date} type="date" width={160} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.date, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
