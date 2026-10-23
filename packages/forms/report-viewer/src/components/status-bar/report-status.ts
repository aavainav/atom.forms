import { FBadgeVariant, FormStatus } from "@forms/core";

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

/** A time as the officer would say it: the time alone today, the date too on any other day. */
export function formatWhen(at: number): string {
    const when = new Date(at);
    const time = when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

    return when.toDateString() === new Date().toDateString() ? time : `${when.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
}
