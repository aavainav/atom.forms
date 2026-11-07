import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount } from "@common/testing";

import NotFound from "../../../src/app/components/not-found";

describe("NotFound", () => {
    it("says no form was found, and links back to the home page", () => {
        const { container } = mount(createElement(NotFound));

        expect(container.textContent).toContain("Sorry, no form found with that name.");
        expect(container.querySelector("a")!.getAttribute("href")).toBe("/");
    });

    it("goes home through the host when it is given a way to, rather than following the link", () => {
        const onNavigateHome = vi.fn();
        const { container } = mount(createElement(NotFound, { onNavigateHome }));
        const click = new MouseEvent("click", { bubbles: true, cancelable: true });

        container.querySelector("a")!.dispatchEvent(click);

        expect(onNavigateHome).toHaveBeenCalledOnce();
        expect(click.defaultPrevented).toBe(true);
    });
});
