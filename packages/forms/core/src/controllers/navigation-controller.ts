import { createController, Controller } from "./controller";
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

/** Names the navigation controller; its key matches its snapshot's, "navigation". */
export const INavigationController = createController<INavigationController>("navigation");

/** What the navigation controller holds. */
interface INavigationControllerState {
    /** What the page showing is, by name and position, for the session snapshot. */
    readonly activePage?: Pick<IActivePage, "page" | "pageOrdinal">;
    /** The id of the page showing, or undefined when none is. */
    readonly activePageId?: string;
    /** The page instances in the order their tabs show. */
    readonly pageIds: ReadonlyArray<string>;
    /** The pending navigation target, or undefined when there is none. */
    readonly target?: INavigationTarget;
}

@RegisterController(INavigationController)
export class NavigationController extends Controller<INavigationControllerState> implements INavigationController {
    protected readonly initialState: INavigationControllerState = { pageIds: [] };

    get activePageId(): string | undefined {
        return this.current.activePageId;
    }

    get pageIds(): ReadonlyArray<string> {
        return this.current.pageIds;
    }

    get target(): INavigationTarget | undefined {
        return this.current.target;
    }

    public goTo(target: INavigationTarget): void {
        this.setState({ target });
    }

    public clear(): void {
        this.setState({ target: undefined });
    }

    public reset(): void {
        // a jump still pending was to the old report's page; the pages are reported again as the new form renders
        this.setState({ target: undefined });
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
        const isShown = pageId !== undefined && !!active;

        this.setState({
            activePageId: pageId,
            // replaced only when it says another page, since the page collection reports after every commit
            ...(isShown && !this.isActivePage(active) ? { activePage: { page: active.page, pageOrdinal: active.pageOrdinal } } : {})
        });

        // a print takes the tabs away and gives them back, so only a page shown counts; each form is remembered on its
        // own, so the first page of a different form is the one it opened on, which its opening record says
        if (isShown) {
            this.reportChange(`page:${active.formId ?? ""}`, pageId, { kind: "page-focused", page: active.page, pageOrdinal: active.pageOrdinal });
        }
    }

    public setPageIds(pageIds: ReadonlyArray<string>): void {
        // a new list on every render, so it is compared by what it holds
        if (pageIds.join(" ") !== this.pageIds.join(" ")) {
            // the wizard's steps follow the tabs, so a page added or removed has to reach it
            this.setState({ pageIds });
        }
    }

    public snapshot(): Pick<IActivePage, "page" | "pageOrdinal"> | undefined {
        return this.current.activePage;
    }

    /** Whether the page is the one already held for the snapshot. */
    private isActivePage(active: IActivePage): boolean {
        return this.current.activePage?.page === active.page && this.current.activePage.pageOrdinal === active.pageOrdinal;
    }
}
