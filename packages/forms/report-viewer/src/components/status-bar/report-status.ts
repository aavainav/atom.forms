import { FBadgeVariant, FormStatus } from "@forms/core";

import { toWords } from "../workflow/workflow-actions";

/** The colour each status reads in, so where a report stands is seen before it is read. */
export const statusVariants: Readonly<Record<FormStatus, FBadgeVariant>> = {
    approved: "success",
    canceled: "dark",
    draft: "secondary",
    inProgress: "primary",
    inReview: "warning",
    issued: "success",
    rejected: "danger",
    voided: "dark"
};

/** A status as a label reads, starting with a capital: Draft, In review. */
export function describeStatus(status: FormStatus): string {
    return toWords(status).replace(/^./, letter => letter.toUpperCase());
}

/** A time as the officer would say it: the time alone today, the date too on any other day. */
export function formatWhen(at: number): string {
    const when = new Date(at);
    const time = when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

    return when.toDateString() === new Date().toDateString() ? time : `${when.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
}
