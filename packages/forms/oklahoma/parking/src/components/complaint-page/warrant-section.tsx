import React, { memo } from "react";
import { useSection, ISectionBinding, FBorder, FFieldCheckbox, FFieldControl, FFieldInput, FFormStackPanel, FSection } from "@forms/core";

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
                    <FFieldCheckbox
                        id={approved.id}
                        label={approved.label}
                        checked={approved.getValue() as boolean}
                        disabled={!approved.getIsEnabled()}
                        issueSeverity={approved.getIssueSeverity()}
                        onChange={(checked) => binding.setValue(section.approved, checked)}
                    />
                </div>
                <FFormStackPanel direction="horizontal">
                    <div className="w-100">
                        <FFieldControl label={counselor.label} labelFor={counselor.id} borderEdges={["top"]}>
                            <FFieldInput
                                id={counselor.id}
                                disabled={!counselor.getIsEnabled()}
                                issueSeverity={counselor.getIssueSeverity()}
                                value={counselor.getValue()}
                                onChange={(value) => binding.setValue(section.counselor, value)}
                            />
                        </FFieldControl>
                    </div>
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
