import React, { useEffect, useRef, useState } from "react";

import { IFormController, IPageBinding } from "../../controllers/form-controller";
import { ILayoutController, FormLayout } from "../../controllers/layout-controller";
import { INavigationController } from "../../controllers/navigation-controller";
import { IPrintController } from "../../controllers/print-controller";
import { IPageCheck, IRulesController } from "../../controllers/rules-controller";
import { useControllerManager } from "../../hooks/use-controller-manager";
import { useControllerState } from "../../hooks/use-controller-state";
import { useNavigationTarget } from "../../hooks/use-navigation-target";
import { usePrintState } from "../../hooks/use-print-state";
import { FormMode, FormModel, FormStatus, FormType, PageChangeBlocker } from "../../models/form";
import { PageModel } from "../../models/page";
import { PageCollection } from "../../models/page-collection";
import { PageDefinition } from "../../models/page-definition";
import { IPageLink } from "../../models/page-link";
import { SectionCollectionDefinition } from "../../models/section-collection-definition";
import { SectionDefinition } from "../../models/section-definition";
import { buildClasses } from "../../utils/class-names";
import { formatMilitaryTime, formatUsDate } from "../../utils/date-time-format";

import { FBadge } from "../badge";
import { FIcon } from "../icon";
import { FNavTab } from "../nav-tab";
import { describePageChangeFailure, pageChangeReasons, FPage } from "../page/page";
import { getStatusWatermark } from "../watermark";
import { FWizard } from "../wizard";

interface IPageCollectionGroup<TPage extends PageModel = PageModel> {
    /** The page definition identifying a certain page type, e.g. the front page; its pages are looked up on the form directly. */
    readonly pageDefinition: PageDefinition<TPage>;
    /** Renders the page for the given binding, which is scoped to that one page instance. */
    readonly children: (binding: IPageBinding<TPage>) => React.ReactNode;
}

interface IFPageCollectionProps {
    /** The page collections to render as one continuous tab strip, in display order. */
    readonly groups: ReadonlyArray<IPageCollectionGroup<any>>;
    /** The content stamped diagonally across every page in the collection, overriding the watermark the form's status would otherwise carry. */
    readonly watermark?: React.ReactNode;
}

/** What the page collection draws from the form: its pages in tab order, and what decides their chrome. Plain values only, so an edit inside a page answers an equal view. */
interface IPageCollectionView {
    /** The id of the form the pages belong to, so the first page shown for a different form is told apart. */
    readonly formId?: string;
    /** Whether the form can be edited, which decides Add and Delete, and whether its status is stamped across the pages. */
    readonly mode: FormMode;
    /** The pages, in tab order, a paired link's woven into pairs. */
    readonly pages: ReadonlyArray<IPageView>;
    /** The form's status, stamped across the pages as their watermark while it can't be edited. */
    readonly status: FormStatus;
    /** The form's family, which decides how each page is drawn. */
    readonly type: FormType;
}

/** One page as the collection draws it. */
interface IPageView {
    /** Why Add is closed on this page, or undefined while it is open. */
    readonly addBlocker?: PageChangeBlocker;
    /** Which of the groups it belongs to, by position. */
    readonly groupIndex: number;
    /** Whether its shared sections are closed, changed only on the first page of its kind; false for a page sharing none. */
    readonly isLocked: boolean;
    /** The page instance's id, which its tab and pane are keyed by and its binding addresses it with. */
    readonly pageId: string;
    /** Where it sits among its definition's pages, counting from zero. */
    readonly pageOrdinal: number;
    /** Why Delete is closed on this page, or undefined while it is open. */
    readonly removeBlocker?: PageChangeBlocker;
    /** What its tab says: the page's title, numbered when its kind has several pages ("Unit 2"). */
    readonly title: string;
}

/** A page of the form, and which of the groups it belongs to, as the pages are laid out in tab order. */
interface IPlacedPage {
    /** Which of the groups it belongs to, by position. */
    readonly groupIndex: number;
    /** The page itself, read for the link that pairs it. */
    readonly page: PageModel;
}

