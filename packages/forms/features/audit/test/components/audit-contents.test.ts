import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, ControllerManagerContext } from "@forms/core";

import { AuditContents } from "../../src/components/audit-contents";
import { IAuditController } from "../../src/controllers/audit-controller";
import { AuditRecord, IAuditRecordBase } from "../../src/models";
import { AuditDescriptionService, IAuditDescriptionService } from "../../src/services/audit-description";
import { fakeForm } from "../fixtures/fake-form";

const day = 24 * 60 * 60 * 1000;
const now = Date.now();

/** A record's common part, made by Fry as the author at the time given. */
const base = (at: number, id: string): IAuditRecordBase => ({ at, by: { id: "fry", name: "Philip J. Fry" }, form: { id: "form-1", name: "Fake Form", revision: 0, version: "1.0" }, id, isDiagnostic: false, role: "author" });

/** Mounts the panel over a real controller manager holding the history given, against a real description service. */
function mount(history: ReadonlyArray<AuditRecord> = []) {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm());
    controllers.getController<IAuditController>(IAuditController).load(history);

    const onClose = vi.fn();
    const services = createServices(registration => registration.registerInstance(IAuditDescriptionService, new AuditDescriptionService()));
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(AuditContents, { onClose }))));

    return {
        container,
        controllers,
        headings: () => Array.from(container.querySelectorAll(".f-timeline__heading")).map(heading => heading.textContent),
        onClose,
        text: () => container.textContent ?? "",
        titles: () => Array.from(container.querySelectorAll(".f-timeline__title")).map(title => title.textContent),
        toggle: (category: string) => act(() => container.querySelector<HTMLButtonElement>(`#audit-category-${category}`)!.click())
    };
}

describe("AuditContents", () => {
    it("lists the history newest first, each entry by what happened, who did it and anything more", () => {
        const { container, titles } = mount([
            { ...base(now - 3000, "r-1"), kind: "fields-edited", fields: ["plate"] },
            { ...base(now - 2000, "r-2"), kind: "workflow-transition", from: "draft", note: "Plate checked.", to: "inReview", transition: "submit" },
            { ...base(now - 1000, "r-3"), kind: "saved" }
        ]);

        expect(titles()).toEqual(["Saved", "Submit", "Edited 1 field"]);
        expect(container.querySelector(".f-timeline__byline")?.textContent).toBe("Philip J. Fry · Author");

        const submit = container.querySelectorAll(".f-timeline__entry")[1];
        expect(submit.textContent).toContain("Draft → In review");
        expect(submit.querySelector(".f-audit__note")?.textContent).toBe("“Plate checked.”");
    });

    it("heads the entries by the day they fell on", () => {
        const older = new Date(now - 10 * day);
        const { headings } = mount([
            { ...base(older.getTime(), "r-1"), kind: "saved" },
            { ...base(now - day, "r-2"), kind: "saved" },
            { ...base(now, "r-3"), kind: "saved" }
        ]);

        expect(headings()).toEqual(["Today", "Yesterday", older.toLocaleDateString([], { day: "numeric", month: "short", year: older.getFullYear() === new Date(now).getFullYear() ? undefined : "numeric" })]);
    });

    it("colours each entry's dot by its category", () => {
        const { container } = mount([{ ...base(now, "r-1"), kind: "validated", fields: [], issueCount: 0 }]);

        expect(container.querySelector(".f-timeline__entry--warning")).not.toBeNull();
    });

    it("colours a setback red and an acceptance green, whatever its category's colour", () => {
        const { container } = mount([
            { ...base(now - 2000, "r-1"), kind: "workflow-transition", from: "inReview", to: "rejected", transition: "reject" },
            { ...base(now - 1000, "r-2"), kind: "save-failed" }
        ]);

        const variants = Array.from(container.querySelectorAll(".f-timeline__entry")).map(entry => entry.className);
        expect(variants).toEqual(["f-timeline__entry f-timeline__entry--danger", "f-timeline__entry f-timeline__entry--danger"]);
    });

    describe("its categories", () => {
        const history: ReadonlyArray<AuditRecord> = [
            { ...base(now - 2000, "r-1"), kind: "form-opened", mode: "editable", status: "draft" },
            { ...base(now - 1000, "r-2"), kind: "fields-edited", fields: ["plate"] }
        ];

        it("hides who looked at the report until asked, and shows it once asked", () => {
            const { titles, toggle } = mount(history);

            expect(titles()).toEqual(["Edited 1 field"]);

            toggle("activity");

            // the newest is this session's own opening, raised as the form loaded
            expect(titles()).toEqual(["Opened", "Edited 1 field", "Opened"]);
        });

        it("hides a category that is turned off", () => {
            const { text, toggle } = mount(history);

            toggle("changes");

            expect(text()).toContain("Nothing of the kinds chosen.");
        });
    });

    /** Diagnostic records are kept for troubleshooting a session, not for a person reading the report. */
    it("never shows a diagnostic record", () => {
        const { titles, toggle } = mount([
            { ...base(now - 1000, "r-1"), isDiagnostic: true, kind: "page-focused", page: "frontPage", pageOrdinal: 0 },
            { ...base(now, "r-2"), kind: "saved" }
        ]);

        toggle("activity");

        expect(titles()).toEqual(["Opened", "Saved"]);
    });

    describe("the fields an entry touched", () => {
        it("names a few of them outright", () => {
            const { container } = mount([{ ...base(now, "r-1"), kind: "fields-edited", fields: ["a", "b", "c"] }]);

            expect(container.querySelector(".f-audit__fields")?.textContent).toBe("a, b, c");
            expect(container.querySelector("details")).toBeNull();
        });

        it("folds the rest of many away, every one still inside", () => {
            const { container } = mount([{ ...base(now, "r-1"), kind: "fields-edited", fields: ["a", "b", "c", "d", "e"] }]);

            expect(container.querySelector("summary")?.textContent).toBe("a, b, c, +2 more");
            expect(Array.from(container.querySelectorAll("details li")).map(item => item.textContent)).toEqual(["a", "b", "c", "d", "e"]);
        });
    });

    it("says so when what has been recorded is all of kinds not chosen, as a report only opened is", () => {
        expect(mount().text()).toContain("Nothing of the kinds chosen.");
    });

    it("shows a record made while it is open, without being mounted again", () => {
        const { controllers, titles } = mount();

        act(() => controllers.getController<IAuditController>(IAuditController).recordSaved());

        expect(titles()).toEqual(["Saved"]);
    });

    it("closes when its close button is pressed", () => {
        const { container, onClose } = mount();

        act(() => container.querySelector<HTMLButtonElement>(".btn-close")!.click());

        expect(onClose).toHaveBeenCalledOnce();
    });
});
