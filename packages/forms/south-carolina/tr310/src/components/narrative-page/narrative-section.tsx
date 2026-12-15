import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextAreaField } from "@forms/core";

import { NarrativeSectionModel } from "../../models/narrative-page/narrative-section";

interface INarrativeSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<NarrativeSectionModel>;
}

/** Defines the narrative section of the TR-310 - the officer's account of the collision and the notes explaining an amendment. */
export const NarrativeSection = memo(function NarrativeSection({ binding }: INarrativeSectionProps): React.JSX.Element {
    const section = useSection<NarrativeSectionModel>(binding);

    return (
        <FSection>
            <FFormStackPanel direction="vertical">
                <FTextAreaField field={section.getText()} height={340} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.text, value)} />
                <FTextAreaField field={section.getAmendedOrCorrectedNotes()} height={90} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.amendedOrCorrectedNotes, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