/** A paired link joining a group to a later one, and where the later one sits. */
interface IPairing {
    /** The link joining the two groups. */
    readonly link: IPageLink;
    /** The later group's position among the groups. */
    readonly partner: number;
}

/** A page ready to draw: what the view says of it, its group, and the binding its group renders it with. */
interface IPageEntry {
    /** The binding for this page instance. */
    readonly binding: IPageBinding<any>;
    /** The group this page belongs to. */
    readonly group: IPageCollectionGroup<any>;
    /** What the view says of the page. */
    readonly view: IPageView;
}

/** What the collection draws from the form as it stands: its pages in tab order, each with its place and why Add or Delete is closed, and the form-wide mode, status and type. */
function selectView(form: FormModel<any>, groups: ReadonlyArray<IPageCollectionGroup<any>>): IPageCollectionView {
    const placed = arrangePairs(form, groups, groups.map((group, groupIndex) => form.get<PageCollection>(group.pageDefinition).pages.map(page => ({ groupIndex, page }))));

    return {
        formId: form.id,
        mode: form.mode,
        status: form.status,
        type: form.type,
        pages: placed.map(({ groupIndex, page }) => {
            const pageDefinition = groups[groupIndex].pageDefinition;
            const collection = form.get<PageCollection>(pageDefinition);
            const pageId = page.id!;
            const pageOrdinal = collection.indexOfPage(pageId);

            return {
                addBlocker: form.getAddPageBlocker(pageDefinition),
                groupIndex,
                isLocked: page.isLocked && hasSharedSection(pageDefinition),
                pageId,
                pageOrdinal,
                removeBlocker: form.getRemovePageBlocker(pageDefinition, pageId),
                // numbered as the validation panel and review number a page
                title: collection.pages.length > 1 ? `${pageDefinition.title} ${pageOrdinal + 1}` : pageDefinition.title
            };
        })
    };
}

/** Whether two views draw the same: the same form-wide values, and the same pages in the same order with the same chrome. */
function sameView(previous: IPageCollectionView, next: IPageCollectionView): boolean {
    return previous.formId === next.formId
        && previous.mode === next.mode
        && previous.status === next.status
        && previous.type === next.type
        && previous.pages.length === next.pages.length
        && previous.pages.every((page, index) => samePage(page, next.pages[index]));
}

/** Whether two pages draw the same. */
function samePage(previous: IPageView, next: IPageView): boolean {
    return previous.pageId === next.pageId
        && previous.groupIndex === next.groupIndex
        && previous.isLocked === next.isLocked
        && previous.pageOrdinal === next.pageOrdinal
        && previous.addBlocker === next.addBlocker
        && previous.removeBlocker === next.removeBlocker
        && previous.title === next.title;
}

/** Whether a kind of page holds a section every page of it shares, which locking its later pages closes there. */
function hasSharedSection(pageDefinition: PageDefinition): boolean {
    return pageDefinition.children.some(child => (child instanceof SectionDefinition || child instanceof SectionCollectionDefinition) && child.isShared);
}

/** Lays the groups' pages out in order, except that the two groups of a paired link are woven into pairs, led by whichever comes first. */
function arrangePairs(form: FormModel<any>, groups: ReadonlyArray<IPageCollectionGroup<any>>, entries: ReadonlyArray<Array<IPlacedPage>>): Array<IPlacedPage> {
    const woven = new Set<number>();

    return groups.flatMap((_, index) => {
        if (woven.has(index)) {
            return [];
        }

        const pairing = findPairing(form, groups, index);
        if (!pairing) {
            return entries[index];
        }

        woven.add(pairing.partner);
        return interleave(form, pairing.link, entries[index], entries[pairing.partner]);
    });
}

