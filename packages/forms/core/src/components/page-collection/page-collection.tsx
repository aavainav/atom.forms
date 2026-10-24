import React from "react";

import { IControllerManager } from "../../controllers/controller-manager";
import { IPageBinding } from "../../controllers/form-controller";
import { ILayoutController } from "../../controllers/layout-controller";
import { INavigationController } from "../../controllers/navigation-controller";
import { IPrintController } from "../../controllers/print-controller";
import { useControllers } from "../../hooks/use-controllers";
import { useForm } from "../../hooks/use-form";
import { useNavigationTarget } from "../../hooks/use-navigation-target";
import { usePrintState } from "../../hooks/use-print-state";
import { FormModel, PageChangeBlocker } from "../../models/form";
import { PageModel } from "../../models/page";
import { PageCollection } from "../../models/page-collection";
import { PageDefinition } from "../../models/page-definition";
import { IPageLink } from "../../models/page-link";
import { buildClasses } from "../../utils/class-names";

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
    /** The controllers belonging to the form these pages belong to; the form controller owns the form and the print controller decides whether the pages render for print. */
    readonly controllers: IControllerManager;
    /** The page collections to render as one continuous tab strip, in display order. */
    readonly groups: ReadonlyArray<IPageCollectionGroup<any>>;
    /** The content stamped diagonally across every page in the collection, overriding the watermark the form's status would otherwise carry. */
    readonly watermark?: React.ReactNode;
}

interface IPageEntry {
    /** The group this page belongs to. */
    readonly group: IPageCollectionGroup<any>;
    /** The page instance itself. */
    readonly page: PageModel;
    /** The binding for this page instance. */
    readonly binding: IPageBinding<any>;
}

