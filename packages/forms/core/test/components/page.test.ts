// @vitest-environment jsdom
import { act, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mount as mountElement, unmountAll } from "@common/testing";

import { describePageChangeFailure, FPage } from "../../src/components/page/page";
import { PageChangeBlockedError } from "../../src/controllers/form-controller";
import { citationPage } from "../fixtures/citation-form";

type Props = Parameters<typeof FPage>[0];

const render = (props: Props): string => renderToStaticMarkup(createElement(FPage, props, createElement("p", undefined, "Fields")));

function mount(props: Props): HTMLElement {
    const { container } = mountElement(createElement(FPage, props, createElement("p", undefined, "Fields")));

    return container;
}

/** Fakes the sizes `usePageScale` measures, since jsdom lays nothing out: the container's `clientWidth`, and the page's own current `offsetWidth`. */
function sizeElements(size: { readonly containerWidth: number; readonly pageWidth: number }): () => void {
    const restore = ([["clientWidth", "containerWidth"], ["offsetWidth", "pageWidth"]] as const).map(([property, key]) => {
        const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, property);
        Object.defineProperty(HTMLElement.prototype, property, { configurable: true, get: () => size[key] });

        return () => original ? Object.defineProperty(HTMLElement.prototype, property, original) : Reflect.deleteProperty(HTMLElement.prototype, property);
    });

    return () => restore.forEach(undo => undo());
}

function pageScale(container: HTMLElement): string {
    return container.querySelector<HTMLElement>(".f-page")!.style.getPropertyValue("--f-page-scale");
}

afterEach(() => {
    delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
});

