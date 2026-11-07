import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount as mountElement } from "@common/testing";

import AppLoading from "../../../src/app/components/app-loading";

function mount(): HTMLElement {
    const { container } = mountElement(createElement(AppLoading));

    return container;
}

describe("AppLoading", () => {
    it("shows a spinner", () => {
        expect(mount().querySelector(".spinner-border")).not.toBeNull();
    });

    it("tells assistive technology that the app is loading", () => {
        const status = mount().querySelector("[role=status]");

        expect(status?.textContent).toBe("Loading...");
    });
});
