import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IPrintCopy } from "@forms/core";

import { PrintDialog } from "../../src/components/print-dialog";
import { IPrintRequest } from "../../src/services";

const violatorCopy: IPrintCopy = { id: "violator", name: "Violator copy", description: "Handed to the violator.", pages: ["citation-page"] };
const courtCopy: IPrintCopy = { id: "court", name: "Court copy", layout: "side-by-side", pages: ["citation-page", "notice-page"] };

/** Mounts the dialog on the copies given, opened on the request given. */
function mount(initial: IPrintRequest = { copyId: "violator" }, copies: ReadonlyArray<IPrintCopy> = [violatorCopy, courtCopy]) {
    const onChange = vi.fn();
    const { container } = mountElement(createElement(PrintDialog, { copies, initial, onChange }));
    const radio = (id: string) => container.querySelector<HTMLInputElement>(`#${id}`)!;

    return { container, onChange, radio };
}

describe("PrintDialog", () => {
    it("offers every copy, with its description, and both layouts", () => {
        const { container } = mount();

        expect(container.textContent).toContain("Violator copy");
        expect(container.textContent).toContain("Handed to the violator.");
        expect(container.textContent).toContain("Court copy");
        expect(container.textContent).toContain("Top down");
        expect(container.textContent).toContain("Side by side");
    });

    it("marks a copy that blacks out personal information, and only that one", () => {
        const publicCopy: IPrintCopy = { id: "public", name: "Public copy", pages: ["citation-page"], redacts: ["person"] };
        const { container } = mount(undefined, [violatorCopy, publicCopy]);
        const label = (id: string) => container.querySelector(`label[for="print-copy-${id}"]`)!.textContent;

        expect(label("public")).toBe("Public copy Redacted");
        expect(label("violator")).not.toContain("Redacted");
    });

    it("opens on the copy and layout it is given", () => {
        const { radio } = mount({ copyId:"court", layout: "side-by-side" });

        expect(radio("print-copy-court").checked).toBe(true);
        expect(radio("print-layout-side-by-side").checked).toBe(true);
    });

    it("opens top down when it is given no layout", () => {
        expect(mount().radio("print-layout-top-down").checked).toBe(true);
    });

    it("takes a copy's own layout when the copy is picked, and says so", () => {
        const { onChange, radio } = mount();

        act(() => radio("print-copy-court").click());

        expect(radio("print-layout-side-by-side").checked).toBe(true);
        expect(onChange).toHaveBeenLastCalledWith({ copyId:"court", layout: "side-by-side" });
    });

    it("goes back to top down when the copy picked declares no layout", () => {
        const { onChange, radio } = mount({ copyId:"court", layout: "side-by-side" });

        act(() => radio("print-copy-violator").click());

        expect(onChange).toHaveBeenLastCalledWith({ copyId:"violator", layout: "top-down" });
    });

    it("keeps the copy when only the layout is changed", () => {
        const { onChange, radio } = mount();

        act(() => radio("print-layout-side-by-side").click());

        expect(radio("print-copy-violator").checked).toBe(true);
        expect(onChange).toHaveBeenLastCalledWith({ copyId:"violator", layout: "side-by-side" });
    });
});
