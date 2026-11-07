import { createElement } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { mount } from "@common/testing";

import AppLayout from "../../../src/app/components/app-layout";

/** Mounts the layout as the root route, with a host's route beneath it, at the path given. */
function mountAt(path: string): HTMLElement {
    const router = createMemoryRouter([{
        path: "/",
        element: createElement(AppLayout),
        children: [{ path: "forms/s438", element: createElement("p", { id: "host-route" }, "The S438") }]
    }], { initialEntries: [path] });

    return mount(createElement(RouterProvider, { router })).container;
}

describe("AppLayout", () => {
    it("draws the route a host registered beneath it", () => {
        expect(mountAt("/forms/s438").querySelector("#host-route")?.textContent).toBe("The S438");
    });

    /** A report viewer fills the column, so a form fills the window and no more. */
    it("draws only a column the window's height, the route inside it", () => {
        const container = mountAt("/forms/s438");
        const column = container.firstElementChild!;

        expect(column.className).toBe("d-flex flex-column min-vh-100");
        expect(column.querySelector("#host-route")).not.toBeNull();
        expect(mountAt("/").innerHTML).toBe('<div class="d-flex flex-column min-vh-100"></div>');
    });
});
