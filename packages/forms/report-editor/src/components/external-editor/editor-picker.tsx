import React, { useState } from "react";
import { FListGroup, FListGroupItem } from "@forms/core";

import { IExternalEditor } from "../../services/external-editor";

interface IEditorPickerProps {
    /** The editors that could start the drawing, in the order they are listed. */
    readonly editors: ReadonlyArray<IExternalEditor>;
    /** What is picked to begin with. */
    readonly selected: IExternalEditor;

    /** Invoked with the editor picked. */
    onChange: (editor: IExternalEditor) => void;
}

/** Lists the editors that could start a new drawing, for the officer to pick one. */
export function EditorPicker({ editors, selected, onChange }: IEditorPickerProps): React.JSX.Element {
    const [picked, setPicked] = useState(selected);

    return (
        <FListGroup>
            {editors.map(editor => (
                <FListGroupItem
                    key={editor.vendor}
                    id={`external-editor-${editor.vendor}`}
                    active={editor === picked}
                    onClick={() => {
                        setPicked(editor);
                        onChange(editor);
                    }}>
                    {editor.title}
                </FListGroupItem>
            ))}
        </FListGroup>
    );
}
