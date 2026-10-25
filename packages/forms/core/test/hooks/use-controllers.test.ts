// @vitest-environment jsdom
import { act, createElement, ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { renderHook } from "@common/testing";

import { IControllerManager, ControllerManager } from "../../src/controllers/controller-manager";
import { INavigationController } from "../../src/controllers/navigation-controller";
import { IPrintController, IPrintState } from "../../src/controllers/print-controller";
import { ControllerManagerContext } from "../../src/hooks/use-controller-manager";
import { useControllers } from "../../src/hooks/use-controllers";

const state: IPrintState = { layout: "top-down", pageNames: ["citation"] };

/** Wraps the hook in the manager's provider, as the report viewer does. */
const within = (controllers: IControllerManager) => (probe: ReactElement) => createElement(ControllerManagerContext.Provider, { value: controllers }, probe);

describe("useControllers", () => {
    it("answers what select returns", () => {
        const controllers = new ControllerManager();
        controllers.getController(INavigationController).setActivePage("page-1");

        const hook = renderHook(() => useControllers(current => current.getController(INavigationController).activePageId), within(controllers));

        expect(hook.result.current).toBe("page-1");
    });

    it("follows a change in any of the controllers", () => {
        const controllers = new ControllerManager();
        const print = controllers.getController(IPrintController);
        const navigation = controllers.getController(INavigationController);
        const hook = renderHook(() => useControllers(current => `${current.getController(IPrintController).state?.layout}:${current.getController(INavigationController).activePageId}`), within(controllers));

        act(() => print.begin(state));
        expect(hook.result.current).toBe("top-down:undefined");

        act(() => navigation.setActivePage("page-1"));
        expect(hook.result.current).toBe("top-down:page-1");
    });

    it("does not render again when a controller changes but the answer does not", () => {
        const controllers = new ControllerManager();
        const print = controllers.getController(IPrintController);
        controllers.getController(INavigationController);
        const hook = renderHook(() => useControllers(current => current.getController(INavigationController).activePageId), within(controllers));
        const rendersBefore = hook.renders();

        act(() => print.begin(state));

        expect(hook.renders()).toBe(rendersBefore);
    });

    it("hands back the previous answer while isEqual counts the new one as equal", () => {
        const controllers = new ControllerManager();
        const navigation = controllers.getController(INavigationController);
        const sameId = (previous: { readonly id?: string }, next: { readonly id?: string }): boolean => previous.id === next.id;
        const hook = renderHook(() => useControllers(current => ({ id: current.getController(INavigationController).activePageId }), sameId), within(controllers));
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
        const navigation = controllers.getController(INavigationController);
        let selected = 0;
        const hook = renderHook(() => useControllers(current => {
            selected += 1;
            return current.getController(INavigationController).activePageId;
        }), within(controllers));

        hook.unmount();
        const selectedBefore = selected;
        act(() => navigation.setActivePage("page-1"));

        expect(selected).toBe(selectedBefore);
    });

    it("follows the manager provided now when another is provided", () => {
        const second = new ControllerManager();
        const navigation = second.getController(INavigationController);
        let provided: IControllerManager = new ControllerManager();
        const hook = renderHook(() => useControllers(current => current.getController(INavigationController).activePageId), probe => within(provided)(probe));

        provided = second;
        hook.rerender();
        act(() => navigation.setActivePage("page-2"));

        expect(hook.result.current).toBe("page-2");
    });
});
