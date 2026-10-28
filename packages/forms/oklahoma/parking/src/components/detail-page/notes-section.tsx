import React, { memo } from "react";
import { useSection, ISectionBinding, FFieldControl, FFieldInput, FFormStackPanel, FSection } from "@forms/core";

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
                    <FFieldControl height={80} label={officerNotes.label} labelFor={officerNotes.id} borderEdges={["left", "top", "right"]}>
                        <FFieldInput
                            id={officerNotes.id}
                            disabled={!officerNotes.getIsEnabled()}
                            issueSeverity={officerNotes.getIssueSeverity()}
                            value={officerNotes.getValue()}
                            onChange={(value) => binding.setValue(section.officerNotes, value)}
                        />
                    </FFieldControl>
                </div>
            </FFormStackPanel>
            <FFormStackPanel direction="horizontal">
                <div className="w-100">
                    <FFieldControl height={80} label={offenseNotes.label} labelFor={offenseNotes.id} borderEdges={["left", "top", "right", "bottom"]}>
                        <FFieldInput
                            id={offenseNotes.id}
                            disabled={!offenseNotes.getIsEnabled()}
                            issueSeverity={offenseNotes.getIssueSeverity()}
                            value={offenseNotes.getValue()}
                            onChange={(value) => binding.setValue(section.offenseNotes, value)}
                        />
                    </FFieldControl>
                </div>
            </FFormStackPanel>
        </FSection>
    );
});
