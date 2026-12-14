import { 
    createController, 
    IActor, 
    IFieldLocator, 
    IFieldPlacement, 
    INavigationTarget, 
    ISnapshotController, 
    Controller, 
    FormModel, 
    RegisterController,
    SectionCollectionDefinition
} from "@forms/core";

import { IReviewComment, IReviewFormTarget, ISuggestion, ReviewTarget } from "../models/review-comment";

/** Something done to a comment: which, and where it is in words, never what it says. */
export interface ICommentActivity {
    /** The comment's id. */
    readonly commentId: string;
    /** Where the comment is, as `describeTarget` words it. */
    readonly target: string;
}

declare module "@forms/core" {
    interface IControllerActivityMap {
        /** A comment was made on the report. */
        "comment-added": ICommentActivity;
        /** A resolved comment was reopened. */
        "comment-reopened": ICommentActivity;
        /** A comment was resolved. */
        "comment-resolved": ICommentActivity;
    }

    interface IControllerSnapshotMap {
        /** The comments, as the user left them. */
        "review": ReadonlyArray<IReviewComment>;
    }
}

/** Defines the controller that holds a report's review comments. It reads the form, so it throws until one is loaded. */
export interface IReviewController extends ISnapshotController<"review"> {
    /** Whether comments can be added, which they can only while the form is reviewable and in review, and a user has been set. */
    readonly canComment: boolean;
    /** Whether comments can be resolved and reopened, which they can in any mode but viewable: the officer whose report is reviewed deals with them too. */
    readonly canResolve: boolean;
    /** Whether the user is shown the assistant's suggestions: a reviewer is; the author, and anyone else reading the report, are not. */
    readonly canSeeSuggestions: boolean;
    /** Every comment and suggestion, in the order made; what the host keeps. The same array until one changes, so a subscriber can take it as its snapshot. */
    readonly comments: ReadonlyArray<IReviewComment>;
    /** How many of the reviewers' comments are open; suggestions don't count, so they never hold up a move. */
    readonly openCount: number;
    /** How many of the assistant's suggestions have not been dismissed. */
    readonly openSuggestionCount: number;

    /** Adds a comment from the user, throwing unless the form is reviewable and in review, a user has been set, a field target is not locked, and there is some text. */
    add(target: ReviewTarget, text: string): IReviewComment;
    /** Whether a comment can be added on a field: as canComment, and the field is not locked in itself. */
    canCommentOnField(fieldId: string): boolean;
    /** Describes where a target is in the words the form uses, outermost first -- "Vehicle > Details > Make" -- for showing beside a comment. */
    describeTarget(target: ReviewTarget): string;
    /** Gets what was made on exactly this target, not beneath it; suggestions only for a user who can see them. */
    getComments(target: ReviewTarget): Array<IReviewComment>;
    /** Gets where to send the user to see a target, or undefined for the whole form, or for a page that has since been removed. */
    getNavigationTarget(target: ReviewTarget): INavigationTarget | undefined;
    /** Whether a comment is one of the assistant's suggestions rather than a reviewer's comment. */
    isSuggestion(comment: IReviewComment): boolean;
    /** Replaces the comments with those the host holds for the report. */
    load(comments: ReadonlyArray<IReviewComment>): void;
    /** Gets the target for the field a control draws, from the field's id. */
    locateField(fieldId: string): ReviewTarget | undefined;
    /** Sets whether a comment has been dealt with, throwing while the form is viewable. */
    setResolved(id: string, isResolved: boolean): void;
    /** Replaces the assistant's open suggestions with these, keeping the dismissed ones; throws unless the form is reviewable and in review. */
    suggest(author: IActor, suggestions: ReadonlyArray<ISuggestion>): void;
}

/** Names the review controller; its key matches its snapshot's, "review". */
export const IReviewController = createController<IReviewController>("review");

/** A field found for a target: its id, and where it sits. */
interface IPlacedField {
    /** The field's id, which is also the DOM id of its input. */
    readonly fieldId: string;
    /** Where it sits: its definition, its page and its ordinals. */
    readonly placement: IFieldPlacement;
}

