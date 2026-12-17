import React, { useRef } from "react";

import { PageChangeBlockedError } from "../../controllers/form-controller";
import { usePageScale } from "../../hooks/use-page-scale";
import { FormType, PageChangeBlocker } from "../../models/form";
import { buildClasses } from "../../utils/class-names";

import { FButton } from "../button";
import { FIcon } from "../icon";
import { FTooltip } from "../tooltip";
import { FWatermark } from "../watermark";

interface IFPageProps {
    /** Why a page can't be added, which closes the add button and shows on it; it is open when left out. */
    readonly addPageDisabledReason?: string;
    /** Why the page can't be deleted, which closes the delete button and shows on it; it is open when left out. */
    readonly deletePageDisabledReason?: string;
    /** The type of form that is being rendered. */
    readonly formType: FormType;
    /** The content stamped diagonally across the page, from its top left corner to its bottom right; when omitted the page carries no watermark. */
    readonly watermark?: React.ReactNode;
     /** Invoked when adding a new page to the form. */
    onAddPage?: () => void;
    /** Invoked when deleting a page from the form. */
    onDeletePage?: () => void;
}

function getPageClassNames(formType: FormType): Array<string> {
    /** The page class for each form type. A type with no entry, renders as an "f-page--none" page. */
    const pageTypesByFormType: Partial<Record<FormType, string>> = {
        citation: "f-page--citation",
        crash: "f-page--crash",
        warning: "f-page--warning"
    };

    return ["f-page", pageTypesByFormType[formType] ?? "f-page--none", "border", "mb-3"];
}

/** What a closed add or remove button says, by why the form closed it; the paper and wizard layouts both read it. */
export const pageChangeReasons: Record<PageChangeBlocker, string> = {
    atLimit: "No more of these pages can be added",
    firstPage: "The first page can't be removed",
    locked: "These pages are locked"
};

/** What a page change failure is to the user: the form's reason for a blocked one, the failure's own words otherwise, or that it couldn't be done. */
export function describePageChangeFailure(error: unknown, action: "added" | "removed"): string {
    if (error instanceof PageChangeBlockedError) {
        return pageChangeReasons[error.blocker];
    }

    return error instanceof Error && error.message ? error.message : `The page could not be ${action}.`;
}

/** A button closed for a reason, which a tooltip shows; a disabled button raises no mouse events, so the tooltip wraps it. */
export function withReason(button: React.JSX.Element, reason?: string): React.JSX.Element {
    return reason ? <FTooltip title={reason} placement="top"><span className="d-inline-block">{button}</span></FTooltip> : button;
}

/** Defines the page component. This component wraps the actual page of a form, allowing for functionality to modify pages. */
export const FPage = ({ addPageDisabledReason, deletePageDisabledReason, formType, watermark, children, onAddPage, onDeletePage }: React.PropsWithChildren<IFPageProps>): React.JSX.Element => {
    const pageRef = useRef<HTMLDivElement>(null);
    const scale = usePageScale(pageRef);

    return (
        // follows the report editor's theme, so a page at night is not a block of white; a print is pinned light where it is laid out
        <div
            ref={pageRef}
            className={buildClasses(...getPageClassNames(formType))}
            style={{ "--f-page-scale": scale } as React.CSSProperties}
        >
            {onDeletePage && (
                <div className="d-flex justify-content-end mb-2">
                    {withReason(
                        <FButton type="button" className="btn btn-danger" disabled={!!deletePageDisabledReason} onClick={onDeletePage}>
                            <FIcon icon="x" />
                        </FButton>,
                        deletePageDisabledReason)}
                </div>
            )}
            {children}
            {onAddPage && (
                <div className="d-flex justify-content-end mt-2">
                    {withReason(
                        <FButton type="button" className="btn btn-light" disabled={!!addPageDisabledReason} onClick={onAddPage}>
                            <FIcon icon="plus" /> Add Page
                        </FButton>,
                        addPageDisabledReason)}
                </div>
            )}
            {watermark && <FWatermark>{watermark}</FWatermark>}
        </div>
    );
};
