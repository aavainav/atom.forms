import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";

import { PrintDialog } from "../../src/components/print-dialog";
import { IPrintProfile } from "../../src/models/print-profile";
import { IPrintRequest } from "../../src/services";

const violatorCopy: IPrintProfile = { id: "violator", name: "Violator copy", description: "Handed to the violator.", pages: ["citation-page"] };
const courtCopy: IPrintProfile = { id: "court", name: "Court copy", layout: "side-by-side", pages: ["citation-page", "notice-page"] };

/** Mounts the dialog on the copies given, opened on the request given. */
function mount(initial: IPrintRequest = { profileId: "violator" }, profiles: ReadonlyArray<IPrintProfile> = [violatorCopy, courtCopy]) {
    const onChange = vi.fn();
    const { container } = mountElement(createElement(PrintDialog, { initial, profiles, onChange }));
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

    it("opens on the copy and layout it is given", () => {
        const { radio } = mount({ profileId: "court", layout: "side-by-side" });

        expect(radio("print-profile-court").checked).toBe(true);
        expect(radio("print-layout-side-by-side").checked).toBe(true);
    });

    it("opens top down when it is given no layout", () => {
        expect(mount().radio("print-layout-top-down").checked).toBe(true);
    });

    it("takes a copy's own layout when the copy is picked, and says so", () => {
        const { onChange, radio } = mount();

        act(() => radio("print-profile-court").click());

        expect(radio("print-layout-side-by-side").checked).toBe(true);
        expect(onChange).toHaveBeenLastCalledWith({ profileId: "court", layout: "side-by-side" });
    });

    it("goes back to top down when the copy picked declares no layout", () => {
        const { onChange, radio } = mount({ profileId: "court", layout: "side-by-side" });

        act(() => radio("print-profile-violator").click());

        expect(onChange).toHaveBeenLastCalledWith({ profileId: "violator", layout: "top-down" });
    });

    it("keeps the copy when only the layout is changed", () => {
        const { onChange, radio } = mount();

        act(() => radio("print-layout-side-by-side").click());

        expect(radio("print-profile-violator").checked).toBe(true);
        expect(onChange).toHaveBeenLastCalledWith({ profileId: "violator", layout: "side-by-side" });
    });
});