/** What the review controller holds. */
interface IReviewControllerState {
    /** The comments made on the report, in the order they were made. */
    readonly comments: ReadonlyArray<IReviewComment>;
}

/** Holds the comments made on the report's form, and finds where in it a control or a comment belongs. */
@RegisterController(IReviewController)
export class ReviewController extends Controller<IReviewControllerState> implements IReviewController {
    protected readonly initialState: IReviewControllerState = { comments: [] };

    get canComment(): boolean {
        return this.isInReview && !!this.manager.user;
    }

    get canResolve(): boolean {
        return this.form.mode !== "viewable";
    }

    get canSeeSuggestions(): boolean {
        return this.manager.role === "reviewer";
    }

    get comments(): ReadonlyArray<IReviewComment> {
        return this.current.comments;
    }

    get openCount(): number {
        return this.comments.filter(comment => !this.isSuggestion(comment) && !comment.isResolved).length;
    }

    get openSuggestionCount(): number {
        return this.comments.filter(comment => this.isSuggestion(comment) && !comment.isResolved).length;
    }

    public add(target: ReviewTarget, text: string): IReviewComment {
        if (!this.isInReview) {
            throw new Error("Comments can only be added while the form is reviewable and in review.");
        }

        const user = this.manager.user;

        if (!user) {
            throw new Error("A user must be set before comments can be added.");
        }

        if (this.isLocked(target)) {
            throw new Error("A comment can't be added on a locked field.");
        }

        if (!text.trim()) {
            throw new Error("A comment needs some text.");
        }

        const comment: IReviewComment = { at: Date.now(), author: user, id: crypto.randomUUID(), isResolved: false, source: "reviewer", target, text: text.trim() };

        this.replace([...this.comments, comment]);
        this.emitActivity({ kind: "comment-added", commentId: comment.id, target: this.describeTarget(target) });

        return comment;
    }

    public canCommentOnField(fieldId: string): boolean {
        return this.canComment && !this.isFieldLocked(fieldId);
    }

    public describeTarget(target: ReviewTarget): string {
        if (target.level === "form") {
            return "Report";
        }

        const found = this.findPlacement(target);

        if (!found) {
            // the definitions have gone, but the names the comment was made with can still say where it was
            return this.getTargetNames(target).join(" > ");
        }

        const section = found.placement.definition.getSectionDefinition();
        const page = section.getPageDefinition();
        // a shared section is the same on every page, so only a page or an unshared section is one of several
        const isNumbered = this.form.getPagesFor(page).length > 1 && (target.level === "page" || !section.isShared);
        const titles = [isNumbered ? `${page.title} ${target.pageOrdinal + 1}` : page.title];

        if (target.level !== "page") {
            // a section collection repeats within the one page, so its rows need telling apart the same way a repeating page's do
            titles.push(section instanceof SectionCollectionDefinition ? `${section.title} ${target.sectionOrdinal + 1}` : section.title);
        }

        if (target.level === "field") {
            titles.push(found.placement.definition.label || found.placement.definition.name);
        }

        return titles.join(" > ");
    }

    public getComments(target: ReviewTarget): Array<IReviewComment> {
        const key = this.getTargetKey(target);

        return this.comments.filter(comment => this.getTargetKey(comment.target) === key && (!this.isSuggestion(comment) || this.canSeeSuggestions));
    }

    public getNavigationTarget(target: ReviewTarget): INavigationTarget | undefined {
        const found = this.findPlacement(target);

        return found && { fieldId: found.fieldId, pageId: found.placement.pageId };
    }

    public isSuggestion(comment: IReviewComment): boolean {
        return comment.source === "assistant";
    }

    public load(comments: ReadonlyArray<IReviewComment>): void {
        this.replace(comments);
    }

    public locateField(fieldId: string): ReviewTarget | undefined {
        const placement = this.locator.placements.get(fieldId);

        return placement && this.toTarget(placement, "field");
    }

    /** The next report's comments are handed to load as it opens. */
    public reset(): void {
    }

