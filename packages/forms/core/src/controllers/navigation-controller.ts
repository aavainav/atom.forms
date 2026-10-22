import { Controller, ControllerKey } from "./controller";
import { RegisterController } from "./controller-registry";
import { ISnapshotController } from "./controller-snapshot";

import { IPagePosition } from "../models/page";

/** Names the field a navigation is heading to; the page it's on is implied by the field, since a page instance -- not a field within it -- is the only thing ever ambiguous. */
export interface INavigationTarget {
    /** The DOM id of the field to focus once its page is showing; just the page when omitted. A field's uuid is the DOM id of its input. */
    readonly fieldId?: string;
    /** The id of the page instance to show, e.g. one violation page among several on a citation. */
    readonly pageId: string;
}

/** Says what the page showing is, the way a review target does: the name of its definition, and which of that definition's pages it is, counting from zero. */
export interface IActivePage extends IPagePosition {
    /** The id of the form the page belongs to, so that the first page shown for a different form is treated as the first, not as a change. */
    readonly formId?: string;
}

/** Carries a one-shot instruction to show a page and focus a field, and remembers the page showing. */
export interface INavigationController extends ISnapshotController<"navigation"> {
    /** The id of the page instance showing, as the page collection reports it, or undefined when none is. */
    readonly activePageId: string | undefined;
    /** The page instances in the order their tabs show, as the page collection reports them. */
    readonly pageIds: ReadonlyArray<string>;
    /** The pending navigation target, or undefined when there is none to act on. */
    readonly target: INavigationTarget | undefined;

    /** Requests that the given page be shown and the given field focused on it. */
    goTo(target: INavigationTarget): void;
    /** Clears the pending target once it has been acted on. */
    clear(): void;
    /** Records which page is showing, raising a change only when it differs. `active` says what the page is, so that a different page coming into view can be reported. */
    setActivePage(pageId: string | undefined, active?: IActivePage): void;
    /** Records the order the page tabs show in; the page collection calls it as it renders. */
    setPageIds(pageIds: ReadonlyArray<string>): void;
}

@RegisterController(ControllerKey.navigation)
export class NavigationController extends Controller implements INavigationController {
    private _activePage?: Pick<IActivePage, "page" | "pageOrdinal">;
    private _activePageId?: string;
    private _pageIds: ReadonlyArray<string> = [];
    private _shownFormId?: string;
    private _shownPageId?: string;
    private _target?: INavigationTarget;

    get activePageId(): string | undefined {
        return this._activePageId;
    }

    get pageIds(): ReadonlyArray<string> {
        return this._pageIds;
    }

    get target(): INavigationTarget | undefined {
        return this._target;
    }

    public goTo(target: INavigationTarget): void {
        this._target = target;
        this.emitChanged();
    }

    public clear(): void {
        if (this._target) {
            this._target = undefined;
            this.emitChanged();
        }
    }

    public restore({ page, pageOrdinal }: Pick<IActivePage, "page" | "pageOrdinal">): void {
        const form = this.manager.getFormController().form;
        const definition = form.getChildDefinitions().find(child => child.name === page);
        const pageId = definition && form.getPagesFor(definition)[pageOrdinal]?.id;

        if (pageId) {
            this.goTo({ pageId });
        }
    }

    public setActivePage(pageId: string | undefined, active?: IActivePage): void {
        if (pageId !== undefined && active) {
            this._activePage = { page: active.page, pageOrdinal: active.pageOrdinal };
        }

        if (pageId !== this._activePageId) {
            this._activePageId = pageId;
            this.emitChanged();
        }

        // a print takes the tabs away and gives them back, so it is the last page shown that a page has to differ from
        if (pageId !== undefined && pageId !== this._shownPageId) {
            // a different form starts over: its first page is the one it opened on, whatever was shown for the last
            const isFirst = this._shownPageId === undefined || this._shownFormId !== active?.formId;
            this._shownFormId = active?.formId;
            this._shownPageId = pageId;

            // the first page is the one the form opened on, which `form-opened` already says
            if (!isFirst && active) {
                this.emitActivity({ kind: "page-focused", page: active.page, pageOrdinal: active.pageOrdinal });
            }
        }
    }

    public setPageIds(pageIds: ReadonlyArray<string>): void {
        if (pageIds.join(" ") === this._pageIds.join(" ")) {
            return;
        }

        this._pageIds = pageIds;
        // the wizard's steps follow the tabs, so a page added or removed has to reach it
        this.emitChanged();
    }

    public dispose(): void {
        this._activePageId = undefined;
        this._pageIds = [];
        this._shownFormId = undefined;
        this._shownPageId = undefined;
        this._target = undefined;
    }

    public snapshot(): Pick<IActivePage, "page" | "pageOrdinal"> | undefined {
        return this._activePage;
    }
}
