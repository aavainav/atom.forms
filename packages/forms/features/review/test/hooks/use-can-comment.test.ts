import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount, unmountAll } from "@common/testing";
import { ControllerManagerContext, FormStatus } from "@forms/core";

import { useCanComment } from "../../src/hooks/use-can-comment";
import { osei, review } from "../fixtures/review-form";

describe("useCanComment", () => {
    /** Draws what the hook hands back, and how many times it was drawn, so a test can watch it change. */
    function mountProbe(controllers: ReturnType<typeof review>["controllers"]) {
        let renders = 0;
        const Probe = () => {
            renders += 1;
            return createElement("output", undefined, String(useCanComment()));
        };

        return { container: mount(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(Probe))).container, renders: () => renders };
    }

    /** Puts the form in the given status, as a transition does. */
    function moveTo(controllers: ReturnType<typeof review>["controllers"], status: FormStatus): void {
        const controller = controllers.getFormController();

        act(() => controller.setForm(controller.form.setStatus(status)));
    }

    it("hands back whether a comment can be added", () => {
        expect(mountProbe(review().controllers).container.textContent).toBe("true");

        unmountAll();

        expect(mountProbe(review({ status: "draft" }).controllers).container.textContent).toBe("false");
    });

    it("re-renders when the report leaves review, and when it comes back", () => {
        const { controllers } = review();
        const { container } = mountProbe(controllers);

        moveTo(controllers, "rejected");
        expect(container.textContent).toBe("false");

        moveTo(controllers, "inReview");
        expect(container.textContent).toBe("true");
    });

    it("re-renders when the user is set, once the form changes", () => {
        const { controllers } = review({ user: null });
        const { container } = mountProbe(controllers);

        expect(container.textContent).toBe("false");

        controllers.setUser(osei);
        moveTo(controllers, "inReview");

        expect(container.textContent).toBe("true");
    });

    it("does not render again for a change that leaves the answer as it was", () => {
        const { controllers } = review();
        const { renders } = mountProbe(controllers);
        const before = renders();

        moveTo(controllers, "inReview");

        expect(renders()).toBe(before);
    });
});