/** Finds a paired link joining the group at the index to one later in the list; the earlier group leads. */
function findPairing(form: FormModel<any>, groups: ReadonlyArray<IPageCollectionGroup<any>>, index: number): IPairing | undefined {
    const pageDefinition = groups[index].pageDefinition;

    for (const link of form.pageLinks.filter((pageLink) => pageLink.isPaired)) {
        const ends = [link.from.getPageDefinition(), link.to.getPageDefinition()];
        if (!ends.includes(pageDefinition)) {
            continue;
        }

        const other = ends.find((end) => end !== pageDefinition);
        const partner = groups.findIndex((candidate, candidateIndex) => candidateIndex > index && candidate.pageDefinition === other);
        if (partner >= 0) {
            return { link, partner };
        }
    }

    return undefined;
}

/** Orders a paired link's pages as pairs, by link rather than position: each lead page, then the pages linked to it; any left unlinked go last, where the link rule flags them. */
function interleave(form: FormModel<any>, link: IPageLink, lead: ReadonlyArray<IPlacedPage>, follow: ReadonlyArray<IPlacedPage>): Array<IPlacedPage> {
    const placed = new Set<PageModel>();

    const paired = lead.flatMap((entry) => {
        const linked = form.getLinkedPages(link, entry.page);
        const partners = follow.filter((other) => linked.includes(other.page));

        partners.forEach((partner) => placed.add(partner.page));
        return [entry, ...partners];
    });

    return [...paired, ...follow.filter((entry) => !placed.has(entry.page))];
}

/** Builds the inline style carrying the scale the printed pages are shrunk by; the stylesheet falls back to their natural size when none was measured. */
function getPrintStyle(scale?: number): React.CSSProperties | undefined {
    // a custom property is not part of CSSProperties, so the literal is asserted into it
    return scale === undefined ? undefined : ({ "--f-print-scale": scale } as React.CSSProperties);
}

/** Narrows the groups to a print's pages by definition name, in its order; a repeating type contributes every instance. */
function selectPrintGroups(groups: ReadonlyArray<IPageCollectionGroup<any>>, pageNames?: ReadonlyArray<string>): ReadonlyArray<IPageCollectionGroup<any>> {
    if (!pageNames) {
        return groups;
    }

    return pageNames
        .map((pageName) => groups.find((group) => group.pageDefinition.name === pageName))
        .filter((group): group is IPageCollectionGroup<any> => group !== undefined);
}

/** The mark a page's tab carries for the last check: its errors, else its warnings, else a tick; none for a page the check didn't cover. */
function getCheckBadge(check?: IPageCheck): React.ReactNode {
    if (!check) {
        return undefined;
    }

    if (check.errorCount > 0) {
        return <FBadge variant="danger" pill label={check.errorCount === 1 ? "error" : "errors"}>{check.errorCount}</FBadge>;
    }

    if (check.warningCount > 0) {
        return <FBadge variant="warning" pill label={check.warningCount === 1 ? "warning" : "warnings"}>{check.warningCount}</FBadge>;
    }

    return <FBadge variant="success" pill label="no issues"><FIcon icon="check-lg" size="inherit" variant="none" /></FBadge>;
}

