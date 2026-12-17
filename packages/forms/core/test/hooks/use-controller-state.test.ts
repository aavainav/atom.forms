// @vitest-environment jsdom
import { act, createElement, ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { renderHook } from "@common/testing";

import { IControllerManager, ControllerManager } from "../../src/controllers/controller-manager";
import { ILayoutController } from "../../src/controllers/layout-controller";
import { INavigationController } from "../../src/controllers/navigation-controller";
import { IPrintController } from "../../src/controllers/print-controller";
import { ControllerManagerContext } from "../../src/hooks/use-controller-manager";
import { useControllerState } from "../../src/hooks/use-controller-state";

/** An answer built fresh on every select, for isEqual to compare. */
interface ISelectedId {
    readonly id?: string;
}

/** Wraps the hook in the manager's provider, as the report editor does. */
const within = (controllers: IControllerManager) => (probe: ReactElement) => createElement(ControllerManagerContext.Provider, { value: controllers }, probe);

describe("useControllerState", () => {
    it("answers what select returns of the controller", () => {
        const controllers = new ControllerManager();
        controllers.getController<INavigationController>(INavigationController).setActivePage("page-1");

        const hook = renderHook(() => useControllerState<INavigationController, string | undefined>(INavigationController, navigation => navigation.activePageId), within(controllers));

        expect(hook.result.current).toBe("page-1");
    });

    it("follows a change to the controller", () => {
        const controllers = new ControllerManager();
        const navigation = controllers.getController<INavigationController>(INavigationController);
        const hook = renderHook(() => useControllerState<INavigationController, string | undefined>(INavigationController, current => current.activePageId), within(controllers));

        act(() => navigation.setActivePage("page-2"));

        expect(hook.result.current).toBe("page-2");
    });

    it("does not ask again when another controller changes", () => {
        const controllers = new ControllerManager();
        const print = controllers.getController<IPrintController>(IPrintController);
        let selected = 0;
        renderHook(() => useControllerState<INavigationController, string | undefined>(INavigationController, navigation => {
            selected += 1;
            return navigation.activePageId;
        }), within(controllers));
        const selectedBefore = selected;

        act(() => print.begin({ copyId: "fake-copy", copyName: "Fake copy", layout: "top-down", printedAt: new Date(2026, 11, 12, 14, 5), redacts: [] }));

        expect(selected).toBe(selectedBefore);
    });

    /** The layout controller declares that it depends on navigation, as its steps follow the tabs. */
    it("asks again when a controller it depends on changes", () => {
        const controllers = new ControllerManager();
        const navigation = controllers.getController<INavigationController>(INavigationController);
        let selected = 0;
        renderHook(() => useControllerState<ILayoutController, number>(ILayoutController, layout => {
            selected += 1;
            return layout.stepIndex;
        }), within(controllers));
        const selectedBefore = selected;

        act(() => navigation.setActivePage("page-1"));

        expect(selected).toBeGreaterThan(selectedBefore);
    });

    it("hands back the previous answer while isEqual counts the new one as equal", () => {
        const controllers = new ControllerManager();
        const navigation = controllers.getController<INavigationController>(INavigationController);
        const sameId = (previous: ISelectedId, next: ISelectedId): boolean => previous.id === next.id;
        const hook = renderHook(() => useControllerState<INavigationController, ISelectedId>(INavigationController, current => ({ id: current.activePageId }), sameId), within(controllers));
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
        const navigation = controllers.getController<INavigationController>(INavigationController);
        let selected = 0;
        const hook = renderHook(() => useControllerState<INavigationController, string | undefined>(INavigationController, current => {
            selected += 1;
            return current.activePageId;
        }), within(controllers));

        hook.unmount();
        const selectedBefore = selected;
        act(() => navigation.setActivePage("page-1"));

        expect(selected).toBe(selectedBefore);
    });
});
