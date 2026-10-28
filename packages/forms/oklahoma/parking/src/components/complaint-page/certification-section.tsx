import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { CertificationSectionModel } from "../../models/complaint-page/certification-section";

interface ICertificationSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<CertificationSectionModel>;
}

/** Defines the clerk's certification section of the Oklahoma City parking violation form's complaint page. */
export const CertificationSection = memo(function CertificationSection({ binding }: ICertificationSectionProps): React.JSX.Element {
    const section = useSection<CertificationSectionModel>(binding);
    const clerkSignature = section.getClerkSignature();
    const date = section.getDate();

    return (
        <FSection binding={binding}>
            <p className="small mt-4 mb-3">I CERTIFY THAT THIS IS A TRUE AND CORRECT COPY OF THE UPDATED RECORD.</p>
            <FFormStackPanel direction="horizontal">
                <div className="w-100">
                    <FTextField field={clerkSignature} borderEdges={["left", "top"]} onChange={(value) => binding.setValue(section.clerkSignature, value)} />
                </div>
                <FTextField field={date} type="date" width={160} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.date, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