describe("FPage", () => {
    /** Its paper and ink colours come from the form colour tokens, which follow the report editor's theme. */
    it("is a bordered sheet around its content", () => {
        const markup = render({ formType: "citation" });

        expect(markup).toContain("f-page f-page--citation border mb-3");
        expect(markup).toContain("<p>Fields</p>");
    });

    /** At night a page is not a block of white; a print is pinned light where it is laid out, not here. */
    it("follows the report editor's colour mode on screen", () => {
        expect(render({ formType: "citation" })).not.toContain("data-bs-theme");
    });

    it.each([
        ["citation", "f-page--citation"],
        ["crash", "f-page--crash"],
        ["warning", "f-page--warning"],
        ["tow", "f-page--none"],
        ["none", "f-page--none"]
    ] as const)("styles a %s form's page as %s", (formType, expected) => {
        expect(render({ formType })).toContain(expected);
    });

    describe("adding and deleting pages", () => {
        it("draws no bar beneath it with nothing to put in it", () => {
            expect(render({ formType: "citation" })).not.toContain("f-page-bar");
        });

        /** Neither button is part of the form, so they sit off the paper, as a print leaves them off. */
        it("puts its buttons in a bar beneath the paper, not on it", () => {
            const container = mount({ formType: "citation", onAddPage: () => undefined, onDeletePage: () => undefined });

            expect(container.querySelector(".f-page .f-page-bar")).toBeNull();
            expect(container.querySelector(".f-page + .f-page-bar")).not.toBeNull();
        });

        /** A page is seldom removed, so its button is quiet until reached. */
        it("offers a quiet remove button, then an add button", () => {
            const container = mount({ formType: "citation", onAddPage: () => undefined, onDeletePage: () => undefined });
            const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>(".f-page-bar button"));

            expect(buttons.map(button => button.textContent)).toEqual(["Remove Page", "Add Page"]);
            expect(buttons[0].className).not.toContain("btn-danger");
            expect(buttons[0].querySelector(".bi-trash")).not.toBeNull();
        });

        it("says what it is told on each button", () => {
            const container = mount({ addPageText: "Add Unit", deletePageText: "Remove Unit 2", formType: "crash", onAddPage: () => undefined, onDeletePage: () => undefined });

            expect(Array.from(container.querySelectorAll(".f-page-bar button")).map(button => button.textContent)).toEqual(["Remove Unit 2", "Add Unit"]);
        });

        it("calls the handler when the delete button is clicked", () => {
            const onDeletePage = vi.fn();
            const container = mount({ formType: "citation", onDeletePage });

            act(() => container.querySelector<HTMLElement>(".f-page-bar__delete")!.click());

            expect(onDeletePage).toHaveBeenCalledTimes(1);
        });

        it("closes either button it is given a reason for, showing the reason", () => {
            const container = mount({ addPageDisabledReason: "No more of these pages can be added", deletePageDisabledReason: "The first page can't be removed", formType: "citation", onAddPage: () => undefined, onDeletePage: () => undefined });
            const [remove, add] = [container.querySelector<HTMLButtonElement>(".f-page-bar__delete")!, container.querySelector<HTMLButtonElement>(".f-page-bar__add")!];
            const reason = (button: HTMLElement) => button.closest("[data-bs-toggle='tooltip']")!.getAttribute("data-bs-original-title");

            expect([remove.disabled, add.disabled]).toEqual([true, true]);
            expect([reason(remove), reason(add)]).toEqual(["The first page can't be removed", "No more of these pages can be added"]);
        });

        it("leaves both open with no reason given", () => {
            const container = mount({ formType: "citation", onAddPage: () => undefined, onDeletePage: () => undefined });

            expect(container.querySelector<HTMLButtonElement>(".f-page-bar__delete")!.disabled).toBe(false);
            expect(container.querySelector<HTMLButtonElement>(".f-page-bar__add")!.disabled).toBe(false);
            expect(container.querySelector("[data-bs-toggle='tooltip']")).toBeNull();
        });

        it("calls the handler when the add page button is clicked", () => {
            const onAddPage = vi.fn();
            const container = mount({ formType: "citation", onAddPage });

            act(() => container.querySelector<HTMLElement>(".f-page-bar__add")!.click());

            expect(onAddPage).toHaveBeenCalledTimes(1);
        });
    });

    describe("a locked page's note", () => {
        it("says above the paper where its shared sections are changed", () => {
            const container = mount({ formType: "citation", sharedPageTitle: "Citation 1", onShowSharedPage: () => undefined });

            expect(container.querySelector(".f-page-note + .f-page")).not.toBeNull();
            expect(container.querySelector(".f-page-note")!.textContent!.trim()).toBe("Shared sections can only be changed on Citation 1.");
        });

        it("shows that page when its name is clicked", () => {
            const onShowSharedPage = vi.fn();
            const container = mount({ formType: "citation", sharedPageTitle: "Citation 1", onShowSharedPage });

            act(() => container.querySelector<HTMLElement>(".f-page-note__link")!.click());

            expect(onShowSharedPage).toHaveBeenCalledTimes(1);
        });

        it("names the page without a link when it can't show it", () => {
            const markup = render({ formType: "citation", sharedPageTitle: "Citation 1" });

            expect(markup).toContain("Citation 1");
            expect(markup).not.toContain("f-page-note__link");
        });

        it("carries no note when told of no page", () => {
            expect(render({ formType: "citation" })).not.toContain("f-page-note");
        });
    });

    describe("where the page falls", () => {
        it("says so at the start of the bar, before its buttons", () => {
            const container = mount({ formType: "crash", positionText: "Unit 2 · Page 4 of 7", onDeletePage: () => undefined });

            expect(Array.from(container.querySelector(".f-page-bar")!.children).map(child => child.textContent)).toEqual(["Unit 2 · Page 4 of 7", "Remove Page"]);
        });

        /** A report that can't be edited offers no buttons, but where the page falls is still worth saying. */
        it("draws the bar for it alone, with no buttons", () => {
            const markup = render({ formType: "crash", positionText: "Unit 2 · Page 4 of 7" });

            expect(markup).toContain("f-page-bar__position");
            expect(markup).not.toContain("<button");
        });
    });

    describe("scaling to fit its container", () => {
        it("carries no scale when it fits its container at its natural size", () => {
            const restore = sizeElements({ containerWidth: 1024, pageWidth: 1024 });

            try {
                expect(pageScale(mount({ formType: "crash" }))).toBe("1");
            } finally {
                restore();
            }
        });

        it("shrinks to fit a container narrower than its natural width", () => {
            const restore = sizeElements({ containerWidth: 800, pageWidth: 1024 });

            try {
                expect(pageScale(mount({ formType: "crash" }))).toBe("0.78125");
            } finally {
                restore();
            }
        });

        it("never shrinks past the floor, past which the container scrolls instead of the page shrinking further", () => {
            const restore = sizeElements({ containerWidth: 200, pageWidth: 1024 });

            try {
                expect(pageScale(mount({ formType: "crash" }))).toBe("0.7");
            } finally {
                restore();
            }
        });

        it("never grows past its natural size on a container wider than the page", () => {
            const restore = sizeElements({ containerWidth: 2000, pageWidth: 1024 });

            try {
                expect(pageScale(mount({ formType: "crash" }))).toBe("1");
            } finally {
                restore();
            }
        });

        it("re-measures when its container is resized", () => {
            let notify: () => void = () => undefined;
            (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
                constructor(callback: () => void) { notify = callback; }
                observe(): void { }
                disconnect(): void { }
            };

            let size = { containerWidth: 1024, pageWidth: 1024 };
            const restore = ([["clientWidth", "containerWidth"], ["offsetWidth", "pageWidth"]] as const).map(([property, key]) => {
                Object.defineProperty(HTMLElement.prototype, property, { configurable: true, get: () => size[key] });
                return () => Reflect.deleteProperty(HTMLElement.prototype, property);
            });

            try {
                const container = mount({ formType: "crash" });
                expect(pageScale(container)).toBe("1");

                size = { containerWidth: 512, pageWidth: 1024 };
                act(() => notify());

                expect(pageScale(container)).toBe("0.7");
            } finally {
                restore.forEach(undo => undo());
            }
        });

        it("stops watching for resizes when it is removed", () => {
            let disconnected = false;
            (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
                constructor() { }
                observe(): void { }
                disconnect(): void { disconnected = true; }
            };

            const restore = sizeElements({ containerWidth: 1024, pageWidth: 1024 });

            try {
                mount({ formType: "crash" });
                unmountAll();

                expect(disconnected).toBe(true);
            } finally {
                restore();
            }
        });

        it("recovers the page's true natural width from what it measures while already scaled, rather than compounding across repeated resizes", () => {
            let notify: () => void = () => undefined;
            (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
                constructor(callback: () => void) { notify = callback; }
                observe(): void { }
                disconnect(): void { }
            };

            // 800 / 1024 = 0.78125; once that scale is applied, the page's own rendered width becomes 1024 * 0.78125 = 800
            let size = { containerWidth: 800, pageWidth: 1024 };
            const restore = ([["clientWidth", "containerWidth"], ["offsetWidth", "pageWidth"]] as const).map(([property, key]) => {
                Object.defineProperty(HTMLElement.prototype, property, { configurable: true, get: () => size[key] });
                return () => Reflect.deleteProperty(HTMLElement.prototype, property);
            });

            try {
                const container = mount({ formType: "crash" });
                expect(pageScale(container)).toBe("0.78125");

                // the container widens, and the page's own measured width now reflects the scale just applied rather than its natural width
                size = { containerWidth: 900, pageWidth: 800 };
                act(() => notify());

                expect(pageScale(container)).toBe("0.87890625");
            } finally {
                restore.forEach(undo => undo());
            }
        });
    });

    describe("the watermark", () => {
        it("stamps the page with the watermark it is given", () => {
            const markup = render({ formType: "citation", watermark: "DRAFT" });

            expect(markup).toContain("f-watermark");
            expect(markup).toContain("DRAFT");
        });

        it("carries no watermark when it is given none", () => {
            expect(render({ formType: "citation" })).not.toContain("f-watermark");
        });
    });
});

describe("describePageChangeFailure", () => {
    it("says the form's reason for a blocked change, as its closed button does", () => {
        expect(describePageChangeFailure(new PageChangeBlockedError("locked", citationPage), "added")).toBe("These pages are locked");
        expect(describePageChangeFailure(new PageChangeBlockedError("firstPage", citationPage), "removed")).toBe("The first page can't be removed");
    });

    it("says a failure's own words, or that the page couldn't be changed when it has none", () => {
        expect(describePageChangeFailure(new Error("The host is unreachable."), "added")).toBe("The host is unreachable.");
        expect(describePageChangeFailure(new Error(), "added")).toBe("The page could not be added.");
        expect(describePageChangeFailure("offline", "removed")).toBe("The page could not be removed.");
    });
});
