export { ReviewContents, ReviewLayer, ReviewOption, ReviewThread, getThreadModal } from "./components";
export type { IReviewOptionProps } from "./components";

// importing the controller is what registers it with core
export { IReviewController, ReviewController } from "./controllers";
export type { ICommentActivity } from "./controllers";

export { useReviewComments } from "./hooks";

export type { IReviewComment, IReviewFieldTarget, IReviewFormTarget, IReviewPageTarget, IReviewSectionTarget, ISuggestion, CommentSource, ReviewTarget } from "./models";
