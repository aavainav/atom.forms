import React, { useEffect, useRef } from "react";
import { IExternalContent } from "@forms/core";

import { IExternalEditor, IExternalEditorSession } from "../../services/external-editor";

interface IExternalEditorSurfaceProps {
    /** What the field holds now, for the editor to open. */
    readonly current?: IExternalContent;
    /** The external editor. */
    readonly editor: IExternalEditor;

    /** Invoked once the editor has mounted and can be saved. */
    onReady: (session: IExternalEditorSession) => void;
}

/** The empty element a third-party editor mounts into; it is torn down with the modal, saved or not. */
export function ExternalEditorSurface({ current, editor, onReady }: IExternalEditorSurfaceProps): React.JSX.Element {
    const container = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let session: IExternalEditorSession | undefined;
        let isCurrent = true;

        void editor.mount(container.current!, current).then(mounted => {
            // closed before it finished mounting
            if (!isCurrent) {
                mounted.dispose();
                return;
            }

            session = mounted;
            onReady(mounted);
        });

        return () => {
            isCurrent = false;
            session?.dispose();
        };
    }, [current, editor, onReady]);

    return <div ref={container} className="f-external-editor" />;
}
