// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";

import FNavTab from "../../src/components/nav-tab/nav-tab";
import { IFTabProps, FTab } from "../../src/components/nav-tab/tab";

const Pane = ({ text }: { readonly text: string }) => createElement("p", undefined, text);

function mount(onSelect?: (name: string) => void): HTMLElement {
    const { container } = mountElement(createElement(FNavTab, {
        id: "tabs",
        defaultTab: "first",
        style: "tabs",
        onSelect,
        pairs: [
            { tab: { name: "first", title: "First", disabled: false }, pane: { content: Pane, props: { text: "First pane" } } },
            { tab: { name: "second", title: "Second", disabled: false }, pane: { content: Pane, props: { text: "Second pane" } } },
            { tab: { name: "third", title: "Third", disabled: true }, pane: { content: Pane, props: { text: "Third pane" } } }
        ]
    }));

    return container;
}

function tab(container: HTMLElement, title: string): HTMLElement {
    return Array.from(container.querySelectorAll<HTMLElement>(".nav-link")).find(link => link.textContent === title)!;
}

describe("FNavTab", () => {
    it("shows the pane of the default tab, and only that one", () => {
        const container = mount();

        expect(container.textContent).toContain("First pane");
        expect(container.textContent).not.toContain("Second pane");
    });

    it("takes a plain component as a pane, not only a lazy one", () => {
        expect(mount().querySelector(".tab-pane p")!.textContent).toBe("First pane");
    });

    it("shows the pane of the tab selected, and says which it was", () => {
        const onSelect = vi.fn();
        const container = mount(onSelect);

        act(() => tab(container, "Second").click());

        expect(container.textContent).toContain("Second pane");
        expect(container.textContent).not.toContain("First pane");
        expect(onSelect).toHaveBeenCalledWith("second");
    });

    it("does not select a disabled tab", () => {
        const onSelect = vi.fn();
        const container = mount(onSelect);

        act(() => tab(container, "Third").click());

        expect(container.textContent).toContain("First pane");
        expect(onSelect).not.toHaveBeenCalled();
    });
});

/** Mounts one tab, showing, with whatever follows its title, and answers its button. */
function mountTab(badge?: IFTabProps["badge"]): HTMLElement {
    const { container } = mountElement(createElement("ul", undefined, createElement(FTab, { id: "unit-1", title: "Unit 1", activeTab: "unit-1", badge, onSelect: vi.fn() })));

    return container.querySelector<HTMLElement>(".nav-link")!;
}

describe("FTab", () => {
    /** Spaced off, so a screen reader hears "Unit 1, 3" rather than "Unit 13". */
    it("puts what it is given after its title, spaced off it", () => {
        const link = mountTab(createElement("span", { className: "badge" }, "3"));

        expect(link.textContent).toBe("Unit 1 3");
        expect(link.lastElementChild!.textContent).toBe("3");
    });

    it("shows its title alone when given nothing to follow it", () => {
        const link = mountTab();

        expect(link.textContent).toBe("Unit 1");
        expect(link.children).toHaveLength(0);
    });
});