/** A page collection is a group of related pages rendered together as a single continuous tab strip. Each tab is named by its page's title, numbered when the form holds several pages of that kind ("Unit 2"). Two groups joined by a paired link are woven into pairs instead -- each page of the earlier group, then the pages linked to it -- so a person and their unit sit side by side, in print as on screen. While a print is in progress the tab strip gives way to the pages that print is for, laid out flat, each with its copy line under it. */
export default function FPageCollection({ groups, watermark }: IFPageCollectionProps): React.JSX.Element {
    const controllers = useControllerManager();

    const controller = controllers.getFormController();
    const layout = useControllerState<ILayoutController, FormLayout>(ILayoutController, layoutController => layoutController.layout);
    const navigationController = controllers.getController<INavigationController>(INavigationController);
    const navigationTarget = useNavigationTarget(navigationController);
    // what the last check found on each page, for its tab's mark
    const pageChecks = useControllerState<IRulesController, ReadonlyMap<string, IPageCheck>>(IRulesController, rulesController => rulesController.pageChecks);
    const printState = usePrintState(controllers.getController<IPrintController>(IPrintController));
    // the pages and their chrome, compared by what they hold, so an edit inside a page redraws nothing here
    const view = useControllerState<IFormController, IPageCollectionView>(IFormController, formController => selectView(formController.form, groups), sameView);

    const isEditable = view.mode === "editable";

    // only a viewable form is stamped with its status; a given watermark wins
    const pageWatermark = watermark ?? (view.mode === "viewable" ? getStatusWatermark(view.status) : undefined);

    const toEntries = (source: ReadonlyArray<IPageCollectionGroup<any>>, pages: ReadonlyArray<IPageView>): Array<IPageEntry> => pages.map((page) => ({
        binding: controller.getPageBinding(source[page.groupIndex].pageDefinition, page.pageId),
        group: source[page.groupIndex],
        view: page
    }));

    const entries: Array<IPageEntry> = toEntries(groups, view.pages);

    // the pair each group leads, if any; the links are the form's definitions, fixed for its life, so they are read as it stands
    const pairings = groups.map((_, index) => findPairing(controller.form, groups, index));

    // a paired group adds through the group it pairs with, so only the group leading the pair offers to add
    const followers = new Set(pairings.flatMap(pairing => pairing ? [groups[pairing.partner].pageDefinition] : []));

    // adding to a pair adds both, so its add names the two
    const addText = (groupIndex: number): string => {
        const pairing = pairings[groupIndex];
        const title = groups[groupIndex].pageDefinition.title;

        return pairing ? `Add ${title} and ${groups[pairing.partner].pageDefinition.title}` : `Add ${title}`;
    };

    const reason = (blocker?: PageChangeBlocker) => blocker && pageChangeReasons[blocker];

    /** The first page of a locked page's kind, where its shared sections are changed; none for an unlocked page, or while the form can't be edited. */
    const sharedPageOf = (entry: IPageEntry): IPageEntry | undefined => isEditable && entry.view.isLocked
        ? entries.find(other => other.view.groupIndex === entry.view.groupIndex && other.view.pageOrdinal === 0)
        : undefined;

    const [activeId, setActiveId] = useState<string | undefined>(entries[0]?.view.pageId);
    // the page shown in place of one being deleted, held while its deletion is confirmed
    const [replacementId, setReplacementId] = useState<string | undefined>();

    // a pending navigation overrides the clicked tab until consumed
    const effectiveActiveId = navigationTarget?.pageId ?? activeId;
    const activeEntry = entries.find((entry) => entry.view.pageId === effectiveActiveId)
        ?? entries.find((entry) => entry.view.pageId === replacementId)
        ?? entries[0];
    const activePageId = activeEntry?.view.pageId;

    // a page not showing has no controls in the document, so whoever marks controls has to know which one is
    useEffect(() => {
        const active = activeEntry && { formId: view.formId, page: activeEntry.group.pageDefinition.name, pageOrdinal: activeEntry.view.pageOrdinal };

        navigationController.setActivePage(printState ? undefined : activePageId, active);
    }, [activePageId, navigationController, printState]);

    // the tabs' order, so a page can be asked for by its number; joined, so it only reports when the order changes
    const tabOrder = entries.map(entry => entry.view.pageId).join(" ");

    const tabsRef = useRef<HTMLUListElement>(null);

    // the strip scrolls sideways once it outgrows the page, so the tab showing is kept in it; only sideways, so a field
    // a navigation scrolled to stays where it is
    useEffect(() => {
        const strip = tabsRef.current;
        const tab = strip?.querySelector<HTMLElement>(".nav-link.active");

        if (!strip || !tab) {
            return;
        }

        const stripBox = strip.getBoundingClientRect();
        const tabBox = tab.getBoundingClientRect();

        if (tabBox.left < stripBox.left) {
            strip.scrollLeft -= stripBox.left - tabBox.left;
        } else if (tabBox.right > stripBox.right) {
            strip.scrollLeft += tabBox.right - stripBox.right;
        }
    }, [activePageId, tabOrder]);

    // with no scrollbar, the wheel scrolls the strip sideways while it overflows; a native listener, since react's is
    // passive and couldn't keep the page from scrolling too. the strip is only drawn on paper, so it is listened to again
    // when the layout or a print brings it back
    useEffect(() => {
        const strip = tabsRef.current;

        if (!strip) {
            return;
        }

        const onWheel = (event: WheelEvent): void => {
            if (strip.scrollWidth <= strip.clientWidth || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
                return;
            }

            event.preventDefault();
            // a wheel counting in lines rather than pixels (firefox) moves a line's worth
            strip.scrollLeft += event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 16 : event.deltaY;
        };

        strip.addEventListener("wheel", onWheel, { passive: false });
        return () => strip.removeEventListener("wheel", onWheel);
    }, [layout, printState]);

    useEffect(() => {
        navigationController.setPageIds(tabOrder.split(" "));
    }, [navigationController, tabOrder]);

    useEffect(() => {
        if (!navigationTarget) {
            return;
        }

        // keeps the tab active once the target is cleared below, rather than snapping back to whatever was active before
        setActiveId(navigationTarget.pageId);

        // the wizard shows it on its own step; on paper the page's tab does, and the box is scrolled to
        if (layout === "wizard") {
            controllers.getController<ILayoutController>(ILayoutController).showTarget(navigationTarget);
        } else if (navigationTarget.fieldId) {
            const field = document.getElementById(navigationTarget.fieldId);
            field?.scrollIntoView({ block: "center" });
            field?.focus();
        }

        navigationController.clear();
    }, [controllers, layout, navigationController, navigationTarget]);

    if (printState) {
        // rendered flat so a print has every page at once; add and delete stay with the tabs. it is for paper, so it is
        // always the day theme, whatever the screen is set to. the form is viewable while it prints, so nothing edits it
        // meanwhile and it is read as it stands
        const printGroups = selectPrintGroups(groups, printState.pageNames);
        const printEntries = toEntries(printGroups, selectView(controller.form, printGroups).pages);
        const reportNumber = controller.form.getReportNumber();
        const term = controller.form.getReportNumberTerm();
        // the term is worded for mid-sentence ("ticket number"), and starts its part of the line here
        const numberText = reportNumber && `${term.charAt(0).toUpperCase()}${term.slice(1)} ${reportNumber}`;
        const printedText = `Printed ${formatUsDate(printState.printedAt)} ${formatMilitaryTime(printState.printedAt)}`;

        return (
            <div className={buildClasses("f-print", `f-print--${printState.layout}`)} data-bs-theme="light" style={getPrintStyle(printState.scale)}>
                {printEntries.map((entry, index) => (
                    // the page goes to paper with its copy line, and the two are measured together for the scale
                    <div key={entry.view.pageId} className="f-print__page">
                        <FPage formType={view.type} watermark={pageWatermark}>
                            {entry.group.children(entry.binding)}
                        </FPage>
                        {/* which copy it is, the report's number, where the page falls in the copy, and when it printed */}
                        <div className="f-print__copy-line">
                            <span className="f-print__copy-name">{printState.copyName}</span>
                            {numberText && <span>{numberText}</span>}
                            <span>{`Page ${index + 1} of ${printEntries.length}`}</span>
                            <span>{printedText}</span>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (layout === "wizard") {
        // the page is drawn bare: no paper, and no add or delete, which the wizard's list steps offer instead
        return (
            <FWizard
                renderPage={pageId => {
                    const entry = entries.find(candidate => candidate.view.pageId === pageId);
                    return entry && <FPage formType={view.type}>{entry.group.children(entry.binding)}</FPage>;
                }}
            />
        );
    }

    /** Adds a page and takes the user to it, or to the first page of a linked pair, with the tab strip and the top of the page in view. */
    const addPage = (pageDefinition: PageDefinition): Promise<void> => controller.addPage(pageDefinition).then(
        ([added]) => {
            navigationController.goTo({ pageId: added });
            // the button sits at the foot of the page, so the new page's top is brought into view, its tab with it
            tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        },
        error => controllers.reportError(describePageChangeFailure(error, "added")));

    /** The page to show once the page given has gone: the one before it in its own collection, or, for the trailing page of a pair, the one before the page leading it. */
    const findPageBefore = (pageDefinition: PageDefinition, pageId: string): string | undefined => {
        const form = controller.form;
        const going = form.get<PageCollection>(pageDefinition).findPageById(pageId);

        // the pair this page trails, if it does, found by the group leading it
        const pairing = groups.flatMap((group, index) => {
            const found = findPairing(form, groups, index);
            return found && groups[found.partner].pageDefinition === pageDefinition ? [{ lead: group.pageDefinition, link: found.link }] : [];
        })[0];
        const lead = pairing && going && form.getLinkedPages(pairing.link, going)[0];

        // a unit falls back through its person, so the pair before is shown from its start; one linked to no one, through its own collection
        const [definition, page] = pairing && lead ? [pairing.lead, lead] : [pageDefinition, going];
        const pages = form.get<PageCollection>(definition);
        const index = page ? pages.indexOfPage(page.id!) : -1;

        return index > 0 ? pages.findPageByIndex(index - 1).id : undefined;
    };

    /** Removes a page once confirmed, and shows the page before it rather than the first. */
    const removePage = (pageDefinition: PageDefinition, pageId: string): Promise<void> => {
        const before = findPageBefore(pageDefinition, pageId);
        setReplacementId(before);

        return controller.removePage(pageDefinition, pageId).then(
            removed => {
                if (removed) {
                    setActiveId(before);
                }

                setReplacementId(undefined);
            },
            error => {
                setReplacementId(undefined);
                controllers.reportError(describePageChangeFailure(error, "removed"));
            });
    };

    // the resolved tab falls back to the page before one deleted, or the first
    const resolvedActiveTab = activeEntry?.view.pageId ?? "";

    return (
        <div className="page-collection">
            <ul ref={tabsRef} className="nav nav-tabs">
                {entries.map((entry) => (
                    <FNavTab.Tab
                        key={entry.view.pageId}
                        id={entry.view.pageId}
                        title={entry.view.title}
                        activeTab={resolvedActiveTab}
                        badge={isEditable ? getCheckBadge(pageChecks.get(entry.view.pageId)) : undefined}
                        onSelect={setActiveId}
                    />
                ))}
            </ul>
            <div className="tab-content">
                {entries.map((entry, index) => (
                    <FNavTab.Pane key={entry.view.pageId} id={entry.view.pageId} activeTab={resolvedActiveTab}>
                        <FPage
                            formType={view.type}
                            watermark={pageWatermark}
                            addPageDisabledReason={reason(entry.view.addBlocker)}
                            addPageText={addText(entry.view.groupIndex)}
                            deletePageDisabledReason={reason(entry.view.removeBlocker)}
                            deletePageText={`Remove ${entry.view.title}`}
                            // where it falls, for once the strip has scrolled out of sight; a lone page needs no saying
                            positionText={entries.length > 1 ? `${entry.view.title} · Page ${index + 1} of ${entries.length}` : undefined}
                            // a locked page's shared sections are changed on the first of its kind, which its note names and goes to
                            sharedPageTitle={sharedPageOf(entry)?.view.title}
                            // a page that couldn't be added or removed says why, to whoever shows the user
                            onAddPage={isEditable && entry.group.pageDefinition.isRepeating && !followers.has(entry.group.pageDefinition)
                                ? () => addPage(entry.group.pageDefinition)
                                : undefined}
                            // the controller asks its confirm-delete policy, so the confirmation cannot be skipped by a host that forgets to supply one
                            onDeletePage={isEditable && entry.group.pageDefinition.isRepeating
                                ? () => removePage(entry.group.pageDefinition, entry.view.pageId)
                                : undefined}
                            onShowSharedPage={() => setActiveId(sharedPageOf(entry)?.view.pageId)}
                        >
                            {entry.group.children(entry.binding)}
                        </FPage>
                    </FNavTab.Pane>
                ))}
            </div>
        </div>
    );
}
