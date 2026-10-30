import React, { memo } from "react";
import { useSection, IExternalEditorController, ISectionBinding, FBorder, FExternalField, FFormStackPanel, FLabel, FSection } from "@forms/core";

import { DiagramSectionModel } from "../../models/narrative-page/diagram-section";

interface IDiagramSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<DiagramSectionModel>;
    /** Opens the host's diagram editor. */
    readonly controller: IExternalEditorController;
}

/** The diagram section of the TR-310: the picture a third-party diagram editor made, which opens that editor while it can be changed. */
export const DiagramSection = memo(function DiagramSection({ binding, controller }: IDiagramSectionProps): React.JSX.Element {
    const section = useSection<DiagramSectionModel>(binding);

    return (
        <FSection>
            <FBorder background="black" borderEdges={["top", "left", "right"]}>
                <FLabel fontSize="6" fontWeight="bold" textAlignment="center" textColor="white">DIAGRAM</FLabel>
            </FBorder>
            <FBorder borderEdges={["top", "left", "right"]}>
                <FFormStackPanel direction="vertical">
                    <FExternalField
                        border="hidden"
                        controller={controller}
                        emptyText="No diagram. Click to draw."
                        field={section.getContent()}
                        height={320}
                        kind="diagram"
                        showLabel={false}
                        onChange={content => binding.setValue(section.content, content, { kind: "external-edited", vendor: content.vendor })} />
                        <div className="px-2 py-1">
                            <small className="fw-bold">
                                NOTICE &ndash; THE TR-310 IS FOR STATISTICAL REPORTING PURPOSES ONLY AND IS A REFLECTION OF THE OFFICER'S BEST KNOWLEDGE,
                                OPINION, AND BELIEF COVERING THE COLLISION BUT NO WARRANT IS MADE AS TO THE FACTUAL ACCURACY THEREOF.
                            </small>
                        </div>
                </FFormStackPanel>
            </FBorder>
        </FSection>
    );
});
