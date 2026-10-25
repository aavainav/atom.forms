import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { NarrativeHeaderSectionModel } from "../../models/narrative-page/narrative-header-section";

interface INarrativeHeaderSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<NarrativeHeaderSectionModel>;
}

/** Defines the narrative page's header. */
export const NarrativeHeaderSection = memo(function NarrativeHeaderSection({ binding }: INarrativeHeaderSectionProps): React.JSX.Element {
    const section = useSection<NarrativeHeaderSectionModel>(binding);

    return (
        <FSection>
            <FFormStackPanel height={44} direction="horizontal">
                <FTextField field={section.getInternalAgencyCode()} width={240} borderEdges={["top", "left"]} onChange={(value) => binding.setValue(section.internalAgencyCode, value)} />
                <FTextField field={section.getCrashReportNumber()} width={280} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.crashReportNumber, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
