import React, { memo } from "react";
import { useSection, IExternalEditorController, ISectionBinding, FExternalField, FBorder, FFormStackPanel, FLabel, FSection, FShowIn } from "@forms/core";

import { DiagramSectionModel } from "../../models/narrative-page/diagram-section";

interface IDiagramSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<DiagramSectionModel>;
    /** Opens the host's diagram editor. */
    readonly controller: IExternalEditorController;
}

/** The diagram of the collision, drawn in whichever third-party editor the host offers. */
export const DiagramSection = memo(function DiagramSection({ binding, controller }: IDiagramSectionProps): React.JSX.Element {
    const section = useSection<DiagramSectionModel>(binding);

    return (
        <FSection binding={binding}>
            {/* the section's title on a black band, as the paper form draws it */}
            <FShowIn layout="paper">
                <FBorder background="black" borderEdges={["top", "left", "right"]}>
                    <FLabel fontSize="6" padding={{ bottom: 2, top: 2 }} textAlignment="center" textColor="white"><span className="fw-bold">DIAGRAM</span></FLabel>
                </FBorder>
            </FShowIn>
            <FFormStackPanel direction="vertical">
                <FExternalField
                    borderEdges={["top", "left", "right", "bottom"]}
                    controller={controller}
                    emptyText="No diagram. Click to draw."
                    field={section.getContent()}
                    height={320}
                    kind="diagram"
                    showLabel={false}
                    onChange={content => binding.setValue(section.content, content, { kind: "external-edited", vendor: content.vendor })} />
            </FFormStackPanel>
        </FSection>
    );
});
