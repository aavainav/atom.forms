import { IActor } from "@forms/core";

/** What a comment is about: the report, or a page, section or field, named by definition (and by index for a repeating page). */
export type ReviewTarget =
    | { readonly field: string; readonly level: "field"; readonly page: string; readonly pageOrdinal: number; readonly section: string; readonly sectionOrdinal: number }
    | { readonly level: "form" }
    | { readonly level: "page"; readonly page: string; readonly pageOrdinal: number }
    | { readonly level: "section"; readonly page: string; readonly pageOrdinal: number; readonly section: string; readonly sectionOrdinal: number };

/** Who wrote a comment: a person reviewing the report, or the host's assistant. */
export type CommentSource = "assistant" | "reviewer";

/** A reviewer's comment on a report, or the assistant's suggestion. */
export interface IReviewComment {
    /** When it was made, in milliseconds since the epoch. */
    readonly at: number;
    /** Who made it. */
    readonly author: IActor;
    /** Identifies it, for resolving it and for telling it apart from the others. */
    readonly id: string;
    /** Whether it has been dealt with: resolved, or for a suggestion, dismissed. */
    readonly isResolved: boolean;
    /** Who wrote it: a reviewer, or the assistant, whose comments are suggestions for the reviewer and hold nothing up. */
    readonly source: CommentSource;
    /** What it is about. */
    readonly target: ReviewTarget;
    /** What it says. */
    readonly text: string;
}

/** A suggestion the assistant makes, before it is added. */
export interface ISuggestion {
    /** What it is about. */
    readonly target: ReviewTarget;
    /** What it says. */
    readonly text: string;
}

/** Names a target so that two targets naming the same thing share one, for matching comments to it. */
export function getTargetKey(target: ReviewTarget): string {
    switch (target.level) {
        case "field":
            return JSON.stringify([target.level, target.page, target.pageOrdinal, target.section, target.sectionOrdinal, target.field]);
        case "form":
            return JSON.stringify([target.level]);
        case "page":
            return JSON.stringify([target.level, target.page, target.pageOrdinal]);
        case "section":
            return JSON.stringify([target.level, target.page, target.pageOrdinal, target.section, target.sectionOrdinal]);
    }
}
