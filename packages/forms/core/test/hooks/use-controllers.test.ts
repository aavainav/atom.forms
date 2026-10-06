// @vitest-environment jsdom
import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { ControllerManager } from "../../src/controllers/controller-manager";
import type { IPrintState } from "../../src/controllers/print-controller";
import { useControllers } from "../../src/hooks/use-controllers";
import { cleanupHooks, renderHook } from "../fixtures/render-hook";

afterEach(cleanupHooks);

const state: IPrintState = { layout: "top-down", pageNames: ["citation"] };

describe("useControllers", () => {
    it("answers what select returns", () => {
        const controllers = new ControllerManager();
        controllers.getNavigationController().setActivePage("page-1");

        const hook = renderHook(() => useControllers(controllers, current => current.getNavigationController().activePageId));

        expect(hook.result.current).toBe("page-1");
    });

    it("follows a change in any of the controllers", () => {
        const controllers = new ControllerManager();
        const print = controllers.getPrintController();
        const navigation = controllers.getNavigationController();
        const hook = renderHook(() => useControllers(controllers, current => `${current.getPrintController().state?.layout}:${current.getNavigationController().activePageId}`));

        act(() => print.begin(state));
        expect(hook.result.current).toBe("top-down:undefined");

        act(() => navigation.setActivePage("page-1"));
        expect(hook.result.current).toBe("top-down:page-1");
    });

    it("does not render again when a controller changes but the answer does not", () => {
        const controllers = new ControllerManager();
        const print = controllers.getPrintController();
        controllers.getNavigationController();
        const hook = renderHook(() => useControllers(controllers, current => current.getNavigationController().activePageId));
        const rendersBefore = hook.renders();

        act(() => print.begin(state));

        expect(hook.renders()).toBe(rendersBefore);
    });

    it("hands back the previous answer while isEqual counts the new one as equal", () => {
        const controllers = new ControllerManager();
        const navigation = controllers.getNavigationController();
        const sameId = (previous: { readonly id?: string }, next: { readonly id?: string }): boolean => previous.id === next.id;
        const hook = renderHook(() => useControllers(controllers, current => ({ id: current.getNavigationController().activePageId }), sameId));
        const first = hook.result.current;
        const rendersBefore = hook.renders();

        act(() => navigation.goTo({ fieldId: "field-1", pageId: "page-1" }));
        expect(hook.result.current).toBe(first);
        expect(hook.renders()).toBe(rendersBefore);

        act(() => navigation.setActivePage("page-2"));
        expect(hook.result.current).toEqual({ id: "page-2" });
    });

    it("stops listening once unmounted", () => {
        const controllers = new ControllerManager();
        const navigation = controllers.getNavigationController();
        let selected = 0;
        const hook = renderHook(() => useControllers(controllers, current => {
            selected += 1;
            return current.getNavigationController().activePageId;
        }));

        hook.unmount();
        const selectedBefore = selected;
        act(() => navigation.setActivePage("page-1"));

        expect(selected).toBe(selectedBefore);
    });

    it("follows the manager it is handed now when given another", () => {
        const first = new ControllerManager();
        const second = new ControllerManager();
        const navigation = second.getNavigationController();
        const hook = renderHook(() => useControllers(first, current => current.getNavigationController().activePageId));

        hook.rerender(() => useControllers(second, current => current.getNavigationController().activePageId));
        act(() => navigation.setActivePage("page-2"));

        expect(hook.result.current).toBe("page-2");
    });
});
