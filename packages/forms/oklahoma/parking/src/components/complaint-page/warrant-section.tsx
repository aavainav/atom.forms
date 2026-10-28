import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FCheckboxField, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { WarrantSectionModel } from "../../models/complaint-page/warrant-section";

interface IWarrantSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<WarrantSectionModel>;
}

/** Defines the warrant recommendation section of the Oklahoma City parking violation form's complaint page. */
export const WarrantSection = memo(function WarrantSection({ binding }: IWarrantSectionProps): React.JSX.Element {
    const section = useSection<WarrantSectionModel>(binding);
    const approved = section.getApproved();
    const counselor = section.getCounselor();

    return (
        <FSection binding={binding}>
            <FBorder border="visible">
                <p className="small mt-3 mb-3">I have examined the facts in this case and recommend that a warrant be issued.</p>
                <div className="p-2">
                    <FCheckboxField field={approved} onChange={(checked) => binding.setValue(section.approved, checked)} />
                </div>
                <FFormStackPanel direction="horizontal">
                    <div className="w-100">
                        <FTextField field={counselor} borderEdges={["top"]} onChange={(value) => binding.setValue(section.counselor, value)} />
                    </div>
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
