// @vitest-environment jsdom
import { act } from "react";
import { describe, expect, it } from "vitest";
import { renderHook } from "@common/testing";

import { ControllerManager } from "../../src/controllers/controller-manager";
import { useSection, useSectionCollection } from "../../src/hooks/use-section";
import { StringFieldModel } from "../../src/models/string-field";
import { chargeFields, chargeSection, citationPage, createTestForm, violatorFields, violatorSection, TestChargeSection, TestViolatorSection } from "../fixtures/citation-form";
import { createRowsForm, rowFields, rowsDefinition, rowsPage, titleFields, titleSection, TestRowSection } from "../fixtures/rows-form";

/** A citation's form controller, and the binding of a section on its first page. */
async function citation() {
    const controller = new ControllerManager().loadForm(await createTestForm());
    const page = controller.getPageBinding(citationPage, controller.form.getPages()[0].id!);

    return { controller, page };
}

describe("useSection", () => {
    it("answers the section as it stands", async () => {
        const { page } = await citation();

        const hook = renderHook(() => useSection<TestChargeSection>(page.getSection(chargeSection)));

        expect(hook.result.current).toBe(page.getSection(chargeSection).get());
    });

    it("renders again for an edit to its own section, and not for an edit to another", async () => {
        const { page } = await citation();
        const hook = renderHook(() => useSection<TestChargeSection>(page.getSection(chargeSection)));
        const before = hook.renders();

        act(() => page.getSection(violatorSection).setValue(violatorFields.firstName, "Dana"));
        expect(hook.renders()).toBe(before);

        act(() => page.getSection(chargeSection).setValue(chargeFields.offenseDescription, "Speeding"));
        expect(hook.renders()).toBe(before + 1);
        expect(hook.result.current.get<StringFieldModel>(chargeFields.offenseDescription).getValue()).toBe("SPEEDING");
    });

    it("follows a shared section written through another page's binding", async () => {
        const { controller, page } = await citation();
        await act(() => controller.addPage(citationPage));
        const other = controller.getPageBinding(citationPage, controller.form.getPages()[1].id!);
        const hook = renderHook(() => useSection<TestViolatorSection>(page.getSection(violatorSection)));

        act(() => other.getSection(violatorSection).setValue(violatorFields.firstName, "Riley"));

        expect(hook.result.current.get<StringFieldModel>(violatorFields.firstName).getValue()).toBe("RILEY");
    });

    it("stops listening once unmounted", async () => {
        const { page } = await citation();
        const hook = renderHook(() => useSection<TestChargeSection>(page.getSection(chargeSection)));
        hook.unmount();
        const before = hook.renders();

        act(() => page.getSection(chargeSection).setValue(chargeFields.offenseDescription, "Speeding"));

        expect(hook.renders()).toBe(before);
    });

    /** React asks a section on a page being removed for its value once more, before it unmounts it. */
    it("answers the last section shown once its page is removed, rather than throwing", async () => {
        const { controller } = await citation();
        await act(() => controller.addPage(citationPage));
        const removed = controller.getPageBinding(citationPage, controller.form.getPages()[1].id!);
        const hook = renderHook(() => useSection<TestChargeSection>(removed.getSection(chargeSection)));
        const shown = hook.result.current;

        await act(() => controller.removePage(citationPage, removed.pageId));

        expect(hook.result.current).toBe(shown);
    });
});

describe("useSectionCollection", () => {
    it("renders again for an edit to one of its rows, and not for an edit elsewhere on the page", async () => {
        const controller = new ControllerManager().loadForm(await createRowsForm());
        const page = controller.getPageBinding(rowsPage, controller.form.getPages()[0].id!);
        const hook = renderHook(() => useSectionCollection<TestRowSection>(page.getSectionCollection(rowsDefinition)));
        const before = hook.renders();

        act(() => page.getSection(titleSection).setValue(titleFields.title, "Passengers"));
        expect(hook.renders()).toBe(before);

        act(() => page.getSectionCollection(rowsDefinition).getSection(1).setValue(rowFields.name, "Dana"));
        expect(hook.renders()).toBe(before + 1);
        expect(hook.result.current.getSections()[1].get<StringFieldModel>(rowFields.name).getValue()).toBe("DANA");
    });
});