/** A page collection is a group of related pages rendered together as a single continuous tab strip. Pages are numbered by position across all `groups` combined, not per group — e.g. adding a second front page numbers it "Page 2", even though front pages are their own group. Two groups joined by a paired link are woven into pairs instead -- each page of the earlier group, then the pages linked to it -- so a person and their unit sit side by side, in print as on screen. While a print is in progress the tab strip gives way to the pages that print is for, laid out flat. */
export default function FPageCollection({ controllers, groups, watermark }: IFPageCollectionProps): React.JSX.Element {
    const controller = controllers.getFormController();
    const form = useForm(controller);
    const printState = usePrintState(controllers.getController(IPrintController));
    const layout = useControllers(controllers, current => current.getController(ILayoutController).layout);
    const navigationController = controllers.getController(INavigationController);
    const navigationTarget = useNavigationTarget(navigationController);

    const isEditable = form.mode === "editable";

    // only a viewable form is stamped with its status; a given watermark wins
    const pageWatermark = watermark ?? (form.mode === "viewable" ? getStatusWatermark(form.status) : undefined);

    const toEntries = (source: ReadonlyArray<IPageCollectionGroup<any>>): Array<IPageEntry> => arrangePairs(form, source, source.map((group) => {
        const pageCollection = form.get<PageCollection>(group.pageDefinition);
        return pageCollection.pages.map((page) => ({
            group,
            page,
            binding: controller.getPageBinding(group.pageDefinition, page.id!)
        }));
    }));

    const entries: Array<IPageEntry> = toEntries(groups);

    // a paired group adds through the group it pairs with, so only the group leading the pair offers to add
    const followers = new Set(groups.flatMap((_, index) => {
        const pairing = findPairing(form, groups, index);
        return pairing ? [groups[pairing.partner].pageDefinition] : [];
    }));
    
    // a repeating page offers both while the form is editable, closed with a reason when the form blocks one
    const addBlocker = (pageDefinition: PageDefinition) => form.getAddPageBlocker(pageDefinition);
    const removeBlocker = (entry: IPageEntry) => form.getRemovePageBlocker(entry.group.pageDefinition, entry.page.id!);
    const reason = (blocker?: PageChangeBlocker) => blocker && pageChangeReasons[blocker];

    const [activeId, setActiveId] = React.useState<string | undefined>(entries[0]?.page.id);

    // a pending navigation overrides the clicked tab until consumed
    const effectiveActiveId = navigationTarget?.pageId ?? activeId;
    const activeEntry = entries.find((entry) => entry.page.id === effectiveActiveId) ?? entries[0];
    const activePageId = activeEntry?.page.id;

    // a page not showing has no controls in the document, so whoever marks controls has to know which one is
    React.useEffect(() => {
        const active = activeEntry && { formId: form.id, page: activeEntry.group.pageDefinition.name, pageOrdinal: form.getPagesFor(activeEntry.group.pageDefinition).indexOf(activeEntry.page) };

        navigationController.setActivePage(printState ? undefined : activePageId, active);
    }, [activePageId, navigationController, printState]);

    // the tabs' order, so a page can be asked for by its number; joined, so it only reports when the order changes
    const tabOrder = entries.map(entry => entry.page.id ?? "").join(" ");

    const tabsRef = React.useRef<HTMLUListElement>(null);

    // the strip scrolls sideways once it outgrows the page, so the tab showing is kept in it; only sideways, so a field
    // a navigation scrolled to stays where it is
    React.useEffect(() => {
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
    React.useEffect(() => {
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

    React.useEffect(() => {
        navigationController.setPageIds(tabOrder.split(" "));
    }, [navigationController, tabOrder]);

    React.useEffect(() => {
        if (!navigationTarget) {
            return;
        }

        // keeps the tab active once the target is cleared below, rather than snapping back to whatever was active before
        setActiveId(navigationTarget.pageId);

        // the wizard shows it on its own step; on paper the page's tab does, and the box is scrolled to
        if (layout === "wizard") {
            controllers.getController(ILayoutController).showTarget(navigationTarget);
        } else if (navigationTarget.fieldId) {
            const field = document.getElementById(navigationTarget.fieldId);
            field?.scrollIntoView({ block: "center" });
            field?.focus();
        }

        navigationController.clear();
    }, [controllers, layout, navigationController, navigationTarget]);

    if (printState) {
        // rendered flat so a print has every page at once; add and delete stay with the tabs. it is for paper, so it is
        // always the day theme, whatever the screen is set to
        return (
            <div className={buildClasses("f-print", `f-print--${printState.layout}`)} data-bs-theme="light" style={getPrintStyle(printState.scale)}>
                {toEntries(selectPrintGroups(groups, printState.pageNames)).map((entry) => (
                    <FPage key={entry.page.id} formType={form.type} watermark={pageWatermark}>
                        {entry.group.children(entry.binding)}
                    </FPage>
                ))}
            </div>
        );
    }

    if (layout === "wizard") {
        // the page is drawn bare: no paper, and no add or delete, which the wizard's list steps offer instead
        return (
            <FWizard
                controllers={controllers}
                renderPage={pageId => {
                    const entry = entries.find(candidate => candidate.page.id === pageId);
                    return entry && <FPage formType={form.type}>{entry.group.children(entry.binding)}</FPage>;
                }}
            />
        );
    }

    // the resolved tab falls back to the first when the active page was deleted
    const resolvedActiveTab = activeEntry?.page.id ?? "";

    return (
        <div className="page-collection">
            <ul ref={tabsRef} className="nav nav-tabs">
                {entries.map((entry, index) => (
                    <FNavTab.Tab
                        key={entry.page.id}
                        id={entry.page.id ?? ""}
                        title={`Page ${index + 1}`}
                        activeTab={resolvedActiveTab}
                        onSelect={setActiveId}
                    />
                ))}
            </ul>
            <div className="tab-content">
                {entries.map((entry) => (
                    <FNavTab.Pane key={entry.page.id} id={entry.page.id ?? ""} activeTab={resolvedActiveTab}>
                        <FPage
                            formType={form.type}
                            watermark={pageWatermark}
                            addPageDisabledReason={reason(addBlocker(entry.group.pageDefinition))}
                            deletePageDisabledReason={reason(removeBlocker(entry))}
                            // a page that couldn't be added or removed says why, to whoever shows the user
                            onAddPage={isEditable && entry.group.pageDefinition.isRepeating && !followers.has(entry.group.pageDefinition)
                                ? () => controller.addPage(entry.group.pageDefinition).catch(error => controllers.reportError(describePageChangeFailure(error, "added")))
                                : undefined}
                            // the controller asks its confirm-delete policy, so the confirmation cannot be skipped by a host that forgets to supply one
                            onDeletePage={isEditable && entry.group.pageDefinition.isRepeating
                                ? () => controller.removePage(entry.group.pageDefinition, entry.page.id!).catch(error => controllers.reportError(describePageChangeFailure(error, "removed")))
                                : undefined}
                        >
                            {entry.group.children(entry.binding)}
                        </FPage>
                    </FNavTab.Pane>
                ))}
            </div>
        </div>
    );
}

/** Lays the groups' pages out in order, except that the two groups of a paired link are woven into pairs, led by whichever comes first. */
function arrangePairs(form: FormModel<any>, groups: ReadonlyArray<IPageCollectionGroup<any>>, entries: ReadonlyArray<Array<IPageEntry>>): Array<IPageEntry> {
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
function findPairing(form: FormModel<any>, groups: ReadonlyArray<IPageCollectionGroup<any>>, index: number): { readonly link: IPageLink; readonly partner: number } | undefined {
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
function interleave(form: FormModel<any>, link: IPageLink, lead: ReadonlyArray<IPageEntry>, follow: ReadonlyArray<IPageEntry>): Array<IPageEntry> {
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
