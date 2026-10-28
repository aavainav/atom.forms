import React, { memo } from "react";
import { useSection, ISectionBinding, FFormStackPanel, FSection, FTextField } from "@forms/core";

import { NotesSectionModel } from "../../models/detail-page/notes-section";

interface INotesSectionProps {
    /** Binds this section to the form controller, supplying its current values and applying changes back to the form. */
    readonly binding: ISectionBinding<NotesSectionModel>;
}

/** Defines the notes section of the Oklahoma City parking violation form's detail page. */
export const NotesSection = memo(function NotesSection({ binding }: INotesSectionProps): React.JSX.Element {
    const section = useSection<NotesSectionModel>(binding);
    const officerNotes = section.getOfficerNotes();
    const offenseNotes = section.getOffenseNotes();

    return (
        <FSection binding={binding}>
            <FFormStackPanel direction="horizontal">
                <div className="w-100">
                    <FTextField field={officerNotes} height={80} borderEdges={["left", "top", "right"]} onChange={(value) => binding.setValue(section.officerNotes, value)} />
                </div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100">
                    <FTextField field={offenseNotes} height={80} borderEdges={["left", "top", "right", "bottom"]} onChange={(value) => binding.setValue(section.offenseNotes, value)} />
                </div>
            </FFormStackPanel>
        </FSection>
    );
});
