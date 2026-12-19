import React from "react";
import { IModalOptions } from "@forms/core";
import { ReviewContents } from "@forms/feature-review";

import { AssistantNotice } from "./assistant-notice";

interface IReviewPanelProps {
    /** Closes the panel the contents are in. */
    readonly onClose: () => void;
    /** Opens a modal at the report editor's root, for commenting on the report as a whole. */
    readonly showModal: (options: IModalOptions) => void;
}

/** The review panel as the report editor shows it: the comments, under how the assistant's reading stands. Goes once review's parts move into its feature. */
export function ReviewPanel({ onClose, showModal }: IReviewPanelProps): React.JSX.Element {
    return <ReviewContents notice={<AssistantNotice />} onClose={onClose} showModal={showModal} />;
}
