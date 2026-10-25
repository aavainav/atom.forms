import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FLabel, FSection, FShowIn, FTextAreaField } from "@forms/core";

import { NarrativeSectionModel } from "../../models/narrative-page/narrative-section";

interface INarrativeSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<NarrativeSectionModel>;
}

/** The officer's account of the collision. */
export const NarrativeSection = memo(function NarrativeSection({ binding }: INarrativeSectionProps): React.JSX.Element {
    const section = useSection<NarrativeSectionModel>(binding);

    return (
        <FSection binding={binding}>
            <FShowIn layout="paper">
                <FLabel fontSize="4"><span className="fw-bold">NARRATIVE</span></FLabel>
            </FShowIn>
            <FFormStackPanel direction="vertical">
                <FTextAreaField field={section.getText()} showLabel={false} height={200} rows={8} borderEdges={["top", "left", "right"]} onChange={(value) => binding.setValue(section.text, value)} />
            </FFormStackPanel>
        </FSection>
    );
});
