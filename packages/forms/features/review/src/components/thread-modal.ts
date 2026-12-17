import { ComponentProps } from "react";
import { IModalOptions } from "@forms/core";

import { ReviewTarget } from "../models";
import { ReviewThread } from "./review-thread";

/** Gets the options for a modal showing a target's comments, titled with where it is, for the host to open wherever it opens modals; `canAdd` is false for a locked box. */
export function getThreadModal(target: ReviewTarget, title: string, canAdd = true): IModalOptions {
    return {
        title,
        content: ReviewThread,
        // checked against the thread's props, so one it doesn't take fails the build
        contentProps: { canAdd, target } satisfies ComponentProps<typeof ReviewThread>,
        close: { invoke: async () => ({ result: true }) },
        actions: [{ title: "Close", invoke: async () => ({ result: true }) }]
    };
}
