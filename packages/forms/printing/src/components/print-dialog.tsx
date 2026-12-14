import React, { useState } from "react";
import { IPrintCopy, FBadge, PrintLayout } from "@forms/core";

import { IPrintRequest } from "../services";

interface IPrintDialogProps {
    /** The copies of the form that can be printed, in the order they are offered. */
    readonly copies: ReadonlyArray<IPrintCopy>;
    /** The copy and layout the dialog opens on. */
    readonly initial: IPrintRequest;
    /** Invoked with the copy and layout the user has chosen, each time either changes. */
    onChange: (request: IPrintRequest) => void;
}

/** The layouts offered, in the order they are listed. */
const layouts: ReadonlyArray<{ readonly layout: PrintLayout; readonly name: string; readonly description: string }> = [
    { layout: "top-down", name: "Top down", description: "Each page on its own sheet." },
    { layout: "side-by-side", name: "Side by side", description: "The pages beside one another on one sheet, scaled to fit." }
];

/** Defines the body of the print dialog, for choosing which copy of a form to print. */
export const PrintDialog = ({ copies, initial, onChange }: IPrintDialogProps): React.JSX.Element => {
    const [copyId, setCopyId] = useState(initial.copyId);
    const [layout, setLayout] = useState<PrintLayout>(initial.layout ?? "top-down");

    const selectLayout = (selected: PrintLayout): void => {
        setLayout(selected);
        onChange({ copyId, layout: selected });
    };

    const selectCopy = (copy: IPrintCopy): void => {
        // picking a copy takes its layout; changing the layout after applies to this print only
        const selected = copy.layout ?? "top-down";

        setCopyId(copy.id);
        setLayout(selected);
        onChange({ copyId: copy.id, layout: selected });
    };

    return (
        <>
            <fieldset className="mb-4">
                <legend className="fs-6 fw-bold">Copy</legend>
                {copies.map(copy => (
                    <div className="form-check mb-2" key={copy.id}>
                        <input
                            className="form-check-input"
                            type="radio"
                            name="print-copy"
                            id={`print-copy-${copy.id}`}
                            checked={copy.id === copyId}
                            onChange={() => selectCopy(copy)}
                        />
                        <label className="form-check-label" htmlFor={`print-copy-${copy.id}`}>
                            {copy.name}
                            {!!copy.redacts?.length && <> <FBadge>Redacted</FBadge></>}
                            {copy.description && <div className="text-secondary small">{copy.description}</div>}
                        </label>
                    </div>
                ))}
            </fieldset>
            <fieldset>
                <legend className="fs-6 fw-bold">Layout</legend>
                {layouts.map(option => (
                    <div className="form-check mb-2" key={option.layout}>
                        <input
                            className="form-check-input"
                            type="radio"
                            name="print-layout"
                            id={`print-layout-${option.layout}`}
                            checked={option.layout === layout}
                            onChange={() => selectLayout(option.layout)}
                        />
                        <label className="form-check-label" htmlFor={`print-layout-${option.layout}`}>
                            {option.name}
                            <div className="text-secondary small">{option.description}</div>
                        </label>
                    </div>
                ))}
            </fieldset>
        </>
    );
};
