import { IActor, IFieldLocation, IPagePosition, ISectionPosition } from "@forms/core";

/** A comment on a field, found by the names its definitions carry; on a shared section its pageOrdinal is 0, since the field is the same on every page. */
export interface IReviewFieldTarget extends IFieldLocation {
    /** Says the comment is on a field. */
    readonly level: "field";
}

/** A comment on the report as a whole. */
export interface IReviewFormTarget {
    /** Says the comment is on the whole report. */
    readonly level: "form";
}

/** A comment on a page, by its definition's name and which of its pages it is. */
export interface IReviewPageTarget extends IPagePosition {
    /** Says the comment is on a page. */
    readonly level: "page";
}

/** A comment on a section, on its page; on a shared section its pageOrdinal is 0, since the section is the same on every page. */
export interface IReviewSectionTarget extends IPagePosition, ISectionPosition {
    /** Says the comment is on a section. */
    readonly level: "section";
}

/** What a comment is about: the report, or a page, section or field, named by definition (and by index for a repeating page). */
export type ReviewTarget = IReviewFieldTarget | IReviewFormTarget | IReviewPageTarget | IReviewSectionTarget;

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

/** Whether a comment is one of the assistant's suggestions rather than a reviewer's comment. */
export function isSuggestion(comment: IReviewComment): boolean {
    return comment.source === "assistant";
}
