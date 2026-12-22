import { IReviewComment } from "./review-comment";

/** Where the host keeps a report's review comments as they change; the comments it held come back with the report. */
export interface ICommentStore {
    /** Takes every comment each time one is added, resolved or reopened, all of them each time. Comments are never part of the record. */
    write(comments: ReadonlyArray<IReviewComment>): Promise<void>;
}
