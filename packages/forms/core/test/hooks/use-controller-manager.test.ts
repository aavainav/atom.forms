// @vitest-environment jsdom
import { createElement, ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { renderHook } from "@common/testing";

import { IControllerManager, ControllerManager } from "../../src/controllers/controller-manager";
import { IPrintController } from "../../src/controllers/print-controller";
import { useController, useControllerManager, ControllerManagerContext } from "../../src/hooks/use-controller-manager";

/** Wraps the hook in the manager's provider, as the report viewer does. */
const within = (controllers: IControllerManager) => (probe: ReactElement) => createElement(ControllerManagerContext.Provider, { value: controllers }, probe);

describe("useControllerManager", () => {
    it("hands back the manager provided above it", () => {
        const controllers = new ControllerManager();

        const hook = renderHook(() => useControllerManager(), within(controllers));

        expect(hook.result.current).toBe(controllers);
    });

    it("throws outside a provider", () => {
        expect(() => renderHook(() => useControllerManager())).toThrowError(/must be used within a ControllerManagerContext provider/);
    });
});

describe("useController", () => {
    it("hands back the controller the token names, from the manager provided", () => {
        const controllers = new ControllerManager();

        const hook = renderHook(() => useController<IPrintController>(IPrintController), within(controllers));

        expect(hook.result.current).toBe(controllers.getController<IPrintController>(IPrintController));
    });
});
