// @vitest-environment jsdom
import { act, createElement } from "react";
import Tooltip from "bootstrap/js/dist/tooltip";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";

import FTooltip from "../../src/components/tooltip/tooltip";

type Props = Parameters<typeof FTooltip>[0];

function mount(props: Props = {}) {
    const { container, unmount } = mountElement(createElement(FTooltip, props, createElement("button", undefined, "Save")));

    return { element: container.querySelector<HTMLElement>(":scope > *")!, unmount };
}

describe("FTooltip", () => {
    it("wraps what it is given, which the tooltip belongs to", () => {
        expect(mount().element.querySelector("button")!.textContent).toBe("Save");
    });

    it("is a bootstrap tooltip, placed above what it wraps by default", () => {
        const { element } = mount({ title: "Save" });

        expect(element.getAttribute("data-bs-toggle")).toBe("tooltip");
        expect(element.getAttribute("data-bs-placement")).toBe("top");
    });

    it("takes a placement", () => {
        expect(mount({ placement: "left", title: "Save" }).element.getAttribute("data-bs-placement")).toBe("left");
    });

    it("hands its title over to bootstrap, which reads it once and moves it out of the way of the browser's own", () => {
        const { element } = mount({ title: "Save the report" });

        expect(element.getAttribute("data-bs-original-title")).toBe("Save the report");
        expect(element.hasAttribute("title")).toBe(false);
    });

    it("builds a bootstrap tooltip on what it wraps", () => {
        expect(Tooltip.getInstance(mount({ title: "Save" }).element)).not.toBeNull();
    });

    it("lets the tooltip go when it is removed", () => {
        const { element, unmount } = mount({ title: "Save" });

        unmount();

        expect(Tooltip.getInstance(element)).toBeNull();
    });

    it("is a plain element with nothing to say", () => {
        const { element } = mount();

        expect(element.hasAttribute("data-bs-toggle")).toBe(false);
        expect(Tooltip.getInstance(element)).toBeNull();
    });

    /** So it can stand in for an element the caller would draw anyway, and add nothing around it. */
    it("takes a class for its own element", () => {
        expect(mount({ className: "f-field-control__content" }).element.className).toBe("f-field-control__content");
    });

    describe("with content", () => {
        const list = createElement("ul", undefined, createElement("li", undefined, "Required"));
        const shown = () => document.querySelector<HTMLElement>(".tooltip");

        afterEach(() => {
            vi.useRealTimers();
        });

        it("keeps it hidden inside, and shows it when it opens", () => {
            const { element } = mount({ content: list, tooltipClassName: "f-field-tooltip" });

            act(() => Tooltip.getInstance(element)!.show());

            expect(element.querySelector("[hidden]")!.innerHTML).toBe("<ul><li>Required</li></ul>");
            expect(shown()!.querySelector(".tooltip-inner")!.innerHTML).toBe("<ul><li>Required</li></ul>");
            expect(shown()!.classList).toContain("f-field-tooltip");
        });

        it("waits as long as it is told before a focus opens it", () => {
            vi.useFakeTimers();
            const { element } = mount({ content: list, delay: 400 });

            element.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
            act(() => vi.advanceTimersByTime(399));
            expect(shown()).toBeNull();

            act(() => vi.advanceTimersByTime(1));
            expect(shown()).not.toBeNull();
        });

        it("stays closed inside what it is told to keep out of", () => {
            const { container } = mountElement(createElement("div", { className: "f-wizard" }, createElement(FTooltip, { content: list, suppressWithin: ".f-wizard" }, "Name")));

            act(() => Tooltip.getInstance(container.querySelector<HTMLElement>("[data-bs-toggle]")!)!.show());

            expect(shown()).toBeNull();
        });
    });
});
