// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";

import FAccordion from "../../src/components/accordion/accordion";

type Props = Parameters<typeof FAccordion>[0];

/** Mounts a card with a paragraph inside, its toggle spied on. */
function mount(props: Partial<Props> = {}) {
    const onToggle = vi.fn();
    const { container } = mountElement(createElement(FAccordion, { heading: "Vehicle", id: "vehicle", isOpen: false, onToggle, ...props }, createElement("p", undefined, "Inside")));

    return { container, onToggle, toggle: container.querySelector<HTMLButtonElement>(".f-accordion__toggle")! };
}

describe("FAccordion", () => {
    it("shows its heading and what it holds in a few words, in its toggle", () => {
        const { toggle } = mount({ summary: "4 answers · 1 error" });

        expect(toggle.querySelector(".f-accordion__heading")!.textContent).toBe("Vehicle");
        expect(toggle.querySelector(".f-accordion__summary")!.textContent).toBe("4 answers · 1 error");
    });

    it("draws no summary when it is given none", () => {
        expect(mount().toggle.querySelector(".f-accordion__summary")).toBeNull();
    });

    it("draws its body only while it is open", () => {
        expect(mount().container.querySelector("p")).toBeNull();
        expect(mount({ isOpen: true }).container.querySelector(".f-accordion__body p")!.textContent).toBe("Inside");
    });

    it("says whether it is open, and points at its body while it is", () => {
        const closed = mount().toggle;
        const open = mount({ isOpen: true });

        expect(closed.getAttribute("aria-expanded")).toBe("false");
        expect(closed.hasAttribute("aria-controls")).toBe(false);
        expect(open.toggle.getAttribute("aria-expanded")).toBe("true");
        expect(open.toggle.getAttribute("aria-controls")).toBe("vehicle-body");
        expect(open.container.querySelector("#vehicle-body")).not.toBeNull();
    });

    it("asks to be opened when closed, and closed when open, leaving it to its caller", () => {
        const closed = mount();
        const open = mount({ isOpen: true });

        act(() => closed.toggle.click());
        act(() => open.toggle.click());

        expect(closed.onToggle).toHaveBeenCalledWith(true);
        expect(open.onToggle).toHaveBeenCalledWith(false);
        expect(closed.container.querySelector("p")).toBeNull();
    });

    /** A button can't sit inside another, so its actions are beside the toggle, and pressing one doesn't toggle it. */
    it("puts its actions beside the toggle, not in it", () => {
        const onEdit = vi.fn();
        const { container, onToggle, toggle } = mount({ actions: createElement("button", { onClick: onEdit }, "Edit") });
        const edit = container.querySelector<HTMLButtonElement>(".f-accordion__actions button")!;

        act(() => edit.click());

        expect(toggle.contains(edit)).toBe(false);
        expect(onEdit).toHaveBeenCalledOnce();
        expect(onToggle).not.toHaveBeenCalled();
    });
});
