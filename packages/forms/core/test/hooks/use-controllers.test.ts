// @vitest-environment jsdom
import { act, createElement, ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { renderHook } from "@common/testing";

import { IControllerManager, ControllerManager } from "../../src/controllers/controller-manager";
import { ILayoutController } from "../../src/controllers/layout-controller";
import { INavigationController } from "../../src/controllers/navigation-controller";
import { IPrintController, IPrintState } from "../../src/controllers/print-controller";
import { ControllerManagerContext } from "../../src/hooks/use-controller-manager";
import { useControllers } from "../../src/hooks/use-controllers";

/** An answer built fresh on every select, for isEqual to compare. */
interface ISelectedId {
    readonly id?: string;
}

const state: IPrintState = { copyId: "fake-copy", copyName: "Fake copy", layout: "top-down", pageNames: ["citation"], printedAt: new Date(2026, 11, 12, 14, 5), redacts: [] };

/** Wraps the hook in the manager's provider, as the report viewer does. */
const within = (controllers: IControllerManager) => (probe: ReactElement) => createElement(ControllerManagerContext.Provider, { value: controllers }, probe);

describe("useControllers", () => {
    it("answers what select returns", () => {
        const controllers = new ControllerManager();
        controllers.getController<INavigationController>(INavigationController).setActivePage("page-1");

        const hook = renderHook(() => useControllers<string | undefined>([INavigationController], current => current.getController<INavigationController>(INavigationController).activePageId), within(controllers));

        expect(hook.result.current).toBe("page-1");
    });

    it("follows a change in any of the controllers it is given", () => {
        const controllers = new ControllerManager();
        const print = controllers.getController<IPrintController>(IPrintController);
        const navigation = controllers.getController<INavigationController>(INavigationController);
        const hook = renderHook(() => useControllers<string>([IPrintController, INavigationController],
            current => `${current.getController<IPrintController>(IPrintController).state?.layout}:${current.getController<INavigationController>(INavigationController).activePageId}`), within(controllers));

        act(() => print.begin(state));
        expect(hook.result.current).toBe("top-down:undefined");

        act(() => navigation.setActivePage("page-1"));
        expect(hook.result.current).toBe("top-down:page-1");
    });

    it("does not ask again when a controller it was not given changes", () => {
        const controllers = new ControllerManager();
        const print = controllers.getController<IPrintController>(IPrintController);
        let selected = 0;
        renderHook(() => useControllers<string | undefined>([INavigationController], current => {
            selected += 1;
            return current.getController<INavigationController>(INavigationController).activePageId;
        }), within(controllers));
        const selectedBefore = selected;

        act(() => print.begin(state));

        expect(selected).toBe(selectedBefore);
    });

    /** The layout controller declares that it depends on navigation, so a change there is announced for it too. */
    it("asks again when a controller one it was given depends on changes", () => {
        const controllers = new ControllerManager();
        controllers.getController<ILayoutController>(ILayoutController);
        const navigation = controllers.getController<INavigationController>(INavigationController);
        const hook = renderHook(() => useControllers<string | undefined>([ILayoutController], current => current.getController<INavigationController>(INavigationController).activePageId), within(controllers));

        act(() => navigation.setActivePage("page-1"));

        expect(hook.result.current).toBe("page-1");
    });

    it("does not render again when a controller changes but the answer does not", () => {
        const controllers = new ControllerManager();
        const print = controllers.getController<IPrintController>(IPrintController);
        controllers.getController<INavigationController>(INavigationController);
        const hook = renderHook(() => useControllers<string | undefined>([IPrintController, INavigationController], current => current.getController<INavigationController>(INavigationController).activePageId), within(controllers));
        const rendersBefore = hook.renders();

        act(() => print.begin(state));

        expect(hook.renders()).toBe(rendersBefore);
    });

    it("hands back the previous answer while isEqual counts the new one as equal", () => {
        const controllers = new ControllerManager();
        const navigation = controllers.getController<INavigationController>(INavigationController);
        const sameId = (previous: ISelectedId, next: ISelectedId): boolean => previous.id === next.id;
        const hook = renderHook(() => useControllers<ISelectedId>([INavigationController], current => ({ id: current.getController<INavigationController>(INavigationController).activePageId }), sameId), within(controllers));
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
        const hook = renderHook(() => useControllers<string | undefined>([INavigationController], current => {
            selected += 1;
            return current.getController<INavigationController>(INavigationController).activePageId;
        }), within(controllers));

        hook.unmount();
        const selectedBefore = selected;
        act(() => navigation.setActivePage("page-1"));

        expect(selected).toBe(selectedBefore);
    });

    it("follows the manager provided now when another is provided", () => {
        const second = new ControllerManager();
        const navigation = second.getController<INavigationController>(INavigationController);
        let provided: IControllerManager = new ControllerManager();
        const hook = renderHook(() => useControllers<string | undefined>([INavigationController], current => current.getController<INavigationController>(INavigationController).activePageId), probe => within(provided)(probe));

        provided = second;
        hook.rerender();
        act(() => navigation.setActivePage("page-2"));

        expect(hook.result.current).toBe("page-2");
    });
});
