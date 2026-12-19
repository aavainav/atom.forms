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
    /** What the add button says ("Add Unit"); "Add Page" when left out. */
    readonly addPageText?: string;
    /** Why the page can't be deleted, which closes the delete button and shows on it; it is open when left out. */
    readonly deletePageDisabledReason?: string;
    /** What the delete button says ("Remove Unit 2"); "Remove Page" when left out. */
    readonly deletePageText?: string;
    /** The type of form that is being rendered. */
    readonly formType: FormType;
    /** Where the page falls among the tabs ("Unit 2 · Page 4 of 7"), at the start of the bar beneath it; nothing when left out. */
    readonly positionText?: string;
    /** The page its shared sections are changed on ("Citation 1"), named in a note above it; no note when left out. */
    readonly sharedPageTitle?: string;
    /** The content stamped diagonally across the page, from its top left corner to its bottom right; when omitted the page carries no watermark. */
    readonly watermark?: React.ReactNode;
    
     /** Invoked when adding a new page to the form. */
    onAddPage?: () => void;
    /** Invoked when deleting a page from the form. */
    onDeletePage?: () => void;
    /** Invoked to show the page its shared sections are changed on, from the note naming it. */
    onShowSharedPage?: () => void;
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

/** A page of the form, on paper, with what isn't part of the form off it: a locked page's note above, and a bar beneath saying where it falls and holding the buttons that add and remove pages. */
export const FPage = ({ addPageDisabledReason, addPageText = "Add Page", deletePageDisabledReason, deletePageText = "Remove Page", formType, positionText, sharedPageTitle, watermark, children, onAddPage, onDeletePage, onShowSharedPage }: React.PropsWithChildren<IFPageProps>): React.JSX.Element => {
    const pageRef = useRef<HTMLDivElement>(null);
    const scale = usePageScale(pageRef);

    return (
        <>
            {/* a locked page's shared sections are closed, so it says where they are changed */}
            {sharedPageTitle && (
                <p className="f-page-note">
                    <FIcon icon="lock" size="inherit" variant="none" />
                    {" Shared sections can only be changed on "}
                    {onShowSharedPage ? <FButton className="f-page-note__link" text={sharedPageTitle} variant="link" onClick={onShowSharedPage} /> : sharedPageTitle}
                    .
                </p>
            )}
            {/* follows the report editor's theme, so a page at night is not a block of white; a print is pinned light where it is laid out */}
            <div
                ref={pageRef}
                className={buildClasses(...getPageClassNames(formType))}
                style={{ "--f-page-scale": scale } as React.CSSProperties}
            >
                {children}
                {watermark && <FWatermark>{watermark}</FWatermark>}
            </div>
            {/* where the page falls, and adding and removing pages, aren't part of the form, so the bar sits off the paper */}
            {(positionText || onDeletePage || onAddPage) && (
                <div className="f-page-bar">
                    {positionText && <span className="f-page-bar__position">{positionText}</span>}
                    {onDeletePage && withReason(
                        <FButton className="f-page-bar__delete" disabled={!!deletePageDisabledReason} icon="trash" text={deletePageText} variant="none" onClick={onDeletePage} />,
                        deletePageDisabledReason)}
                    {onAddPage && withReason(
                        <FButton className="f-page-bar__add" disabled={!!addPageDisabledReason} icon="plus" text={addPageText} variant="light" onClick={onAddPage} />,
                        addPageDisabledReason)}
                </div>
            )}
        </>
    );
};