    public restore(comments: ReadonlyArray<IReviewComment>): void {
        this.replace(comments);
    }

    public setResolved(id: string, isResolved: boolean): void {
        if (!this.canResolve) {
            throw new Error("Comments cannot be resolved or reopened while the form is viewable.");
        }

        const before = this.comments.find(comment => comment.id === id);

        if (before) {
            this.replace(this.comments.map(comment => comment.id === id ? { ...comment, isResolved } : comment));

            if (before.isResolved !== isResolved) {
                this.emitActivity({ kind: isResolved ? "comment-resolved" : "comment-reopened", commentId: id, target: this.describeTarget(before.target) });
            }
        }
    }

    public snapshot(): ReadonlyArray<IReviewComment> | undefined {
        return this.comments.length > 0 ? this.comments : undefined;
    }

    public suggest(author: IActor, suggestions: ReadonlyArray<ISuggestion>): void {
        if (!this.isInReview) {
            throw new Error("Suggestions can only be added while the form is reviewable and in review.");
        }

        const kept = this.comments.filter(comment => !this.isSuggestion(comment) || comment.isResolved);
        const added = suggestions.map<IReviewComment>(({ target, text }) => ({ at: Date.now(), author, id: crypto.randomUUID(), isResolved: false, source: "assistant", target, text }));

        // no comment-added: the audit would put the reviewer's name on what the assistant wrote
        this.replace([...kept, ...added]);
    }

    private get form(): FormModel<any> {
        return this.manager.getFormController().form;
    }

    private get isInReview(): boolean {
        return this.form.mode === "reviewable" && this.form.status === "inReview";
    }

    private get locator(): IFieldLocator {
        return this.manager.getFormController().locator;
    }

    /** Finds the first field a target covers; the map is in definition order, so a page or a section resolves to its first field. */
    private findPlacement(target: ReviewTarget): IPlacedField | undefined {
        if (target.level === "form") {
            return undefined;
        }

        const key = this.getTargetKey(target);

        for (const [fieldId, placement] of this.locator.placements) {
            if (this.getTargetKey(this.toTarget(placement, target.level)) === key) {
                return { fieldId, placement };
            }
        }

        return undefined;
    }

    /** Names a target so that two targets naming the same thing share one, for matching comments to it. */
    private getTargetKey(target: ReviewTarget): string {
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

    /** Gets the names a target below the form was made with, outermost first. */
    private getTargetNames(target: Exclude<ReviewTarget, IReviewFormTarget>): Array<string> {
        switch (target.level) {
            case "field":
                return [target.page, target.section, target.field];
            case "page":
                return [target.page];
            case "section":
                return [target.page, target.section];
        }
    }

    /** Whether a field is locked in itself; the mode closing every field in review doesn't count. */
    private isFieldLocked(fieldId: string): boolean {
        return !!this.locator.getField(fieldId)?.getIsLocked();
    }

    /** Whether a target is a field locked in itself; a page, a section or the form never is. */
    private isLocked(target: ReviewTarget): boolean {
        const found = target.level === "field" ? this.findPlacement(target) : undefined;

        return !!found && this.isFieldLocked(found.fieldId);
    }

    private replace(comments: ReadonlyArray<IReviewComment>): void {
        this.setState({ comments });
    }

    /** The target a field is as itself, its section, or its page. */
    private toTarget(placement: IFieldPlacement, level: Exclude<ReviewTarget["level"], "form">): ReviewTarget {
        const section = placement.definition.getSectionDefinition();
        const page = section.getPageDefinition();
        // a shared section holds the same values on every page, so a comment on it is about all of them
        const pageOrdinal = section.isShared ? 0 : placement.pageOrdinal;

        switch (level) {
            case "field":
                return { field: placement.definition.name, level, page: page.name, pageOrdinal, section: section.name, sectionOrdinal: placement.sectionOrdinal };
            case "page":
                return { level, page: page.name, pageOrdinal: placement.pageOrdinal };
            case "section":
                return { level, page: page.name, pageOrdinal, section: section.name, sectionOrdinal: placement.sectionOrdinal };
        }
    }
}