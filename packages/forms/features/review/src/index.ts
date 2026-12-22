export { AssistantNotice, ReviewContents, ReviewLayer, ReviewManager, ReviewOption, ReviewThread, getThreadModal } from "./components";
export type { IReviewManagerProps, IReviewOptionProps } from "./components";

// importing the controllers is what registers them with core
export { IAssistantController, IReviewController, AssistantController, ReviewController } from "./controllers";
export type { ICommentActivity, CrossCheckStatus } from "./controllers";

export { useReviewComments } from "./hooks";

export type { ICommentStore, IReviewComment, IReviewFieldTarget, IReviewFormTarget, IReviewPageTarget, IReviewSectionTarget, ISuggestion, CommentSource, ReviewTarget } from "./models";

export { ReviewModule } from "./module";

export { assistantActor, IAssistantService, AssistantService } from "./services";
export type { ICrossCheckFinding, IReportAssistant, IReportTranscript, ITranscribedReport, ITranscriptField } from "./services";
